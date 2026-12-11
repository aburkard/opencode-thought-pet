import type { ModelRefInput } from "./curator.js";

export interface CatalogModelLike {
  readonly id: string;
  readonly providerID: string;
  readonly name: string;
  readonly status?: string;
  readonly enabled?: boolean;
  readonly cost?: ReadonlyArray<{
    readonly input?: number;
    readonly output?: number;
  }>;
  readonly capabilities?: {
    readonly output?: ReadonlyArray<string>;
  };
  readonly variants?: ReadonlyArray<{
    readonly id: string;
  }>;
}

export type CuratorModelTier = "recommended" | "other" | "expensive";

export interface RankedCuratorModel {
  readonly spec: string;
  readonly providerID: string;
  readonly providerName: string;
  readonly id: string;
  readonly name: string;
  readonly tier: CuratorModelTier;
  readonly rank: number;
  readonly priceLabel: string;
  readonly fastVariant?: string;
  readonly description: string;
}

export interface ProviderModelGroup {
  readonly providerID: string;
  readonly providerName: string;
  readonly models: readonly RankedCuratorModel[];
}

export interface RankedCuratorCatalog {
  readonly recommended: readonly RankedCuratorModel[];
  readonly byProvider: readonly ProviderModelGroup[];
  readonly other: readonly RankedCuratorModel[];
  readonly expensive: readonly RankedCuratorModel[];
  readonly all: readonly RankedCuratorModel[];
}

const PROVIDER_DISPLAY_NAMES: Readonly<Record<string, string>> = {
  google: "Google",
  "google-vertex": "Google Vertex",
  openai: "OpenAI",
  anthropic: "Anthropic",
  "claude-agent": "Claude Agent",
  azure: "Azure",
  mistral: "Mistral",
  ollama: "Ollama (Local)",
  opencode: "OpenCode",
  "opencode-go": "OpenCode Go",
  groq: "Groq",
  fireworks: "Fireworks",
  openrouter: "OpenRouter",
  deepseek: "DeepSeek",
  xai: "xAI",
};

const PROVIDER_SORT_ORDER: readonly string[] = [
  "google",
  "google-vertex",
  "openai",
  "anthropic",
  "claude-agent",
  "azure",
  "mistral",
  "ollama",
  "groq",
  "fireworks",
  "deepseek",
  "xai",
  "openrouter",
  "opencode",
  "opencode-go",
];

// Models clearly too heavy, slow, or expensive for background trace curation.
const EXPENSIVE_MODEL_RE =
  /(neon|hydrogen|carbon|argon|opus|fable|sonnet|astra|deep-research|thinking|gpt-5(?!.*(?:luna|mini|nano))|gpt-6(?:\.\d+)?-(?:astra|sol|terra)|gpt-6\.\d+(?!.*(?:luna|mini|nano))|\bpro\b|\bmax\b|\bo1\b|\bo3\b|\bo4\b|\br1\b)/i;

// Non-classifier / utility endpoints to exclude completely.
const NON_CLASSIFIER_RE = /(deep-research|robotics|voxtral|embed|rerank|ocr|image|video|tts|whisper)/i;

// Dated snapshot suffixes (e.g. -2512, -20251001, -04-2026) — keep out of curated Recommended
// when a clean latest/canonical alias exists.
const DATED_SNAPSHOT_RE = /(?:-20\d{6}|-\d{4}|-\d{2}-20\d{2}|-preview)$/i;

// Preferred lowest reasoning variants for fast, cheap background JSON classification.
const FAST_VARIANT_ORDER = ["none", "minimal", "low"] as const;

