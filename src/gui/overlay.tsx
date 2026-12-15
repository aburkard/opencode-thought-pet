import type { SetupContext, TokenValue } from "@opencode/plugin/gui";
import { For, Show, createEffect, createMemo, createSignal, onCleanup } from "solid-js";
import { Portal } from "solid-js/web";
import {
  allCharacters,
  getCharacter,
  pickPokeLine,
  type CharacterDefinition,
} from "../core/characters.js";
import type { CustomPetPack } from "../core/custom-pets.js";
import { isGoogleModel } from "../core/emotion-engine.js";
import {
  BUBBLE_FONTS,
  BUBBLE_MODES,
  PET_SIZES,
  PET_SIZE_PX,
  TRACE_FREQUENCIES,
  type BubbleFont,
  type BubbleMode,
  type MoodId,
  type PetId,
  type PetSize,
  type TraceFrequency,
} from "../core/types.js";
import type { FloatingPetIpc } from "./contract.js";
import type { definition } from "./definition.js";
import { PetSprite } from "./sprites.js";
import type { EmotionTracker } from "./tracker.js";

const BUBBLE_LABELS: Record<BubbleMode, string> = {
  verbatim: "Trace Highlights (Real Snippets)",
  hybrid: "Highlight + Roast",
  roast: "Character Roasts",
  off: "Off (Face Only)",
};

const FREQUENCY_LABELS: Record<TraceFrequency, string> = {
  selective: "Selective (Big Moments)",
  balanced: "Balanced",
  lively: "Lively (Most Thoughts)",
};

const BUBBLE_FONT_LABELS: Record<BubbleFont, string> = {
  comic: "Comic Bubble",
  rounded: "Friendly Rounded",
  typewriter: "Noir Typewriter",
  pixel: "Retro Mono",
  system: "App Default",
};

const SIZE_LABELS: Record<PetSize, string> = {
  compact: "Compact (68px)",
  normal: "Normal (88px)",
  large: "Large (112px)",
};

const MOOD_BADGE_LABELS: Record<MoodId, string> = {
  idle: "idle",
  thinking: "thinking",
  hyped: "thrilled",
  "double-take": "double-take",
  spiral: "spiraling",
  detective: "investigating",
  eureka: "eureka",
  frustrated: "frustrated",
  "smug-relief": "relieved",
  waiting: "needs input",
  working: "working",
};

export interface PetOverlayProps {
  readonly ctx: SetupContext<typeof definition>;
  readonly tracker: EmotionTracker;
  readonly customDefs: () => readonly CharacterDefinition[];
  readonly customPacks: () => ReadonlyMap<string, CustomPetPack>;
  readonly floatingIpc?: TokenValue<typeof FloatingPetIpc>;
  readonly isDesktop: boolean;
  readonly onCreateCustomPet: () => void;
  readonly onPickModel: () => void;
  readonly onToggleFloat: () => void;
}

