import type { CharacterDefinition } from "./characters.js";
import { MOOD_IDS, type MoodId } from "./types.js";

export const CUSTOM_PREFIX = "custom:";
export const MAX_CUSTOM_PETS = 50;
export const MAX_SVG_BYTES = 512 * 1024;

export interface CustomPetPack {
  readonly slug: string;
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly tag: string;
  readonly tagline: string;
  readonly description: string;
  readonly accentColor: string;
  readonly persona: string;
  readonly pokeLines: readonly string[];
  readonly quips: Readonly<Partial<Record<MoodId, readonly string[]>>>;
  /** Raw SVG markup keyed by MoodId; `idle` is always present for a valid pack. */
  readonly svgs: Readonly<Partial<Record<MoodId, string>>>;
  readonly updatedAt: number;
}

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,47}$/;
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isValidPetSlug(slug: string): boolean {
  return SLUG_RE.test(slug);
}

export function isCustomCharacterId(id: string): boolean {
  return id.startsWith(CUSTOM_PREFIX) && isValidPetSlug(id.slice(CUSTOM_PREFIX.length));
}

export function toCustomCharacterId(slug: string): string {
  return `${CUSTOM_PREFIX}${slug}`;
}

export function parseCustomSlug(id: string): string | null {
  if (!id.startsWith(CUSTOM_PREFIX)) return null;
  const slug = id.slice(CUSTOM_PREFIX.length);
  return isValidPetSlug(slug) ? slug : null;
}

function asNonEmptyString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asStringArray(val: unknown, maxItems = 8): string[] {
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  for (const item of val) {
    const s = asNonEmptyString(item);
    if (s) out.push(s.slice(0, 140));
    if (out.length >= maxItems) break;
  }
  return out;
}

function titleFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join(" ");
}

export function parsePetManifest(
  slug: string,
  rawJson: string | null,
  svgs: Readonly<Partial<Record<MoodId, string>>>,
  updatedAt = Date.now(),
): CustomPetPack | null {
  if (!isValidPetSlug(slug)) return null;
  if (!svgs.idle || svgs.idle.trim().length === 0) return null;

  let parsed: Record<string, unknown> = {};
  if (rawJson) {
    try {
      const obj = JSON.parse(rawJson);
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        parsed = obj as Record<string, unknown>;
      }
    } catch {
      // Malformed pet.json still degrades gracefully using folder slug defaults.
    }
  }

  const fallbackName = titleFromSlug(slug);
  const name = (asNonEmptyString(parsed.name) ?? fallbackName).slice(0, 28);
  const shortName = (asNonEmptyString(parsed.shortName) ?? name).slice(0, 16);
  const tag = (asNonEmptyString(parsed.tag) ?? "Custom").slice(0, 22);
  const tagline = (
    asNonEmptyString(parsed.tagline) ?? `Custom SVG companion (${Object.keys(svgs).length} moods)`
  ).slice(0, 96);
  const description = (asNonEmptyString(parsed.description) ?? tagline).slice(0, 240);
  const rawColor = asNonEmptyString(parsed.accentColor) ?? "#f97316";
  const accentColor = HEX_COLOR_RE.test(rawColor) ? rawColor : "#f97316";
  const persona = (
    asNonEmptyString(parsed.persona) ??
    `You are ${name}, a witty custom desktop pet mascot watching a coding session.`
  ).slice(0, 320);
  const pokeLines = asStringArray(parsed.pokeLines);

  const quips: Partial<Record<MoodId, readonly string[]>> = {};
  if (parsed.quips && typeof parsed.quips === "object" && !Array.isArray(parsed.quips)) {
    const rawQuips = parsed.quips as Record<string, unknown>;
    for (const mood of MOOD_IDS) {
      const list = asStringArray(rawQuips[mood]);
      if (list.length > 0) quips[mood] = list;
    }
  }

  return {
    slug,
    id: toCustomCharacterId(slug),
    name,
    shortName,
    tag,
    tagline,
    description,
    accentColor,
    persona,
    pokeLines,
    quips,
    svgs,
    updatedAt,
  };
}

const DEFAULT_CUSTOM_QUIPS: Readonly<Record<MoodId, readonly string[]>> = {
  idle: ["Ready when you are."],
  thinking: ["Thinking hard over here…"],
  hyped: ["OH!! Look at that momentum!!"],
  "double-take": ["Wait a second — hold on!"],
  spiral: ["Whoa, spiraling a little — breathe!"],
  detective: ["Hmm… squinting closely at this."],
  eureka: ["AHA!! Found it!"],
  frustrated: ["Ugh, stubborn bug."],
  "smug-relief": ["Phew. Clean and green."],
  waiting: ["Need your click, boss."],
  working: ["Busy running tools…"],
};

export function buildCustomCharacterDefinition(pack: CustomPetPack): CharacterDefinition {
  const mergedQuips = {} as Record<MoodId, readonly string[]>;
  for (const mood of MOOD_IDS) {
    mergedQuips[mood] =
      pack.quips[mood] && pack.quips[mood]!.length > 0
        ? pack.quips[mood]!
        : DEFAULT_CUSTOM_QUIPS[mood];
  }

  const pokeLines =
    pack.pokeLines.length > 0
      ? pack.pokeLines
      : [
          `Hey! ${pack.shortName} appreciates the boop.`,
          `${pack.shortName} is watching every thinking trace.`,
        ];

  return {
    id: pack.id,
    name: pack.name,
    shortName: pack.shortName,
    roastTag: pack.tag,
    tagline: pack.tagline,
    description: pack.description,
    accentColor: pack.accentColor,
    aliases: [pack.slug, pack.name.toLowerCase(), pack.shortName.toLowerCase()],
    aiPersona: pack.persona,
    quips: mergedQuips,
    pokeLines,
    isCustom: true,
    customSlug: pack.slug,
  };
}

