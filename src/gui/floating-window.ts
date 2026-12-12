import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import type { FloatingPetAction, FloatingPetSync } from "./contract.js";
import stylesCss from "./styles.css?inline";

const WIN_W = 400;
const WIN_H = 340;
const FLOAT_SINGLETON_KEY = Symbol.for("opencode.thought-pet.float-window.v1");
const IPC_EVENT_CHANNEL = "thought-pet:float-event";
const IPC_STATE_CHANNEL = "thought-pet:float-state";
const IPC_EYE_CHANNEL = "thought-pet:float-eye";

interface ElectronScreenPoint {
  x: number;
  y: number;
}

interface ElectronRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ElectronDisplayLike {
  workArea: ElectronRect;
}

interface ElectronBrowserWindowLike {
  readonly id: number;
  isDestroyed(): boolean;
  isVisible(): boolean;
  close(): void;
  destroy(): void;
  showInactive(): void;
  hide(): void;
  setPosition(x: number, y: number, animate?: boolean): void;
  setBounds(bounds: ElectronRect, animate?: boolean): void;
  setAlwaysOnTop(flag: boolean, level?: string): void;
  setVisibleOnAllWorkspaces?(
    visible: boolean,
    options?: { visibleOnFullScreen?: boolean; skipTransformProcessType?: boolean },
  ): void;
  setIgnoreMouseEvents(ignore: boolean, options?: { forward?: boolean }): void;
  loadFile(filePath: string): Promise<void>;
  once(event: string, listener: (...args: unknown[]) => void): void;
  on(event: string, listener: (...args: unknown[]) => void): void;
  webContents: {
    isDestroyed(): boolean;
    send(channel: string, ...args: unknown[]): void;
    once(event: string, listener: (...args: unknown[]) => void): void;
  };
}

interface ElectronLike {
  BrowserWindow: new (options: Record<string, unknown>) => ElectronBrowserWindowLike;
  screen: {
    getPrimaryDisplay(): ElectronDisplayLike;
    getDisplayNearestPoint(point: ElectronScreenPoint): ElectronDisplayLike;
    getCursorScreenPoint(): ElectronScreenPoint;
  };
  ipcMain: {
    on(
      channel: string,
      listener: (event: { sender: unknown }, payload: unknown) => void,
    ): void;
    removeListener(
      channel: string,
      listener: (event: { sender: unknown }, payload: unknown) => void,
    ): void;
  };
  Menu: {
    buildFromTemplate(template: readonly Record<string, unknown>[]): {
      popup(options?: { window?: ElectronBrowserWindowLike; callback?: () => void }): void;
    };
  };
  app?: {
    on?(event: string, listener: () => void): void;
    removeListener?(event: string, listener: () => void): void;
  };
}

interface SingletonSlot {
  dispose?: () => void;
}

function loadElectron(): ElectronLike | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("electron") as Partial<ElectronLike> | undefined;
    if (mod && mod.BrowserWindow && mod.screen && mod.ipcMain && mod.Menu) {
      return mod as ElectronLike;
    }
    return null;
  } catch {
    return null;
  }
}

function buildPreloadSource(): string {
  return `"use strict";
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("__tpFloat", {
  send: (payload) => ipcRenderer.send(${JSON.stringify(IPC_EVENT_CHANNEL)}, payload),
  onState: (cb) => ipcRenderer.on(${JSON.stringify(IPC_STATE_CHANNEL)}, (_ev, data) => cb(data)),
  onEye: (cb) => ipcRenderer.on(${JSON.stringify(IPC_EYE_CHANNEL)}, (_ev, data) => cb(data)),
});
`;
}

