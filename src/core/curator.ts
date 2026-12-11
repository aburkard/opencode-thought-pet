import { getCharacter, type CharacterDefinition } from "./characters.js";
import type { BubbleMode, MoodId, PetId } from "./types.js";

export interface ModelRefInput {
  readonly providerID: string;
  readonly id: string;
}

export interface TextGenerator {
  generateText(input: {
    readonly prompt: string;
    /** Always required and guaranteed cheap — never falls back to the server's default model. */
    readonly model: ModelRefInput;
    readonly signal?: AbortSignal;
  }): Promise<{ readonly text: string }>;
}

export type CuratedMood =
  | "hyped"
  | "double-take"
  | "spiral"
  | "detective"
  | "eureka"
  | "frustrated"
  | "smug-relief"
  | "thinking";

export interface CuratedHighlight {
  readonly interesting: true;
  readonly mood: CuratedMood;
  readonly snippet: string;
  readonly roast: string | null;
}

export type CurationResult = CuratedHighlight | { readonly interesting: false };

const VALID_CURATED_MOODS: ReadonlySet<string> = new Set<CuratedMood>([
  "hyped",
  "double-take",
  "spiral",
  "detective",
  "eureka",
  "frustrated",
  "smug-relief",
  "thinking",
]);

/**
 * Consistent length budget:
 * Tell the curator model to target <= PROMPT_SNIPPET_TARGET chars, and give code-level
 * safety cap ~35% extra headroom (`HARD_SNIPPET_CAP`) so complete sentences never get
 * awkwardly truncated with a trailing "…" right before the payoff.
 */
export const PROMPT_SNIPPET_TARGET = 155;
export const HARD_SNIPPET_CAP = 215;

export const SAFE_CHEAP_FALLBACKS: readonly ModelRefInput[] = [
  { providerID: "google", id: "gemini-3.5-flash-lite" },
  { providerID: "google", id: "gemini-flash-lite-latest" },
];

// Hard denylist of expensive / flagship / reasoning model identifiers.
const EXPENSIVE_MODEL_RE =
  /(neon|hydrogen|carbon|argon|opus|sonnet|pro\b|deep-research|thinking|gpt-5(?!-nano|-mini)|gpt-6(?:\.\d+)?-(?:astra|sol)|gpt-6\.\d+(?!.*(?:luna|mini|nano))|astra|sol\b|terra|fable|\bo1\b|\bo3\b|\bo4\b|\br1\b|\bmax\b)/i;

// Allowlist of lightweight/cheap model tier tokens.
const CHEAP_MODEL_RE = /(flash-lite|flash|luna|mini|nano|haiku|gemma|ministral|small|lite|free)/i;