export function PetOverlay(props: PetOverlayProps) {
  const prefs = () => props.ctx.stores.prefs.value;
  const emotion = () => props.tracker.state();
  const charDef = createMemo(() => getCharacter(prefs().character, props.customDefs()));
  const activeCustomPack = createMemo(() => props.customPacks().get(charDef().id));
  const castList = createMemo(() => allCharacters(props.customDefs()));
  const petPx = createMemo(() => PET_SIZE_PX[prefs().size] ?? 88);

  const [dragging, setDragging] = createSignal(false);
  const [dragPos, setDragPos] = createSignal<{ x: number; y: number } | null>(null);
  const [poked, setPoked] = createSignal(false);
  const [pokeText, setPokeText] = createSignal<string | null>(null);
  const [dismissedEpoch, setDismissedEpoch] = createSignal(-1);
  const [menuPos, setMenuPos] = createSignal<{ x: number; y: number } | null>(null);
  const [openSub, setOpenSub] = createSignal<"character" | "mode" | "font" | "size" | null>(null);
  const [floatActive, setFloatActive] = createSignal(false);
  const [mirrorTick, setMirrorTick] = createSignal(0);
  const [viewport, setViewport] = createSignal({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 800,
  });

  let svgEl: SVGSVGElement | undefined;
  let mirrorSvgEl: SVGSVGElement | undefined;
  let menuEl: HTMLDivElement | undefined;
  let pokeTimer: ReturnType<typeof setTimeout> | undefined;
  let pokeBubbleTimer: ReturnType<typeof setTimeout> | undefined;
  let lastPokeLine: string | null = null;

  const closeMenu = () => {
    setMenuPos(null);
    setOpenSub(null);
  };

  const isVisible = createMemo(() => {
    const p = prefs();
    if (!p.enabled) return false;
    if (props.tracker.demoRunning()) return true;
    if (!p.googleOnly) return true;
    const st = emotion();
    if (!st.providerID && !st.modelLabel) return true;
    return isGoogleModel(st.providerID, st.modelLabel);
  });

  createEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener("resize", onResize);
    onCleanup(() => window.removeEventListener("resize", onResize));
  });

  const clampCoords = (x: number, y: number) => {
    const size = petPx();
    const { w, h } = viewport();
    const maxX = Math.max(12, w - size - 16);
    const maxY = Math.max(52, h - size - 24);
    return {
      x: Math.max(12, Math.min(maxX, Math.round(x))),
      y: Math.max(52, Math.min(maxY, Math.round(y))),
    };
  };

  const petCoords = createMemo(() => {
    const size = petPx();
    const { w, h } = viewport();
    const liveDrag = dragPos();
    if (liveDrag) return liveDrag;
    const p = prefs();
    if (p.posX >= 0 && p.posY >= 0) {
      return clampCoords(p.posX, p.posY);
    }
    return {
      x: Math.max(12, w - size - 26),
      y: Math.max(52, h - size - 32),
    };
  });

  const dockStyle = createMemo(() => {
    const pos = petCoords();
    const size = petPx();
    return {
      left: `${pos.x}px`,
      top: `${pos.y}px`,
      width: `${size}px`,
      height: `${size}px`,
    };
  });

  const bubblePlacement = createMemo(() => {
    const pos = petCoords();
    const size = petPx();
    const { w } = viewport();
    const centerX = pos.x + size / 2;
    const align =
      centerX > w - 185 ? "right" : centerX < 185 ? "left" : "center";
    const side = pos.y < 155 ? "below" : "above";
    return { align, side };
  });

  createEffect(() => {
    if (!isVisible() || !prefs().eyeTracking) return;
    // Re-cache geometry & pupil elements whenever the rendered SVG, size, or position changes.
    void charDef().id;
    void emotion().mood;
    void activeCustomPack();
    void prefs().size;
    void prefs().posX;
    void prefs().posY;
    void dragPos();

    let raf = 0;
    let mx = 0;
    let my = 0;
    let cx = 0;
    let cy = 0;
    let hasRect = false;
    let pupils: Array<{ el: SVGCircleElement; bx: number; by: number }> = [];
    let pupilGroups: SVGGElement[] = [];

    const refreshCache = () => {
      const svg = svgEl;
      if (!svg) {
        hasRect = false;
        pupils = [];
        pupilGroups = [];
        return;
      }
      const rect = svg.getBoundingClientRect();
      hasRect = rect.width > 0;
      cx = rect.left + rect.width / 2;
      cy = rect.top + rect.height / 2;
      pupils = Array.from(svg.querySelectorAll<SVGCircleElement>(".tp-pupil")).map((el) => ({
        el,
        bx: Number(el.dataset.cx ?? "0"),
        by: Number(el.dataset.cy ?? "0"),
      }));
      pupilGroups = Array.from(svg.querySelectorAll<SVGGElement>(".tp-pupil-group"));
    };

    const updateEyes = () => {
      raf = 0;
      if (!hasRect) refreshCache();
      if (!hasRect || (pupils.length === 0 && pupilGroups.length === 0)) return;
      const dx = mx - cx;
      const dy = my - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(2.6, Math.hypot(dx, dy) / 70);
      const ox = Math.cos(angle) * dist;
      const oy = Math.sin(angle) * dist;

      for (const { el, bx, by } of pupils) {
        el.setAttribute("cx", (bx + ox).toFixed(2));
        el.setAttribute("cy", (by + oy).toFixed(2));
      }

      const tf = `translate(${ox.toFixed(2)}, ${oy.toFixed(2)})`;
      for (const el of pupilGroups) {
        el.setAttribute("transform", tf);
      }
    };

    const onMove = (ev: PointerEvent) => {
      mx = ev.clientX;
      my = ev.clientY;
      if (!raf) raf = requestAnimationFrame(updateEyes);
    };

    const onResize = () => {
      hasRect = false;
    };

    queueMicrotask(refreshCache);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    onCleanup(() => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
    });
  });

  const triggerPoke = () => {
    setPoked(false);
    clearTimeout(pokeTimer);
    clearTimeout(pokeBubbleTimer);
    requestAnimationFrame(() => setPoked(true));
    pokeTimer = setTimeout(() => setPoked(false), 440);

    const line = pickPokeLine(charDef().id, lastPokeLine, props.customDefs());
    lastPokeLine = line;
    setPokeText(line);
    pokeBubbleTimer = setTimeout(() => setPokeText(null), 3200);
  };

  onCleanup(() => {
    clearTimeout(pokeTimer);
    clearTimeout(pokeBubbleTimer);
  });

  let startX = 0;
  let startY = 0;
  let origX = 0;
  let origY = 0;
  let moved = false;

  const onPointerDown = (ev: PointerEvent) => {
    if (ev.button !== 0) return;
    closeMenu();
    const btn = ev.currentTarget as HTMLElement;
    const dock = btn.closest(".tp-dock") as HTMLElement | null;
    if (!dock) return;
    const rect = dock.getBoundingClientRect();
    origX = rect.left;
    origY = rect.top;
    startX = ev.clientX;
    startY = ev.clientY;
    moved = false;
    setDragging(true);
    btn.setPointerCapture(ev.pointerId);
  };

  const onPointerMove = (ev: PointerEvent) => {
    if (!dragging()) return;
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    if (!moved && Math.hypot(dx, dy) > 4) moved = true;
    if (moved) {
      setDragPos(clampCoords(origX + dx, origY + dy));
    }
  };

  const onPointerUp = (ev: PointerEvent) => {
    if (!dragging()) return;
    const btn = ev.currentTarget as HTMLElement;
    if (btn.hasPointerCapture(ev.pointerId)) {
      btn.releasePointerCapture(ev.pointerId);
    }
    setDragging(false);
    const finalPos = dragPos();
    setDragPos(null);

    if (moved && finalPos) {
      props.ctx.stores.prefs.update((draft) => {
        draft.posX = finalPos.x;
        draft.posY = finalPos.y;
      });
    } else if (!moved) {
      triggerPoke();
    }
  };

  const onContextMenu = (ev: MouseEvent) => {
    ev.preventDefault();
    ev.stopPropagation();
    const { w, h } = viewport();
    const menuW = 236;
    const menuH = 290;
    const x = Math.max(8, Math.min(w - menuW - 8, ev.clientX));
    const y = Math.max(8, Math.min(h - menuH - 8, ev.clientY));
    setOpenSub(null);
    setMenuPos({ x, y });
  };

  // Re-clamp menu inside viewport once mounted in case actual height differs slightly.
  createEffect(() => {
    const pos = menuPos();
    if (!pos) return;
    requestAnimationFrame(() => {
      if (!menuEl) return;
      const rect = menuEl.getBoundingClientRect();
      const { w, h } = viewport();
      const nextX = Math.max(8, Math.min(w - rect.width - 8, pos.x));
      const nextY = Math.max(8, Math.min(h - rect.height - 8, pos.y));
      if (nextX !== pos.x || nextY !== pos.y) {
        setMenuPos({ x: nextX, y: nextY });
      }
    });
  });

  const subDirection = createMemo<"left" | "right">(() => {
    const pos = menuPos();
    if (!pos) return "right";
    return pos.x + 236 + 240 > viewport().w - 8 ? "left" : "right";
  });

  const subVertical = createMemo<"up" | "down">(() => {
    const pos = menuPos();
    if (!pos) return "down";
    return pos.y > viewport().h * 0.55 ? "up" : "down";
  });

  const bubbleView = createMemo(() => {
    const poke = pokeText();
    if (poke) {
      return { kind: "poke" as const, roast: poke, quote: null, status: null };
    }

    const p = prefs();
    const mode = p.bubbleMode;
    if (mode === "off") return null;

    const st = emotion();
    if (dismissedEpoch() === st.moodEpoch) return null;

    const quote = st.verbatimQuote;
    const roast = st.aiQuip ?? st.curatedQuip;
    const status = props.tracker.demoRunning()
      ? `${MOOD_BADGE_LABELS[st.mood]} (demo)`
      : MOOD_BADGE_LABELS[st.mood];

    if (mode === "verbatim") {
      if (st.mood === "waiting") {
        return { kind: "roast" as const, quote: null, roast: roast ?? "Waiting on your click…", status };
      }
      if (!quote) return null;
      if (
        p.liveAiQuips &&
        !st.curatedByAi &&
        st.triggerReason !== "tool-failed" &&
        st.triggerReason !== "execution-failed" &&
        st.triggerReason !== "interrupted"
      ) {
        return null;
      }
      return { kind: "verbatim" as const, quote, roast: null, status };
    }

    if (mode === "hybrid") {
      if (st.mood === "idle" && !props.tracker.demoRunning()) return null;
      if (st.mood === "waiting") {
        return { kind: "roast" as const, quote: null, roast, status };
      }
      if (!quote) return null;
      if (
        p.liveAiQuips &&
        !st.curatedByAi &&
        st.triggerReason !== "tool-failed" &&
        st.triggerReason !== "execution-failed"
      ) {
        return null;
      }
      return { kind: "hybrid" as const, quote, roast: st.aiQuip ?? roast, status };
    }

    if (st.mood === "idle" && !props.tracker.demoRunning()) return null;
    if (!roast) return null;
    return { kind: "roast" as const, quote: null, roast, status };
  });

  const setCharacter = (id: PetId) => {
    props.ctx.stores.prefs.update((d) => {
      d.character = id;
    });
    closeMenu();
  };

  const setBubbleMode = (mode: BubbleMode) => {
    props.ctx.stores.prefs.update((d) => {
      d.bubbleMode = mode;
    });
    setDismissedEpoch(-1);
    closeMenu();
  };

  const setTraceFrequency = (freq: TraceFrequency) => {
    props.ctx.stores.prefs.update((d) => {
      d.traceFrequency = freq;
    });
    closeMenu();
  };

  const setBubbleFont = (font: BubbleFont) => {
    props.ctx.stores.prefs.update((d) => {
      d.bubbleFont = font;
    });
    closeMenu();
  };

  const setSize = (size: PetSize) => {
    props.ctx.stores.prefs.update((d) => {
      d.size = size;
    });
    closeMenu();
  };

  // Forward poke / dismiss interactions from the detached always-on-top window.
  if (props.floatingIpc) {
    const unsubFloat = props.floatingIpc.on("action", (action) => {
      if (action.type === "poke") {
        triggerPoke();
      } else if (action.type === "dismiss") {
        setPokeText(null);
        setDismissedEpoch(emotion().moodEpoch);
      }
    });
    onCleanup(unsubFloat);
  }

  // Keep the transparent always-on-top Electron overlay in sync when `floatAboveWindows` is ON.
  createEffect(() => {
    const ipc = props.floatingIpc;
    const p = prefs();
    const visible = isVisible();
    const wantsFloat = Boolean(props.isDesktop && ipc && p.floatAboveWindows && visible);

    if (!ipc || !props.isDesktop) {
      setFloatActive(false);
      return;
    }

    if (!wantsFloat) {
      if (floatActive()) {
        setFloatActive(false);
        void ipc.hide({ signal: props.ctx.signal }).catch(() => {});
      }
      return;
    }

    // Track every reactive input that affects the floating sprite, bubble, or native context menu.
    const c = charDef();
    const st = emotion();
    const view = bubbleView();
    const isDim = Boolean(p.fadeWhenIdle && st.mood === "idle" && !pokeText());
    const isPoked = poked();
    const px = petPx();
    const demo = props.tracker.demoRunning();
    const cast = castList();
    activeCustomPack();
    mirrorTick();

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const svgHtml = mirrorSvgEl?.outerHTML ?? "";
      if (!svgHtml) return;
      void ipc
        .sync(
          {
            enabled: true,
            svgHtml,
            accentColor: c.accentColor,
            petPx: px,
            name: c.name,
            mood: st.mood,
            dim: isDim,
            poked: isPoked,
            demoRunning: demo,
            eyeTracking: p.eyeTracking,
            bubbleFont: p.bubbleFont ?? "comic",
            bubble: view
              ? {
                  kind: view.kind,
                  quote: view.quote,
                  roast: view.roast,
                  status: view.status,
                }
              : null,
            posX: typeof p.floatX === "number" ? p.floatX : -1,
            posY: typeof p.floatY === "number" ? p.floatY : -1,
            menu: {
              character: c.id,
              bubbleMode: p.bubbleMode,
              traceFrequency: p.traceFrequency ?? "balanced",
              bubbleFont: p.bubbleFont ?? "comic",
              size: p.size,
              liveAiQuips: p.liveAiQuips,
              demoRunning: demo,
              characters: cast.map((item) => ({
                id: item.id,
                name: item.name,
                tag: item.roastTag,
              })),
            },
          },
          { signal: props.ctx.signal },
        )
        .then((ok) => {
          if (!cancelled) setFloatActive(Boolean(ok));
        })
        .catch(() => {
          if (!cancelled) setFloatActive(false);
        });
    });

    onCleanup(() => {
      cancelled = true;
    });
  });

  onCleanup(() => {
    if (props.floatingIpc) {
      void props.floatingIpc.hide().catch(() => {});
    }
  });

  return (
    <>
      <Show when={props.isDesktop && prefs().floatAboveWindows && isVisible()}>
        <div class="tp-float-mirror" aria-hidden="true">
          <PetSprite
            character={charDef().id}
            mood={emotion().mood}
            poked={poked()}
            customPack={activeCustomPack()}
            svgRef={(el) => {
              mirrorSvgEl = el;
              setMirrorTick((n) => n + 1);
            }}
          />
        </div>
      </Show>

      <Show when={isVisible() && !floatActive()}>
        <Portal mount={document.body}>
        <div
          class="tp-portal"
          style={{ "--tp-accent": charDef().accentColor }}
        >
          <div
            class="tp-dock"
            data-dim={prefs().fadeWhenIdle && emotion().mood === "idle" && !pokeText() ? "true" : "false"}
            data-dragging={dragging() ? "true" : "false"}
            data-demo={props.tracker.demoRunning() ? "true" : "false"}
            style={dockStyle()}
          >
            <Show when={bubbleView()}>
              {(view) => (
                <div
                  class="tp-bubble-anchor"
                  data-align={bubblePlacement().align}
                  data-side={bubblePlacement().side}
                >
                  <div
                    class="tp-bubble"
                    data-mode={view().kind}
                    data-font={prefs().bubbleFont ?? "comic"}
                    data-align={bubblePlacement().align}
                    data-side={bubblePlacement().side}
                    title="Click to dismiss"
                    onClick={() => {
                      setPokeText(null);
                      setDismissedEpoch(emotion().moodEpoch);
                    }}
                  >
                    <Show when={view().quote}>
                      {(q) => <div class="tp-bubble-quote">&ldquo;{q()}&rdquo;</div>}
                    </Show>
                    <Show when={view().quote && view().roast}>
                      <div class="tp-bubble-divider" />
                    </Show>
                    <Show when={view().roast}>
                      {(r) => <div class="tp-bubble-roast">{r()}</div>}
                    </Show>
                    <Show when={view().status}>
                      {(status) => (
                        <div class="tp-bubble-meta">
                          <span class="tp-bubble-dot" />
                          <span>{status()}</span>
                        </div>
                      )}
                    </Show>
                  </div>
                </div>
              )}
            </Show>

            <button
              type="button"
              class="tp-pet-btn"
              style={{ width: `${petPx()}px`, height: `${petPx()}px` }}
              aria-label={`${charDef().name} Thought Pet (${emotion().mood})`}
              title={`${charDef().name} · Drag to move · Click to poke · Right-click for menu`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onContextMenu={onContextMenu}
            >
              <PetSprite
                character={charDef().id}
                mood={emotion().mood}
                poked={poked()}
                customPack={activeCustomPack()}
                svgRef={(el) => {
                  svgEl = el;
                }}
              />
            </button>

            <div class="tp-hover-pill">
              {charDef().name}
              <Show when={props.tracker.demoRunning()}>
                <> · demo</>
              </Show>
            </div>
          </div>

          <Show when={menuPos()}>
            {(pos) => (
              <>
                <div
                  class="tp-menu-backdrop"
                  onClick={closeMenu}
                  onContextMenu={(ev) => {
                    ev.preventDefault();
                    closeMenu();
                  }}
                />
                <div
                  ref={menuEl}
                  class="tp-menu"
                  style={{ left: `${pos().x}px`, top: `${pos().y}px` }}
                >
                  {/* Character submenu */}
                  <div
                    class="tp-submenu-wrap"
                    onPointerEnter={() => setOpenSub("character")}
                  >
                    <button
                      type="button"
                      class="tp-menu-item"
                      data-open={openSub() === "character" ? "true" : "false"}
                      onClick={() =>
                        setOpenSub((cur) => (cur === "character" ? null : "character"))
                      }
                    >
                      <span>Character</span>
                      <span class="tp-menu-tag">{charDef().shortName} ▸</span>
                    </button>
                    <Show when={openSub() === "character"}>
                      <div
                        class="tp-submenu"
                        data-dir={subDirection()}
                        data-vdir={subVertical()}
                      >
                        <For each={castList()}>
                          {(c) => (
                            <button
                              type="button"
                              class="tp-menu-item"
                              data-active={charDef().id === c.id ? "true" : "false"}
                              onClick={() => setCharacter(c.id)}
                            >
                              <span>
                                {charDef().id === c.id ? "● " : ""}
                                {c.name}
                              </span>
                              <span class="tp-menu-tag">{c.roastTag}</span>
                            </button>
                          )}
                        </For>
                        <div class="tp-menu-sep" />
                        <button
                          type="button"
                          class="tp-menu-item"
                          onClick={() => {
                            closeMenu();
                            props.onCreateCustomPet();
                          }}
                        >
                          <span>+ Create Custom Pet…</span>
                        </button>
                      </div>
                    </Show>
                  </div>

                  {/* Speech Mode submenu */}
                  <div
                    class="tp-submenu-wrap"
                    onPointerEnter={() => setOpenSub("mode")}
                  >
                    <button
                      type="button"
                      class="tp-menu-item"
                      data-open={openSub() === "mode" ? "true" : "false"}
                      onClick={() =>
                        setOpenSub((cur) => (cur === "mode" ? null : "mode"))
                      }
                    >
                      <span>Speech</span>
                      <span class="tp-menu-tag">
                        {prefs().bubbleMode === "verbatim"
                          ? "Highlights"
                          : prefs().bubbleMode === "hybrid"
                            ? "Hybrid"
                            : prefs().bubbleMode === "roast"
                              ? "Roasts"
                              : "Off"}{" "}
                        ▸
                      </span>
                    </button>
                    <Show when={openSub() === "mode"}>
                      <div
                        class="tp-submenu"
                        data-dir={subDirection()}
                        data-vdir={subVertical()}
                      >
                        <For each={BUBBLE_MODES}>
                          {(mode) => (
                            <button
                              type="button"
                              class="tp-menu-item"
                              data-active={prefs().bubbleMode === mode ? "true" : "false"}
                              onClick={() => setBubbleMode(mode)}
                            >
                              <span>
                                {prefs().bubbleMode === mode ? "● " : ""}
                                {BUBBLE_LABELS[mode]}
                              </span>
                            </button>
                          )}
                        </For>
                        <div class="tp-menu-sep" />
                        <div class="tp-menu-header">Frequency</div>
                        <For each={TRACE_FREQUENCIES}>
                          {(freq) => (
                            <button
                              type="button"
                              class="tp-menu-item"
                              data-active={(prefs().traceFrequency ?? "balanced") === freq ? "true" : "false"}
                              onClick={() => setTraceFrequency(freq)}
                            >
                              <span>
                                {(prefs().traceFrequency ?? "balanced") === freq ? "● " : ""}
                                {FREQUENCY_LABELS[freq]}
                              </span>
                            </button>
                          )}
                        </For>
                        <div class="tp-menu-sep" />
                        <button
                          type="button"
                          class="tp-menu-item"
                          data-active={prefs().liveAiQuips ? "true" : "false"}
                          onClick={() => {
                            props.ctx.stores.prefs.update((d) => {
                              d.liveAiQuips = !d.liveAiQuips;
                            });
                            closeMenu();
                          }}
                        >
                          <span>LLM Trace Curator</span>
                          <span class="tp-menu-tag">{prefs().liveAiQuips ? "ON" : "OFF"}</span>
                        </button>
                        <button
                          type="button"
                          class="tp-menu-item"
                          onClick={() => {
                            closeMenu();
                            props.onPickModel();
                          }}
                        >
                          <span>Curator Model…</span>
                        </button>
                      </div>
                    </Show>
                  </div>

                  {/* Bubble Font submenu */}
                  <div
                    class="tp-submenu-wrap"
                    onPointerEnter={() => setOpenSub("font")}
                  >
                    <button
                      type="button"
                      class="tp-menu-item"
                      data-open={openSub() === "font" ? "true" : "false"}
                      onClick={() =>
                        setOpenSub((cur) => (cur === "font" ? null : "font"))
                      }
                    >
                      <span>Font</span>
                      <span class="tp-menu-tag">
                        {BUBBLE_FONT_LABELS[prefs().bubbleFont ?? "comic"]} ▸
                      </span>
                    </button>
                    <Show when={openSub() === "font"}>
                      <div
                        class="tp-submenu"
                        data-dir={subDirection()}
                        data-vdir={subVertical()}
                      >
                        <For each={BUBBLE_FONTS}>
                          {(font) => (
                            <button
                              type="button"
                              class="tp-menu-item"
                              data-active={(prefs().bubbleFont ?? "comic") === font ? "true" : "false"}
                              onClick={() => setBubbleFont(font)}
                            >
                              <span>
                                {(prefs().bubbleFont ?? "comic") === font ? "● " : ""}
                                {BUBBLE_FONT_LABELS[font]}
                              </span>
                            </button>
                          )}
                        </For>
                      </div>
                    </Show>
                  </div>

                  {/* Size submenu */}
                  <div
                    class="tp-submenu-wrap"
                    onPointerEnter={() => setOpenSub("size")}
                  >
                    <button
                      type="button"
                      class="tp-menu-item"
                      data-open={openSub() === "size" ? "true" : "false"}
                      onClick={() =>
                        setOpenSub((cur) => (cur === "size" ? null : "size"))
                      }
                    >
                      <span>Size</span>
                      <span class="tp-menu-tag">{prefs().size} ▸</span>
                    </button>
                    <Show when={openSub() === "size"}>
                      <div
                        class="tp-submenu"
                        data-dir={subDirection()}
                        data-vdir={subVertical()}
                      >
                        <For each={PET_SIZES}>
                          {(sz) => (
                            <button
                              type="button"
                              class="tp-menu-item"
                              data-active={prefs().size === sz ? "true" : "false"}
                              onClick={() => setSize(sz)}
                            >
                              <span>
                                {prefs().size === sz ? "● " : ""}
                                {SIZE_LABELS[sz]}
                              </span>
                            </button>
                          )}
                        </For>
                      </div>
                    </Show>
                  </div>

                  <div class="tp-menu-sep" />
                  <Show when={props.isDesktop}>
                    <button
                      type="button"
                      class="tp-menu-item"
                      data-active={prefs().floatAboveWindows ? "true" : "false"}
                      onPointerEnter={() => setOpenSub(null)}
                      onClick={() => {
                        closeMenu();
                        props.onToggleFloat();
                      }}
                    >
                      <span>Float Above All Windows</span>
                      <span class="tp-menu-tag">{prefs().floatAboveWindows ? "ON" : "OFF"}</span>
                    </button>
                  </Show>
                  <button
                    type="button"
                    class="tp-menu-item"
                    onPointerEnter={() => setOpenSub(null)}
                    onClick={() => {
                      closeMenu();
                      props.onCreateCustomPet();
                    }}
                  >
                    <span>+ Create Custom Pet…</span>
                  </button>
                  <button
                    type="button"
                    class="tp-menu-item"
                    onPointerEnter={() => setOpenSub(null)}
                    onClick={() => {
                      if (props.tracker.demoRunning()) props.tracker.stopDemo();
                      else props.tracker.startDemo();
                      closeMenu();
                    }}
                  >
                    <span>
                      {props.tracker.demoRunning() ? "Stop Demo" : "Play Live Demo"}
                    </span>
                  </button>
                  <button
                    type="button"
                    class="tp-menu-item"
                    onPointerEnter={() => setOpenSub(null)}
                    onClick={() => {
                      closeMenu();
                      props.ctx.layout.settings("thought-pet");
                    }}
                  >
                    <span>Open Settings…</span>
                  </button>
                  <button
                    type="button"
                    class="tp-menu-item"
                    onPointerEnter={() => setOpenSub(null)}
                    onClick={() => {
                      props.ctx.stores.prefs.update((d) => {
                        d.enabled = false;
                      });
                      closeMenu();
                    }}
                  >
                    <span>Hide Thought Pet</span>
                  </button>
                </div>
              </>
            )}
          </Show>
        </div>
      </Portal>
    </Show>
    </>
  );
}