function buildFloatingHtml(): string {
  const safeCss = stylesCss.replace(/<\/style>/gi, "<\\/style>");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;" />
<title>Thought Pet</title>
<style>
${safeCss}
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: transparent !important;
  user-select: none;
  -webkit-user-select: none;
}
#root {
  position: relative;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.tp-float-dock {
  position: fixed;
  pointer-events: none;
  transition: opacity 0.25s ease;
}
.tp-float-dock[data-dim="true"] {
  opacity: 0.78;
}
.tp-float-dock[data-dim="true"]:hover {
  opacity: 1;
}
/* High-contrast bubble styling so text stays crisp over any bright or dark desktop app */
.tp-float-dock .tp-bubble {
  background: rgba(24, 27, 36, 0.96);
  color: #f6f4ee;
  border: 1.5px solid rgba(255, 255, 255, 0.22);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(0, 0, 0, 0.25);
}
.tp-float-dock .tp-bubble::after {
  background: rgba(24, 27, 36, 0.96);
  border-color: rgba(255, 255, 255, 0.22);
}
.tp-float-dock .tp-bubble-quote {
  color: #f8f6f0;
}
.tp-float-dock .tp-bubble-roast {
  color: #d6dbe6;
}
.tp-float-dock .tp-bubble-meta {
  color: #a6aec0;
}
.tp-float-dock .tp-hover-pill {
  background: rgba(20, 23, 31, 0.94);
  color: #f3f1ea;
  border-color: rgba(255, 255, 255, 0.16);
}
</style>
</head>
<body>
<div id="root">
  <div id="dock" class="tp-float-dock" data-dim="false" data-dragging="false">
    <div id="bubble-anchor" class="tp-bubble-anchor" data-align="right" data-side="above" style="display:none;">
      <div id="bubble" class="tp-bubble" data-mode="verbatim" data-font="comic" data-align="right" data-side="above" title="Click to dismiss"></div>
    </div>
    <button id="pet-btn" type="button" class="tp-pet-btn" title="Drag anywhere · Click to poke · Right-click for menu"></button>
    <div id="hover-pill" class="tp-hover-pill"></div>
  </div>