const REFUSAL_PATTERNS = [
  /^as an ai\b/i,
  /^i cannot\b/i,
  /^i'm sorry,?\s+but\b/i,
  /^here('s| is) a\b/i,
];

// Fragments starting with a dry lowercase gerund/clause (e.g. "realizing that matching...") are awkward cuts.
const AWKWARD_FRAGMENT_START_RE = /^(realizing|proving|confirming|ensuring|showing|checking|updating|adding|which|that|because|while)\b/;

const UNAVAILABLE_TTL_MS = 60_000;

export function parseModelRef(spec: string): ModelRefInput | null {
  const trimmed = spec.trim();
  if (!trimmed) return null;
  const slash = trimmed.indexOf("/");
  if (slash <= 0 || slash === trimmed.length - 1) return null;
  const providerID = trimmed.slice(0, slash).trim();
  const id = trimmed.slice(slash + 1).trim();
  if (!providerID || !id) return null;
  return { providerID, id };
}

/**
 * Hard cost guardrail: only permit cheap lightweight models for background trace curation.
 * Rejects flagship, pro, and reasoning models even if explicitly entered in settings.
 */
export function isCheapCuratorModel(model: ModelRefInput): boolean {
  const id = model.id.trim().toLowerCase();
  if (!id) return false;
  if (model.providerID.trim().toLowerCase() === "ollama") return true;
  if (EXPENSIVE_MODEL_RE.test(id)) return false;
  return CHEAP_MODEL_RE.test(id);
}

/**
 * During live streaming, only slice up to the last completed sentence boundary so the
 * curator NEVER sees or quotes a half-typed sentence (which causes trailing "..." cutoffs).
 */
export function findLastCompleteSentenceEnd(text: string): number {
  for (let i = text.length - 1; i >= 0; i--) {
    const ch = text[i]!;
    if (ch === "\n") {
      // Treat a newline following non-empty text as a completed thought/heading boundary.
      if (text.slice(0, i).trim().length > 0) return i + 1;
    }
    if (ch === "." || ch === "!" || ch === "?") {
      // Skip decimal points like "2.55" or "3.9.0"
      if (ch === "." && i > 0 && /\d/.test(text[i - 1]!) && i + 1 < text.length && /\d/.test(text[i + 1]!)) {
        continue;
      }
      // Require whitespace or end-of-string right after sentence punctuation (or closing quote/paren)
      const next = text[i + 1];
      if (next === undefined || /\s|["')\]”]/.test(next)) {
        // Skip ellipses "..." in the middle of streaming
        if (ch === "." && text[i - 1] === "." && text[i - 2] === ".") {
          continue;
        }
        return i + 1;
      }
    }
  }
  return 0;
}

function stripMarkdown(s: string): string {
  return s
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
}

function normalizeForMatch(s: string): string {
  return stripMarkdown(s)
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function cleanSnippetText(raw: string): string | null {
  const cleaned = stripMarkdown(raw)
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .replace(/^\s*(?:[>#\-•]+|\*(?=\s)|\d+[.)])\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length < 10) return null;
  if (REFUSAL_PATTERNS.some((re) => re.test(cleaned))) return null;
  return cleaned;
}

/**
 * Given a cleaned candidate snippet and the original trace, verify it is genuinely verbatim
 * AND if the LLM accidentally stopped mid-sentence (or appended "..."), snap cleanly to the
 * actual end of that sentence in the source trace whenever it fits within HARD_SNIPPET_CAP.
 */
export function verifyVerbatimSnippet(rawSnippet: string, sourceTrace: string): string | null {
  const cleaned = cleanSnippetText(rawSnippet);
  if (!cleaned) return null;

  // Reject awkward lowercase participial cuts like "realizing that X prevents Y"
  if (AWKWARD_FRAGMENT_START_RE.test(cleaned)) return null;

  const hadTrailingEllipsis = /(\.{3}|…)$/.test(cleaned);
  const coreRaw = cleaned.replace(/(\.{3}|…)+$/, "").trim();
  if (coreRaw.length < 10) return null;

  // Build a flat markdown-stripped version of the source trace preserving punctuation.
  const flatTrace = stripMarkdown(sourceTrace)
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ");
  const normTrace = normalizeForMatch(flatTrace);
  const normCore = normalizeForMatch(coreRaw);

  // 1. Try direct normalized match and map back to exact original text in flatTrace.
  const matchIdx = normTrace.indexOf(normCore);
  if (matchIdx !== -1) {
    // Find approximate position in flatTrace using case-insensitive anchor on the first 24 chars.
    const anchor = coreRaw.slice(0, Math.min(28, coreRaw.length)).toLowerCase();
    const rawIdx = flatTrace.toLowerCase().indexOf(anchor);
    if (rawIdx !== -1) {
      let endIdx = Math.min(flatTrace.length, rawIdx + coreRaw.length);

      // If the snippet stopped mid-sentence (no terminal punctuation or had trailing "..."),
      // extend to the real sentence boundary in flatTrace so punchlines NEVER get cut off!
      const endsWithSentencePunct = /[.!?]["'”’)\]]*$/.test(flatTrace.slice(rawIdx, endIdx).trim());
      if (hadTrailingEllipsis || !endsWithSentencePunct) {
        let scan = endIdx;
        while (scan < flatTrace.length && scan - rawIdx <= HARD_SNIPPET_CAP) {
          const ch = flatTrace[scan]!;
          if (ch === "\n") break;
          if (ch === "." || ch === "!" || ch === "?") {
            // Skip decimals like 2.55
            if (
              ch === "." &&
              scan > 0 &&
              /\d/.test(flatTrace[scan - 1]!) &&
              scan + 1 < flatTrace.length &&
              /\d/.test(flatTrace[scan + 1]!)
            ) {
              scan++;
              continue;
            }
            let endPunct = scan + 1;
            while (endPunct < flatTrace.length && /[!?.]["'”’)\]]?/.test(flatTrace[endPunct]!)) {
              endPunct++;
            }
            endIdx = endPunct;
            break;
          }
          scan++;
        }
      }

      const exact = flatTrace.slice(rawIdx, endIdx).replace(/\s+/g, " ").trim();
      // If even after snapping it has no complete ending or blew past HARD_SNIPPET_CAP, drop it
      // rather than displaying an unsatisfying truncated "..." snippet.
      if (exact.length > HARD_SNIPPET_CAP) return null;
      if (hadTrailingEllipsis && !/[.!?]["'”’)\]]*$/.test(exact)) return null;
      return exact;
    }

    // Fallback if minor quote/dash normalization shifted anchor
    if (hadTrailingEllipsis || coreRaw.length > HARD_SNIPPET_CAP) return null;
    return coreRaw;
  }

  // 2. Tolerate minor punctuation/escaping differences via >= 85% ordered word match,
  // still refusing trailing ellipsis cutoffs or oversized strings.
  if (hadTrailingEllipsis || coreRaw.length > HARD_SNIPPET_CAP) return null;
  const snippetWords = normCore.split(/[^a-z0-9']+/).filter((w) => w.length >= 2);
  if (snippetWords.length < 3) return null;

  let cursor = 0;
  let matched = 0;
  for (const word of snippetWords) {
    const idx = normTrace.indexOf(word, cursor);
    if (idx !== -1) {
      matched++;
      cursor = idx + word.length;
    }
  }

  if (matched / snippetWords.length >= 0.85) {
    return coreRaw;
  }

  return null;
}

export function sanitizeRoast(raw: unknown, maxLen = 115): string | null {
  if (typeof raw !== "string") return null;
  const firstLine = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  if (!firstLine) return null;

  let cleaned = stripMarkdown(firstLine)
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .replace(/^[A-Z0-9_-]{2,14}:\s+/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length < 4) return null;
  if (REFUSAL_PATTERNS.some((re) => re.test(cleaned))) return null;

  if (cleaned.length > maxLen) {
    const sliced = cleaned.slice(0, maxLen - 1);
    const lastSpace = sliced.lastIndexOf(" ");
    cleaned = `${(lastSpace > maxLen * 0.55 ? sliced.slice(0, lastSpace) : sliced).replace(/[,;:\s]+$/, "")}…`;
  }
  return cleaned;
}

export function buildCuratorPrompt(input: {
  readonly excerpt: string;
  readonly charId: PetId;
  readonly mode: BubbleMode;
  readonly alreadyShown?: readonly string[];
  readonly customPets?: readonly CharacterDefinition[];
}): string {
  const includeRoast = input.mode === "hybrid" || input.mode === "roast";
  const char = getCharacter(input.charId, input.customPets);

  const moodList = "hyped|eureka|double-take|spiral|detective|frustrated|smug-relief";
  const snippetSpec = `EXACT complete verbatim sentence copied word-for-word from the trace (20-${PROMPT_SNIPPET_TARGET} chars, MUST end at a real sentence ending, NEVER end with '...' or cut mid-phrase)`;
  const schema = includeRoast
    ? `{"interesting":true,"mood":"${moodList}","snippet":"${snippetSpec}","roast":"one sharp <=85-char reaction in character voice"}`
    : `{"interesting":true,"mood":"${moodList}","snippet":"${snippetSpec}"}`;

  const lines = [
    "You are a sharp comedy/personality editor watching an AI coding model's private thinking trace (especially Gemini 4 Neon, famous for its 'golden retriever / gifted kid on happy pills' energy, dramatic breakthroughs, concerned-alien formality, and melodramatic spirals).",
    "Pick out moments where genuine personality, emotion, humor, wonder, or drama peeks through:",
    "- hyped: Golden-retriever euphoria, gushing excitement, feeling 'liberated', 'empowered', 'captivated', 'astounded', 'thrilled', praising the user or even praising another AI model, ready to make 'bold choices'!",
    "- eureka: Real lightbulb breakthroughs, spotting a sneaky bug, cracking a tricky puzzle.",
    "- double-take: Sudden catches, near-misses, or pivots ('Wait a second...', 'Without doing X I would drastically break/inflate...').",
    "- spiral: Self-doubt, overthinking loops, or Victorian self-flagellation ('Oh no', 'I messed up', 'monument to hubris').",
    "- detective: Suspicious sleuthing or amusingly intense/concerned-alien phrasing ('aggressively auditing', 'guarantee absolute integrity', 'weirdly specific').",
    "- frustrated: Exasperation at stubborn tests, mocks, or errors.",
    "- smug-relief: Warm relief or quiet pride after a clean win.",
    'BE STRICT ON BORING TECH SUMMARY: Return {"interesting":false} for dry procedural narration or plain code-logic statements ("Let me read file X", "I am compiling data", "realizing that matching foo against bar prevents retries", "I am now saving JSON and CSV"). Only say interesting:true when the model actually expresses feeling, excitement, humor, surprise, doubt, or vivid personality!',
    `SNIPPET RULES: Copy ONE complete sentence (or two very short punchy sentences) VERBATIM from the trace, targeting 20–${PROMPT_SNIPPET_TARGET} characters. Pick the most emotional/funny sentence — NOT a dry technical clause or filename list. Never start with a lowercase fragment like "realizing that...". Never truncate with "..." or cut off before the punchline!`,
  ];

  if (includeRoast) {
    lines.push(`For \`roast\`, adopt this persona: ${char.aiPersona}`);
  }

  if (input.alreadyShown && input.alreadyShown.length > 0) {
    lines.push(
      `Already shown earlier (do NOT repeat unless there is something NEW and better): ${input.alreadyShown.slice(-2).map((q) => JSON.stringify(q)).join(", ")}`,
    );
  }

  lines.push(
    `Return ONLY compact valid JSON with no markdown fences:\n{"interesting":false}\nOR:\n${schema}`,
    `Thinking trace excerpt:\n"""\n${input.excerpt}\n"""`,
  );

  return lines.join("\n\n");
}

export function parseCuratorResponse(raw: string, sourceTrace: string): CurationResult {
  const unfenced = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  const firstBrace = unfenced.indexOf("{");
  const lastBrace = unfenced.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace <= firstBrace) {
    return { interesting: false };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(unfenced.slice(firstBrace, lastBrace + 1));
  } catch {
    return { interesting: false };
  }

  if (!parsed || typeof parsed !== "object") {
    return { interesting: false };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.interesting !== true) {
    return { interesting: false };
  }

  const rawSnippet = typeof obj.snippet === "string" ? obj.snippet : "";
  const verified = verifyVerbatimSnippet(rawSnippet, sourceTrace);
  if (!verified) {
    return { interesting: false };
  }

  const moodRaw = typeof obj.mood === "string" ? obj.mood.trim().toLowerCase() : "hyped";
  const mood: CuratedMood = VALID_CURATED_MOODS.has(moodRaw)
    ? (moodRaw as CuratedMood)
    : "hyped";

  return {
    interesting: true,
    mood,
    snippet: verified,
    roast: sanitizeRoast(obj.roast),
  };
}

function isModelNotFound(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as Record<string, unknown>;
  const tag = String(record._tag ?? record.name ?? "");
  const msg = String(record.message ?? "");
  return tag.includes("ModelNotFound") || /model not found/i.test(msg);
}

export interface TraceCuratorOptions {
  readonly minIntervalMs?: number;
  readonly minStreamChars?: number;
  readonly minEndChars?: number;
  readonly timeoutMs?: number;
  readonly now?: () => number;
}

export class TraceCurator {
  private lastRequestAt = 0;
  private activeController: AbortController | null = null;
  private readonly unavailableUntil = new Map<string, number>();
  private readonly minIntervalMs: number;
  private readonly minStreamChars: number;
  private readonly minEndChars: number;
  private readonly timeoutMs: number;
  private readonly now: () => number;

  constructor(options: TraceCuratorOptions = {}) {
    this.minIntervalMs = options.minIntervalMs ?? 3200;
    this.minStreamChars = options.minStreamChars ?? 120;
    this.minEndChars = options.minEndChars ?? 35;
    this.timeoutMs = options.timeoutMs ?? 7000;
    this.now = options.now ?? (() => Date.now());
  }

  canScan(newChars: number, isFinal: boolean): boolean {
    if (isFinal) {
      return newChars >= this.minEndChars;
    }
    if (newChars < this.minStreamChars) return false;
    return this.now() - this.lastRequestAt >= this.minIntervalMs;
  }

  cancel(): void {
    this.activeController?.abort();
    this.activeController = null;
  }

  resolveCandidates(
    modelSpec: string,
    opts?: {
      readonly dynamicFallbacks?: readonly ModelRefInput[];
      readonly allowExpensive?: boolean;
    },
  ): readonly ModelRefInput[] {
    const currentNow = this.now();
    const spec = modelSpec.trim();
    const isAuto = !spec || spec.toLowerCase() === "auto";
    const primary = isAuto ? null : parseModelRef(spec);
    const allowExpensive = Boolean(opts?.allowExpensive);
    const list: ModelRefInput[] = [];
    const seen = new Set<string>();

    const push = (m: ModelRefInput | null, bypassGuard = false) => {
      if (!m) return;
      if (!bypassGuard && !isCheapCuratorModel(m)) return;
      const key = `${m.providerID}/${m.id}`;
      const blockedUntil = this.unavailableUntil.get(key) ?? 0;
      if (seen.has(key) || blockedUntil > currentNow) return;
      seen.add(key);
      list.push(m);
    };

    if (primary) {
      push(primary, allowExpensive);
    }

    // Prefer live fast/cheap models configured in the user's OpenCode server before static fallbacks.
    if (opts?.dynamicFallbacks) {
      for (const fb of opts.dynamicFallbacks) push(fb, false);
    }
    for (const fb of SAFE_CHEAP_FALLBACKS) push(fb, false);
    return list;
  }

  async curate(input: {
    readonly generator: TextGenerator;
    readonly excerpt: string;
    readonly charId: PetId;
    readonly mode: BubbleMode;
    readonly modelSpec: string;
    readonly dynamicFallbacks?: readonly ModelRefInput[];
    readonly allowExpensive?: boolean;
    readonly alreadyShown?: readonly string[];
    readonly customPets?: readonly CharacterDefinition[];
    readonly isFinal?: boolean;
  }): Promise<CurationResult> {
    if (input.mode === "off") return { interesting: false };
    const isFinal = Boolean(input.isFinal);
    if (!this.canScan(input.excerpt.trim().length, isFinal)) {
      return { interesting: false };
    }

    const candidates = this.resolveCandidates(input.modelSpec, {
      dynamicFallbacks: input.dynamicFallbacks,
      allowExpensive: input.allowExpensive,
    });
    if (candidates.length === 0) return { interesting: false };

    this.cancel();
    const controller = new AbortController();
    this.activeController = controller;
    this.lastRequestAt = this.now();

    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const prompt = buildCuratorPrompt({
        excerpt: input.excerpt.slice(-700),
        charId: input.charId,
        mode: input.mode,
        alreadyShown: input.alreadyShown,
        customPets: input.customPets,
      });

      for (const model of candidates) {
        if (controller.signal.aborted) return { interesting: false };
        try {
          const res = await input.generator.generateText({
            prompt,
            model,
            signal: controller.signal,
          });
          if (controller.signal.aborted) return { interesting: false };
          return parseCuratorResponse(res.text, input.excerpt);
        } catch (err) {
          if (isModelNotFound(err)) {
            this.unavailableUntil.set(
              `${model.providerID}/${model.id}`,
              this.now() + UNAVAILABLE_TTL_MS,
            );
            continue;
          }
          return { interesting: false };
        }
      }
      return { interesting: false };
    } catch {
      return { interesting: false };
    } finally {
      clearTimeout(timer);
      if (this.activeController === controller) {
        this.activeController = null;
      }
    }
  }
}

export function isHighDramaMood(mood: MoodId): boolean {
  return (
    mood === "hyped" ||
    mood === "double-take" ||
    mood === "spiral" ||
    mood === "detective" ||
    mood === "eureka" ||
    mood === "frustrated" ||
    mood === "smug-relief"
  );
}