export function formatProviderName(
  providerID: string,
  providerNames?: ReadonlyMap<string, string>,
): string {
  const fromMap = providerNames?.get(providerID);
  if (fromMap && fromMap.trim()) return fromMap.trim();
  const known = PROVIDER_DISPLAY_NAMES[providerID.toLowerCase()];
  if (known) return known;
  return providerID
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function providerOrderScore(providerID: string): number {
  const idx = PROVIDER_SORT_ORDER.indexOf(providerID.toLowerCase());
  return idx === -1 ? 999 : idx;
}

export function pickFastestVariant(model: CatalogModelLike): string | undefined {
  const variants = model.variants;
  if (!variants || variants.length === 0) return undefined;
  const ids = new Set(variants.map((v) => v.id.toLowerCase()));
  for (const preferred of FAST_VARIANT_ORDER) {
    if (ids.has(preferred)) return preferred;
  }
  return undefined;
}

function formatUsd(val: number): string {
  if (val === 0) return "$0";
  if (val < 0.01) return `$${val.toFixed(3)}`;
  if (val < 1) return `$${val.toFixed(2)}`;
  return Number.isInteger(val) ? `$${val}` : `$${val.toFixed(2)}`;
}

export function formatModelPrice(model: CatalogModelLike): {
  readonly label: string;
  readonly input: number | null;
  readonly output: number | null;
  readonly isFree: boolean;
} {
  if (model.providerID === "ollama") {
    return { label: "Local (Free)", input: 0, output: 0, isFree: true };
  }
  const tier0 = model.cost?.[0];
  if (tier0 && typeof tier0.input === "number" && typeof tier0.output === "number") {
    if (tier0.input === 0 && tier0.output === 0) {
      return { label: "Free", input: 0, output: 0, isFree: true };
    }
    return {
      label: `${formatUsd(tier0.input)} / ${formatUsd(tier0.output)} per 1M`,
      input: tier0.input,
      output: tier0.output,
      isFree: false,
    };
  }
  return { label: "Subscription / plan", input: null, output: null, isFree: false };
}

interface CuratedScore {
  readonly rank: number;
  readonly note: string;
  readonly isFreeFallbackOnly?: boolean;
}

/**
 * Tight curation for the top Recommended section: only proven fast, cheap models that
 * respond quickly enough to pop up bubbles while the main model is still thinking.
 */
function scoreCuratedRecommended(
  model: CatalogModelLike,
  price: ReturnType<typeof formatModelPrice>,
): CuratedScore | null {
  const id = model.id.toLowerCase();
  const provider = model.providerID.toLowerCase();
  if (EXPENSIVE_MODEL_RE.test(id)) return null;
  if (price.input !== null && price.output !== null) {
    if (price.input > 0.85 || price.output > 4.0) return null;
  }

  // Gemini 3.8 Flash always thinks (minimum variant is `low`, ~4–5s per scan),
  // so keep it in the Google group below rather than Recommended.
  if (id === "gemini-3.8-flash" || id === "gemini-flash-latest") return null;

  // Don't recommend opencode-go wrappers ahead of direct providers (often subscription/key-gated).
  if (provider === "opencode-go") return null;

  // Proven Google fast/cheap picks
  if (id === "gemini-3.5-flash-lite") {
    return { rank: 10, note: "Ultra-fast (~0.7s) · Best default" };
  }
  if (id === "gemini-flash-lite-latest") {
    return { rank: 12, note: "Ultra-fast (~0.7s)" };
  }
  if (id === "gemini-3.6-flash") {
    return { rank: 16, note: "Fast (~1.4s) · Great taste" };
  }

  // Proven OpenAI / Azure lightweight picks
  if (id === "gpt-6-luna-fast") {
    return { rank: 20, note: "Fast (~1.3s) · Lightweight" };
  }
  if (id === "gpt-6-luna") {
    return { rank: 22, note: "Fast (~1.6s) · Lightweight" };
  }
  if (/^gpt-5-nano/.test(id) && !DATED_SNAPSHOT_RE.test(id)) {
    return { rank: 24, note: "Fast & ultra-cheap" };
  }
  if (/^gpt-5-mini/.test(id) && !DATED_SNAPSHOT_RE.test(id)) {
    return { rank: 26, note: "Fast & cheap" };
  }
  if (/^gpt-4\.(1|o)-mini$/.test(id)) {
    return { rank: 28, note: "Fast & cheap" };
  }

  // Proven Anthropic / Claude lightweight pick (prefer canonical Haiku over dated 4.5 snapshot)
  if (id === "haiku" || /^claude-haiku-5/.test(id)) {
    return { rank: 30, note: "Fast (~1.5s) · Lightweight" };
  }
  if (/haiku/.test(id) && !DATED_SNAPSHOT_RE.test(id)) {
    return { rank: 32, note: "Fast & lightweight" };
  }

  // Proven Mistral ultra-fast pick (latest alias only, skip dated snapshots)
  if (id === "ministral-8b-latest") {
    return { rank: 36, note: "Ultra-fast (~0.6s)" };
  }
  if (id === "ministral-3b-latest" || id === "mistral-small-latest") {
    return { rank: 38, note: "Fast & cheap" };
  }

  // Local Ollama (free & private)
  if (provider === "ollama") {
    return { rank: 44, note: "Local & free" };
  }

  // Free OpenCode models: only show in Recommended if the user has NO paid fast providers configured
  if (provider === "opencode" && price.isFree) {
    return { rank: 60, note: "Free tier", isFreeFallbackOnly: true };
  }

  // Other third-party fast/cheap providers (Groq, Fireworks, OpenRouter, etc.)
  if (
    !DATED_SNAPSHOT_RE.test(id) &&
    price.input !== null &&
    price.output !== null &&
    price.input <= 0.35 &&
    price.output <= 1.5 &&
    /(flash-lite|flash|haiku|nano|mini|luna|ministral|small|lite)/i.test(id)
  ) {
    return { rank: 50, note: "Fast & cheap" };
  }

  return null;
}

function modelDetailNote(model: CatalogModelLike): string | null {
  const id = model.id.toLowerCase();
  if (id === "gemini-3.8-flash" || id === "gemini-flash-latest") {
    return "Slower (~4–5s, always thinks)";
  }
  return null;
}

export function classifyCatalogModel(
  model: CatalogModelLike,
  providerNames?: ReadonlyMap<string, string>,
): RankedCuratorModel | null {
  if (model.enabled === false) return null;
  if (model.status === "deprecated") return null;
  if (model.capabilities?.output && !model.capabilities.output.includes("text")) return null;

  const id = model.id.trim();
  const providerID = model.providerID.trim();
  if (!id || !providerID) return null;
  if (NON_CLASSIFIER_RE.test(id) || id === "gemini-2.5-flash-lite") return null;

  const spec = `${providerID}/${id}`;
  const providerName = formatProviderName(providerID, providerNames);
  const price = formatModelPrice(model);
  const fastVariant = pickFastestVariant(model);
  const curated = scoreCuratedRecommended(model, price);

  if (curated) {
    return {
      spec,
      providerID,
      providerName,
      id,
      name: model.name || id,
      tier: "recommended",
      rank: curated.rank,
      priceLabel: price.label,
      fastVariant,
      description: `${providerName} · ${price.label} · ${curated.note}`,
    };
  }

  const isExpensive =
    EXPENSIVE_MODEL_RE.test(id) ||
    (price.input !== null && price.input > 1.5) ||
    (price.output !== null && price.output > 8.0);

  if (isExpensive) {
    return {
      spec,
      providerID,
      providerName,
      id,
      name: model.name || id,
      tier: "expensive",
      rank: 200,
      priceLabel: price.label,
      fastVariant,
      description: `⚠ Expensive / flagship — not recommended for background curation · ${price.label}`,
    };
  }

  const extraNote = modelDetailNote(model);
  return {
    spec,
    providerID,
    providerName,
    id,
    name: model.name || id,
    tier: "other",
    rank: 100,
    priceLabel: price.label,
    fastVariant,
    description: extraNote ? `${price.label} · ${extraNote}` : price.label,
  };
}

export function rankCuratorModels(
  models: readonly CatalogModelLike[],
  providerNames?: ReadonlyMap<string, string>,
): RankedCuratorCatalog {
  const seen = new Set<string>();
  const rawRecommended: Array<{ entry: RankedCuratorModel; freeFallbackOnly: boolean }> = [];
  const remaining: RankedCuratorModel[] = [];

  for (const m of models) {
    const entry = classifyCatalogModel(m, providerNames);
    if (!entry || seen.has(entry.spec)) continue;
    seen.add(entry.spec);
    if (entry.tier === "recommended") {
      const price = formatModelPrice(m);
      const curated = scoreCuratedRecommended(m, price);
      rawRecommended.push({
        entry,
        freeFallbackOnly: Boolean(curated?.isFreeFallbackOnly),
      });
    } else {
      remaining.push(entry);
    }
  }

  rawRecommended.sort(
    (a, b) => a.entry.rank - b.entry.rank || a.entry.name.localeCompare(b.entry.name),
  );

  // Only include free-tier fallback models in Recommended if no paid/local fast provider exists.
  const hasPrimaryFast = rawRecommended.some((r) => !r.freeFallbackOnly);
  const recommended: RankedCuratorModel[] = [];
  const perProviderCount = new Map<string, number>();

  for (const item of rawRecommended) {
    const p = item.entry.providerID.toLowerCase();
    // Google gets up to 2 curated picks (e.g., 3.5 Flash Lite + 3.6 Flash, never both 3.5 & flash-lite-latest).
    const maxForProvider = p === "google" || p === "google-vertex" ? 2 : 1;
    const currentCount = perProviderCount.get(p) ?? 0;

    // Avoid showing both gemini-3.5-flash-lite and gemini-flash-lite-latest in Recommended.
    const isDupFlashLite =
      item.entry.id.toLowerCase() === "gemini-flash-lite-latest" &&
      recommended.some((r) => r.providerID === item.entry.providerID && r.id.toLowerCase() === "gemini-3.5-flash-lite");

    if (
      (item.freeFallbackOnly && hasPrimaryFast) ||
      currentCount >= maxForProvider ||
      isDupFlashLite
    ) {
      // Demote overflow fast models into their provider section below (keeping tier "other").
      remaining.push({
        ...item.entry,
        tier: "other",
        rank: 90,
        description: `${item.entry.priceLabel} · Fast & cheap`,
      });
      continue;
    }

    perProviderCount.set(p, currentCount + 1);
    recommended.push(item.entry);
  }

  // Group all remaining models by provider, with non-expensive models first and expensive flagged last.
  const providerMap = new Map<string, { providerName: string; models: RankedCuratorModel[] }>();
  for (const entry of remaining) {
    let bucket = providerMap.get(entry.providerID);
    if (!bucket) {
      bucket = { providerName: entry.providerName, models: [] };
      providerMap.set(entry.providerID, bucket);
    }
    bucket.models.push(entry);
  }

  const byProvider: ProviderModelGroup[] = [...providerMap.entries()]
    .sort(([aId, a], [bId, b]) => {
      const diff = providerOrderScore(aId) - providerOrderScore(bId);
      if (diff !== 0) return diff;
      return a.providerName.localeCompare(b.providerName);
    })
    .map(([providerID, bucket]) => {
      bucket.models.sort((a, b) => {
        const tierScore = (t: CuratorModelTier) => (t === "expensive" ? 2 : 1);
        const diff = tierScore(a.tier) - tierScore(b.tier);
        if (diff !== 0) return diff;
        return a.rank - b.rank || a.name.localeCompare(b.name);
      });
      return {
        providerID,
        providerName: bucket.providerName,
        models: bucket.models,
      };
    });

  const other = remaining.filter((m) => m.tier === "other").sort((a, b) => a.name.localeCompare(b.name));
  const expensive = remaining
    .filter((m) => m.tier === "expensive")
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    recommended,
    byProvider,
    other,
    expensive,
    all: [...recommended, ...byProvider.flatMap((g) => g.models)],
  };
}

export function getRecommendedModelRefs(
  models: readonly CatalogModelLike[],
  limit = 5,
): readonly ModelRefInput[] {
  const { recommended } = rankCuratorModels(models);
  return recommended.slice(0, limit).map((m) =>
    m.fastVariant
      ? { providerID: m.providerID, id: m.id, variant: m.fastVariant }
      : { providerID: m.providerID, id: m.id },
  );
}