</div>
<script>
(() => {
  const host = window.__tpFloat;
  if (!host) return;

  const dock = document.getElementById("dock");
  const bubbleAnchor = document.getElementById("bubble-anchor");
  const bubble = document.getElementById("bubble");
  const petBtn = document.getElementById("pet-btn");
  const hoverPill = document.getElementById("hover-pill");

  let lastSvg = "";
  let dragging = false;
  let interactive = false;

  const setInteractive = (next) => {
    const val = Boolean(next || dragging);
    if (val === interactive) return;
    interactive = val;
    host.send({ type: "hit", interactive: val });
  };

  window.addEventListener("pointermove", (ev) => {
    if (dragging) {
      setInteractive(true);
      return;
    }
    const target = ev.target;
    const hit = target instanceof Element && Boolean(target.closest("#pet-btn, #bubble"));
    setInteractive(hit);
  }, { passive: true });

  document.addEventListener("mouseleave", () => {
    if (!dragging) setInteractive(false);
  });

  petBtn.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    dragging = true;
    dock.dataset.dragging = "true";
    setInteractive(true);
    try { petBtn.setPointerCapture(ev.pointerId); } catch {}
    host.send({ type: "drag-start" });
  });

  const endDrag = (ev) => {
    if (!dragging) return;
    dragging = false;
    interactive = false;
    dock.dataset.dragging = "false";
    try {
      if (ev && petBtn.hasPointerCapture(ev.pointerId)) {
        petBtn.releasePointerCapture(ev.pointerId);
      }
    } catch {}
    host.send({ type: "drag-end" });
  };

  petBtn.addEventListener("pointerup", endDrag);
  petBtn.addEventListener("pointercancel", endDrag);
  window.addEventListener("blur", () => endDrag(null));

  petBtn.addEventListener("contextmenu", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    interactive = false;
    host.send({ type: "contextmenu" });
  });

  bubble.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    host.send({ type: "dismiss" });
  });

  const esc = (s) => String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  host.onState((st) => {
    dock.style.setProperty("--tp-accent", st.accentColor || "#f59e0b");
    dock.style.left = st.localX + "px";
    dock.style.top = st.localY + "px";
    dock.style.width = st.petPx + "px";
    dock.style.height = st.petPx + "px";
    dock.dataset.dim = st.dim ? "true" : "false";
    dock.dataset.demo = st.demoRunning ? "true" : "false";

    petBtn.style.width = st.petPx + "px";
    petBtn.style.height = st.petPx + "px";
    petBtn.setAttribute("aria-label", st.name + " Thought Pet (" + st.mood + ")");

    if (st.svgHtml && st.svgHtml !== lastSvg) {
      lastSvg = st.svgHtml;
      petBtn.innerHTML = st.svgHtml;
    }

    hoverPill.textContent = st.demoRunning ? st.name + " · demo" : st.name;

    if (st.bubble) {
      bubbleAnchor.style.display = "";
      bubbleAnchor.dataset.align = st.align;
      bubbleAnchor.dataset.side = st.side;
      bubble.dataset.mode = st.bubble.kind;
      bubble.dataset.font = st.bubbleFont || "comic";
      bubble.dataset.align = st.align;
      bubble.dataset.side = st.side;

      let html = "";
      if (st.bubble.quote) {
        html += '<div class="tp-bubble-quote">&ldquo;' + esc(st.bubble.quote) + '&rdquo;</div>';
      }
      if (st.bubble.quote && st.bubble.roast) {
        html += '<div class="tp-bubble-divider"></div>';
      }
      if (st.bubble.roast) {
        html += '<div class="tp-bubble-roast">' + esc(st.bubble.roast) + '</div>';
      }
      if (st.bubble.status) {
        html += '<div class="tp-bubble-meta"><span class="tp-bubble-dot"></span><span>' + esc(st.bubble.status) + '</span></div>';
      }
      bubble.innerHTML = html;
    } else {
      bubbleAnchor.style.display = "none";
      bubble.innerHTML = "";
    }
  });

  host.onEye(({ ox, oy }) => {
    const svg = petBtn.querySelector("svg");
    if (!svg) return;
    svg.querySelectorAll(".tp-pupil").forEach((el) => {
      const bx = Number(el.dataset.cx || "0");
      const by = Number(el.dataset.cy || "0");
      el.setAttribute("cx", (bx + ox).toFixed(2));
      el.setAttribute("cy", (by + oy).toFixed(2));
    });
    svg.querySelectorAll(".tp-pupil-group").forEach((el) => {
      el.setAttribute("transform", "translate(" + ox.toFixed(2) + ", " + oy.toFixed(2) + ")");
    });
  });
})();
</script>
</body>
</html>
`;
}

function writeSupportFiles(): { preloadPath: string; htmlPath: string } {
  const dir = path.join(os.tmpdir(), "opencode-thought-pet-float");
  fs.mkdirSync(dir, { recursive: true });
  const preloadPath = path.join(dir, "preload-v1.cjs");
  const htmlPath = path.join(dir, "overlay-v1.html");
  fs.writeFileSync(preloadPath, buildPreloadSource(), "utf8");
  fs.writeFileSync(htmlPath, buildFloatingHtml(), "utf8");
  return { preloadPath, htmlPath };
}

export interface FloatingPetController {
  sync(input: FloatingPetSync, callerWindowId: number): boolean;
  resetPosition(): boolean;
  hide(): boolean;
  dispose(): void;
}

export function createFloatingPetController(opts: {
  readonly onAction: (action: FloatingPetAction, targetWindowId?: number) => void;
  readonly focusOwnerWindow: (windowId: number | null) => void;
  readonly log?: (level: "debug" | "info" | "warn" | "error", msg: string, data?: Record<string, unknown>) => void;
}): FloatingPetController {
  const electron = loadElectron();
  if (!electron) {
    return {
      sync: () => false,
      resetPosition: () => false,
      hide: () => false,
      dispose: () => {},
    };
  }

  // Ensure any stale floating window from a previous hot-reload instance is closed cleanly.
  const g = globalThis as Record<symbol, SingletonSlot | undefined>;
  if (g[FLOAT_SINGLETON_KEY]?.dispose) {
    try {
      g[FLOAT_SINGLETON_KEY]!.dispose!();
    } catch {
      // ignore
    }
  }

  let win: ElectronBrowserWindowLike | null = null;
  let winReady = false;
  let ownerWindowId: number | null = null;
  let lastSync: FloatingPetSync | null = null;
  let petX = -1;
  let petY = -1;
  let curWinX = 0;
  let curWinY = 0;
  let curLocalX = WIN_W - 24 - 88;
  let curLocalY = WIN_H - 22 - 88;
  let curAlign: "left" | "center" | "right" = "right";
  let curSide: "above" | "below" = "above";

  let dragging = false;
  let dragMoved = false;
  let dragStartCursor: ElectronScreenPoint = { x: 0, y: 0 };
  let dragStartPet: ElectronScreenPoint = { x: 0, y: 0 };
  let dragTimer: ReturnType<typeof setInterval> | null = null;

  let eyeTimer: ReturnType<typeof setInterval> | null = null;
  let lastCursorX = Number.NaN;
  let lastCursorY = Number.NaN;
  let disposed = false;

  const computeDefaultPetPos = (petPx: number): ElectronScreenPoint => {
    const wa = electron.screen.getPrimaryDisplay().workArea;
    return {
      x: Math.round(wa.x + wa.width - petPx - 28),
      y: Math.round(wa.y + wa.height - petPx - 28),
    };
  };

  const clampPetToNearestDisplay = (x: number, y: number, petPx: number): ElectronScreenPoint => {
    const wa = electron.screen.getDisplayNearestPoint({ x, y }).workArea;
    return {
      x: Math.max(wa.x + 8, Math.min(wa.x + wa.width - petPx - 8, Math.round(x))),
      y: Math.max(wa.y + 8, Math.min(wa.y + wa.height - petPx - 8, Math.round(y))),
    };
  };

  const computePlacement = (x: number, y: number, petPx: number) => {
    const wa = electron.screen.getDisplayNearestPoint({ x, y }).workArea;
    const centerX = x + petPx / 2;
    const align: "left" | "center" | "right" =
      centerX > wa.x + wa.width - 190
        ? "right"
        : centerX < wa.x + 190
          ? "left"
          : "center";
    const side: "above" | "below" = y < wa.y + 190 ? "below" : "above";

    const localX =
      align === "right"
        ? WIN_W - 20 - petPx
        : align === "left"
          ? 20
          : Math.round((WIN_W - petPx) / 2);
    const localY = side === "below" ? 20 : WIN_H - 22 - petPx;

    return {
      align,
      side,
      localX,
      localY,
      winX: Math.round(x - localX),
      winY: Math.round(y - localY),
    };
  };

  const pushStateToWindow = () => {
    if (!win || win.isDestroyed() || !winReady || !lastSync) return;
    const petPx = lastSync.petPx || 88;
    const placement = computePlacement(petX, petY, petPx);
    curAlign = placement.align;
    curSide = placement.side;
    curLocalX = placement.localX;
    curLocalY = placement.localY;
    if (placement.winX !== curWinX || placement.winY !== curWinY) {
      curWinX = placement.winX;
      curWinY = placement.winY;
      win.setPosition(curWinX, curWinY, false);
    }

    if (!win.webContents.isDestroyed()) {
      win.webContents.send(IPC_STATE_CHANNEL, {
        svgHtml: lastSync.svgHtml,
        accentColor: lastSync.accentColor,
        petPx,
        name: lastSync.name,
        mood: lastSync.mood,
        dim: lastSync.dim,
        poked: lastSync.poked,
        demoRunning: lastSync.demoRunning,
        bubbleFont: lastSync.bubbleFont,
        bubble: lastSync.bubble,
        localX: curLocalX,
        localY: curLocalY,
        align: curAlign,
        side: curSide,
      });
    }
  };

  const stopDrag = (emitResult: boolean) => {
    if (dragTimer) {
      clearInterval(dragTimer);
      dragTimer = null;
    }
    if (!dragging) return;
    dragging = false;
    const petPx = lastSync?.petPx ?? 88;
    if (emitResult) {
      if (dragMoved) {
        const clamped = clampPetToNearestDisplay(petX, petY, petPx);
        petX = clamped.x;
        petY = clamped.y;
        pushStateToWindow();
        opts.onAction({ type: "move", x: petX, y: petY }, ownerWindowId ?? undefined);
      } else {
        opts.onAction({ type: "poke" }, ownerWindowId ?? undefined);
      }
    }
    if (win && !win.isDestroyed()) {
      const cur = electron.screen.getCursorScreenPoint();
      const overPet =
        cur.x >= petX && cur.x <= petX + petPx && cur.y >= petY && cur.y <= petY + petPx;
      if (!overPet) {
        win.setIgnoreMouseEvents(true, { forward: true });
      }
    }
  };

  const syncEyeTimer = () => {
    const shouldRun = Boolean(
      win && !win.isDestroyed() && winReady && lastSync?.enabled && lastSync.eyeTracking,
    );
    if (shouldRun && !eyeTimer) {
      eyeTimer = setInterval(() => {
        if (!win || win.isDestroyed() || !winReady || !lastSync?.eyeTracking) return;
        const pt = electron.screen.getCursorScreenPoint();
        if (pt.x === lastCursorX && pt.y === lastCursorY) return;
        lastCursorX = pt.x;
        lastCursorY = pt.y;
        const petPx = lastSync.petPx || 88;
        const cx = petX + petPx / 2;
        const cy = petY + petPx / 2;
        const dx = pt.x - cx;
        const dy = pt.y - cy;
        const angle = Math.atan2(dy, dx);
        const dist = Math.min(2.6, Math.hypot(dx, dy) / 70);
        const ox = Math.cos(angle) * dist;
        const oy = Math.sin(angle) * dist;
        if (!win.webContents.isDestroyed()) {
          win.webContents.send(IPC_EYE_CHANNEL, { ox, oy });
        }
      }, 50);
    } else if (!shouldRun && eyeTimer) {
      clearInterval(eyeTimer);
      eyeTimer = null;
    }
  };

  const openNativeMenu = () => {
    if (!win || win.isDestroyed() || !lastSync) return;
    const m = lastSync.menu;
    const emit = (action: FloatingPetAction, focusApp = false) => {
      if (focusApp) opts.focusOwnerWindow(ownerWindowId);
      opts.onAction(action, ownerWindowId ?? undefined);
    };

    const template: Record<string, unknown>[] = [
      {
        label: "Character",
        submenu: [
          ...m.characters.map((c) => ({
            label: `${c.name} — ${c.tag}`,
            type: "radio",
            checked: m.character === c.id,
            click: () => emit({ type: "setCharacter", value: c.id }),
          })),
          { type: "separator" },
          {
            label: "+ Create Custom Pet…",
            click: () => emit({ type: "createCustom" }, true),
          },
        ],
      },
      {
        label: "Speech Mode",
        submenu: [
          {
            label: "Trace Highlights (Real Snippets)",
            type: "radio",
            checked: m.bubbleMode === "verbatim",
            click: () => emit({ type: "setBubbleMode", value: "verbatim" }),
          },
          {
            label: "Highlight + Roast",
            type: "radio",
            checked: m.bubbleMode === "hybrid",
            click: () => emit({ type: "setBubbleMode", value: "hybrid" }),
          },
          {
            label: "Character Roasts",
            type: "radio",
            checked: m.bubbleMode === "roast",
            click: () => emit({ type: "setBubbleMode", value: "roast" }),
          },
          {
            label: "Off (Face Only)",
            type: "radio",
            checked: m.bubbleMode === "off",
            click: () => emit({ type: "setBubbleMode", value: "off" }),
          },
          { type: "separator" },
          {
            label: "Frequency: Selective (Big Moments)",
            type: "radio",
            checked: m.traceFrequency === "selective",
            click: () => emit({ type: "setTraceFrequency", value: "selective" }),
          },
          {
            label: "Frequency: Balanced",
            type: "radio",
            checked: m.traceFrequency === "balanced",
            click: () => emit({ type: "setTraceFrequency", value: "balanced" }),
          },
          {
            label: "Frequency: Lively (Most Thoughts)",
            type: "radio",
            checked: m.traceFrequency === "lively",
            click: () => emit({ type: "setTraceFrequency", value: "lively" }),
          },
          { type: "separator" },
          {
            label: "Choose Curator Model…",
            click: () => emit({ type: "pickModel" }, true),
          },
        ],
      },
      {
        label: "Font",
        submenu: [
          { label: "Comic Bubble", type: "radio", checked: m.bubbleFont === "comic", click: () => emit({ type: "setBubbleFont", value: "comic" }) },
          { label: "Friendly Rounded", type: "radio", checked: m.bubbleFont === "rounded", click: () => emit({ type: "setBubbleFont", value: "rounded" }) },
          { label: "Noir Typewriter", type: "radio", checked: m.bubbleFont === "typewriter", click: () => emit({ type: "setBubbleFont", value: "typewriter" }) },
          { label: "Retro Mono", type: "radio", checked: m.bubbleFont === "pixel", click: () => emit({ type: "setBubbleFont", value: "pixel" }) },
          { label: "App Default", type: "radio", checked: m.bubbleFont === "system", click: () => emit({ type: "setBubbleFont", value: "system" }) },
        ],
      },
      {
        label: "Size",
        submenu: [
          { label: "Compact (68px)", type: "radio", checked: m.size === "compact", click: () => emit({ type: "setSize", value: "compact" }) },
          { label: "Normal (88px)", type: "radio", checked: m.size === "normal", click: () => emit({ type: "setSize", value: "normal" }) },
          { label: "Large (112px)", type: "radio", checked: m.size === "large", click: () => emit({ type: "setSize", value: "large" }) },
        ],
      },
      { type: "separator" },
      {
        label: "Float Above All Windows",
        type: "checkbox",
        checked: true,
        click: () => emit({ type: "toggleFloat" }),
      },
      {
        label: m.demoRunning ? "Stop Demo" : "Play Live Demo",
        click: () => emit({ type: "toggleDemo" }),
      },
      {
        label: "Open Settings…",
        click: () => emit({ type: "openSettings" }, true),
      },
      {
        label: "Reset Position",
        click: () => emit({ type: "resetPosition" }),
      },
      { type: "separator" },
      {
        label: "Hide Thought Pet",
        click: () => emit({ type: "hide" }),
      },
    ];

    try {
      const menu = electron.Menu.buildFromTemplate(template);
      menu.popup({
        window: win,
        callback: () => {
          if (win && !win.isDestroyed() && !dragging) {
            win.setIgnoreMouseEvents(true, { forward: true });
          }
        },
      });
    } catch (err) {
      opts.log?.("warn", "thought-pet floating menu failed", { error: String(err) });
    }
  };

  const onIpcEvent = (event: { sender: unknown }, raw: unknown) => {
    if (!win || win.isDestroyed() || event.sender !== win.webContents) return;
    if (!raw || typeof raw !== "object") return;
    const msg = raw as Record<string, unknown>;
    const type = String(msg.type ?? "");

    if (type === "hit") {
      const interactive = Boolean(msg.interactive) || dragging;
      if (interactive) {
        win.setIgnoreMouseEvents(false);
      } else {
        win.setIgnoreMouseEvents(true, { forward: true });
      }
      return;
    }

    if (type === "drag-start") {
      if (dragging) return;
      dragging = true;
      dragMoved = false;
      dragStartCursor = electron.screen.getCursorScreenPoint();
      dragStartPet = { x: petX, y: petY };
      win.setIgnoreMouseEvents(false);
      dragTimer = setInterval(() => {
        if (!win || win.isDestroyed() || !dragging) {
          stopDrag(false);
          return;
        }
        const cur = electron.screen.getCursorScreenPoint();
        const dx = cur.x - dragStartCursor.x;
        const dy = cur.y - dragStartCursor.y;
        if (!dragMoved && Math.hypot(dx, dy) > 4) dragMoved = true;
        if (dragMoved) {
          petX = Math.round(dragStartPet.x + dx);
          petY = Math.round(dragStartPet.y + dy);
          curWinX = Math.round(petX - curLocalX);
          curWinY = Math.round(petY - curLocalY);
          win.setPosition(curWinX, curWinY, false);
        }
      }, 16);
      return;
    }

    if (type === "drag-end") {
      stopDrag(true);
      return;
    }

    if (type === "dismiss") {
      opts.onAction({ type: "dismiss" }, ownerWindowId ?? undefined);
      return;
    }

    if (type === "contextmenu") {
      openNativeMenu();
    }
  };

  electron.ipcMain.on(IPC_EVENT_CHANNEL, onIpcEvent);

  const destroyWindow = () => {
    stopDrag(false);
    if (eyeTimer) {
      clearInterval(eyeTimer);
      eyeTimer = null;
    }
    winReady = false;
    if (win) {
      const ref = win;
      win = null;
      try {
        if (!ref.isDestroyed()) ref.destroy();
      } catch {
        // ignore
      }
    }
  };

  const ensureWindow = (): boolean => {
    if (disposed) return false;
    if (win && !win.isDestroyed()) return true;

    try {
      const { preloadPath, htmlPath } = writeSupportFiles();
      const petPx = lastSync?.petPx ?? 88;
      if (petX < 0 || petY < 0) {
        const def = computeDefaultPetPos(petPx);
        petX = def.x;
        petY = def.y;
      } else {
        const clamped = clampPetToNearestDisplay(petX, petY, petPx);
        petX = clamped.x;
        petY = clamped.y;
      }

      const placement = computePlacement(petX, petY, petPx);
      curAlign = placement.align;
      curSide = placement.side;
      curLocalX = placement.localX;
      curLocalY = placement.localY;
      curWinX = placement.winX;
      curWinY = placement.winY;

      const created = new electron.BrowserWindow({
        x: curWinX,
        y: curWinY,
        width: WIN_W,
        height: WIN_H,
        transparent: true,
        frame: false,
        hasShadow: false,
        resizable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        focusable: false,
        show: false,
        alwaysOnTop: true,
        acceptFirstMouse: true,
        backgroundColor: "#00000000",
        webPreferences: {
          preload: preloadPath,
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
          backgroundThrottling: false,
        },
      });

      created.setAlwaysOnTop(true, "floating");
      created.setVisibleOnAllWorkspaces?.(true, { visibleOnFullScreen: true });
      created.setIgnoreMouseEvents(true, { forward: true });

      win = created;
      winReady = false;

      created.webContents.once("did-finish-load", () => {
        if (disposed || win !== created || created.isDestroyed()) return;
        winReady = true;
        pushStateToWindow();
        if (lastSync?.enabled) {
          created.showInactive();
        }
        syncEyeTimer();
      });

      created.on("closed", () => {
        if (win === created) {
          win = null;
          winReady = false;
          syncEyeTimer();
        }
      });

      void created.loadFile(htmlPath).catch((err) => {
        opts.log?.("warn", "thought-pet floating window loadFile failed", {
          error: String(err),
        });
        destroyWindow();
      });

      return true;
    } catch (err) {
      opts.log?.("warn", "thought-pet floating window creation failed", {
        error: String(err),
      });
      destroyWindow();
      return false;
    }
  };

  const onBeforeQuit = () => {
    destroyWindow();
  };
  electron.app?.on?.("before-quit", onBeforeQuit);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    electron.ipcMain.removeListener(IPC_EVENT_CHANNEL, onIpcEvent);
    electron.app?.removeListener?.("before-quit", onBeforeQuit);
    destroyWindow();
    if (g[FLOAT_SINGLETON_KEY]?.dispose === dispose) {
      delete g[FLOAT_SINGLETON_KEY];
    }
  };

  g[FLOAT_SINGLETON_KEY] = { dispose };

  return {
    sync(input, callerWindowId) {
      if (disposed) return false;
      ownerWindowId = callerWindowId;
      lastSync = input;

      if (!input.enabled) {
        if (win && !win.isDestroyed()) {
          stopDrag(false);
          win.hide();
          syncEyeTimer();
        }
        return false;
      }

      if (!dragging) {
        if (input.posX >= 0 && input.posY >= 0) {
          const clamped = clampPetToNearestDisplay(input.posX, input.posY, input.petPx || 88);
          petX = clamped.x;
          petY = clamped.y;
        } else if (petX < 0 || petY < 0) {
          const def = computeDefaultPetPos(input.petPx || 88);
          petX = def.x;
          petY = def.y;
        }
      }

      const ok = ensureWindow();
      if (!ok) return false;

      if (win && !win.isDestroyed() && winReady) {
        pushStateToWindow();
        if (!win.isVisible()) {
          win.showInactive();
        }
        syncEyeTimer();
      }
      return true;
    },

    resetPosition() {
      const petPx = lastSync?.petPx ?? 88;
      const def = computeDefaultPetPos(petPx);
      petX = def.x;
      petY = def.y;
      pushStateToWindow();
      return true;
    },

    hide() {
      if (win && !win.isDestroyed()) {
        stopDrag(false);
        win.hide();
        syncEyeTimer();
      }
      return true;
    },

    dispose,
  };
}
