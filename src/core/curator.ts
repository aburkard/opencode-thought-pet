import { getCharacter, type CharacterDefinition } from "./characters.js";
import type { BubbleMode, MoodId, PetId, TraceFrequency } from "./types.js";

export interface ModelRefInput {
  readonly providerID: string;
  readonly id: string;
  readonly variant?: string;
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
export const PROMPT_SNIPPET_TARGET = 165;
export const HARD_SNIPPET_CAP = 285;

export interface CuratorCadence {
  readonly minIntervalMs: number;
  readonly minStreamChars: number;
  readonly minEndChars: number;
  readonly pendingUnreadChars: number;
}

export const CURATOR_CADENCE: Readonly<Record<TraceFrequency, CuratorCadence>> = {
  selective: {
    minIntervalMs: 4200,
    minStreamChars: 160,
    minEndChars: 55,
    pendingUnreadChars: 180,
  },
  balanced: {
    minIntervalMs: 2800,
    minStreamChars: 110,
    minEndChars: 35,
    pendingUnreadChars: 120,
  },
  lively: {
    minIntervalMs: 1600,
    minStreamChars: 75,
    minEndChars: 24,
    pendingUnreadChars: 70,
  },
};

export const SAFE_CHEAP_FALLBACKS: readonly ModelRefInput[] = [
  { providerID: "google", id: "gemini-3.5-flash-lite", variant: "minimal" },
  { providerID: "google", id: "gemini-flash-lite-latest", variant: "minimal" },
];

// Hard denylist of expensive / flagship / reasoning model identifiers.
const EXPENSIVE_MODEL_RE =
  /(neon|hydrogen|carbon|argon|opus|sonnet|pro\b|deep-research|thinking|gpt-5(?!.*(?:luna|mini|nano))|gpt-6(?:\.\d+)?-(?:astra|sol|terra)|gpt-6\.\d+(?!.*(?:luna|mini|nano))|astra|sol\b|terra|fable|\bo1\b|\bo3\b|\bo4\b|\br1\b|\bmax\b)/i;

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
  readonly frequency?: TraceFrequency;
  readonly alreadyShown?: readonly string[];
  readonly customPets?: readonly CharacterDefinition[];
}): string {
  const includeRoast = input.mode === "hybrid" || input.mode === "roast";
  const frequency: TraceFrequency = input.frequency ?? "balanced";
  const char = getCharacter(input.charId, input.customPets);

  const moodList =
    frequency === "lively"
      ? "hyped|eureka|double-take|spiral|detective|frustrated|smug-relief|thinking"
      : "hyped|eureka|double-take|spiral|detective|frustrated|smug-relief";
  const snippetSpec = `EXACT complete verbatim sentence copied word-for-word from the trace (20-${PROMPT_SNIPPET_TARGET} chars, MUST end at a real sentence ending, NEVER end with '...' or cut mid-phrase)`;
  const schema = includeRoast
    ? `{"interesting":true,"mood":"${moodList}","snippet":"${snippetSpec}","roast":"one sharp <=85-char reaction in character voice"}`
    : `{"interesting":true,"mood":"${moodList}","snippet":"${snippetSpec}"}`;

  const sensitivityRule =
    frequency === "selective"
      ? 'HIGH BAR (SELECTIVE MODE): Return {"interesting":false} for ordinary debugging narration, routine plans, or mild observations. ONLY return interesting:true for genuine bursts of excitement, funny or vivid personality, dramatic breakthroughs, or real spirals!'
      : frequency === "lively"
        ? 'LIVELY PLAY-BY-PLAY MODE: Be generous and surface the best line from MOST thinking blocks! Return interesting:true whenever the model has an insight, notices a detail, forms a plan, weighs options, pivots, explains why it is acting, investigates a clue, or shows any personality, curiosity, caution, or satisfaction — even during routine coding/debugging. Use mood "thinking" or "detective" if it is an interesting analytical thought without big drama. Only return {"interesting":false} if the excerpt is totally trivial empty filler (like just "Checking file." with nothing else).'
        : 'SKIP PURELY DRY PROCEDURAL NARRATION: Return {"interesting":false} ONLY when the entire excerpt is bland, robotic status reporting with zero feeling, realization, or personality (e.g., "I am checking git status", "I am running pytest on the deployment tests", "I am verifying src/index.ts", "I am wrapping up with a quick quality pass"). If there IS a human spark, excitement, admiration, surprise, realization, or humor, return interesting:true!';

  const lines = [
    "You are a sharp, fun personality editor watching an AI coding model's private thinking trace (especially Gemini 4 Neon, famous for its 'golden retriever / gifted kid on happy pills' energy, celebrating wins, admiring clean code, sudden realizations, concerned-alien formality, and melodramatic spirals).",
    "Pick out moments where genuine personality, emotion, enthusiasm, surprise, relief, humor, self-doubt, or a satisfying insight/breakthrough peeks through:",
    "- hyped: Golden-retriever enthusiasm, celebrating a merge/win, admiring clean architecture, feeling thrilled/excited/liberated/empowered/captivated/astounded, praising the user or another model, feeling like it 'struck gold', or ready to make 'bold choices'.",
    "- eureka: Real breakthroughs, 'Aha!', spotting the root cause of a bug ('Spotting that changed everything', 'Finally spotted why...'), stumbling upon something fascinating, or cracking a tricky puzzle.",
    "- double-take: Sudden catches, realizations, near-misses, or pivots ('Wait a second...', 'I just realized my mock used...', 'Without doing X I would break...').",
    "- spiral: Self-doubt, overthinking loops, catching a blunder, or Victorian self-flagellation ('Oh no', 'I messed up', 'monument to hubris').",
    "- detective: Suspicious sleuthing, close investigation, or amusingly intense/formal phrasing ('aggressively auditing', 'guarantee absolute integrity', 'weirdly specific', 'keeping safety protocols top of mind').",
    "- frustrated: Exasperation at stubborn tests, flaky tools, or repeated errors.",
    "- smug-relief: Warm relief, quiet pride, or satisfaction after a clean win or fix.",
    ...(frequency === "lively"
      ? ["- thinking: Thoughtful planning, weighing tradeoffs, or a crisp play-by-play realization about what to do next."]
      : []),
    sensitivityRule,
    `SNIPPET RULES: Copy ONE complete sentence (or two short punchy sentences) VERBATIM from the trace, targeting 20–${PROMPT_SNIPPET_TARGET} characters (up to ${HARD_SNIPPET_CAP} chars if one vivid sentence is slightly longer). Pick the most emotional, funny, or insightful sentence — NOT a dry filename list or lowercase fragment like "realizing that...". Never truncate with "..." or cut off mid-sentence!`,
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

function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as Record<string, unknown>;
  const name = String(record.name ?? "");
  const tag = String(record._tag ?? "");
  return name === "AbortError" || tag === "AbortError";
}

function isModelNotFound(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as Record<string, unknown>;
  const tag = String(record._tag ?? record.name ?? "");
  const msg = String(record.message ?? "");
  return (
    tag.includes("ModelNotFound") ||
    tag.includes("ProviderNotFound") ||
    /model not found|provider not found/i.test(msg)
  );
}

function isFallthroughModelError(err: unknown): boolean {
  if (isAbortError(err)) return false;
  if (isModelNotFound(err)) return true;
  if (!err || typeof err !== "object") return false;
  const record = err as Record<string, unknown>;
  const tag = String(record._tag ?? record.name ?? "");
  const msg = String(record.message ?? "");
  return (
    tag.includes("ProviderRequestError") ||
    tag.includes("UnsupportedModel") ||
    tag.includes("Unauthorized") ||
    /api key|expired|unauthorized|unsupported|502|503/i.test(msg)
  );
}

function sleepAbortable(ms: number, signal: AbortSignal): Promise<boolean> {
  if (ms <= 0) return Promise.resolve(!signal.aborted);
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Keep both the opening punchline (where Gemini 4 Neon often expresses excitement/realizations)
 * and the latest tail when a reasoning block is very long.
 */
export function prepareExcerptWindow(excerpt: string, maxChars = 1400): string {
  const trimmed = excerpt.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const headLen = Math.floor(maxChars * 0.46);
  const tailLen = maxChars - headLen - 5;
  return `${trimmed.slice(0, headLen).trimEnd()}\n...\n${trimmed.slice(-tailLen).trimStart()}`;
}

export interface TraceCuratorOptions {
  readonly minIntervalMs?: number;
  readonly minStreamChars?: number;
  readonly minEndChars?: number;
  readonly timeoutMs?: number;
  readonly timeoutCooldownMs?: number;
  readonly coldBootRetryDelaysMs?: readonly number[];
  readonly now?: () => number;
}

export class TraceCurator {
  private lastRequestAt = 0;
  private timeoutBackoffUntil = 0;
  private activeController: AbortController | null = null;
  private readonly unavailableUntil = new Map<string, number>();
  private readonly minIntervalMs?: number;
  private readonly minStreamChars?: number;
  private readonly minEndChars?: number;
  private readonly timeoutMs: number;
  private readonly timeoutCooldownMs: number;
  private readonly coldBootRetryDelaysMs: readonly number[];
  private readonly now: () => number;

  constructor(options: TraceCuratorOptions = {}) {
    this.minIntervalMs = options.minIntervalMs;
    this.minStreamChars = options.minStreamChars;
    this.minEndChars = options.minEndChars;
    this.timeoutMs = options.timeoutMs ?? 7000;
    this.timeoutCooldownMs = options.timeoutCooldownMs ?? 15_000;
    this.coldBootRetryDelaysMs = options.coldBootRetryDelaysMs ?? [350, 750];
    this.now = options.now ?? (() => Date.now());
  }

  get isBusy(): boolean {
    return this.activeController !== null;
  }

  canScan(newChars: number, isFinal: boolean, frequency: TraceFrequency = "balanced"): boolean {
    if (this.now() < this.timeoutBackoffUntil) return false;
    const cadence = CURATOR_CADENCE[frequency] ?? CURATOR_CADENCE.balanced;
    const minEnd = this.minEndChars ?? cadence.minEndChars;
    const minStream = this.minStreamChars ?? cadence.minStreamChars;
    const minInterval = this.minIntervalMs ?? cadence.minIntervalMs;
    if (isFinal) {
      return newChars >= minEnd;
    }
    if (newChars < minStream) return false;
    return this.now() - this.lastRequestAt >= minInterval;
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
      readonly variantLookup?: (providerID: string, id: string) => string | undefined;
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
      const variant = m.variant ?? opts?.variantLookup?.(m.providerID, m.id);
      list.push(variant ? { providerID: m.providerID, id: m.id, variant } : { providerID: m.providerID, id: m.id });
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
    readonly frequency?: TraceFrequency;
    readonly modelSpec: string;
    readonly dynamicFallbacks?: readonly ModelRefInput[];
    readonly allowExpensive?: boolean;
    readonly variantLookup?: (providerID: string, id: string) => string | undefined;
    readonly alreadyShown?: readonly string[];
    readonly customPets?: readonly CharacterDefinition[];
    readonly isFinal?: boolean;
  }): Promise<CurationResult> {
    if (input.mode === "off") return { interesting: false };
    const isFinal = Boolean(input.isFinal);
    const frequency: TraceFrequency = input.frequency ?? "balanced";
    if (!this.canScan(input.excerpt.trim().length, isFinal, frequency)) {
      return { interesting: false };
    }
    // Never abort a still-running curator call from a racing delta/final event;
    // the tracker queues a trailing final pass if needed once this call finishes.
    if (this.activeController) {
      return { interesting: false };
    }

    const candidates = this.resolveCandidates(input.modelSpec, {
      dynamicFallbacks: input.dynamicFallbacks,
      allowExpensive: input.allowExpensive,
      variantLookup: input.variantLookup,
    });
    if (candidates.length === 0) return { interesting: false };

    const controller = new AbortController();
    this.activeController = controller;
    this.lastRequestAt = this.now();

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      this.timeoutBackoffUntil = this.now() + this.timeoutCooldownMs;
      controller.abort();
    }, this.timeoutMs);
    try {
      const promptExcerpt = prepareExcerptWindow(input.excerpt);
      const prompt = buildCuratorPrompt({
        excerpt: promptExcerpt,
        charId: input.charId,
        mode: input.mode,
        frequency,
        alreadyShown: input.alreadyShown,
        customPets: input.customPets,
      });

      const failedKeys: string[] = [];
      let notFoundCount = 0;

      for (const model of candidates) {
        if (controller.signal.aborted) return { interesting: false };
        const key = `${model.providerID}/${model.id}`;
        try {
          const res = await input.generator.generateText({
            prompt,
            model,
            signal: controller.signal,
          });
          if (controller.signal.aborted) return { interesting: false };
          this.timeoutBackoffUntil = 0;
          return parseCuratorResponse(res.text, input.excerpt);
        } catch (err) {
          if (timedOut || controller.signal.aborted || isAbortError(err)) {
            return { interesting: false };
          }
          if (isFallthroughModelError(err)) {
            if (isModelNotFound(err)) notFoundCount++;
            failedKeys.push(key);
            this.unavailableUntil.set(key, this.now() + UNAVAILABLE_TTL_MS);
            continue;
          }
          return { interesting: false };
        }
      }

      // OpenCode evicts idle location services every ~15 minutes; the first generate.text call
      // after eviction can boot the location and hit a ~150-600ms window where every model
      // returns 404 before providers finish initializing. Don't poison the cache — pause briefly
      // and retry candidate #1 once or twice until providers finish loading!
      if (notFoundCount > 0 && notFoundCount === candidates.length) {
        for (const key of failedKeys) {
          this.unavailableUntil.delete(key);
        }
        const primaryCandidate = candidates[0];
        if (primaryCandidate) {
          for (const delayMs of this.coldBootRetryDelaysMs) {
            const okToRetry = await sleepAbortable(delayMs, controller.signal);
            if (!okToRetry || controller.signal.aborted) break;
            try {
              const res = await input.generator.generateText({
                prompt,
                model: primaryCandidate,
                signal: controller.signal,
              });
              if (!controller.signal.aborted) {
                return parseCuratorResponse(res.text, input.excerpt);
              }
            } catch (err) {
              if (controller.signal.aborted || isAbortError(err)) break;
              if (!isModelNotFound(err)) break;
            }
          }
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