/**
 * Strictly sanitize an external/LLM-generated SVG for safe inline rendering inside Electron:
 * - Extracts the <svg>...</svg> root
 * - Removes <script>, <foreignObject>, <iframe>, <object>, <embed>, <link>, event handlers, external URLs
 * - Namespaces all local id / url(#...) / href="#..." references with `uid` to prevent multi-instance collisions
 * - Normalizes viewBox and ensures a `.tp-body` animation wrapper exists
 */
export function sanitizeCustomSvg(
  rawSvg: string,
  uid: string,
  opts?: { readonly mood?: MoodId; readonly poked?: boolean },
): string | null {
  if (!rawSvg || rawSvg.length > MAX_SVG_BYTES) return null;

  const svgMatch = rawSvg.match(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/i);
  if (!svgMatch) return null;

  let openAttrs = svgMatch[1] ?? "";
  let inner = svgMatch[2] ?? "";

  // Strip dangerous block tags completely.
  const dangerousBlock = /<(script|foreignObject|iframe|object|embed|audio|video|canvas|applet)\b[^>]*>[\s\S]*?<\/\1>/gi;
  const dangerousSelf = /<(script|foreignObject|iframe|object|embed|link|meta|base)\b[^>]*\/?>/gi;
  inner = inner.replace(dangerousBlock, "").replace(dangerousSelf, "");

  // Strip <style> blocks with @import or remote url(...)
  inner = inner.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_m, css: string) => {
    const safeCss = css
      .replace(/@import[^;]*;?/gi, "")
      .replace(/url\(\s*['"]?\s*(?:https?:|data:|javascript:)[^)]*\)/gi, "none");
    return `<style>${safeCss}</style>`;
  });

  // Strip <animate>/<set> attempting to mutate href or event handlers
  inner = inner.replace(
    /<(?:animate|set)\b[^>]*attributeName\s*=\s*["']\s*(?:href|xlink:href|on\w+)[^"']*["'][^>]*\/?>/gi,
    "",
  );

  // Strip inline event handlers (onclick=, onload=, etc.) and javascript:/external hrefs from attributes
  const stripUnsafeAttrs = (s: string) =>
    s
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(
        /\s+(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript:|vbscript:|https?:|file:|data:(?!image\/(?:png|jpeg|webp)))[^"]*"|'\s*(?:javascript:|vbscript:|https?:|file:|data:(?!image\/(?:png|jpeg|webp)))[^']*')/gi,
        "",
      )
      .replace(/url\(\s*['"]?\s*(?:https?:|javascript:|file:)[^)]*\)/gi, "none");

  openAttrs = stripUnsafeAttrs(openAttrs);
  inner = stripUnsafeAttrs(inner);

  // Namespace every id="..." and matching #id references with a unique prefix.
  const safePrefix = `tpc-${uid.replace(/[^a-zA-Z0-9_-]/g, "")}-`;
  const ids = new Set<string>();
  inner.replace(/\bid\s*=\s*["']([^"']+)["']/gi, (_m, id: string) => {
    ids.add(id);
    return "";
  });

  if (ids.size > 0) {
    // Replace longest IDs first to avoid prefix collisions.
    const sortedIds = [...ids].sort((a, b) => b.length - a.length);
    for (const id of sortedIds) {
      const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const nextId = `${safePrefix}${id}`;
      inner = inner
        .replace(new RegExp(`(\\bid\\s*=\\s*["'])${escaped}(["'])`, "g"), `$1${nextId}$2`)
        .replace(new RegExp(`(url\\(\\s*['"]?#)${escaped}(['"]?\\s*\\))`, "g"), `$1${nextId}$2`)
        .replace(
          new RegExp(`((?:xlink:)?href\\s*=\\s*["']#)${escaped}(["'])`, "g"),
          `$1${nextId}$2`,
        );
    }
  }

  // Extract viewBox (default to 0 0 140 140), drop fixed width/height/class/data-mood so our host controls sizing.
  const vbMatch = openAttrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
  const viewBox = vbMatch?.[1]?.trim() || "0 0 140 140";

  // Auto-wrap inner graphics in <g class="tp-body"> if author didn't supply one,
  // keeping <defs> outside so gradients stay cleanly scoped.
  const hasBodyGroup = /\bclass\s*=\s*["'][^"']*\btp-body\b[^"']*["']/i.test(inner);
  let bodyMarkup = inner;
  if (!hasBodyGroup) {
    const defs: string[] = [];
    const withoutDefs = inner.replace(/<defs\b[^>]*>[\s\S]*?<\/defs>/gi, (block) => {
      defs.push(block);
      return "";
    });
    bodyMarkup = `${defs.join("")}<g class="tp-body">${withoutDefs}</g>`;
  }

  const moodAttr = opts?.mood ? ` data-mood="${opts.mood}"` : "";
  const pokedAttr = opts?.poked ? ` data-poked="true"` : ` data-poked="false"`;

  return `<svg xmlns="http://www.w3.org/2000/svg" class="tp-svg tp-custom-svg"${moodAttr}${pokedAttr} viewBox="${viewBox}" aria-hidden="true">${bodyMarkup}</svg>`;
}
