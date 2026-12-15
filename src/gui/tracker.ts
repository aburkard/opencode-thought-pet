import type { SetupContext } from "@opencode/plugin/gui";
import { createEffect, createSignal, onCleanup } from "solid-js";
import { pickCharacterQuip, type CharacterDefinition } from "../core/characters.js";
import {
  CURATOR_CADENCE,
  TraceCurator,
  findLastCompleteSentenceEnd,
  type ModelRefInput,
  type TextGenerator,
} from "../core/curator.js";
import { DEMO_MELTDOWN_BEATS } from "../core/demo-script.js";
import {
  createInitialEmotionState,
  reduceEmotionState,
  type SessionSignal,
} from "../core/emotion-engine.js";
import {
  CURRENT_PREFS_VERSION,
  DEFAULT_CURATOR_MODEL,
  type EmotionState,
} from "../core/types.js";
import type { definition } from "./definition.js";

const IDLE_DECAY_MS = 18_000;
const MAX_TRACKED_SESSIONS = 64;

interface PendingFinalScan {
  readonly serverId: string;
  readonly full: string;
  readonly turnId: number;
  readonly blockId: number;
}

interface SessionCurationCursor {
  scannedUpTo: number;
  shownQuotes: string[];
  turnId: number;
  blockId: number;
  pendingFinal: PendingFinalScan | null;
}

export interface EmotionTracker {
  readonly state: () => EmotionState;
  readonly demoRunning: () => boolean;
  readonly startDemo: () => void;
  readonly stopDemo: () => void;
}

