import { pickCharacterQuip, type CharacterDefinition } from "./characters.js";
import type { CuratedMood } from "./curator.js";
import type { EmotionState, MoodId, PetId } from "./types.js";

export interface DetectionHit {
  readonly mood: Exclude<MoodId, "idle" | "thinking" | "waiting" | "working">;
  readonly intensity: number;
  readonly reason: string;
  readonly matchIndex: number;
  readonly isReversal: boolean;
}

interface PatternRule {
  readonly mood: DetectionHit["mood"];
  readonly regex: RegExp;
  readonly weight: number;
  readonly reason: string;
  readonly isReversal?: boolean;
}

// Local instant expression detector (drives immediate face reactions while the cheap LLM curator evaluates).
// Uses `(?!\w)` instead of trailing `\b` so punctuation-ending phrases like `aha!!`, `wait—`, `oh no!` match reliably.
const RULES: readonly PatternRule[] = [
  {
    mood: "spiral",
    regex: /\b(i am a (fool|fraud|idiot|disgrace|monument)|i have failed|disgrace to|what a mess|total disaster|going in circles|i'm spiraling|spiraling)(?!\w)/i,
    weight: 1.0,
    reason: "existential-meltdown",
  },
  {
    mood: "spiral",
    regex: /\b(am i (completely )?(overcomplicating|overthinking)|i (completely )?(messed up|missed that|misread|broke it)|oh no[!.,?]?|wait,?\s*no,?\s*wait|stop and breathe|let me step back|backtrack(ing)?)(?!\w)/i,
    weight: 0.92,
    reason: "overthinking-spiral",
    isReversal: true,
  },
  {
    mood: "hyped",
    regex: /\b(i(?:'m| am) (incredibly |absolutely |so )?(excited|thrilled|astounded|delighted|pumped|stoked)|incredibly (liberating|motivating)|i feel empowered|completely captivated|bold choices!)(?!\w)/i,
    weight: 0.95,
    reason: "golden-retriever-hype",
  },
  {
    mood: "eureka",
    regex: /\b(aha!+|bingo!+|eureka!+|jackpot!+|mystery solved|that explains (everything|the entire|why)|oh!!|yes!!|of course!+|that's it!+|so clean!+|disgustingly clean|brilliant!+)(?!\w)/i,
    weight: 0.96,
    reason: "breakthrough",
  },
  {
    mood: "eureka",
    regex: /\b(oh,\s*(of course|that's|wait[—–-]\s*that's it)|much simpler!|nailed it!|perfect!|aha(?=\s|[.,]))(?!\w)/i,
    weight: 0.84,
    reason: "clarity-hit",
  },
  {
    mood: "frustrated",
    regex: /\b(ugh+[!.,]?|seriously\?!+|come on[!.]|still failing|still broken|failed again|broken again|not again!|why is this still|refuses to|so annoying|sigh)(?!\w)/i,
    weight: 0.9,
    reason: "exasperation",
  },
  {
    mood: "double-take",
    regex: /\b(wait a (second|minute|sec)|hold on[!.,—–-]?|hold everything|hang on[!.,]?|wait[—–-]|oh wait[!.,—–-]?|actually,?\s+no|scratch that|never mind|whoa[!.,]?|nope!)(?!\w)/i,
    weight: 0.85,
    reason: "mid-thought-pivot",
    isReversal: true,
  },
  {
    mood: "detective",
    regex: /\b(hmm+[.,…!?]?|that's (weird|strange|odd|suspicious|fishy)|weirdly specific|why on earth|why would|something('s| is) off|let me double[- ]check|wait,?\s+why (does|is|did))(?!\w)/i,
    weight: 0.76,
    reason: "forensic-suspicion",
    isReversal: true,
  },
  {
    mood: "smug-relief",
    regex: /\b(phew[!.,]?|finally!|all green|tests? pass(ed|ing)?|zero regressions|clean and minimal|we're good|that did the trick|looks solid|nice and clean|pretty elegant)(?!\w)/i,
    weight: 0.8,
    reason: "relief-wrapup",
  },
];

const HEDGE_REGEX = /\b(maybe|might|could be|not sure|unless|or should i|wait|actually|however)\b/i;

const MOOD_DWELL_MS: Readonly<Record<MoodId, number>> = {
  idle: 0,
  thinking: 400,
  working: 600,
  waiting: 0,
  detective: 2800,
  "double-take": 3000,
  "smug-relief": 4200,
  frustrated: 3400,
  hyped: 4200,
  eureka: 4200,
  spiral: 4400,
};

const MOOD_PRIORITY: Readonly<Record<MoodId, number>> = {
  idle: 0,
  working: 1,
  thinking: 2,
  detective: 3,
  "smug-relief": 4,
  "double-take": 5,
  frustrated: 6,
  spiral: 7,
  hyped: 8,
  eureka: 8,
  waiting: 9,
};

const REVERSAL_WINDOW_MS = 15_000;
const REVERSAL_SPIRAL_THRESHOLD = 3;
const RABBIT_HOLE_MS = 22_000;
const MAX_TRACE_CHARS = 1800;
const MAX_FULL_BUFFER_CHARS = 8000;
const CURATED_HIGHLIGHT_HOLD_MS = 14_000;

export function createInitialEmotionState(now = Date.now()): EmotionState {
  return {
    mood: "idle",
    intensity: 0,
    verbatimQuote: null,
    curatedByAi: false,
    highlightAt: 0,
    aiQuip: null,
    curatedQuip: null,
    triggerReason: null,
    modelLabel: null,
    providerID: null,
    updatedAt: now,
    dwellUntil: 0,
    reasoningStartedAt: null,
    reversalTimestamps: [],
    recentTrace: "",
    fullReasoningBuffer: "",
    activeTools: 0,
    running: false,
    sawReasoningThisTurn: false,
    moodEpoch: 0,
  };
}

export function cleanQuoteSnippet(raw: string, maxLen = 180): string {
  const cleaned = raw
    .replace(/^\s*(?:[>#\-•]+|\*(?=\s)|\d+[.)])\s*/, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";
  if (cleaned.length <= maxLen) return cleaned;

  const sliced = cleaned.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const boundary = lastSpace > maxLen * 0.55 ? sliced.slice(0, lastSpace) : sliced;
  return `${boundary.replace(/[,;:\-—–\s]+$/, "")}…`;
}

function findSentenceStart(text: string, from: number): number {
  for (let i = from; i > 0; i--) {
    const ch = text[i - 1]!;
    const curr = text[i]!;
    if (ch === "\n") return i;
    if ((ch === "." || ch === "!" || ch === "?") && /\s/.test(curr)) {
      if (!(ch === "." && text[i - 2] === ".")) return i;
    }
  }
  return 0;
}

function findSentenceEnd(text: string, from: number): number {
  for (let i = from; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === "\n") return i;
    if (ch === "." || ch === "!" || ch === "?") {
      let j = i;
      while (j + 1 < text.length && (text[j + 1] === "!" || text[j + 1] === "?" || text[j + 1] === ".")) {
        j++;
      }
      if (j + 1 >= text.length || /\s/.test(text[j + 1]!)) return j + 1;
    }
  }
  return text.length;
}

export function extractVerbatimQuote(text: string, matchIndex: number): string | null {
  if (!text.trim()) return null;

  const clamped = Math.max(0, Math.min(text.length - 1, matchIndex));
  let start = findSentenceStart(text, clamped);
  let end = findSentenceEnd(text, clamped);

  if (end - start < 20 && end < text.length && text[end] !== "\n") {
    let nextStart = end;
    while (nextStart < text.length && text[nextStart] === " ") nextStart++;
    if (nextStart < text.length && text[nextStart] !== "\n") {
      end = findSentenceEnd(text, nextStart);
    }
  }

  if (start > 2 && text[start - 1] !== "\n") {
    let prevEnd = start - 1;
    while (prevEnd > 0 && text[prevEnd] === " ") prevEnd--;
    const prevStart = findSentenceStart(text, prevEnd);
    const prevLen = start - prevStart;
    if (prevLen > 0 && prevLen <= 14 && !text.slice(prevStart, start).includes("\n")) {
      start = prevStart;
    }
  }

  const candidate = cleanQuoteSnippet(text.slice(start, end));
  if (candidate.length < 4) return null;
  return candidate;
}

export function detectEmotionInSegment(segment: string, minMatchEnd = 0): DetectionHit | null {
  if (!segment || segment.trim().length < 3) return null;

  let best: DetectionHit | null = null;
  for (const rule of RULES) {
    const flags = rule.regex.flags.includes("g") ? rule.regex.flags : `${rule.regex.flags}g`;
    const globalRe = new RegExp(rule.regex.source, flags);
    let match: RegExpExecArray | null = null;
    let lastMatch: RegExpExecArray | null = null;
    while ((match = globalRe.exec(segment)) !== null) {
      if (match.index + match[0].length > minMatchEnd) {
        lastMatch = match;
      }
      if (match[0].length === 0) break;
    }
    if (!lastMatch) continue;

    const hit: DetectionHit = {
      mood: rule.mood,
      intensity: rule.weight,
      reason: rule.reason,
      matchIndex: lastMatch.index,
      isReversal: Boolean(rule.isReversal),
    };

    if (
      !best ||
      hit.intensity > best.intensity ||
      (hit.intensity === best.intensity && hit.matchIndex > best.matchIndex)
    ) {
      best = hit;
    }
  }

  return best;
}

export function isGoogleModel(providerID: string | null, modelLabel: string | null): boolean {
  const p = (providerID ?? "").toLowerCase();
  const m = (modelLabel ?? "").toLowerCase();
  return (
    p === "google" ||
    p === "google-vertex" ||
    p === "googlevertex" ||
    m.includes("gemini")
  );
}

function hasActiveCuratedHighlight(st: EmotionState, now: number): boolean {
  return st.curatedByAi && Boolean(st.verbatimQuote) && now - st.highlightAt < CURATED_HIGHLIGHT_HOLD_MS;
}

function transitionMood(
  prev: EmotionState,
  nextMood: MoodId,
  opts: {
    now: number;
    charId: PetId;
    customPets?: readonly CharacterDefinition[];
    intensity?: number;
    verbatimQuote?: string | null;
    curatedByAi?: boolean;
    highlightAt?: number;
    aiQuip?: string | null;
    reason?: string | null;
    force?: boolean;
    preserveHighlight?: boolean;
  },
): EmotionState {
  const { now, charId, customPets, force = false } = opts;

  if (!force && now < prev.dwellUntil && MOOD_PRIORITY[nextMood] < MOOD_PRIORITY[prev.mood]) {
    return prev;
  }

  const moodChanged = nextMood !== prev.mood;
  const curatedQuip =
    moodChanged || !prev.curatedQuip
      ? pickCharacterQuip(charId, nextMood, prev.curatedQuip, customPets)
      : prev.curatedQuip;

  const keepExistingHighlight =
    opts.preserveHighlight ||
    (opts.verbatimQuote === undefined && hasActiveCuratedHighlight(prev, now));

  const nextQuote =
    opts.verbatimQuote !== undefined
      ? opts.verbatimQuote
      : keepExistingHighlight
        ? prev.verbatimQuote
        : moodChanged
          ? null
          : prev.verbatimQuote;

  const nextCuratedByAi =
    opts.curatedByAi !== undefined
      ? opts.curatedByAi
      : keepExistingHighlight
        ? prev.curatedByAi
        : false;

  const nextHighlightAt =
    opts.highlightAt !== undefined
      ? opts.highlightAt
      : keepExistingHighlight
        ? prev.highlightAt
        : 0;

  const nextAiQuip =
    opts.aiQuip !== undefined
      ? opts.aiQuip
      : keepExistingHighlight
        ? prev.aiQuip
        : null;

  return {
    ...prev,
    mood: nextMood,
    intensity: opts.intensity ?? (nextMood === "idle" ? 0 : 0.65),
    verbatimQuote: nextQuote,
    curatedByAi: nextCuratedByAi,
    highlightAt: nextHighlightAt,
    aiQuip: nextAiQuip,
    curatedQuip,
    triggerReason: opts.reason ?? prev.triggerReason,
    updatedAt: now,
    dwellUntil: Math.max(now + MOOD_DWELL_MS[nextMood], moodChanged ? 0 : prev.dwellUntil),
    moodEpoch:
      moodChanged || opts.curatedByAi === true ? prev.moodEpoch + 1 : prev.moodEpoch,
  };
}

export type SessionSignal =
  | { type: "model.selected"; providerID: string; modelID: string }
  | { type: "execution.started" }
  | { type: "execution.succeeded" }
  | { type: "execution.failed"; message?: string }
  | { type: "execution.interrupted" }
  | { type: "reasoning.started" }
  | { type: "reasoning.delta"; delta: string }
  | { type: "reasoning.ended"; text?: string }
  | { type: "tool.called"; name?: string }
  | { type: "tool.success" }
  | { type: "tool.failed"; message?: string }
  | { type: "retry.scheduled" }
  | { type: "permission.asked" }
  | { type: "permission.replied" }
  | { type: "curator.highlight"; mood: CuratedMood; snippet: string; roast: string | null };

export function reduceEmotionState(
  prev: EmotionState,
  signal: SessionSignal,
  charId: PetId,
  now = Date.now(),
  customPets: readonly CharacterDefinition[] = [],
): EmotionState {
  const t = (
    base: EmotionState,
    mood: MoodId,
    opts: Omit<Parameters<typeof transitionMood>[2], "now" | "charId" | "customPets">,
  ) => transitionMood(base, mood, { ...opts, now, charId, customPets });

  switch (signal.type) {
    case "model.selected":
      return {
        ...prev,
        providerID: signal.providerID,
        modelLabel: signal.modelID,
      };

    case "execution.started":
      return t(
        {
          ...prev,
          running: true,
          activeTools: 0,
          sawReasoningThisTurn: false,
          recentTrace: "",
          fullReasoningBuffer: "",
          reversalTimestamps: [],
          reasoningStartedAt: null,
        },
        "thinking",
        {
          intensity: 0.4,
          verbatimQuote: null,
          curatedByAi: false,
          highlightAt: 0,
          aiQuip: null,
          reason: "execution-started",
          force: true,
        },
      );

    case "reasoning.started": {
      const base: EmotionState = {
        ...prev,
        running: true,
        sawReasoningThisTurn: true,
        reasoningStartedAt: now,
        recentTrace: "",
        fullReasoningBuffer: "",
      };
      if (hasActiveCuratedHighlight(prev, now)) {
        return base;
      }
      return t(base, "thinking", {
        intensity: 0.5,
        reason: "reasoning-started",
        force: prev.mood === "idle" || prev.mood === "working",
        preserveHighlight: true,
      });
    }

    case "reasoning.delta": {
      if (!signal.delta) return prev;
      const combined = (prev.recentTrace + signal.delta).slice(-MAX_TRACE_CHARS);
      const fullBuf = (prev.fullReasoningBuffer + signal.delta).slice(-MAX_FULL_BUFFER_CHARS);
      const startedAt = prev.reasoningStartedAt ?? now;
      let next: EmotionState = {
        ...prev,
        running: true,
        sawReasoningThisTurn: true,
        reasoningStartedAt: startedAt,
        recentTrace: combined,
        fullReasoningBuffer: fullBuf,
      };

      const newDeltaStart = Math.max(0, combined.length - signal.delta.length);
      const overlapStart = Math.max(0, newDeltaStart - 48);
      const windowText = combined.slice(overlapStart);
      const hit = detectEmotionInSegment(windowText, newDeltaStart - overlapStart);

      if (hit) {
        const absoluteIdx = overlapStart + hit.matchIndex;
        const quote = extractVerbatimQuote(combined, absoluteIdx);
        let reversals = prev.reversalTimestamps.filter((ts) => now - ts <= REVERSAL_WINDOW_MS);
        let targetMood: MoodId = hit.mood;
        let reason = hit.reason;
        let intensity = hit.intensity;

        if (hit.isReversal) {
          const lastRev = reversals[reversals.length - 1] ?? 0;
          if (now - lastRev > 1200) {
            reversals = [...reversals, now];
          }
          if (reversals.length >= REVERSAL_SPIRAL_THRESHOLD && targetMood !== "eureka" && targetMood !== "hyped") {
            targetMood = "spiral";
            reason = "reversal-spiral";
            intensity = 0.96;
          }
        }

        next = { ...next, reversalTimestamps: reversals };

        const forceRefresh =
          targetMood === "eureka" ||
          targetMood === "hyped" ||
          targetMood === "spiral" ||
          MOOD_PRIORITY[targetMood] >= MOOD_PRIORITY[prev.mood];

        const preserveAiSnippet = hasActiveCuratedHighlight(prev, now);

        return t(next, targetMood, {
          intensity,
          verbatimQuote: preserveAiSnippet ? prev.verbatimQuote : (quote ?? prev.verbatimQuote),
          curatedByAi: preserveAiSnippet,
          highlightAt: preserveAiSnippet ? prev.highlightAt : now,
          reason,
          force: forceRefresh,
          preserveHighlight: preserveAiSnippet,
        });
      }

      if (
        now - startedAt >= RABBIT_HOLE_MS &&
        prev.mood === "thinking" &&
        HEDGE_REGEX.test(windowText)
      ) {
        const quote = extractVerbatimQuote(combined, Math.max(0, combined.length - 40));
        return t(next, "spiral", {
          intensity: 0.85,
          verbatimQuote: prev.curatedByAi ? prev.verbatimQuote : quote,
          curatedByAi: prev.curatedByAi,
          highlightAt: prev.curatedByAi ? prev.highlightAt : now,
          reason: "rabbit-hole-duration",
          force: true,
        });
      }

      return next;
    }

    case "reasoning.ended": {
      const full = signal.text ? signal.text.slice(-MAX_FULL_BUFFER_CHARS) : prev.fullReasoningBuffer;
      const tail = full.slice(-420);
      const hit = detectEmotionInSegment(tail);
      const base: EmotionState = {
        ...prev,
        recentTrace: full.slice(-MAX_TRACE_CHARS),
        fullReasoningBuffer: full,
        reasoningStartedAt: null,
      };
      if (hit && !prev.curatedByAi && now >= prev.dwellUntil - 800) {
        const quote = extractVerbatimQuote(tail, hit.matchIndex);
        return t(base, hit.mood, {
          intensity: hit.intensity,
          verbatimQuote: quote ?? prev.verbatimQuote,
          curatedByAi: false,
          highlightAt: now,
          reason: hit.reason,
        });
      }
      return base;
    }

    case "curator.highlight":
      return t(prev, signal.mood, {
        intensity: 0.96,
        verbatimQuote: signal.snippet,
        curatedByAi: true,
        highlightAt: now,
        aiQuip: signal.roast,
        reason: "llm-curated",
        force: true,
      });

    case "tool.called": {
      const base: EmotionState = {
        ...prev,
        running: true,
        activeTools: prev.activeTools + 1,
      };
      if (hasActiveCuratedHighlight(prev, now)) {
        return base;
      }
      return t(base, "working", {
        intensity: 0.45,
        reason: signal.name ? `tool:${signal.name}` : "tool-called",
        preserveHighlight: true,
      });
    }

    case "tool.success":
      return { ...prev, activeTools: Math.max(0, prev.activeTools - 1) };

    case "tool.failed":
      return t(
        { ...prev, activeTools: Math.max(0, prev.activeTools - 1) },
        "frustrated",
        {
          intensity: 0.9,
          verbatimQuote: signal.message ? cleanQuoteSnippet(`Tool failed: ${signal.message}`) : prev.verbatimQuote,
          curatedByAi: false,
          highlightAt: now,
          reason: "tool-failed",
          force: true,
        },
      );

    case "retry.scheduled":
      return t(prev, "frustrated", {
        intensity: 0.88,
        verbatimQuote: "Hit a provider snag — retrying…",
        curatedByAi: false,
        highlightAt: now,
        reason: "retry-scheduled",
        force: true,
      });

    case "permission.asked":
      return t(prev, "waiting", {
        intensity: 0.95,
        verbatimQuote: "Waiting for your permission…",
        curatedByAi: false,
        highlightAt: now,
        reason: "permission-asked",
        force: true,
      });

    case "permission.replied":
      return t(prev, prev.running ? "working" : "idle", {
        intensity: 0.4,
        verbatimQuote: prev.curatedByAi ? prev.verbatimQuote : null,
        curatedByAi: prev.curatedByAi,
        highlightAt: prev.curatedByAi ? prev.highlightAt : 0,
        reason: "permission-replied",
        force: true,
        preserveHighlight: prev.curatedByAi,
      });

    case "execution.succeeded": {
      const base: EmotionState = {
        ...prev,
        running: false,
        activeTools: 0,
        reasoningStartedAt: null,
      };
      if (hasActiveCuratedHighlight(prev, now)) {
        return {
          ...base,
          updatedAt: now,
        };
      }
      if (prev.sawReasoningThisTurn || prev.mood !== "idle") {
        return t(base, "smug-relief", {
          intensity: 0.85,
          reason: "turn-succeeded",
          force: true,
          preserveHighlight: true,
        });
      }
      return t(base, "idle", { force: true });
    }

    case "execution.failed":
      return t(
        {
          ...prev,
          running: false,
          activeTools: 0,
          reasoningStartedAt: null,
        },
        "frustrated",
        {
          intensity: 0.95,
          verbatimQuote: signal.message ? cleanQuoteSnippet(signal.message) : "Execution failed.",
          curatedByAi: false,
          highlightAt: now,
          reason: "execution-failed",
          force: true,
        },
      );

    case "execution.interrupted":
      return t(
        {
          ...prev,
          running: false,
          activeTools: 0,
          reasoningStartedAt: null,
        },
        "double-take",
        {
          intensity: 0.75,
          verbatimQuote: "Whoa — interrupted mid-thought!",
          curatedByAi: false,
          highlightAt: now,
          reason: "interrupted",
          force: true,
        },
      );
  }
}
