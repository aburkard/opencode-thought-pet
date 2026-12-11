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
}

export type CuratorModelTier = "recommended" | "other" | "expensive";

export interface RankedCuratorModel {
  readonly spec: string;
  readonly providerID: string;
  readonly id: string;
  readonly name: string;
  readonly tier: CuratorModelTier;
  readonly rank: number;
  readonly priceLabel: string;
  readonly description: string;
}

// Models clearly too heavy, slow, or expensive for background trace curation.
const EXPENSIVE_MODEL_RE =
  /(neon|carbon|argon|opus|fable|sonnet|astra|deep-research|thinking|gpt-5(?!-nano|-mini)|gpt-6(?:\.\d+)?-(?:astra|sol)|gpt-6\.\d+(?!.*(?:luna|mini|nano))|\bpro\b|\bmax\b|\bo1\b|\bo3\b|\bo4\b|\br1\b)/i;

// Lightweight / classifier-grade model patterns.
const FAST_CHEAP_NAME_RE =
  /(flash-lite|flash|luna|haiku|nano|mini|gemma|ministral|mistral-small|lite|small|free)/i;

// Known slow / deprecated / non-text-classifier traps to keep out of Recommended.
const SKIP_FROM_RECOMMENDED_RE =
  /(gemini-3\.8-flash|gemini-2\.5-flash-lite|deep-research|robotics|voxtral|embed|rerank|ocr|image|video)/i;

const NON_CLASSIFIER_RE = /(deep-research|robotics|voxtral|embed|rerank|ocr)/i;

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

function scoreRecommendedModel(
  model: CatalogModelLike,
  price: ReturnType<typeof formatModelPrice>,
): number | null {
  const id = model.id.toLowerCase();
  if (SKIP_FROM_RECOMMENDED_RE.test(id)) return null;
  if (EXPENSIVE_MODEL_RE.test(id)) return null;
  if (price.input !== null && price.output !== null) {
    if (price.input > 0.85 || price.output > 4.0) return null;
  }

  // Proven best ultra-fast JSON classifiers first.
  if (id === "gemini-3.5-flash-lite") return 10;
  if (id === "gemini-flash-lite-latest") return 12;
  if (id === "gemini-3.6-flash") return 16;
  if (/^gpt-6-luna(-fast)?$/.test(id)) return 20;
  if (/^gpt-5-(nano|mini)/.test(id)) return 22;
  if (/haiku/.test(id)) return 25;
  if (/flash-lite/.test(id)) return 28;
  if (/flash/.test(id) && !/3\.8/.test(id)) return 32;
  if (/(ministral|mistral-small|gemma)/.test(id)) return 36;
  if (price.isFree && model.providerID === "ollama") return 42;
  if (price.isFree && FAST_CHEAP_NAME_RE.test(id)) return 44;
  if (price.isFree) return 48;
  if (price.input !== null && price.output !== null && price.input <= 0.5 && price.output <= 2.5) {
    return 52;
  }
  if (FAST_CHEAP_NAME_RE.test(id)) return 56;
  return null;
}

export function classifyCatalogModel(model: CatalogModelLike): RankedCuratorModel | null {
  if (model.enabled === false) return null;
  if (model.status === "deprecated") return null;
  if (model.capabilities?.output && !model.capabilities.output.includes("text")) return null;

  const id = model.id.trim();
  const providerID = model.providerID.trim();
  if (!id || !providerID) return null;
  if (NON_CLASSIFIER_RE.test(id) || id === "gemini-2.5-flash-lite") return null;

  const spec = `${providerID}/${id}`;
  const price = formatModelPrice(model);
  const recRank = scoreRecommendedModel(model, price);

  if (recRank !== null) {
    return {
      spec,
      providerID,
      id,
      name: model.name || id,
      tier: "recommended",
      rank: recRank,
      priceLabel: price.label,
      description: `${providerID} · ${price.label} · Fast & cheap`,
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
      id,
      name: model.name || id,
      tier: "expensive",
      rank: 200,
      priceLabel: price.label,
      description: `⚠ Expensive / slow for background curation · ${providerID} · ${price.label}`,
    };
  }

  return {
    spec,
    providerID,
    id,
    name: model.name || id,
    tier: "other",
    rank: 100,
    priceLabel: price.label,
    description: `${providerID} · ${price.label}`,
  };
}

export function rankCuratorModels(
  models: readonly CatalogModelLike[],
): {
  readonly recommended: readonly RankedCuratorModel[];
  readonly other: readonly RankedCuratorModel[];
  readonly expensive: readonly RankedCuratorModel[];
  readonly all: readonly RankedCuratorModel[];
} {
  const seen = new Set<string>();
  const recommended: RankedCuratorModel[] = [];
  const other: RankedCuratorModel[] = [];
  const expensive: RankedCuratorModel[] = [];

  for (const m of models) {
    const entry = classifyCatalogModel(m);
    if (!entry || seen.has(entry.spec)) continue;
    seen.add(entry.spec);
    if (entry.tier === "recommended") recommended.push(entry);
    else if (entry.tier === "other") other.push(entry);
    else expensive.push(entry);
  }

  recommended.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  other.sort((a, b) => a.name.localeCompare(b.name));
  expensive.sort((a, b) => a.name.localeCompare(b.name));

  return {
    recommended,
    other,
    expensive,
    all: [...recommended, ...other, ...expensive],
  };
}

export function getRecommendedModelRefs(
  models: readonly CatalogModelLike[],
  limit = 4,
): readonly ModelRefInput[] {
  const { recommended } = rankCuratorModels(models);
  return recommended.slice(0, limit).map((m) => ({
    providerID: m.providerID,
    id: m.id,
  }));
}