export function createEmotionTracker(
  ctx: SetupContext<typeof definition>,
  customDefs: () => readonly CharacterDefinition[] = () => [],
  recommendedModels: () => readonly ModelRefInput[] = () => [],
  variantLookup: (providerID: string, id: string) => string | undefined = () => undefined,
): EmotionTracker {
  const initialPrefs = ctx.stores.prefs.value;
  if (
    initialPrefs.prefsVersion < CURRENT_PREFS_VERSION ||
    initialPrefs.commentaryModel.trim() === "google/gemini-3.8-flash"
  ) {
    ctx.stores.prefs.update((draft) => {
      if (draft.prefsVersion < 2) {
        draft.bubbleMode = "verbatim";
      }
      if (draft.prefsVersion < CURRENT_PREFS_VERSION) {
        draft.prefsVersion = CURRENT_PREFS_VERSION;
      }
      if (draft.commentaryModel.trim() === "google/gemini-3.8-flash") {
        draft.commentaryModel = DEFAULT_CURATOR_MODEL;
      }
    });
  }

  const prefs = () => ctx.stores.prefs.value;
  const sessions = new Map<string, EmotionState>();
  const cursors = new Map<string, SessionCurationCursor>();
  const [tick, setTick] = createSignal(0);
  const [demoState, setDemoState] = createSignal<EmotionState | null>(null);
  const curator = new TraceCurator({
    timeoutMs: 7000,
  });

  let demoTimers: ReturnType<typeof setTimeout>[] = [];

  const bump = () => setTick((n) => n + 1);
  const sessionKey = (serverId: string, sessionID: string) => `${serverId}\n${sessionID}`;

  const getCursor = (key: string): SessionCurationCursor => {
    let cur = cursors.get(key);
    if (!cur) {
      cur = { scannedUpTo: 0, shownQuotes: [], turnId: 0, blockId: 0, pendingFinal: null };
      cursors.set(key, cur);
    }
    return cur;
  };

  const getOrCreate = (key: string): EmotionState => {
    const existing = sessions.get(key);
    if (existing) return existing;
    const fresh = createInitialEmotionState();
    sessions.set(key, fresh);
    if (sessions.size > MAX_TRACKED_SESSIONS) {
      const oldestKey = sessions.keys().next().value;
      if (oldestKey && oldestKey !== key) {
        sessions.delete(oldestKey);
        cursors.delete(oldestKey);
      }
    }
    return fresh;
  };

  const maybeCurateTrace = (
    serverId: string,
    key: string,
    full: string,
    isFinal: boolean,
    explicitBlockId?: number,
  ) => {
    const p = prefs();
    if (!p.enabled || !p.liveAiQuips || p.bubbleMode === "off") return;
    if (!p.floatAboveWindows && typeof document !== "undefined" && document.hidden) return;

    const current = ctx.sessions.current();
    if (!current || current.key !== key) return;

    const server = ctx.servers.get(serverId);
    if (!server) return;

    const cursor = getCursor(key);
    const frequency = p.traceFrequency ?? "balanced";
    const cadence = CURATOR_CADENCE[frequency] ?? CURATOR_CADENCE.balanced;
    const blockAtCall = explicitBlockId ?? cursor.blockId;
    const isCurrentBlock = blockAtCall === cursor.blockId;

    // If a curator call is already in flight, never kill it mid-request.
    // For streaming deltas, leave `scannedUpTo` untouched so accumulated text is scanned next;
    // for `reasoning.ended`, queue one trailing final pass once the in-flight call finishes.
    if (curator.isBusy) {
      if (isFinal && full.trim().length >= cadence.minEndChars) {
        cursor.pendingFinal = { serverId, full, turnId: cursor.turnId, blockId: blockAtCall };
      }
      return;
    }

    // During live streaming, only evaluate up to the last completed sentence boundary so we
    // never feed half-typed sentences that cause trailing "..." cutoffs.
    const scanEnd = isFinal ? full.length : findLastCompleteSentenceEnd(full);
    const alreadyScanned = isCurrentBlock ? cursor.scannedUpTo : 0;
    if (scanEnd <= alreadyScanned) return;

    const uncuratedLen = scanEnd - alreadyScanned;
    if (!curator.canScan(uncuratedLen, isFinal, frequency)) return;

    // On final scans of normal-length thoughts, give the curator the whole thought so an
    // exciting opening line isn't sliced away.
    const windowStart =
      isFinal && full.length <= 1600
        ? 0
        : Math.max(0, alreadyScanned - 90);
    const excerpt = full.slice(windowStart, scanEnd);
    const turnAtRequest = cursor.turnId;
    if (isCurrentBlock) {
      cursor.scannedUpTo = scanEnd;
    }
    cursor.pendingFinal = null;

    const directory = current.location?.directory;
    const generator: TextGenerator = {
      generateText: ({ prompt, model, signal }) =>
        server.client.generate.text(
          { prompt, model },
          {
            signal,
            headers: directory
              ? { "x-opencode-directory": encodeURIComponent(directory) }
              : undefined,
          },
        ),
    };

    void curator
      .curate({
        generator,
        excerpt,
        charId: p.character,
        mode: p.bubbleMode,
        frequency,
        modelSpec: p.commentaryModel,
        dynamicFallbacks: recommendedModels(),
        allowExpensive: Boolean(p.allowExpensiveCurator),
        variantLookup,
        alreadyShown: cursor.shownQuotes,
        customPets: customDefs(),
        isFinal,
      })
      .then((res) => {
        const latestCursor = cursors.get(key);
        if (!latestCursor || latestCursor.turnId !== turnAtRequest) return;

        // If the user switched away while this request was in flight, drop queued work so we never
        // burn follow-up calls on a background chat.
        const stillViewing = ctx.sessions.current()?.key === key;

        if (res.interesting) {
          const latestState = sessions.get(key);
          if (latestState) {
            latestCursor.shownQuotes = [...latestCursor.shownQuotes.slice(-3), res.snippet];
            const updated = reduceEmotionState(
              latestState,
              {
                type: "curator.highlight",
                mood: res.mood,
                snippet: res.snippet,
                roast: res.roast,
              },
              prefs().character,
              Date.now(),
              customDefs(),
            );
            sessions.set(key, updated);
            if (stillViewing) bump();
          }
        }

        // If reasoning.ended arrived while we were busy and nothing interesting surfaced yet
        // (or there is substantial unread text left), run the queued final pass only if this chat is still active.
        const queued = latestCursor.pendingFinal;
        latestCursor.pendingFinal = null;
        if (stillViewing && queued && queued.turnId === turnAtRequest) {
          const latestFreq = prefs().traceFrequency ?? "balanced";
          const latestCadence = CURATOR_CADENCE[latestFreq] ?? CURATOR_CADENCE.balanced;
          const sameBlock = queued.blockId === latestCursor.blockId;
          const unread = sameBlock ? queued.full.length - latestCursor.scannedUpTo : queued.full.length;
          if (!res.interesting || unread >= latestCadence.pendingUnreadChars) {
            if (!res.interesting && sameBlock && queued.full.length <= 1600) {
              latestCursor.scannedUpTo = 0;
            }
            maybeCurateTrace(queued.serverId, key, queued.full, true, queued.blockId);
          }
        }
      });
  };

  const dispatch = (serverId: string, sessionID: string | undefined, signal: SessionSignal) => {
    if (!sessionID) return;
    const key = sessionKey(serverId, sessionID);
    const prev = getOrCreate(key);
    const cursor = getCursor(key);

    if (signal.type === "execution.started") {
      cursor.scannedUpTo = 0;
      cursor.shownQuotes = [];
      cursor.pendingFinal = null;
      cursor.turnId += 1;
      cursor.blockId += 1;
      curator.cancel();
    } else if (signal.type === "reasoning.started") {
      cursor.scannedUpTo = 0;
      cursor.blockId += 1;
    }

    const next = reduceEmotionState(prev, signal, prefs().character, Date.now(), customDefs());
    if (next !== prev) {
      sessions.set(key, next);
      // Only trigger reactive overlay updates when the currently viewed session changed.
      if (ctx.sessions.current()?.key === key) {
        bump();
      }
    }

    if (signal.type === "reasoning.delta") {
      maybeCurateTrace(serverId, key, next.fullReasoningBuffer, false);
    } else if (signal.type === "reasoning.ended") {
      maybeCurateTrace(serverId, key, next.fullReasoningBuffer, true);
    }
  };

  const subscriptions = new Map<string, () => void>();

  createEffect(() => {
    const serverIds = new Set(ctx.servers.list());

    for (const [id, unsub] of subscriptions) {
      if (!serverIds.has(id)) {
        unsub();
        subscriptions.delete(id);
      }
    }

    for (const id of serverIds) {
      if (subscriptions.has(id)) continue;
      const server = ctx.servers.get(id);
      if (!server) continue;

      const data = server.data;
      const cleanups: Array<() => void> = [];

      cleanups.push(
        data.on("session.model.selected", (ev) => {
          dispatch(id, ev.data.sessionID, {
            type: "model.selected",
            providerID: ev.data.model.providerID,
            modelID: ev.data.model.id,
          });
        }),
      );

      cleanups.push(
        data.on("session.execution.started", (ev) => {
          dispatch(id, ev.data.sessionID, { type: "execution.started" });
        }),
      );

      cleanups.push(
        data.on("session.execution.succeeded", (ev) => {
          dispatch(id, ev.data.sessionID, { type: "execution.succeeded" });
        }),
      );

      cleanups.push(
        data.on("session.execution.failed", (ev) => {
          const msg =
            typeof (ev.data as { error?: { message?: string } }).error?.message === "string"
              ? (ev.data as { error?: { message?: string } }).error?.message
              : undefined;
          dispatch(id, ev.data.sessionID, { type: "execution.failed", message: msg });
        }),
      );

      cleanups.push(
        data.on("session.execution.interrupted", (ev) => {
          dispatch(id, ev.data.sessionID, { type: "execution.interrupted" });
        }),
      );

      cleanups.push(
        data.on("session.reasoning.started", (ev) => {
          dispatch(id, ev.data.sessionID, { type: "reasoning.started" });
        }),
      );

      cleanups.push(
        data.on("session.reasoning.delta", (ev) => {
          dispatch(id, ev.data.sessionID, {
            type: "reasoning.delta",
            delta: ev.data.delta,
          });
        }),
      );

      cleanups.push(
        data.on("session.reasoning.ended", (ev) => {
          dispatch(id, ev.data.sessionID, {
            type: "reasoning.ended",
            text: ev.data.text,
          });
        }),
      );

      cleanups.push(
        data.on("session.tool.called", (ev) => {
          dispatch(id, ev.data.sessionID, { type: "tool.called" });
        }),
      );

      cleanups.push(
        data.on("session.tool.success", (ev) => {
          dispatch(id, ev.data.sessionID, { type: "tool.success" });
        }),
      );

      cleanups.push(
        data.on("session.tool.failed", (ev) => {
          dispatch(id, ev.data.sessionID, {
            type: "tool.failed",
            message: ev.data.error?.message,
          });
        }),
      );

      cleanups.push(
        data.on("session.retry.scheduled", (ev) => {
          dispatch(id, ev.data.sessionID, { type: "retry.scheduled" });
        }),
      );

      cleanups.push(
        data.on("permission.asked", (ev) => {
          dispatch(id, ev.data.sessionID, { type: "permission.asked" });
        }),
      );

      cleanups.push(
        data.on("permission.replied", (ev) => {
          dispatch(id, ev.data.sessionID, { type: "permission.replied" });
        }),
      );

      subscriptions.set(id, () => {
        for (const stop of cleanups) stop();
      });
    }
  });

  // Abort any in-flight commentary call immediately when switching sessions so background chats
  // never hold an API slot or waste requests after you leave them.
  let lastViewedKey: string | undefined;
  createEffect(() => {
    const nextKey = ctx.sessions.current()?.key;
    if (lastViewedKey !== undefined && lastViewedKey !== nextKey) {
      const prevCursor = cursors.get(lastViewedKey);
      if (prevCursor) prevCursor.pendingFinal = null;
      curator.cancel();
    }
    lastViewedKey = nextKey;
  });

  if (typeof document !== "undefined") {
    const onVisibilityChange = () => {
      if (document.hidden && !prefs().floatAboveWindows) curator.cancel();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    onCleanup(() => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    });
  }

  createEffect(() => {
    const current = ctx.sessions.current();
    if (!current) return;
    const info = current.server.data.session.get(current.id) as
      | { model?: { providerID?: string; id?: string } }
      | undefined;
    const model = info?.model;
    if (model?.providerID && model?.id) {
      dispatch(current.server.id, current.id, {
        type: "model.selected",
        providerID: model.providerID,
        modelID: model.id,
      });
    }
  });

  createEffect(() => {
    const charId = prefs().character;
    const defs = customDefs();
    const current = ctx.sessions.current();
    if (!current) return;
    const existing = sessions.get(current.key);
    if (!existing) return;
    sessions.set(current.key, {
      ...existing,
      curatedQuip: pickCharacterQuip(charId, existing.mood, null, defs),
      aiQuip: null,
    });
    bump();
  });

  const decayTimer = setInterval(() => {
    const now = Date.now();
    let changed = false;
    for (const [key, st] of sessions) {
      if (st.running || st.mood === "idle" || st.mood === "waiting") continue;
      const anchor = Math.max(st.updatedAt, st.highlightAt);
      if (now - anchor >= IDLE_DECAY_MS) {
        sessions.set(key, {
          ...st,
          mood: "idle",
          intensity: 0,
          verbatimQuote: null,
          curatedByAi: false,
          highlightAt: 0,
          aiQuip: null,
          curatedQuip: pickCharacterQuip(prefs().character, "idle", st.curatedQuip, customDefs()),
          triggerReason: "idle-decay",
          updatedAt: now,
          dwellUntil: 0,
          moodEpoch: st.moodEpoch + 1,
        });
        changed = true;
      }
    }
    if (changed) bump();
  }, 2000);

  const stopDemo = () => {
    for (const t of demoTimers) clearTimeout(t);
    demoTimers = [];
    setDemoState(null);
  };

  const startDemo = () => {
    stopDemo();
    let elapsed = 0;
    const base = createInitialEmotionState();

    DEMO_MELTDOWN_BEATS.forEach((beat, idx) => {
      const timer = setTimeout(() => {
        const now = Date.now();
        setDemoState({
          ...base,
          mood: beat.mood,
          intensity: 0.92,
          verbatimQuote: beat.verbatim,
          curatedByAi: true,
          highlightAt: now,
          aiQuip: null,
          curatedQuip: pickCharacterQuip(prefs().character, beat.mood, null, customDefs()),
          triggerReason: "demo",
          modelLabel: "gemini-4-neon",
          providerID: "google",
          updatedAt: now,
          running: idx < DEMO_MELTDOWN_BEATS.length - 1,
          sawReasoningThisTurn: true,
          recentTrace: beat.trace,
          fullReasoningBuffer: beat.trace,
          moodEpoch: idx + 1,
        });
      }, elapsed);
      demoTimers.push(timer);
      elapsed += beat.durationMs;
    });

    demoTimers.push(
      setTimeout(() => {
        setDemoState(null);
        demoTimers = [];
      }, elapsed + 600),
    );
  };

  onCleanup(() => {
    clearInterval(decayTimer);
    stopDemo();
    curator.cancel();
    for (const unsub of subscriptions.values()) unsub();
    subscriptions.clear();
  });

  const activeState = (): EmotionState => {
    const demo = demoState();
    if (demo) return demo;
    tick();
    const current = ctx.sessions.current();
    if (!current) {
      const idle = createInitialEmotionState();
      return {
        ...idle,
        curatedQuip: pickCharacterQuip(prefs().character, "idle", null, customDefs()),
      };
    }
    const st = sessions.get(current.key);
    if (st) return st;
    const fresh = createInitialEmotionState();
    return {
      ...fresh,
      curatedQuip: pickCharacterQuip(prefs().character, "idle", null, customDefs()),
    };
  };

  return {
    state: activeState,
    demoRunning: () => demoState() !== null,
    startDemo,
    stopDemo,
  };
}
