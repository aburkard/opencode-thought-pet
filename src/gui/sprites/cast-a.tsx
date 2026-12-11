import { For, Match, Show, Switch, createMemo } from "solid-js";
import type { JSX } from "solid-js";
import type { MoodId } from "../../core/types.js";

/* ============================================================================
   CAST A — Goldie, Sparky, Incog
   Every body renders inside the shared 140x140 viewBox and returns a single
   <g class="tp-body">. Gradient / clip ids are suffixed with the caller's uid
   so several sprites can coexist on one page.
   ============================================================================ */

export interface CastBodyProps {
  readonly mood: MoodId;
  readonly uid: string;
}

const INK = "#0d1017";
const FONT =
  "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, -apple-system, 'Segoe UI', sans-serif";

/* ---------- geometry helpers ---------- */

const n = (v: number): number => Math.round(v * 100) / 100;

/** Curvy four-point "Gemini" sparkle centred on (cx, cy). */
function gem(cx: number, cy: number, r: number, pinch = 0.12, belly = 0.38): string {
  const a = r * pinch;
  const b = r * belly;
  return [
    `M ${n(cx)} ${n(cy - r)}`,
    `C ${n(cx + a)} ${n(cy - b)} ${n(cx + b)} ${n(cy - a)} ${n(cx + r)} ${n(cy)}`,
    `C ${n(cx + b)} ${n(cy + a)} ${n(cx + a)} ${n(cy + b)} ${n(cx)} ${n(cy + r)}`,
    `C ${n(cx - a)} ${n(cy + b)} ${n(cx - b)} ${n(cy + a)} ${n(cx - r)} ${n(cy)}`,
    `C ${n(cx - b)} ${n(cy - a)} ${n(cx - a)} ${n(cy - b)} ${n(cx)} ${n(cy - r)} Z`,
  ].join(" ");
}

function heart(cx: number, cy: number, s: number): string {
  return [
    `M ${n(cx)} ${n(cy + 0.9 * s)}`,
    `C ${n(cx - 1.45 * s)} ${n(cy - 0.1 * s)} ${n(cx - 0.9 * s)} ${n(cy - 1.15 * s)} ${n(cx)} ${n(cy - 0.35 * s)}`,
    `C ${n(cx + 0.9 * s)} ${n(cy - 1.15 * s)} ${n(cx + 1.45 * s)} ${n(cy - 0.1 * s)} ${n(cx)} ${n(cy + 0.9 * s)} Z`,
  ].join(" ");
}

/** Archimedean-ish dizzy spiral centred on (cx, cy). */
function spiral(cx: number, cy: number, r: number, turns = 2.25): string {
  const steps = Math.round(turns * 14);
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * turns * Math.PI * 2;
    const rad = r * t;
    d += `${i === 0 ? "M" : "L"} ${n(cx + Math.cos(ang) * rad)} ${n(cy + Math.sin(ang) * rad)} `;
  }
  return d.trim();
}

/** Pin a CSS-animated element's pivot to an exact point in viewBox units. */
const pivot = (x: number, y: number): JSX.CSSProperties => ({
  "transform-box": "view-box",
  "transform-origin": `${x}px ${y}px`,
});

/* ---------- shared props ---------- */

function Sweat(p: { readonly x: number; readonly y: number; readonly s?: number }) {
  const s = p.s ?? 1;
  return (
    <g class="tp-sweat">
      <path
        d={`M ${p.x} ${p.y} C ${n(p.x + 0.6 * s)} ${n(p.y + 2.6 * s)} ${n(p.x + 5 * s)} ${n(p.y + 7 * s)} ${n(p.x + 5 * s)} ${n(p.y + 10.6 * s)} A ${5 * s} ${5 * s} 0 1 1 ${n(p.x - 5 * s)} ${n(p.y + 10.6 * s)} C ${n(p.x - 5 * s)} ${n(p.y + 7 * s)} ${n(p.x - 0.6 * s)} ${n(p.y + 2.6 * s)} ${p.x} ${p.y} Z`}
        fill="#7dd3fc"
        stroke={INK}
        stroke-width="1.7"
        stroke-linejoin="round"
      />
      <ellipse cx={n(p.x - 1.9 * s)} cy={n(p.y + 10.2 * s)} rx={n(1.1 * s)} ry={n(2 * s)} fill="#ffffff" opacity="0.85" />
    </g>
  );
}

function Bang(p: {
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly fill: string;
  readonly rot?: number;
}) {
  const s = p.s ?? 1;
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot ?? 0}) scale(${s})`}>
      <path
        d="M -4 -12 C -4 -14.2 4 -14.2 4 -12 L 2.1 3.4 C 2.1 5.2 -2.1 5.2 -2.1 3.4 Z"
        fill={p.fill}
        stroke={INK}
        stroke-width="2"
        stroke-linejoin="round"
      />
      <circle cx="0" cy="10.4" r="3.1" fill={p.fill} stroke={INK} stroke-width="2" />
      <path d="M -1.9 -11 L -1 0.5" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity="0.7" />
    </g>
  );
}

function Vein(p: { readonly x: number; readonly y: number; readonly s?: number }) {
  const d =
    "M -6.4 -2.5 Q -2.5 -2.5 -2.5 -6.4 M 2.5 -6.4 Q 2.5 -2.5 6.4 -2.5 M 6.4 2.5 Q 2.5 2.5 2.5 6.4 M -2.5 6.4 Q -2.5 2.5 -6.4 2.5";
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s ?? 1})`}>
      <g class="tp-spark">
        <path d={d} fill="none" stroke="#fff1f2" stroke-width="5.4" stroke-linecap="round" opacity="0.9" />
        <path d={d} fill="none" stroke="#7f1d1d" stroke-width="4" stroke-linecap="round" />
        <path d={d} fill="none" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round" />
      </g>
    </g>
  );
}

function Puff(p: { readonly x: number; readonly y: number; readonly s?: number }) {
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s ?? 1})`}>
      <path
        class="tp-spark"
        d="M -6 2.4 C -9.4 2.4 -9.8 -2.4 -6.6 -3 C -6.8 -6.6 -1.6 -7.8 0 -4.9 C 2 -7.3 6.8 -5.7 6.2 -2.6 C 9.4 -2.6 9.4 2.4 6 2.4 Z"
        fill="#f8fafc"
        stroke={INK}
        stroke-width="1.7"
        stroke-linejoin="round"
      />
    </g>
  );
}

function Scribble(p: { readonly x: number; readonly y: number; readonly s?: number }) {
  const pink =
    "M -24 4 C -28 -8 -12 -12 -10 -2 C -8 8 -22 8 -17 -3 C -12 -13 4 -12 5 -2 C 6 8 -8 9 -4 -2 C 0 -12 18 -12 20 -2 C 22 7 10 9 12 0";
  const cyan =
    "M -20 -4 C -14 -14 -2 -8 -8 2 C -13 10 -1 10 2 1 C 5 -9 16 -11 14 0 C 12 9 22 8 24 1 C 25 -3 21 -6 18 -4";
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s ?? 1})`}>
      <path d={pink} fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
      <path d={cyan} fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
      <path d={pink} fill="none" stroke="#f472b6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      <path d={cyan} fill="none" stroke="#22d3ee" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      <circle class="tp-spark" cx="-29" cy="-6" r="1.7" fill="#f472b6" />
      <circle class="tp-spark" cx="29" cy="-7" r="1.7" fill="#22d3ee" />
    </g>
  );
}

function Bulb(p: { readonly x: number; readonly y: number; readonly s?: number }) {
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s ?? 1})`}>
      <circle class="tp-aura" cx="0" cy="-0.5" r="14" fill="#fde047" fill-opacity="0.7" />
      <g class="tp-spark">
        <path d="M -12.5 -6 L -16.5 -8.4 M 12.5 -6 L 16.5 -8.4 M -13.6 2 L -17.8 2.6 M 13.6 2 L 17.8 2.6 M -7 -11.4 L -9 -14.4 M 7 -11.4 L 9 -14.4" fill="none" stroke={INK} stroke-width="3.6" stroke-linecap="round" />
        <path d="M -12.5 -6 L -16.5 -8.4 M 12.5 -6 L 16.5 -8.4 M -13.6 2 L -17.8 2.6 M 13.6 2 L 17.8 2.6 M -7 -11.4 L -9 -14.4 M 7 -11.4 L 9 -14.4" fill="none" stroke="#fde047" stroke-width="1.9" stroke-linecap="round" />
      </g>
      <rect x="-3.7" y="6.4" width="7.4" height="5" rx="1.3" fill="#94a3b8" stroke={INK} stroke-width="1.7" />
      <path d="M -3.4 9 L 3.4 9" stroke={INK} stroke-width="1.1" />
      <path
        d="M -4 7 C -9.4 3.4 -10 -8.6 0 -8.6 C 10 -8.6 9.4 3.4 4 7 Z"
        fill="#fde047"
        stroke={INK}
        stroke-width="2"
        stroke-linejoin="round"
      />
      <path d="M -4 7 C -6.6 5 -7.6 2.4 -7.8 0 C -3 3.4 3 3.4 7.8 0 C 7.6 2.4 6.6 5 4 7 Z" fill="#f59e0b" opacity="0.75" />
      <path d="M -2.6 4.6 L -1.5 0.4 L 0 3 L 1.5 0.4 L 2.6 4.6" fill="none" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round" />
      <path d="M -5.4 -2.4 C -5.2 -4.8 -3.6 -6.4 -1.6 -6.8" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" />
    </g>
  );
}

function Magnifier(p: {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly hx: number;
  readonly hy: number;
  readonly metal?: string;
  readonly grip?: string;
}) {
  const dx = p.hx - p.x;
  const dy = p.hy - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const sx = p.x + (dx / len) * (p.r + 1);
  const sy = p.y + (dy / len) * (p.r + 1);
  const mx = p.x + (dx / len) * (p.r + 4.5);
  const my = p.y + (dy / len) * (p.r + 4.5);
  return (
    <g>
      <line x1={n(sx)} y1={n(sy)} x2={p.hx} y2={p.hy} stroke={INK} stroke-width="7" stroke-linecap="round" />
      <line x1={n(sx)} y1={n(sy)} x2={p.hx} y2={p.hy} stroke={p.grip ?? "#92400e"} stroke-width="3.6" stroke-linecap="round" />
      <line x1={n(sx)} y1={n(sy)} x2={n(mx)} y2={n(my)} stroke={p.metal ?? "#e2e8f0"} stroke-width="3.6" />
      <circle cx={p.x} cy={p.y} r={p.r} fill="#bae6fd" fill-opacity="0.24" stroke={INK} stroke-width="5.6" />
      <circle cx={p.x} cy={p.y} r={p.r} fill="none" stroke={p.metal ?? "#e2e8f0"} stroke-width="2.4" />
      <path
        d={`M ${n(p.x - p.r * 0.64)} ${n(p.y - p.r * 0.22)} A ${n(p.r * 0.68)} ${n(p.r * 0.68)} 0 0 1 ${n(p.x - p.r * 0.18)} ${n(p.y - p.r * 0.66)}`}
        fill="none"
        stroke="#ffffff"
        stroke-width="1.9"
        stroke-linecap="round"
        opacity="0.95"
      />
    </g>
  );
}

/* ============================================================================
   1. GOLDIE — "The Golden Retriever of Models"
   ============================================================================ */

const G_FUR_LINE = "#b45309";
const G_BROW = "#7c2d12";

function PupEye(p: {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly rx?: number;
  readonly ry?: number;
  readonly iris?: number;
  readonly pupil?: number;
  readonly dx?: number;
  readonly dy?: number;
  readonly track?: boolean;
  readonly lid?: number;
  readonly lidTilt?: number;
  readonly shine?: number;
  readonly wet?: boolean;
}) {
  const rx = p.rx ?? 6.6;
  const ry = p.ry ?? 7.6;
  const iris = p.iris ?? 4.9;
  const pupil = p.pupil ?? iris * 0.58;
  const ix = p.x + (p.dx ?? 0);
  const iy = p.y + (p.dy ?? 0);
  const shine = p.shine ?? 1;
  const lidH = p.lid ? 2 * ry * p.lid : 0;
  return (
    <g>
      <clipPath id={p.id}>
        <ellipse cx={p.x} cy={p.y} rx={rx} ry={ry} />
      </clipPath>
      <ellipse cx={p.x} cy={p.y} rx={rx} ry={ry} fill="#fffdf6" />
      <g clip-path={`url(#${p.id})`}>
        <ellipse cx={p.x} cy={n(p.y - ry * 0.86)} rx={rx} ry={n(ry * 0.5)} fill="#d9c3a0" opacity="0.6" />
        <g class={p.track ? "tp-pupil-group" : undefined} data-cx={ix} data-cy={iy}>
          <circle cx={ix} cy={iy} r={iris} fill="#4a2206" />
          <ellipse cx={ix} cy={n(iy + iris * 0.46)} rx={n(iris * 0.68)} ry={n(iris * 0.4)} fill="#c2660c" opacity="0.9" />
          <circle cx={ix} cy={iy} r={pupil} fill="#120a05" />
          <circle cx={n(ix - iris * 0.36)} cy={n(iy - iris * 0.42)} r={n(iris * 0.36 * shine)} fill="#ffffff" />
          <circle cx={n(ix + iris * 0.42)} cy={n(iy + iris * 0.44)} r={n(iris * 0.16 * shine)} fill="#ffffff" opacity="0.92" />
        </g>
        <Show when={p.wet}>
          <ellipse cx={p.x} cy={n(p.y + ry * 0.86)} rx={n(rx * 0.86)} ry={n(ry * 0.26)} fill="#bae6fd" opacity="0.9" />
        </Show>
        <Show when={p.lid}>
          <g transform={`rotate(${p.lidTilt ?? 0} ${p.x} ${p.y})`}>
            <rect x={n(p.x - rx - 4)} y={n(p.y - ry - 8)} width={n(2 * rx + 8)} height={n(8 + lidH)} fill="#f4ac17" />
            <line x1={n(p.x - rx - 4)} y1={n(p.y - ry + lidH)} x2={n(p.x + rx + 4)} y2={n(p.y - ry + lidH)} stroke={INK} stroke-width="2.6" />
          </g>
        </Show>
      </g>
      <ellipse cx={p.x} cy={p.y} rx={rx} ry={ry} fill="none" stroke={INK} stroke-width="2.1" />
      <Show when={!p.lid}>
        <path
          d={`M ${n(p.x - rx * 0.95)} ${n(p.y - ry * 0.32)} A ${rx} ${ry} 0 0 1 ${n(p.x + rx * 0.95)} ${n(p.y - ry * 0.32)}`}
          fill="none"
          stroke={INK}
          stroke-width="3"
          stroke-linecap="round"
        />
      </Show>
    </g>
  );
}

const G_EAR = "M 49 41 C 40 37 30 43 28 55 C 26 66 28 77 35 79.5 C 42 81 45 73 45.6 64 C 46.2 55 50.4 47 49 41 Z";

function GoldieEar(p: {
  readonly right?: boolean;
  readonly angle: number;
  readonly scale?: number;
  readonly perk: boolean;
  readonly fill: string;
}) {
  return (
    <g transform={p.right ? "translate(140 0) scale(-1 1)" : undefined}>
      <g transform={`translate(48 42) rotate(${p.angle}) scale(${p.scale ?? 1}) translate(-48 -42)`}>
        <g class={p.perk ? "tp-ear-perk" : undefined} style={pivot(48, 42)}>
          <path d={G_EAR} fill={p.fill} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
          <path d="M 44 45 C 38 44 34 48 32.5 55 C 31 63 32 71 35.5 75 C 39.5 76 41.5 70 42.5 63 C 43.5 56 46.5 50 44 45 Z" fill="#92400e" opacity="0.32" />
          <path d="M 31.6 55 C 30.4 62 31 70 34 75" fill="none" stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round" opacity="0.75" />
          <path d="M 36 78.2 L 36.6 74.6 M 40 77.6 L 39.8 74.4" fill="none" stroke={INK} stroke-width="1.3" stroke-linecap="round" opacity="0.7" />
        </g>
      </g>
    </g>
  );
}

const G_TAIL =
  "M 48 112 C 38 108 31 100 28 88 C 27 83 21 82 19 87 C 17 93 18 99 21 104 L 18 105 C 20 110 23 114 27 117 L 25 120 C 30 123 36 124 42 123 L 46 122 Z";

function GoldieFrontLeg(p: { readonly right?: boolean }) {
  return (
    <g transform={p.right ? "translate(140 0) scale(-1 1)" : undefined}>
      <path d="M 58.5 98 L 57.5 119 C 57 124 59.5 127.5 63.5 127.5 C 67.5 127.5 69.3 124.5 69 120 L 68.5 98 Z" fill="#fcd34d" />
      <path d="M 57.6 119.4 C 57 124 59.5 127.5 63.5 127.5 C 67.5 127.5 69.3 124.5 69 120.4 C 65.5 118.2 61 118 57.6 119.4 Z" fill="#fff7d6" />
      <path d="M 58.5 98 L 57.5 119 C 57 124 59.5 127.5 63.5 127.5 C 67.5 127.5 69.3 124.5 69 120 L 68.5 98" fill="none" stroke={INK} stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" />
      <path d="M 61.6 124 L 61.6 127 M 65.4 124 L 65.4 127" fill="none" stroke={INK} stroke-width="1.4" stroke-linecap="round" />
    </g>
  );
}

function GoldieRaisedPaw(p: { readonly left?: boolean }) {
  return (
    <g transform={p.left ? "translate(140 0) scale(-1 1)" : undefined}>
      <path d="M 76 111 C 75 104 77 98 78 95 C 76.5 91 78.5 86.5 83 86.5 C 87.5 86.5 89.5 90.5 88.5 94.5 C 88 101 86 107 84 112 Z" fill="#fcd34d" />
      <path d="M 78 95 C 76.5 91 78.5 86.5 83 86.5 C 87.5 86.5 89.5 90.5 88.5 94.5 C 85 96.8 81 96.8 78 95 Z" fill="#fff7d6" />
      <path d="M 76 111 C 75 104 77 98 78 95 C 76.5 91 78.5 86.5 83 86.5 C 87.5 86.5 89.5 90.5 88.5 94.5 C 88 101 86 107 84 112" fill="none" stroke={INK} stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" />
      <path d="M 81.2 87.2 L 81.2 90.4 M 85 87.6 L 85 90.6" fill="none" stroke={INK} stroke-width="1.4" stroke-linecap="round" />
    </g>
  );
}

export function GoldieBody(props: CastBodyProps) {
  const m = () => props.mood;
  const id = (name: string) => `gd-${name}-${props.uid}`;
  const url = (name: string) => `url(#${id(name)})`;

  const tailFast = () => m() === "hyped" || m() === "eureka" || m() === "working";
  const tailLow = () => m() === "spiral" || m() === "frustrated";
  const tailClass = () => (tailFast() ? "tp-wag-fast" : tailLow() ? undefined : "tp-wag");
  const pawUp = () => m() === "thinking" || m() === "detective";
  const pawUpLeft = () => m() === "waiting";
  const golden = () => m() === "eureka";
  const glowing = () => m() === "hyped" || m() === "eureka";

  const headTransform = () => {
    switch (m()) {
      case "thinking":
        return "rotate(-9 70 88)";
      case "working":
        return "rotate(5 70 88)";
      case "hyped":
        return "translate(0 -2)";
      case "eureka":
        return "rotate(-3 70 88) translate(0 -1)";
      case "double-take":
        return "rotate(4 70 88) translate(0 -1)";
      case "spiral":
        return "rotate(3 70 88)";
      case "detective":
        return "rotate(-5 70 88)";
      case "frustrated":
        return "translate(0 2)";
      case "smug-relief":
        return "rotate(6 70 88)";
      case "waiting":
        return "rotate(9 70 88)";
      default:
        return "rotate(-2 70 88)";
    }
  };

  /** [left angle, right angle, left scale, right scale] — positive lifts the ear outward. */
  const ears = (): readonly [number, number, number, number] => {
    switch (m()) {
      case "thinking":
        return [3, 16, 1, 1];
      case "working":
        return [9, 9, 1, 1];
      case "hyped":
        return [100, 100, 0.92, 0.92];
      case "eureka":
        return [46, 46, 1, 1];
      case "double-take":
        return [150, 20, 0.82, 1];
      case "spiral":
        return [50, 50, 0.94, 0.94];
      case "frustrated":
        return [27, 27, 0.84, 0.84];
      case "smug-relief":
        return [5, 5, 1, 1];
      case "waiting":
        return [0, 28, 1, 1];
      default:
        return [0, 0, 1, 1];
    }
  };
  const earPerk = () =>
    m() === "idle" || m() === "thinking" || m() === "working" || m() === "waiting" || m() === "detective" || m() === "smug-relief";

  return (
    <g class="tp-body">
      <defs>
        <radialGradient id={id("fur")} cx="36%" cy="26%" r="82%">
          <stop offset="0%" stop-color="#fde68a" />
          <stop offset="38%" stop-color="#fbbf24" />
          <stop offset="100%" stop-color="#d97706" />
        </radialGradient>
        <linearGradient id={id("coat")} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stop-color="#fbbf24" />
          <stop offset="100%" stop-color="#d97706" />
        </linearGradient>
        <linearGradient id={id("ear")} x1="70%" y1="0%" x2="30%" y2="100%">
          <stop offset="0%" stop-color="#e08a0b" />
          <stop offset="55%" stop-color="#c2660c" />
          <stop offset="100%" stop-color="#92400e" />
        </linearGradient>
        <radialGradient id={id("cream")} cx="42%" cy="30%" r="80%">
          <stop offset="0%" stop-color="#fffdf5" />
          <stop offset="60%" stop-color="#fef3c7" />
          <stop offset="100%" stop-color="#fcdf9a" />
        </radialGradient>
        <linearGradient id={id("collar")} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#818cf8" />
          <stop offset="50%" stop-color="#6366f1" />
          <stop offset="100%" stop-color="#7c3aed" />
        </linearGradient>
        <linearGradient id={id("tag")} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stop-color={golden() ? "#fef9c3" : "#38bdf8"} />
          <stop offset="55%" stop-color={golden() ? "#fde047" : "#818cf8"} />
          <stop offset="100%" stop-color={golden() ? "#f59e0b" : "#a855f7"} />
        </linearGradient>
        <radialGradient id={id("tagglow")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color={golden() ? "#fde047" : "#a5b4fc"} stop-opacity="0.95" />
          <stop offset="100%" stop-color={golden() ? "#f59e0b" : "#818cf8"} stop-opacity="0" />
        </radialGradient>
        <radialGradient id={id("halo")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color={golden() ? "#fde047" : "#fbbf24"} stop-opacity="0.55" />
          <stop offset="60%" stop-color={golden() ? "#fbbf24" : "#f472b6"} stop-opacity="0.2" />
          <stop offset="100%" stop-color="#a855f7" stop-opacity="0" />
        </radialGradient>
        <linearGradient id={id("tongue")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fda4af" />
          <stop offset="100%" stop-color="#f43f5e" />
        </linearGradient>
        <linearGradient id={id("shade")} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#312e81" />
          <stop offset="55%" stop-color="#0f172a" />
          <stop offset="100%" stop-color="#020617" />
        </linearGradient>
        <linearGradient id={id("neon")} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#22d3ee" />
          <stop offset="50%" stop-color="#818cf8" />
          <stop offset="100%" stop-color="#e879f9" />
        </linearGradient>
        <linearGradient id={id("tweed")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#a8794a" />
          <stop offset="100%" stop-color="#7a5230" />
        </linearGradient>
      </defs>

      {/* Joy halo */}
      <Show when={glowing()}>
        <circle class="tp-aura" cx="70" cy="74" r="60" fill={url("halo")} />
      </Show>

      {/* ---------- Feathery tail (pivots at the rump) ---------- */}
      <g transform={tailLow() ? "translate(46 118) rotate(-24) scale(0.84) translate(-46 -118)" : undefined}>
        <Show when={tailFast()}>
          <path d={G_TAIL} fill="#fbbf24" opacity="0.3" transform="rotate(-17 46 118)" />
          <path d={G_TAIL} fill="#fbbf24" opacity="0.3" transform="rotate(15 46 118)" />
          <path d="M 13 101 C 10 94 11 86 15 80 M 9 108 C 6.5 103 6.5 98 8 94 M 31 78 C 35 77 39 78.5 42 81" fill="none" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round" opacity="0.85" />
        </Show>
        <g class={tailClass()} style={pivot(46, 118)}>
          <path d={G_TAIL} fill={url("coat")} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
          <path d="M 45 120.5 C 37 121.5 30 118.5 25 111.5 C 31 114.5 38 114.5 45 113 Z" fill="#fef3c7" opacity="0.9" />
          <path d="M 30.5 91 C 32 98 35.5 104 41 108.5" fill="none" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round" opacity="0.9" />
          <path d="M 22.5 89 C 22 94 23 98.5 25 102" fill="none" stroke={G_FUR_LINE} stroke-width="1.4" stroke-linecap="round" opacity="0.7" />
        </g>
      </g>

      {/* ---------- Sitting body ---------- */}
      <path
        d="M 54 84 C 47 90 43 98 42 106 C 36 109 33 116 35 122 C 36 126 41 127 47 127 L 93 127 C 99 127 104 126 105 122 C 107 116 104 109 98 106 C 97 98 93 90 86 84 Z"
        fill={url("coat")}
        stroke={INK}
        stroke-width="2.6"
        stroke-linejoin="round"
      />
      <path d="M 86 85.5 C 92 91 95.8 98.5 96.8 106.8 C 102.5 109.6 105 116 103.6 121.4 C 103 124.6 99.6 125.6 94 125.7 L 86 125.7 C 91 115 90.5 98 83 86 Z" fill="#b45309" opacity="0.3" />
      <path d="M 45.5 104 C 46.6 97.5 49.6 91.6 54.6 86.4" fill="none" stroke="#fde68a" stroke-width="1.7" stroke-linecap="round" opacity="0.85" />
      <path d="M 43 107 C 49 109 53 115 51 123 M 97 107 C 91 109 87 115 89 123" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" opacity="0.85" />
      {/* hind feet */}
      <ellipse cx="45" cy="123.6" rx="8.6" ry="4.1" fill="#fcd34d" stroke={INK} stroke-width="2.2" />
      <ellipse cx="95" cy="123.6" rx="8.6" ry="4.1" fill="#f5b524" stroke={INK} stroke-width="2.2" />
      <path d="M 41 122.4 L 41 126 M 45 122 L 45 126.6 M 99 122.4 L 99 126 M 95 122 L 95 126.6" fill="none" stroke={INK} stroke-width="1.3" stroke-linecap="round" />

      <Show when={!pawUpLeft()}>
        <GoldieFrontLeg />
      </Show>
      <Show when={!pawUp()}>
        <GoldieFrontLeg right />
      </Show>

      {/* cream chest fluff */}
      <path
        d="M 55 88 C 54 97 56 106 61 110 L 63.5 106.5 L 66.5 113 L 70 107.5 L 73.5 113 L 76.5 106.5 L 79 110 C 84 106 86 97 85 88 Z"
        fill={url("cream")}
        stroke={INK}
        stroke-width="2"
        stroke-linejoin="round"
      />
      <path d="M 62 100 L 63.4 103.4 M 77.6 100 L 76.4 103.4 M 70 101 L 70 104.4" fill="none" stroke="#e7c873" stroke-width="1.3" stroke-linecap="round" />

      {/* ---------- Neon collar + Gemini sparkle tag ---------- */}
      <path d="M 51 88.5 Q 70 100.5 89 88.5" fill="none" stroke="#818cf8" stroke-width="11.5" stroke-linecap="round" opacity="0.32" />
      <path d="M 51 88.5 Q 70 100.5 89 88.5" fill="none" stroke={INK} stroke-width="8.4" stroke-linecap="round" />
      <path d="M 51 88.5 Q 70 100.5 89 88.5" fill="none" stroke={url("collar")} stroke-width="4.8" stroke-linecap="round" />
      <path d="M 53 88.6 Q 70 98.6 87 88.6" fill="none" stroke="#c7d2fe" stroke-width="1.1" stroke-linecap="round" opacity="0.9" />
      <Show when={golden()}>
        <circle class="tp-flash" cx="70" cy="106.5" r="13" fill="none" stroke="#fde047" stroke-width="2.4" />
      </Show>
      <circle class="tp-aura" cx="70" cy="106.5" r={golden() ? 17 : 12.5} fill={url("tagglow")} />
      <circle cx="70" cy="98.6" r="2" fill="#e2e8f0" stroke={INK} stroke-width="1.4" />
      <path d={golden() ? gem(70, 107, 9.4) : gem(70, 106.5, 7.6)} fill={url("tag")} stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
      <path d={golden() ? gem(68.6, 105.4, 3.4) : gem(68.8, 105.2, 2.7)} fill="#ffffff" opacity="0.85" />

      <Show when={pawUp()}>
        <GoldieRaisedPaw />
      </Show>
      <Show when={pawUpLeft()}>
        <GoldieRaisedPaw left />
      </Show>

      {/* ---------- Head ---------- */}
      <g transform={headTransform()}>
        {/* tuft */}
        <path d="M 62 39 C 61.5 33 65.5 30.6 67.6 34.4 C 68.6 30.4 73 29.8 74 34.2 C 76.4 31.6 79.4 33.6 78 39 Z" fill="#fbbf24" stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
        <path
          d="M 70 36 C 89 36 103 47 103 63 C 103 70 101 76 97 80.5 L 101 82.5 C 97 85.5 93 86.5 89.5 86 C 84 89 77 90.5 70 90.5 C 63 90.5 56 89 50.5 86 C 47 86.5 43 85.5 39 82.5 L 43 80.5 C 39 76 37 70 37 63 C 37 47 51 36 70 36 Z"
          fill={url("fur")}
          stroke={INK}
          stroke-width="2.6"
          stroke-linejoin="round"
        />
        {/* cel shadow + rim light */}
        <path d="M 101.4 60 C 101.6 69 99.6 75.4 95.4 80 L 98.4 82 C 95 84.4 92 85 89.2 84.6 C 84 87.6 77 89 70 89 C 66 89 62 88.5 58.4 87.6 C 74 87 90 78 95.6 62 C 97 58 97.4 52 96 48 C 99.6 51.6 101.2 55.6 101.4 60 Z" fill="#c2660c" opacity="0.34" />
        <path d="M 41 54 C 44 45.6 52.4 40 62 38.6" fill="none" stroke="#fff7d6" stroke-width="1.9" stroke-linecap="round" opacity="0.85" />
        {/* blaze + muzzle */}
        <path d="M 70 62 C 67.4 56 68 49 70 44 C 72 49 72.6 56 70 62 Z" fill="#fef3c7" opacity="0.8" />
        <path
          d="M 70 61 C 75 63 85.5 66 85.5 76 C 85.5 84 78.5 88.6 70 88.6 C 61.5 88.6 54.5 84 54.5 76 C 54.5 66 65 63 70 61 Z"
          fill={url("cream")}
          stroke="#d99a2b"
          stroke-width="1.1"
          stroke-opacity="0.7"
        />

        <GoldieEar angle={ears()[0]} scale={ears()[2]} perk={earPerk()} fill={url("ear")} />
        <GoldieEar right angle={ears()[1]} scale={ears()[3]} perk={earPerk()} fill={url("ear")} />

        {/* ---------- Faces ---------- */}
        <Switch>
          {/* ===== THINKING ===== */}
          <Match when={m() === "thinking"}>
            <PupEye id={id("eL")} x={56.5} y={59} dx={1.3} dy={-1.6} track />
            <PupEye id={id("eR")} x={83.5} y={58.4} ry={8} dx={1.3} dy={-1.6} track />
            <path d="M 50.6 48.6 L 61.6 48.2" fill="none" stroke={G_BROW} stroke-width="2.6" stroke-linecap="round" />
            <path d="M 78 44.2 Q 84 39.6 89.6 43.6" fill="none" stroke={G_BROW} stroke-width="2.6" stroke-linecap="round" />
            <GoldieNose />
            <path d="M 70 75.4 L 70 78.6 M 64 79.6 Q 67 82 70 78.8 Q 73 82 76 79.6" fill="none" stroke={INK} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M 67.9 80.4 C 67.6 84.8 72.4 84.8 72.1 80.4 Q 70 79 67.9 80.4 Z" fill={url("tongue")} stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
          </Match>

          {/* ===== WORKING ===== */}
          <Match when={m() === "working"}>
            <PupEye id={id("eL")} x={56.5} y={59} iris={4.4} dy={1} lid={0.2} track />
            <PupEye id={id("eR")} x={83.5} y={59} iris={4.4} dy={1} lid={0.2} track />
            <path d="M 49.6 44.6 L 61 46.8 M 90.4 44.6 L 79 46.8" fill="none" stroke={G_BROW} stroke-width="2.6" stroke-linecap="round" />
            {/* round nerd specs */}
            <circle cx="56.5" cy="59.4" r="9.6" fill="#e0f2fe" fill-opacity="0.2" stroke={INK} stroke-width="2.7" />
            <circle cx="83.5" cy="59.4" r="9.6" fill="#e0f2fe" fill-opacity="0.2" stroke={INK} stroke-width="2.7" />
            <circle cx="56.5" cy="59.4" r="9.6" fill="none" stroke="#38bdf8" stroke-width="0.9" />
            <circle cx="83.5" cy="59.4" r="9.6" fill="none" stroke="#38bdf8" stroke-width="0.9" />
            <path d="M 66 58 Q 70 55.4 74 58" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
            <path d="M 50.4 54.6 L 53.6 51.8 M 77.4 54.6 L 80.6 51.8" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.95" />
            <GoldieNose />
            <path d="M 70 75.4 L 70 78.4 M 63 79 Q 67 82.6 70 78.8 Q 73.4 82.6 77.6 78.6" fill="none" stroke={INK} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M 72.6 81 C 72.4 86 78.6 86.2 78.4 80.4 Q 75.6 82.6 72.6 81 Z" fill={url("tongue")} stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
          </Match>

          {/* ===== HYPED ===== */}
          <Match when={m() === "hyped"}>
            <For each={[56, 84]}>
              {(x) => (
                <g>
                  <circle cx={x} cy="58" r="9.2" fill="#2a1304" stroke={INK} stroke-width="2.3" />
                  <ellipse cx={x} cy="63.4" rx="6.4" ry="3" fill="#f59e0b" opacity="0.85" />
                  <path class="tp-spark" d={gem(x - 1, 56.4, 5.6, 0.16, 0.42)} fill="#ffffff" />
                  <circle cx={x + 4} cy="62.6" r="1.6" fill="#ffffff" />
                  <circle cx={x - 4.6} cy="62.6" r="0.9" fill="#fde68a" />
                </g>
              )}
            </For>
            <path d="M 48.6 43.6 Q 55 38.6 61.6 42.6 M 91.4 43.6 Q 85 38.6 78.4 42.6" fill="none" stroke={G_BROW} stroke-width="2.6" stroke-linecap="round" />
            <ellipse cx="48.6" cy="71" rx="5" ry="2.9" fill="#fb7185" opacity="0.5" />
            <ellipse cx="91.4" cy="71" rx="5" ry="2.9" fill="#fb7185" opacity="0.5" />
            <path
              d="M 58.4 77 Q 64 80.6 70 77 Q 76 80.6 81.6 77 C 82.2 86.4 77 93 70 93 C 63 93 57.8 86.4 58.4 77 Z"
              fill="#5b1020"
              stroke={INK}
              stroke-width="2.3"
              stroke-linejoin="round"
            />
            <path d="M 60.4 78.6 Q 64.4 81.4 67.4 79.4 L 66.6 82.4 Q 63 83 60.8 81.2 Z M 79.6 78.6 Q 75.6 81.4 72.6 79.4 L 73.4 82.4 Q 77 83 79.2 81.2 Z" fill="#ffffff" />
            <path
              d="M 64.4 86.4 C 64.4 83.6 75.6 83.6 75.6 86.4 C 76.2 93.4 74.2 99 70 99 C 65.8 99 63.8 93.4 64.4 86.4 Z"
              fill={url("tongue")}
              stroke={INK}
              stroke-width="2"
              stroke-linejoin="round"
            />
            <path d="M 70 86.6 L 70 94.4" fill="none" stroke="#be123c" stroke-width="1.3" stroke-linecap="round" />
            <ellipse cx="67.2" cy="88.4" rx="1.3" ry="2" fill="#ffffff" opacity="0.6" />
            <GoldieNose />
          </Match>

          {/* ===== EUREKA ===== */}
          <Match when={m() === "eureka"}>
            <For each={[56.5, 83.5]}>
              {(x) => (
                <g>
                  <ellipse cx={x} cy="58.6" rx="7.4" ry="8.4" fill="#fffdf6" stroke={INK} stroke-width="2.2" />
                  <circle cx={x} cy="58.8" r="6" fill="#4a2206" />
                  <path class="tp-spark" d={gem(x, 58.8, 5.6, 0.2, 0.46)} fill="#fde047" />
                  <circle cx={x} cy="58.8" r="1.5" fill="#ffffff" />
                  <circle cx={x + 3.6} cy="62.2" r="0.9" fill="#ffffff" />
                </g>
              )}
            </For>
            <path d="M 49.6 45 Q 56 40.4 62.4 44.2 M 90.4 45 Q 84 40.4 77.6 44.2" fill="none" stroke={G_BROW} stroke-width="2.6" stroke-linecap="round" />
            <ellipse cx="49" cy="71" rx="4.6" ry="2.6" fill="#fb7185" opacity="0.45" />
            <ellipse cx="91" cy="71" rx="4.6" ry="2.6" fill="#fb7185" opacity="0.45" />
            <path
              d="M 58.6 77.4 Q 70 81 81.4 77.4 C 81.4 84.6 76.4 88.4 70 88.4 C 63.6 88.4 58.6 84.6 58.6 77.4 Z"
              fill="#5b1020"
              stroke={INK}
              stroke-width="2.2"
              stroke-linejoin="round"
            />
            <path d="M 59.8 78.6 Q 70 81.8 80.2 78.6 L 79.6 81.6 Q 70 84.4 60.4 81.6 Z" fill="#ffffff" />
            <path d="M 65.4 86.6 Q 70 83.4 74.6 86.6 Q 70 88.6 65.4 86.6 Z" fill="#fb7185" />
            <GoldieNose />
          </Match>

          {/* ===== DOUBLE-TAKE ===== */}
          <Match when={m() === "double-take"}>
            <ellipse cx="57" cy="57.6" rx="8" ry="9.6" fill="#fffdf6" stroke={INK} stroke-width="2.3" />
            <ellipse cx="83" cy="57.6" rx="8" ry="9.6" fill="#fffdf6" stroke={INK} stroke-width="2.3" />
            <circle class="tp-pupil" data-cx="57" data-cy="58" cx="57" cy="58" r="2.3" fill="#120a05" />
            <circle class="tp-pupil" data-cx="83" data-cy="58" cx="83" cy="58" r="2.3" fill="#120a05" />
            <path d="M 48.6 42.4 Q 55.6 37.4 62 41.4 M 91.4 42.4 Q 84.4 37.4 78 41.4" fill="none" stroke={G_BROW} stroke-width="2.7" stroke-linecap="round" />
            <GoldieNose />
            <path d="M 70 75.4 L 70 77.6" fill="none" stroke={INK} stroke-width="2" stroke-linecap="round" />
            <ellipse cx="70" cy="82.4" rx="3.3" ry="4.1" fill="#5b1020" stroke={INK} stroke-width="2" />
            <path d="M 104 33 L 109.5 28 M 108 42 L 115 40 M 98.6 27 L 100.6 20" fill="none" stroke={INK} stroke-width="2.3" stroke-linecap="round" />
          </Match>

          {/* ===== SPIRAL ===== */}
          <Match when={m() === "spiral"}>
            <circle cx="56" cy="58.6" r="8.6" fill="#fffdf6" stroke={INK} stroke-width="2.3" />
            <circle cx="84" cy="58.6" r="8.6" fill="#fffdf6" stroke={INK} stroke-width="2.3" />
            <g class="tp-spiral-pupil" style={pivot(56, 58.6)}>
              <path d={spiral(56, 58.6, 6.2)} fill="none" stroke={INK} stroke-width="1.9" stroke-linecap="round" />
            </g>
            <g class="tp-spiral-pupil" style={pivot(84, 58.6)}>
              <path d={spiral(84, 58.6, 6.2)} fill="none" stroke={INK} stroke-width="1.9" stroke-linecap="round" />
            </g>
            <path d="M 49 46.6 L 61.6 42.4 M 91 46.6 L 78.4 42.4" fill="none" stroke={G_BROW} stroke-width="2.7" stroke-linecap="round" />
            <path d="M 62.6 39.6 L 62.6 44 M 67.4 39 L 67.4 45.6 M 72.4 39 L 72.4 45 M 77.2 39.6 L 77.2 43.4" fill="none" stroke="#3b82f6" stroke-width="1.5" stroke-linecap="round" opacity="0.7" />
            <GoldieNose />
            <path d="M 61 82 q 2.25 -3.8 4.5 0 t 4.5 0 t 4.5 0 t 4.5 0" fill="none" stroke={INK} stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />
          </Match>

          {/* ===== DETECTIVE ===== */}
          <Match when={m() === "detective"}>
            <PupEye id={id("eL")} x={56.5} y={60} iris={4.2} dx={1.7} dy={0.6} lid={0.46} lidTilt={9} track />
            <path d="M 49.6 50.6 L 62.6 53.4" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
            {/* magnified eye */}
            <PupEye id={id("eR")} x={86} y={60} rx={9} ry={10} iris={6.4} dx={-0.6} track shine={1.1} />
            <GoldieNose />
            <path d="M 70 75.4 L 70 78 M 63.6 80.4 Q 68 78.4 76 81.4" fill="none" stroke={INK} stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
            <Magnifier x={86.4} y={60.4} r={12.6} hx={85.6} hy={87} metal="#fbbf24" />
            {/* deerstalker */}
            <path d="M 44 43 C 43 27 55 19 70 19 C 85 19 97 27 96 43 C 88 38 80 36.5 70 36.5 C 60 36.5 52 38 44 43 Z" fill={url("tweed")} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
            <path d="M 70 20 L 70 36 M 57 22.6 C 55 28 54.4 33 55 38.2 M 83 22.6 C 85 28 85.6 33 85 38.2" fill="none" stroke="#5b3a1e" stroke-width="1.5" stroke-linecap="round" />
            <path d="M 46.6 33 C 60 28.6 80 28.6 93.4 33 M 51 25.6 C 62 22.4 78 22.4 89 25.6" fill="none" stroke="#d9b58a" stroke-width="1.1" stroke-linecap="round" opacity="0.8" />
            <path d="M 48 41.5 C 55 36.5 85 36.5 92 41.5 C 89 46.6 80 48 70 48 C 60 48 51 46.6 48 41.5 Z" fill="#6b4423" stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
            <path d="M 52.6 41 C 60 38.4 80 38.4 87.4 41" fill="none" stroke="#b08657" stroke-width="1.2" stroke-linecap="round" opacity="0.9" />
            <path d="M 70 19.6 C 64 13.6 60.6 17.6 64 20.6 C 60.6 22.6 64.6 25.4 70 20.4 C 75.4 25.4 79.4 22.6 76 20.6 C 79.4 17.6 76 13.6 70 19.6 Z" fill="#8b5e34" stroke={INK} stroke-width="1.9" stroke-linejoin="round" />
          </Match>

          {/* ===== FRUSTRATED ===== */}
          <Match when={m() === "frustrated"}>
            <PupEye id={id("eL")} x={56.5} y={59.6} iris={3.9} dx={1} dy={1.6} lid={0.42} lidTilt={17} />
            <PupEye id={id("eR")} x={83.5} y={59.6} iris={3.9} dx={-1} dy={1.6} lid={0.42} lidTilt={-17} />
            <path d="M 48.6 46.4 L 63 53 M 91.4 46.4 L 77 53" fill="none" stroke={INK} stroke-width="3.4" stroke-linecap="round" />
            <path d="M 66 62.6 Q 70 60.4 74 62.6 M 67.2 65 Q 70 63.4 72.8 65" fill="none" stroke={G_FUR_LINE} stroke-width="1.5" stroke-linecap="round" />
            <GoldieNose />
            <path
              d="M 59.4 78.6 C 63 76.4 66.6 79.2 70 77.6 C 73.4 79.2 77 76.4 80.6 78.6 C 81.8 82.8 79 86 70 86 C 61 86 58.2 82.8 59.4 78.6 Z"
              fill="#ffffff"
              stroke={INK}
              stroke-width="2.2"
              stroke-linejoin="round"
            />
            <path d="M 60 82.2 Q 70 83.6 80 82.2 M 64.4 78.6 L 64.4 85.4 M 68.2 78.8 L 68.2 85.8 M 71.8 78.8 L 71.8 85.8 M 75.6 78.6 L 75.6 85.4" fill="none" stroke={INK} stroke-width="1.3" stroke-linecap="round" />
            <path d="M 55.6 76 L 52.6 74.6 M 84.4 76 L 87.4 74.6" fill="none" stroke={INK} stroke-width="1.6" stroke-linecap="round" />
          </Match>

          {/* ===== SMUG-RELIEF ===== */}
          <Match when={m() === "smug-relief"}>
            <path d="M 50.4 50.4 Q 56 48 62 50" fill="none" stroke={G_BROW} stroke-width="2.6" stroke-linecap="round" />
            <path d="M 78 47.8 Q 84 43.2 90 46.8" fill="none" stroke={G_BROW} stroke-width="2.6" stroke-linecap="round" />
            <GoldieNose />
            <path d="M 70 75.4 L 70 78.4 M 62 79.6 Q 69 84 78.6 77.6 M 78.4 75.6 Q 80.6 77.4 79.4 79.8" fill="none" stroke={INK} stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M 62.6 80.4 C 61.8 84.6 67.4 85.2 67.2 82 Q 64.6 81.8 62.6 80.4 Z" fill={url("tongue")} stroke={INK} stroke-width="1.4" stroke-linejoin="round" />
            {/* neon wayfarers */}
            <path
              d="M 46.6 54.4 L 66.4 54.4 C 67 62 64.4 69 57.4 69 C 50.4 69 46.6 63 46.6 54.4 Z M 93.4 54.4 L 73.6 54.4 C 73 62 75.6 69 82.6 69 C 89.6 69 93.4 63 93.4 54.4 Z"
              fill={url("shade")}
              stroke={INK}
              stroke-width="4.6"
              stroke-linejoin="round"
            />
            <path d="M 66 56.4 Q 70 54 74 56.4" fill="none" stroke={INK} stroke-width="4.4" stroke-linecap="round" />
            <path
              d="M 46.6 54.4 L 66.4 54.4 C 67 62 64.4 69 57.4 69 C 50.4 69 46.6 63 46.6 54.4 Z M 93.4 54.4 L 73.6 54.4 C 73 62 75.6 69 82.6 69 C 89.6 69 93.4 63 93.4 54.4 Z"
              fill={url("shade")}
              stroke={url("neon")}
              stroke-width="1.8"
              stroke-linejoin="round"
            />
            <path d="M 66 56.4 Q 70 54 74 56.4" fill="none" stroke={url("neon")} stroke-width="1.6" stroke-linecap="round" />
            <path d="M 50.4 57 L 54.6 57 L 51.4 65.4 L 49.4 62 Z M 57 57 L 59 57 L 55.4 66.6 L 53.8 66.2 Z" fill="#ffffff" opacity="0.8" />
            <path d="M 77.4 57 L 81.6 57 L 78.4 65.8 L 76.4 62.6 Z M 84 57 L 86 57 L 82.4 66.8 L 80.8 66.4 Z" fill="#ffffff" opacity="0.8" />
            <path class="tp-spark" d={gem(94, 52.6, 6.4)} fill="#ffffff" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          </Match>

          {/* ===== WAITING ===== */}
          <Match when={m() === "waiting"}>
            <PupEye id={id("eL")} x={58} y={58.8} rx={7.4} ry={8.8} iris={6.4} pupil={3.5} dy={-0.6} shine={1.25} wet track />
            <PupEye id={id("eR")} x={82} y={58.8} rx={7.4} ry={8.8} iris={6.4} pupil={3.5} dy={-0.6} shine={1.25} wet track />
            <path d="M 48.6 47.6 Q 54.6 43.4 62 42 M 91.4 47.6 Q 85.4 43.4 78 42" fill="none" stroke={G_BROW} stroke-width="2.6" stroke-linecap="round" />
            <ellipse cx="48.6" cy="71.4" rx="4.6" ry="2.6" fill="#fb7185" opacity="0.42" />
            <ellipse cx="91.4" cy="71.4" rx="4.6" ry="2.6" fill="#fb7185" opacity="0.42" />
            <GoldieNose />
            <path d="M 70 75.4 L 70 78.6 M 64.4 79.4 Q 67.2 82.4 70 78.8 Q 72.8 82.4 75.6 79.4" fill="none" stroke={INK} stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
          </Match>

          {/* ===== IDLE ===== */}
          <Match when={true}>
            <PupEye id={id("eL")} x={56.5} y={59} track />
            <PupEye id={id("eR")} x={83.5} y={59} track />
            <path d="M 51 47.6 Q 56 44.4 61.6 46.8 M 89 47.6 Q 84 44.4 78.4 46.8" fill="none" stroke={G_BROW} stroke-width="2.5" stroke-linecap="round" />
            <ellipse cx="48.8" cy="70.6" rx="4.4" ry="2.5" fill="#fb7185" opacity="0.38" />
            <ellipse cx="91.2" cy="70.6" rx="4.4" ry="2.5" fill="#fb7185" opacity="0.38" />
            <path
              d="M 64 80.4 C 65 86.2 67.5 87.8 70 87.8 C 72.5 87.8 75 86.2 76 80.4 C 74 81.8 72 81.4 70 79.4 C 68 81.4 66 81.8 64 80.4 Z"
              fill="#5b1020"
              stroke={INK}
              stroke-width="1.8"
              stroke-linejoin="round"
            />
            <path d="M 66.8 85.4 Q 70 82.4 73.2 85.4 Q 72 87.4 70 87.4 Q 68 87.4 66.8 85.4 Z" fill="#fb7185" />
            <GoldieNose />
            <path d="M 70 75.4 L 70 79.2 M 61.4 78.4 Q 65.6 82.6 70 78.8 Q 74.4 82.6 78.6 78.4" fill="none" stroke={INK} stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
          </Match>
        </Switch>
        {/* whisker freckles */}
        <Show when={m() !== "hyped" && m() !== "frustrated"}>
          <path d="M 59.4 75.4 L 59.5 75.4 M 58 78.6 L 58.1 78.6 M 61.4 78 L 61.5 78 M 80.6 75.4 L 80.5 75.4 M 82 78.6 L 81.9 78.6 M 78.6 78 L 78.5 78" fill="none" stroke="#c98a2b" stroke-width="1.5" stroke-linecap="round" />
        </Show>
      </g>

      {/* ---------- Mood props (float free of the head) ---------- */}
      <Switch>
        <Match when={m() === "thinking"}>
          <circle class="tp-spark" cx="113" cy="43.6" r="2.3" fill="#ffffff" stroke={INK} stroke-width="1.6" />
          <circle class="tp-spark" cx="118.4" cy="35" r="3.4" fill="#ffffff" stroke={INK} stroke-width="1.7" />
          <ellipse cx="116" cy="19.4" rx="11" ry="8.8" fill="#ffffff" stroke={INK} stroke-width="2" />
          <path class="tp-spark" d={gem(116, 19.4, 6)} fill={url("tag")} stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "working"}>
          <g transform="rotate(12 111.7 29.7)"><rect class="tp-spark" x="108" y="26" width="7.4" height="7.4" rx="1.8" fill="#38bdf8" stroke={INK} stroke-width="1.6" /></g>
          <g transform="rotate(-14 120.8 42.8)"><rect class="tp-spark" x="118" y="40" width="5.6" height="5.6" rx="1.4" fill="#a855f7" stroke={INK} stroke-width="1.5" /></g>
          <g transform="rotate(22 102.5 17.5)"><rect class="tp-spark" x="100" y="15" width="5" height="5" rx="1.3" fill="#fde047" stroke={INK} stroke-width="1.4" /></g>
          <path d="M 20 44 L 15 49 L 20 54 M 27 44 L 32 49 L 27 54" fill="none" stroke={INK} stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M 20 44 L 15 49 L 20 54 M 27 44 L 32 49 L 27 54" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "hyped"}>
          <path class="tp-spark" d={gem(51, 20, 6.4)} fill="#38bdf8" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(92, 17, 7.6)} fill="#e879f9" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(124, 64, 4.6)} fill="#fde047" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(15, 62, 4.2)} fill="#a855f7" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          <path class="tp-heart-float" d={heart(71, 16, 5.4)} fill="#fb7185" stroke={INK} stroke-width="1.6" stroke-linejoin="round" />
          <path class="tp-heart-float" d={heart(118, 84, 4.2)} fill="#f472b6" stroke={INK} stroke-width="1.5" stroke-linejoin="round" style={{ "animation-delay": "0.5s" }} />
          <path class="tp-heart-float" d={gem(113, 100, 3.6)} fill="#38bdf8" stroke={INK} stroke-width="1.2" stroke-linejoin="round" style={{ "animation-delay": "0.9s" }} />
        </Match>
        <Match when={m() === "eureka"}>
          <Bulb x={66} y={17.6} />
          <path class="tp-spark" d={gem(113, 38, 6)} fill="#fde047" stroke={INK} stroke-width="1.4" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(22, 40, 4.6)} fill="#38bdf8" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(96, 108, 3.6)} fill="#fde047" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(46, 104, 3)} fill="#fde047" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "double-take"}>
          <Bang x={27} y={27} s={1.12} fill="#fde047" rot={-12} />
        </Match>
        <Match when={m() === "spiral"}>
          <Scribble x={72} y={19} />
          <Sweat x={112} y={62} />
        </Match>
        <Match when={m() === "frustrated"}>
          <Vein x={100} y={38} s={1.05} />
          <Puff x={30} y={36} s={1.05} />
          <Puff x={21} y={25} s={0.7} />
        </Match>
        <Match when={m() === "smug-relief"}>
          <path class="tp-spark" d={gem(24, 40, 4.4)} fill="#38bdf8" stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "waiting"}>
          <path d="M 36 31 L 43.6 39.6 L 45.6 30 Z" fill="#ffffff" stroke={INK} stroke-width="2" stroke-linejoin="round" />
          <rect x="11" y="12" width="40" height="20" rx="10" fill="#ffffff" stroke={INK} stroke-width="2.2" />
          <path d="M 37 30.9 L 44.8 30.9" stroke="#ffffff" stroke-width="2.6" />
          <text x="31" y="26.4" text-anchor="middle" font-family={FONT} font-size="11.5" font-weight="900" fill="#6366f1" textLength="29" lengthAdjust="spacingAndGlyphs">
            PET?
          </text>
          <path class="tp-spark" d={gem(55, 13, 4)} fill="#fde047" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
        </Match>
      </Switch>
    </g>
  );
}

function GoldieNose() {
  return (
    <g>
      <path
        d="M 64.6 69.6 C 64.6 66.6 67.2 65.8 70 65.8 C 72.8 65.8 75.4 66.6 75.4 69.6 C 75.4 72.8 72.4 75.4 70 75.4 C 67.6 75.4 64.6 72.8 64.6 69.6 Z"
        fill="#1c1310"
        stroke={INK}
        stroke-width="1.7"
        stroke-linejoin="round"
      />
      <ellipse cx="68.2" cy="68" rx="2.2" ry="1.1" fill="#ffffff" opacity="0.75" />
    </g>
  );
}

/* ============================================================================
   2. SPARKY — Faceted Gemini Neon Crystal Sparkle
   ============================================================================ */

type Pt = readonly [number, number];
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const pt = (p: Pt): string => `${n(p[0])} ${n(p[1])}`;

interface SparkGeo {
  readonly outline: string;
  /** Eight facets, two per quadrant, clockwise from the top spike's right face. */
  readonly facets: readonly string[];
  readonly spokes: string;
  /** Open curves, one per quadrant (T→R, R→B, B→L, L→T). */
  readonly arcs: readonly string[];
}

/** Four-point crystal built from cubic arcs, pre-split into facets for cel shading. */
function sparkGeo(cx: number, cy: number, rx: number, ry: number, k1 = 0.2, k2 = 0.56): SparkGeo {
  const dirs: readonly Pt[] = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const at = (u: number, v: number): Pt => [cx + u * rx, cy + v * ry];
  const c: Pt = [cx, cy];
  let outline = "";
  let spokes = "";
  const facets: string[] = [];
  const arcs: string[] = [];
  for (let q = 0; q < 4; q++) {
    const a = dirs[q]!;
    const b = dirs[(q + 1) % 4]!;
    const p0 = at(a[0], a[1]);
    const p1 = at(a[0] * k2 + b[0] * k1, a[1] * k2 + b[1] * k1);
    const p2 = at(a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2);
    const p3 = at(b[0], b[1]);
    const q0 = mid(p0, p1);
    const q1 = mid(p1, p2);
    const q2 = mid(p2, p3);
    const r0 = mid(q0, q1);
    const r1 = mid(q1, q2);
    const s = mid(r0, r1);
    outline += `${q === 0 ? `M ${pt(p0)} ` : ""}C ${pt(p1)} ${pt(p2)} ${pt(p3)} `;
    arcs.push(`M ${pt(p0)} C ${pt(p1)} ${pt(p2)} ${pt(p3)}`);
    facets.push(`M ${pt(c)} L ${pt(p0)} C ${pt(q0)} ${pt(r0)} ${pt(s)} Z`);
    facets.push(`M ${pt(c)} L ${pt(s)} C ${pt(r1)} ${pt(q2)} ${pt(p3)} Z`);
    const inner = (p: Pt): Pt => [cx + (p[0] - cx) * 0.5, cy + (p[1] - cy) * 0.5];
    spokes += `M ${pt(inner(p0))} L ${pt(p0)} M ${pt(inner(s))} L ${pt(s)} `;
  }
  return { outline: `${outline}Z`, facets, spokes: spokes.trim(), arcs };
}

const SP_CX = 70;
const SP_CY = 78;
const SP = sparkGeo(SP_CX, SP_CY, 48, 46);
const SP_INSET = sparkGeo(SP_CX, SP_CY, 43.4, 41.4);
const SP_CORE = sparkGeo(SP_CX, SP_CY, 31, 30, 0.3, 0.74).outline;
const SP_CORE_IN = sparkGeo(SP_CX, SP_CY, 20, 19.4, 0.3, 0.74).outline;

/** Facet lighting, light from the upper-left. Positive = white glaze, negative = deep shade. */
const SP_FACET_LIGHT: readonly number[] = [0.12, -0.05, -0.24, -0.38, -0.17, 0.05, 0.27, 0.46];

interface SparkPalette {
  readonly stops: readonly [string, string, string, string];
  readonly rim: string;
  readonly glow: string;
  readonly shade: string;
}

const SPARK_PALETTES: Record<MoodId, SparkPalette> = {
  idle: { stops: ["#67e8f9", "#38bdf8", "#4f46e5", "#7c3aed"], rim: "#f0abfc", glow: "#38bdf8", shade: "#1e1b4b" },
  thinking: { stops: ["#7dd3fc", "#3b82f6", "#4338ca", "#6d28d9"], rim: "#22d3ee", glow: "#6366f1", shade: "#1e1b4b" },
  working: { stops: ["#99f6e4", "#22d3ee", "#0ea5e9", "#4f46e5"], rim: "#a5f3fc", glow: "#22d3ee", shade: "#172554" },
  hyped: { stops: ["#67e8f9", "#818cf8", "#e879f9", "#fb7185"], rim: "#fde047", glow: "#f0abfc", shade: "#4a044e" },
  eureka: { stops: ["#fef9c3", "#fde047", "#38bdf8", "#6366f1"], rim: "#fde047", glow: "#fde047", shade: "#1e1b4b" },
  "double-take": { stops: ["#f0f9ff", "#bae6fd", "#60a5fa", "#818cf8"], rim: "#ffffff", glow: "#bae6fd", shade: "#1e3a8a" },
  spiral: { stops: ["#f9a8d4", "#e879f9", "#7c3aed", "#0891b2"], rim: "#22d3ee", glow: "#f43f5e", shade: "#3b0764" },
  detective: { stops: ["#5eead4", "#14b8a6", "#1d4ed8", "#312e81"], rim: "#fbbf24", glow: "#14b8a6", shade: "#0f172a" },
  frustrated: { stops: ["#fde047", "#fb923c", "#ef4444", "#991b1b"], rim: "#fef08a", glow: "#f97316", shade: "#450a0a" },
  "smug-relief": { stops: ["#a7f3d0", "#2dd4bf", "#3b82f6", "#a855f7"], rim: "#f0abfc", glow: "#2dd4bf", shade: "#1e1b4b" },
  waiting: { stops: ["#cffafe", "#a5b4fc", "#a78bfa", "#f472b6"], rim: "#fbcfe8", glow: "#c084fc", shade: "#4c1d95" },
};

/** Thick ink stroke with a crisp white halo so it reads on any theme. */
function Halo(p: { readonly d: string; readonly w?: number; readonly halo?: number; readonly color?: string }) {
  const w = p.w ?? 4.2;
  return (
    <>
      <path d={p.d} fill="none" stroke="#ffffff" stroke-width={w + (p.halo ?? 3.4)} stroke-linecap="round" stroke-linejoin="round" opacity="0.96" />
      <path d={p.d} fill="none" stroke={p.color ?? INK} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />
    </>
  );
}

function Quest(p: { readonly x: number; readonly y: number; readonly s?: number; readonly fill: string; readonly rot?: number }) {
  const d = "M -5.4 -8.6 C -5.4 -15.4 6.4 -15.4 6.4 -8.4 C 6.4 -3.4 0.6 -3.6 0.6 2.2";
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot ?? 0}) scale(${p.s ?? 1})`}>
      <path d={d} fill="none" stroke={INK} stroke-width="8.6" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="0.6" cy="10.6" r="4.9" fill={INK} />
      <path d={d} fill="none" stroke={p.fill} stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="0.6" cy="10.6" r="3" fill={p.fill} />
      <path d="M -3.6 -10.6 C -2.6 -12.6 0 -13.4 2 -12.8" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.8" />
    </g>
  );
}

/** Clippy-style articulated eye: tall white oval, glossy pupil, optional upper/lower lids. */
function ToonEye(p: {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly rx?: number;
  readonly ry?: number;
  readonly pr?: number;
  readonly dx?: number;
  readonly dy?: number;
  readonly track?: boolean;
  readonly lid?: number;
  readonly lidTilt?: number;
  readonly lower?: number;
  readonly lidFill: string;
  readonly iris?: string;
  readonly shine?: number;
}) {
  const rx = p.rx ?? 7.4;
  const ry = p.ry ?? 9.4;
  const pr = p.pr ?? 3.5;
  const ix = p.x + (p.dx ?? 0);
  const iy = p.y + (p.dy ?? 0);
  const shine = p.shine ?? 1;
  const lidH = p.lid ? 2 * ry * p.lid : 0;
  const lowH = p.lower ? 2 * ry * p.lower : 0;
  return (
    <g>
      <clipPath id={p.id}>
        <ellipse cx={p.x} cy={p.y} rx={rx} ry={ry} />
      </clipPath>
      <ellipse cx={p.x} cy={p.y} rx={n(rx + 1.5)} ry={n(ry + 1.5)} fill="#ffffff" opacity="0.5" />
      <ellipse cx={p.x} cy={p.y} rx={rx} ry={ry} fill="#ffffff" />
      <g clip-path={`url(#${p.id})`}>
        <ellipse cx={p.x} cy={n(p.y - ry * 0.9)} rx={rx} ry={n(ry * 0.5)} fill="#a5b4fc" opacity="0.45" />
        <g class={p.track ? "tp-pupil-group" : undefined} data-cx={ix} data-cy={iy}>
          <circle cx={ix} cy={iy} r={n(pr + 1.5)} fill={p.iris ?? "#3730a3"} />
          <circle cx={ix} cy={iy} r={pr} fill={INK} />
          <circle cx={n(ix - pr * 0.42)} cy={n(iy - pr * 0.46)} r={n(pr * 0.42 * shine)} fill="#ffffff" />
          <circle cx={n(ix + pr * 0.5)} cy={n(iy + pr * 0.52)} r={n(pr * 0.18 * shine)} fill="#ffffff" opacity="0.9" />
        </g>
        <Show when={p.lid}>
          <g transform={`rotate(${p.lidTilt ?? 0} ${p.x} ${p.y})`}>
            <rect x={n(p.x - rx - 5)} y={n(p.y - ry - 9)} width={n(2 * rx + 10)} height={n(9 + lidH)} fill={p.lidFill} />
            <line x1={n(p.x - rx - 5)} y1={n(p.y - ry + lidH)} x2={n(p.x + rx + 5)} y2={n(p.y - ry + lidH)} stroke={INK} stroke-width="2.8" />
          </g>
        </Show>
        <Show when={p.lower}>
          <rect x={n(p.x - rx - 5)} y={n(p.y + ry - lowH)} width={n(2 * rx + 10)} height={n(9 + lowH)} fill={p.lidFill} />
          <line x1={n(p.x - rx - 5)} y1={n(p.y + ry - lowH)} x2={n(p.x + rx + 5)} y2={n(p.y + ry - lowH)} stroke={INK} stroke-width="2.4" />
        </Show>
      </g>
      <ellipse cx={p.x} cy={p.y} rx={rx} ry={ry} fill="none" stroke={INK} stroke-width="2.3" />
    </g>
  );
}

const SP_ORBIT = "M 14 90 A 56 12 0 1 1 126 90 A 56 12 0 1 1 14 90";
const SP_RAY_COLORS = ["#fde047", "#fb7185", "#e879f9", "#818cf8", "#38bdf8", "#34d399", "#fde047", "#f472b6"] as const;

/** Wedge rays fanning out between the crystal's spikes. */
function sparkRays(spread: number, rx: number, ry: number): readonly string[] {
  const out: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((22.5 + i * 45) * Math.PI) / 180;
    const s = (spread * Math.PI) / 180;
    const p1: Pt = [SP_CX + Math.cos(a - s) * rx * 0.62, SP_CY + Math.sin(a - s) * ry * 0.62];
    const p2: Pt = [SP_CX + Math.cos(a + s) * rx * 0.62, SP_CY + Math.sin(a + s) * ry * 0.62];
    const tip: Pt = [SP_CX + Math.cos(a) * rx, SP_CY + Math.sin(a) * ry];
    out.push(`M ${SP_CX} ${SP_CY} L ${pt(p1)} L ${pt(tip)} L ${pt(p2)} Z`);
  }
  return out;
}
const SP_PRISM_RAYS = sparkRays(11, 60, 51);
const SP_FLARE_RAYS = sparkRays(6, 61, 52);

export function SparkyBody(props: CastBodyProps) {
  const m = () => props.mood;
  const id = (name: string) => `sp-${name}-${props.uid}`;
  const url = (name: string) => `url(#${id(name)})`;
  const pal = () => SPARK_PALETTES[m()];
  const lid = () => pal().stops[1];
  const orbiting = () => m() === "thinking" || m() === "working";

  const tilt = () => {
    switch (m()) {
      case "thinking":
        return "rotate(5 70 78)";
      case "waiting":
        return "rotate(-9 70 78)";
      case "detective":
        return "rotate(-4 70 78)";
      case "smug-relief":
        return "rotate(6 70 78)";
      case "double-take":
        return "rotate(-5 70 78)";
      case "spiral":
        return "rotate(4 70 78)";
      default:
        return undefined;
    }
  };

  return (
    <g class="tp-body">
      <defs>
        <linearGradient id={id("body")} x1="18%" y1="8%" x2="84%" y2="94%">
          <stop offset="0%" stop-color={pal().stops[0]} />
          <stop offset="34%" stop-color={pal().stops[1]} />
          <stop offset="68%" stop-color={pal().stops[2]} />
          <stop offset="100%" stop-color={pal().stops[3]} />
        </linearGradient>
        <radialGradient id={id("aura")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color={pal().glow} stop-opacity="0.62" />
          <stop offset="55%" stop-color={pal().glow} stop-opacity="0.2" />
          <stop offset="100%" stop-color={pal().stops[3]} stop-opacity="0" />
        </radialGradient>
        <radialGradient id={id("core")} cx="44%" cy="38%" r="66%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96" />
          <stop offset="55%" stop-color={pal().stops[0]} stop-opacity="0.72" />
          <stop offset="100%" stop-color={pal().stops[1]} stop-opacity="0.3" />
        </radialGradient>
        <linearGradient id={id("holo")} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#22d3ee" />
          <stop offset="32%" stop-color="#1e1b4b" />
          <stop offset="62%" stop-color="#0f172a" />
          <stop offset="100%" stop-color="#c026d3" />
        </linearGradient>
        <linearGradient id={id("holorim")} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#67e8f9" />
          <stop offset="50%" stop-color="#fde047" />
          <stop offset="100%" stop-color="#f0abfc" />
        </linearGradient>
        <clipPath id={id("front")}>
          <rect x="0" y="90" width="140" height="40" />
        </clipPath>
      </defs>

      {/* ---------- Aura + mood back-light ---------- */}
      <circle class="tp-aura" cx="70" cy="78" r="58" fill={url("aura")} />
      <Show when={m() === "hyped"}>
        <g class="tp-aura">
          <For each={SP_PRISM_RAYS}>{(d, i) => <path d={d} fill={SP_RAY_COLORS[i()]} />}</For>
        </g>
      </Show>
      <Show when={m() === "eureka"}>
        <g class="tp-aura">
          <For each={SP_FLARE_RAYS}>{(d) => <path d={d} fill="#fde047" />}</For>
        </g>
        <circle class="tp-flash" cx="70" cy="78" r="36" fill="none" stroke="#fde047" stroke-width="2.6" />
      </Show>

      <g transform={tilt()}>
        {/* glitch: chromatic ghosts */}
        <Show when={m() === "spiral"}>
          <path class="tp-rec-panic" d={SP.outline} fill="#f43f5e" opacity="0.75" transform="translate(-5 -1.5)" />
          <path d={SP.outline} fill="#22d3ee" opacity="0.7" transform="translate(5 1.5)" />
        </Show>

        {/* ---------- Orbit: far side ---------- */}
        <g transform="rotate(-16 70 90)">
          <path d="M 14 90 A 56 12 0 0 1 126 90" fill="none" stroke={pal().rim} stroke-width="1.5" stroke-dasharray="0.1 4.4" stroke-linecap="round" opacity="0.85" />
          <circle class="tp-spark" cx="27" cy="82.3" r="1.9" fill={pal().stops[0]} />
          <circle class="tp-spark" cx="113" cy="82.3" r="1.5" fill="#ffffff" />
          <Show when={orbiting()}>
            <circle r="3.1" fill={pal().rim} stroke={INK} stroke-width="1.3">
              <animateMotion dur={m() === "working" ? "1.7s" : "3.4s"} repeatCount="indefinite" path={SP_ORBIT} />
            </circle>
            <circle r="2.3" fill="#fde047" stroke={INK} stroke-width="1.2">
              <animateMotion dur={m() === "working" ? "1.7s" : "3.4s"} begin={m() === "working" ? "-0.85s" : "-1.7s"} repeatCount="indefinite" path={SP_ORBIT} />
            </circle>
          </Show>
        </g>

        {/* ---------- Crystal ---------- */}
        <path d={SP.outline} fill={url("body")} stroke={INK} stroke-width="2.7" stroke-linejoin="round" />
        <For each={SP.facets}>
          {(d, i) => {
            const v = SP_FACET_LIGHT[i()] ?? 0;
            return <path d={d} fill={v >= 0 ? "#ffffff" : pal().shade} opacity={Math.abs(v)} />;
          }}
        </For>
        <path d={SP.spokes} fill="none" stroke="#ffffff" stroke-width="0.9" stroke-linecap="round" opacity="0.42" />
        {/* rim lights: cool key from upper-left, hot kicker lower-right */}
        <path d={SP_INSET.arcs[3]} fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" opacity="0.8" />
        <path d={SP_INSET.arcs[1]} fill="none" stroke={pal().rim} stroke-width="1.9" stroke-linecap="round" opacity="0.9" />
        <path d={SP_INSET.arcs[2]} fill="none" stroke={pal().rim} stroke-width="1.1" stroke-linecap="round" opacity="0.45" />
        {/* glowing layered core */}
        <path d={SP_CORE} fill={url("core")} stroke="#ffffff" stroke-width="0.9" stroke-opacity="0.55" stroke-linejoin="round" />
        <path d={SP_CORE_IN} fill="#ffffff" opacity="0.34" />
        {/* specular glints */}
        <path d="M 68.6 39.6 C 67.2 48.4 64.6 55.4 60.4 61.6 C 63.6 54.6 65.8 47.6 66.8 40 Z" fill="#ffffff" opacity="0.9" />
        <path d={gem(44, 74.4, 3.1)} fill="#ffffff" opacity="0.92" />
        <circle cx="38" cy="78.6" r="1.1" fill="#ffffff" opacity="0.8" />
        <Show when={m() === "frustrated"}>
          <path d="M 93 53 L 88.4 58.6 L 93.4 62.6 L 89.4 68.4 M 88.4 58.6 L 84 57.6 M 45 96 L 50 100.4 L 46.6 105.4 L 51 109" fill="none" stroke="#7f1d1d" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M 93 53 L 88.4 58.6 L 93.4 62.6 L 89.4 68.4 M 88.4 58.6 L 84 57.6 M 45 96 L 50 100.4 L 46.6 105.4 L 51 109" fill="none" stroke="#fef08a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" />
        </Show>
        <Show when={m() === "spiral"}>
          <g class="tp-rec-panic">
            <rect x="26" y="68" width="27" height="2.6" fill="#22d3ee" />
            <rect x="88" y="99" width="21" height="2.2" fill="#f43f5e" />
            <rect x="93" y="71" width="24" height="1.8" fill="#ffffff" />
            <rect x="57" y="112" width="15" height="2" fill="#22d3ee" />
          </g>
        </Show>

        {/* ---------- Orbit: near side ---------- */}
        <g transform="rotate(-16 70 90)">
          <path d="M 14 90 A 56 12 0 0 0 126 90" fill="none" stroke={pal().rim} stroke-width="1.6" stroke-dasharray="0.1 4.4" stroke-linecap="round" opacity="0.95" />
          <path class="tp-spark" d={gem(118.5, 96, 3.4)} fill="#ffffff" stroke={INK} stroke-width="0.9" stroke-linejoin="round" />
          <circle class="tp-spark" cx="60.3" cy="101.8" r="1.7" fill={pal().rim} />
          <path class="tp-spark" d={gem(21.5, 96, 2.8)} fill={pal().stops[0]} stroke={INK} stroke-width="0.9" stroke-linejoin="round" />
          <Show when={orbiting()}>
            <g clip-path={url("front")}>
              <circle r="3.1" fill={pal().rim} stroke={INK} stroke-width="1.3">
                <animateMotion dur={m() === "working" ? "1.7s" : "3.4s"} repeatCount="indefinite" path={SP_ORBIT} />
              </circle>
              <circle r="2.3" fill="#fde047" stroke={INK} stroke-width="1.2">
                <animateMotion dur={m() === "working" ? "1.7s" : "3.4s"} begin={m() === "working" ? "-0.85s" : "-1.7s"} repeatCount="indefinite" path={SP_ORBIT} />
              </circle>
            </g>
          </Show>
        </g>

        {/* ---------- Faces ---------- */}
        <Switch>
          {/* ===== THINKING ===== */}
          <Match when={m() === "thinking"}>
            <ToonEye id={id("eL")} x={58.5} y={74.6} dx={-1.4} dy={-2.6} lid={0.16} lidFill={lid()} track />
            <ToonEye id={id("eR")} x={81.5} y={73.6} ry={10.2} dx={-1.4} dy={-2.8} lidFill={lid()} track />
            <Halo d="M 51 63.4 L 65.6 62" />
            <Halo d="M 74.4 56.6 Q 82 49.4 89.6 55" />
            <Halo d="M 65 95 Q 70.4 95.6 75.6 92.4" w={2.7} halo={2.2} />
          </Match>

          {/* ===== WORKING ===== */}
          <Match when={m() === "working"}>
            <ToonEye id={id("eL")} x={58.5} y={75} pr={3.2} dy={1.6} lid={0.26} lidTilt={8} lidFill={lid()} track />
            <ToonEye id={id("eR")} x={81.5} y={75} pr={3.2} dy={1.6} lid={0.26} lidTilt={-8} lidFill={lid()} track />
            <Halo d="M 50.6 59.6 L 65.6 63.4" />
            <Halo d="M 89.4 59.6 L 74.4 63.4" />
            <Halo d="M 63.6 92.4 Q 70 96.4 76.6 92" w={2.7} halo={2.2} />
            <path d="M 72.6 93.9 C 72.6 98.6 78.4 98.4 78 93.2 Q 75.4 95 72.6 93.9 Z" fill="#fb7185" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
          </Match>

          {/* ===== HYPED ===== */}
          <Match when={m() === "hyped"}>
            <For each={[58, 82]}>
              {(x) => (
                <g>
                  <ellipse cx={x} cy="73.4" rx="10.9" ry="12.3" fill="#ffffff" opacity="0.55" />
                  <ellipse cx={x} cy="73.4" rx="9.4" ry="10.8" fill="#1e1b4b" stroke={INK} stroke-width="2.4" />
                  <ellipse cx={x} cy="79.8" rx="6.6" ry="3.3" fill="#e879f9" opacity="0.85" />
                  <path class="tp-spark" d={gem(x - 1, 71.4, 6.6, 0.16, 0.42)} fill="#ffffff" />
                  <path d={gem(x + 4.6, 78.8, 2.5)} fill="#fde047" />
                  <circle cx={x - 5} cy="78.6" r="1" fill="#ffffff" />
                </g>
              )}
            </For>
            <Halo d="M 48.6 57.4 Q 57 49.4 65.4 55.8" />
            <Halo d="M 74.6 55.8 Q 83 49.4 91.4 57.4" />
            <ellipse cx="46.6" cy="87" rx="4.6" ry="2.6" fill="#fb7185" opacity="0.7" />
            <ellipse cx="93.4" cy="87" rx="4.6" ry="2.6" fill="#fb7185" opacity="0.7" />
            <path d="M 59.5 89 Q 70 92.4 80.5 89 C 80.5 97.6 76 102.6 70 102.6 C 64 102.6 59.5 97.6 59.5 89 Z" fill="#ffffff" stroke="#ffffff" stroke-width="5.4" stroke-linejoin="round" opacity="0.9" />
            <path d="M 59.5 89 Q 70 92.4 80.5 89 C 80.5 97.6 76 102.6 70 102.6 C 64 102.6 59.5 97.6 59.5 89 Z" fill="#3b0764" stroke={INK} stroke-width="2.3" stroke-linejoin="round" />
            <path d="M 61 90.4 Q 70 93.6 79 90.4 L 78.4 93.2 Q 70 96 61.6 93.2 Z" fill="#ffffff" />
            <path d="M 64.6 99.8 Q 70 95 75.4 99.8 Q 73 101.8 70 101.8 Q 67 101.8 64.6 99.8 Z" fill="#fb7185" />
          </Match>

          {/* ===== EUREKA ===== */}
          <Match when={m() === "eureka"}>
            <ToonEye id={id("eL")} x={58.5} y={73.6} rx={7.8} ry={10} pr={4} dy={-3} shine={1.3} iris="#b45309" lidFill={lid()} />
            <ToonEye id={id("eR")} x={81.5} y={73.6} rx={7.8} ry={10} pr={4} dy={-3} shine={1.3} iris="#b45309" lidFill={lid()} />
            <Halo d="M 49.6 58 Q 57.6 51 65.4 56.6" />
            <Halo d="M 74.6 56.6 Q 82.4 51 90.4 58" />
            <path d="M 61.4 89.6 Q 70 92.4 78.6 89.6 C 78.4 96.6 74.6 100.4 70 100.4 C 65.4 100.4 61.6 96.6 61.4 89.6 Z" fill="#ffffff" stroke="#ffffff" stroke-width="5" stroke-linejoin="round" opacity="0.9" />
            <path d="M 61.4 89.6 Q 70 92.4 78.6 89.6 C 78.4 96.6 74.6 100.4 70 100.4 C 65.4 100.4 61.6 96.6 61.4 89.6 Z" fill="#422006" stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
            <path d="M 62.8 90.8 Q 70 93.4 77.2 90.8 L 76.8 93 Q 70 95.4 63.2 93 Z" fill="#ffffff" />
            <path d="M 65.6 98.2 Q 70 94.6 74.4 98.2 Q 72.4 99.8 70 99.8 Q 67.6 99.8 65.6 98.2 Z" fill="#fb7185" />
          </Match>

          {/* ===== DOUBLE-TAKE ===== */}
          <Match when={m() === "double-take"}>
            <ellipse cx="58" cy="74" rx="9.5" ry="11.7" fill="#ffffff" opacity="0.5" />
            <ellipse cx="82" cy="73" rx="10.1" ry="12.5" fill="#ffffff" opacity="0.5" />
            <ellipse cx="58" cy="74" rx="8" ry="10.2" fill="#ffffff" stroke={INK} stroke-width="2.3" />
            <ellipse cx="82" cy="73" rx="8.6" ry="11" fill="#ffffff" stroke={INK} stroke-width="2.3" />
            <circle class="tp-pupil" data-cx="58.6" data-cy="74.4" cx="58.6" cy="74.4" r="2.5" fill={INK} />
            <circle class="tp-pupil" data-cx="82.6" data-cy="73.4" cx="82.6" cy="73.4" r="2.7" fill={INK} />
            <Halo d="M 49.6 60.6 Q 57.4 56.4 65 60" />
            <Halo d="M 75.4 47 Q 85 36.6 94.6 45" w={4.6} />
            <ellipse cx="70" cy="94.4" rx="5.3" ry="6.3" fill="#ffffff" opacity="0.85" />
            <ellipse cx="70" cy="94.4" rx="3.5" ry="4.5" fill="#1e1b4b" stroke={INK} stroke-width="2.1" />
          </Match>

          {/* ===== SPIRAL ===== */}
          <Match when={m() === "spiral"}>
            <circle cx="58" cy="74" r="10.5" fill="#ffffff" opacity="0.5" />
            <circle cx="82" cy="74" r="10.5" fill="#ffffff" opacity="0.5" />
            <circle cx="58" cy="74" r="9" fill="#ffffff" stroke={INK} stroke-width="2.3" />
            <circle cx="82" cy="74" r="9" fill="#ffffff" stroke={INK} stroke-width="2.3" />
            <g class="tp-spiral-pupil" style={pivot(58, 74)}>
              <path d={spiral(58, 74, 6.6)} fill="none" stroke={INK} stroke-width="2" stroke-linecap="round" />
            </g>
            <g class="tp-spiral-pupil" style={pivot(82, 74)}>
              <path d={spiral(82, 74, 6.6)} fill="none" stroke="#be185d" stroke-width="2" stroke-linecap="round" />
            </g>
            <Halo d="M 48.6 61.6 L 64.6 56.4" />
            <Halo d="M 91.4 61.6 L 75.4 56.4" />
            <Halo d="M 60 94.6 q 2.5 -4 5 0 t 5 0 t 5 0 t 5 0" w={2.7} halo={2.4} />
          </Match>

          {/* ===== DETECTIVE ===== */}
          <Match when={m() === "detective"}>
            <ToonEye id={id("eL")} x={57.5} y={75.4} pr={3.1} dx={1.8} dy={1} lid={0.44} lidTilt={7} lower={0.14} lidFill={lid()} track />
            <ToonEye id={id("eR")} x={84} y={74.4} rx={9.6} ry={11.4} pr={4.8} dx={-0.8} shine={1.1} lidFill={lid()} track />
            <Halo d="M 49.4 66 L 65.4 64.4" />
            <Halo d="M 74 53.6 Q 84 44.6 94.6 52.4" w={4.6} />
            <Halo d="M 62.6 96.4 Q 67.6 93.4 76.4 96.6" w={2.7} halo={2.2} />
            <Magnifier x={84.4} y={74.6} r={14} hx={104} hy={103} metal="#e2e8f0" grip="#334155" />
          </Match>

          {/* ===== FRUSTRATED ===== */}
          <Match when={m() === "frustrated"}>
            <ToonEye id={id("eL")} x={58.5} y={75.6} pr={2.9} dx={1.4} dy={2} lid={0.44} lidTilt={19} lidFill={lid()} iris="#7f1d1d" />
            <ToonEye id={id("eR")} x={81.5} y={75.6} pr={2.9} dx={-1.4} dy={2} lid={0.44} lidTilt={-19} lidFill={lid()} iris="#7f1d1d" />
            <Halo d="M 48.6 60 L 66 67.6" w={4.8} />
            <Halo d="M 91.4 60 L 74 67.6" w={4.8} />
            <path d="M 59.6 89.6 C 63 88 67 90 70 89 C 73 90 77 88 80.4 89.6 C 81.6 94 79 98.4 70 98.4 C 61 98.4 58.4 94 59.6 89.6 Z" fill="#ffffff" stroke="#ffffff" stroke-width="5.4" stroke-linejoin="round" opacity="0.9" />
            <path d="M 59.6 89.6 C 63 88 67 90 70 89 C 73 90 77 88 80.4 89.6 C 81.6 94 79 98.4 70 98.4 C 61 98.4 58.4 94 59.6 89.6 Z" fill="#ffffff" stroke={INK} stroke-width="2.3" stroke-linejoin="round" />
            <path d="M 60 93.8 Q 70 95.4 80 93.8 M 64.4 89.6 L 64.4 97.6 M 68.2 89.8 L 68.2 98.2 M 71.8 89.8 L 71.8 98.2 M 75.6 89.6 L 75.6 97.6" fill="none" stroke={INK} stroke-width="1.4" stroke-linecap="round" />
          </Match>

          {/* ===== SMUG-RELIEF ===== */}
          <Match when={m() === "smug-relief"}>
            <Halo d="M 50.4 62.6 Q 57.6 60 64.6 62.4" />
            <Halo d="M 75 59.4 Q 82.6 53 90.4 58" />
            <path d="M 46 68.6 L 94 68.6 C 94.6 76.4 90.6 82.4 84 82.4 C 78.4 82.4 74.8 78.6 73.4 74.2 L 66.6 74.2 C 65.2 78.6 61.6 82.4 56 82.4 C 49.4 82.4 45.4 76.4 46 68.6 Z" fill="none" stroke="#ffffff" stroke-width="6.6" stroke-linejoin="round" opacity="0.92" />
            <path d="M 46 68.6 L 94 68.6 C 94.6 76.4 90.6 82.4 84 82.4 C 78.4 82.4 74.8 78.6 73.4 74.2 L 66.6 74.2 C 65.2 78.6 61.6 82.4 56 82.4 C 49.4 82.4 45.4 76.4 46 68.6 Z" fill={url("holo")} stroke={INK} stroke-width="2.7" stroke-linejoin="round" />
            <path d="M 48 70.4 L 92 70.4" fill="none" stroke={url("holorim")} stroke-width="1.7" stroke-linecap="round" />
            <path d="M 51.6 72.6 L 56 72.6 L 52.6 79.6 L 50 77.4 Z M 58.6 72.6 L 60.6 72.6 L 57.4 80.4 L 55.6 80.4 Z M 78.6 72.6 L 83 72.6 L 79.6 80 L 77.2 78.2 Z M 85.6 72.6 L 87.6 72.6 L 84.4 80.6 L 82.6 80.6 Z" fill="#ffffff" opacity="0.82" />
            <path class="tp-spark" d={gem(95, 67, 6)} fill="#ffffff" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
            <Halo d="M 60.6 91.6 Q 70 99.6 80.6 89.6 M 80.4 87.4 Q 82.8 89.4 81.6 92" w={2.8} halo={2.4} />
          </Match>

          {/* ===== WAITING ===== */}
          <Match when={m() === "waiting"}>
            <ToonEye id={id("eL")} x={58} y={74} rx={8} ry={10.2} pr={4.3} dx={0.6} dy={-1.6} shine={1.35} lidFill={lid()} track />
            <ToonEye id={id("eR")} x={82} y={74} rx={8} ry={10.2} pr={4.3} dx={0.6} dy={-1.6} shine={1.35} lidFill={lid()} track />
            <Halo d="M 49.4 61.6 Q 55.6 56 64.6 55.4" />
            <Halo d="M 90.6 61.6 Q 84.4 56 75.4 55.4" />
            <ellipse cx="46.6" cy="86.6" rx="4.4" ry="2.5" fill="#fb7185" opacity="0.6" />
            <ellipse cx="93.4" cy="86.6" rx="4.4" ry="2.5" fill="#fb7185" opacity="0.6" />
            <ellipse cx="70" cy="94" rx="5" ry="5" fill="#ffffff" opacity="0.85" />
            <path d="M 66.4 92 Q 70 90.4 73.6 92 Q 73.4 97.4 70 97.4 Q 66.6 97.4 66.4 92 Z" fill="#4c1d95" stroke={INK} stroke-width="2" stroke-linejoin="round" />
          </Match>

          {/* ===== IDLE ===== */}
          <Match when={true}>
            <ToonEye id={id("eL")} x={58.5} y={74.4} lidFill={lid()} track />
            <ToonEye id={id("eR")} x={81.5} y={74.4} lidFill={lid()} track />
            <Halo d="M 51 61 Q 58 56.4 65 60.4" />
            <Halo d="M 75 60.4 Q 82 56.4 89 61" />
            <ellipse cx="47" cy="86.6" rx="4.2" ry="2.4" fill="#fb7185" opacity="0.55" />
            <ellipse cx="93" cy="86.6" rx="4.2" ry="2.4" fill="#fb7185" opacity="0.55" />
            <Halo d="M 62.4 91 Q 70 98.6 77.6 91" w={2.8} halo={2.4} />
          </Match>
        </Switch>
      </g>

      {/* ---------- Mood props ---------- */}
      <Switch>
        <Match when={m() === "thinking"}>
          <path class="tp-spark" d={gem(101, 43, 3)} fill="#ffffff" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(110, 33, 4.4)} fill="#a5f3fc" stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(120, 20, 6.4)} fill="#fde047" stroke={INK} stroke-width="1.4" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "working"}>
          <g class="tp-spark">
            <rect x="103" y="26" width="3.6" height="12" rx="1.2" fill="#a5f3fc" stroke={INK} stroke-width="1.2" />
            <rect x="109.4" y="20" width="3.6" height="18" rx="1.2" fill="#fde047" stroke={INK} stroke-width="1.2" />
            <rect x="115.8" y="30" width="3.6" height="8" rx="1.2" fill="#f0abfc" stroke={INK} stroke-width="1.2" />
          </g>
          <path d="M 24 36 L 19 41 L 24 46 M 31 36 L 36 41 L 31 46" fill="none" stroke={INK} stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M 24 36 L 19 41 L 24 46 M 31 36 L 36 41 L 31 46" fill="none" stroke="#a5f3fc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "hyped"}>
          <path class="tp-spark" d={gem(24, 34, 7)} fill="#fde047" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(117, 31, 8)} fill="#67e8f9" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(100, 15, 4.2)} fill="#f0abfc" stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(42, 16, 4.6)} fill="#a5f3fc" stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(114, 118, 5)} fill="#fde047" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(27, 119, 4.4)} fill="#f0abfc" stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
          <path class="tp-heart-float" d={heart(16, 62, 4.6)} fill="#fb7185" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
          <path class="tp-heart-float" d={heart(125, 60, 4)} fill="#f472b6" stroke={INK} stroke-width="1.4" stroke-linejoin="round" style={{ "animation-delay": "0.6s" }} />
        </Match>
        <Match when={m() === "eureka"}>
          <Bulb x={70} y={17.4} />
          <path class="tp-spark" d={gem(112, 36, 6.4)} fill="#fde047" stroke={INK} stroke-width="1.4" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(27, 40, 5)} fill="#ffffff" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(118, 112, 4)} fill="#fde047" stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "double-take"}>
          <Bang x={112} y={30} s={1.15} fill="#fde047" rot={12} />
          <path d="M 28 40 L 21 35 M 24 50 L 15.6 48.4 M 35 31.6 L 31 24.6" fill="none" stroke={INK} stroke-width="4.2" stroke-linecap="round" />
          <path d="M 28 40 L 21 35 M 24 50 L 15.6 48.4 M 35 31.6 L 31 24.6" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" />
        </Match>
        <Match when={m() === "spiral"}>
          <Scribble x={72} y={17} />
          <Sweat x={113} y={44} s={1.1} />
        </Match>
        <Match when={m() === "frustrated"}>
          <Vein x={106} y={42} s={1.1} />
          <Puff x={30} y={46} s={1.1} />
          <Puff x={21} y={34} s={0.72} />
          <Puff x={112} y={104} s={0.8} />
        </Match>
        <Match when={m() === "smug-relief"}>
          <path class="tp-spark" d={gem(24, 44, 5)} fill="#a7f3d0" stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(116, 108, 3.6)} fill="#f0abfc" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "waiting"}>
          <g class="tp-spark">
            <Quest x={109} y={30} s={0.98} fill="#fde047" rot={10} />
          </g>
          <circle class="tp-spark" cx="96" cy="44" r="2" fill="#fde047" stroke={INK} stroke-width="1.1" />
        </Match>
      </Switch>
    </g>
  );
}

/* ============================================================================
   3. INCOG — Noir Chrome Incognito Surveillance Spy
   ============================================================================ */

interface Aperture {
  readonly blades: readonly string[];
  readonly hole: string;
}

/** Camera-iris geometry: `count` swirling blades around a polygonal opening. */
function aperture(cx: number, cy: number, R: number, rv: number, count = 8, rot = -Math.PI): Aperture {
  const V: Pt[] = [];
  for (let i = 0; i < count; i++) {
    const a = rot + (i * 2 * Math.PI) / count;
    V.push([cx + Math.cos(a) * rv, cy + Math.sin(a) * rv]);
  }
  const O: Pt[] = [];
  for (let i = 0; i < count; i++) {
    const A = V[i]!;
    const B = V[(i + 1) % count]!;
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
    const dx = (B[0] - A[0]) / len;
    const dy = (B[1] - A[1]) / len;
    const bx = B[0] - cx;
    const by = B[1] - cy;
    const bd = bx * dx + by * dy;
    const t = -bd + Math.sqrt(Math.max(0, bd * bd - (bx * bx + by * by - R * R)));
    O.push([B[0] + dx * t, B[1] + dy * t]);
  }
  const blades: string[] = [];
  for (let i = 0; i < count; i++) {
    const prev = O[(i - 1 + count) % count]!;
    blades.push(`M ${pt(V[i]!)} L ${pt(prev)} A ${R} ${R} 0 0 1 ${pt(O[i]!)} L ${pt(V[(i + 1) % count]!)} Z`);
  }
  return { blades, hole: `M ${V.map(pt).join(" L ")} Z` };
}

/** Red (top) → Blue (right) → Green (bottom) → Yellow (left), two-tone per quadrant. */
const IC_BLADE_COLORS = ["#ea4335", "#c9301f", "#4285f4", "#2b66d9", "#34a853", "#23893f", "#fbbc05", "#e8a400"] as const;

interface IncogEyeCfg {
  readonly rv: number;
  readonly R: number;
  readonly srx: number;
  readonly sry: number;
}

const IC_EYE: Partial<Record<MoodId, IncogEyeCfg>> = {
  hyped: { rv: 6.4, R: 12.4, srx: 25, sry: 17 },
  eureka: { rv: 5, R: 12.4, srx: 25, sry: 16.6 },
  detective: { rv: 3.3, R: 12.8, srx: 25, sry: 16 },
  "double-take": { rv: 3, R: 10.6, srx: 26.5, sry: 18.6 },
  spiral: { rv: 2.3, R: 10.8, srx: 26, sry: 18.2 },
  waiting: { rv: 5.6, R: 12.6, srx: 25, sry: 16.6 },
};

const IC_CAPS =
  "M 45.6 71 C 49.5 70.2 51.5 72.2 55 71 M 50.4 71 L 52.6 68 M 46.6 78 C 50.6 78 52.6 75.6 56 77 M 51.6 77.2 L 53.4 80 M 50 64.6 L 55.4 67 " +
  "M 94.4 71 C 90.5 70.2 88.5 72.2 85 71 M 89.6 71 L 87.4 68 M 93.4 78 C 89.4 78 87.4 75.6 84 77 M 88.4 77.2 L 86.6 80 M 90 64.6 L 84.6 67";
const IC_CAPS_EXTRA =
  "M 57 58.6 L 60.2 62.6 L 59 65 M 60.2 62.6 L 63 62 M 82.6 58.4 L 80 62.4 L 81.4 64.6 M 59.6 88.4 L 62.4 84.4 L 61.4 82.6 M 80.6 88.6 L 78.4 84.6 L 80.4 82.4 M 46 84 L 52 82.4 M 94 84 L 88 82.4 M 47 62.6 L 51.6 64.6 M 93 62.6 L 88.4 64.6";

function IncogCoatSide(p: { readonly right?: boolean; readonly wing: string; readonly lapel: string }) {
  return (
    <g transform={p.right ? "translate(140 0) scale(-1 1)" : undefined}>
      {/* notch lapel */}
      <path d="M 57 97.6 L 69.6 124.6 L 66.6 128.8 L 54.6 129 L 51.6 114 L 44.6 112.4 L 46.6 101.6 Z" fill={p.lapel} stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
      <path d="M 48.6 103.6 L 47.2 110.6 L 53.4 112.2 L 56.4 127" fill="none" stroke="#8b96a8" stroke-width="0.8" stroke-dasharray="1.6 1.8" opacity="0.75" />
      <path d="M 57.4 99.4 L 68.4 123" fill="none" stroke="#aab4c5" stroke-width="1.1" stroke-linecap="round" opacity="0.7" />
      {/* epaulette + shoulder light */}
      <path d="M 24.6 115.4 C 26 108.6 31.6 103.6 40.6 101" fill="none" stroke="#8b96a8" stroke-width="1.5" stroke-linecap="round" opacity="0.8" />
      <path d="M 26.4 109.4 L 38.6 103.2 L 40.8 107 L 28.6 113.4 Z" fill="#4a5263" stroke={INK} stroke-width="1.7" stroke-linejoin="round" />
      <circle cx="36.4" cy="106.4" r="1.4" fill="#cbd5e1" stroke={INK} stroke-width="0.7" />
      <path d="M 31 115.6 C 33 120 33 124 32 128.2" fill="none" stroke="#0d0f15" stroke-width="1.6" stroke-linecap="round" opacity="0.6" />
    </g>
  );
}

function IncogWing(p: { readonly right?: boolean; readonly fill: string }) {
  return (
    <g transform={p.right ? "translate(140 0) scale(-1 1)" : undefined}>
      <path d="M 33.6 76 C 39.6 84.6 49.6 92.4 57.4 99.6 L 46.6 103.8 L 30.6 98.6 C 30.4 90.6 31.6 82.6 33.6 76 Z" fill={p.fill} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
      <path d="M 33.6 77.6 C 34.6 85 38 93 45.6 102.6 L 31.6 98 C 31.4 90.6 32.2 83.6 33.6 77.6 Z" fill="#0d0f15" opacity="0.36" />
      <path d="M 36 80 C 41.4 87 49 93.2 55.2 98.6" fill="none" stroke="#b6c0d2" stroke-width="1.3" stroke-linecap="round" opacity="0.85" />
    </g>
  );
}

export function IncogBody(props: CastBodyProps) {
  const m = () => props.mood;
  const id = (name: string) => `ic-${name}-${props.uid}`;
  const url = (name: string) => `url(#${id(name)})`;

  const eye = createMemo(() => IC_EYE[m()]);
  const iris = createMemo(() => {
    const e = eye();
    return e ? aperture(70, 73, e.R, e.rv) : undefined;
  });
  const onHat = () => m() === "hyped" || m() === "eureka";
  const bloodshot = () => m() === "spiral" || m() === "double-take";
  const scanning = () => m() === "thinking" || m() === "working";
  const recClass = () => (m() === "spiral" || m() === "double-take" ? "tp-rec-panic" : "tp-rec-blink");

  const headTransform = () => (scanning() ? "translate(1.5 1) rotate(4 70 118)" : undefined);

  const hatTransform = () => {
    switch (m()) {
      case "hyped":
        return "translate(0 -2) rotate(3 70 50)";
      case "eureka":
        return "translate(0 -3) rotate(-3 70 50)";
      case "detective":
        return "rotate(-3 70 50)";
      case "double-take":
        return "translate(0 -5) rotate(-7 70 50)";
      case "spiral":
        return "translate(1 -5) rotate(8 70 50)";
      case "frustrated":
        return "translate(0 5)";
      case "smug-relief":
        return "translate(1 0) rotate(9 70 52)";
      case "waiting":
        return "translate(0 -3) rotate(-4 70 50)";
      default:
        return undefined;
    }
  };

  const glassesTransform = () => {
    switch (m()) {
      case "hyped":
        return "translate(0 -29) rotate(-5 70 74) translate(70 74) scale(0.88) translate(-70 -74)";
      case "eureka":
        return "translate(1 -28) rotate(8 70 74) translate(70 74) scale(0.88) translate(-70 -74)";
      case "detective":
        return "translate(0 22.5) rotate(5 70 74)";
      case "double-take":
        return "translate(3 23) rotate(-14 70 74)";
      case "spiral":
        return "translate(9 21.5) rotate(23 70 74)";
      case "frustrated":
        return "translate(0 3)";
      case "smug-relief":
        return "rotate(-3 70 74)";
      case "waiting":
        return "translate(0 17.5)";
      default:
        return undefined;
    }
  };

  const Glasses = () => (
    <g transform={glassesTransform()}>
      <path d="M 42.6 71.6 L 38.4 70 M 97.4 71.6 L 101.6 70" fill="none" stroke={INK} stroke-width="4.2" stroke-linecap="round" />
      <path d="M 42.6 71.6 L 38.4 70 M 97.4 71.6 L 101.6 70" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" />
      <circle cx="55.5" cy="74" r="13.2" fill={url("lens")} fill-opacity={eye() && !onHat() ? 0.62 : 1} />
      <circle cx="84.5" cy="74" r="13.2" fill={url("lens")} fill-opacity={eye() && !onHat() ? 0.62 : 1} />
      <g clip-path={url("lensclip")}>
        <Switch>
          <Match when={m() === "idle"}>
            <g class="tp-rec-blink">
              <circle cx="55.5" cy="74" r="6.4" fill="#ef4444" opacity="0.2" />
              <circle cx="84.5" cy="74" r="6.4" fill="#ef4444" opacity="0.2" />
            </g>
            <circle class="tp-pupil" data-cx="55.5" data-cy="74" cx="55.5" cy="74" r="2.5" fill="#ef4444" />
            <circle class="tp-pupil" data-cx="84.5" data-cy="74" cx="84.5" cy="74" r="2.5" fill="#ef4444" />
          </Match>
          <Match when={scanning()}>
            <circle cx="55.5" cy="74" r="13.2" fill="#22d3ee" opacity={m() === "working" ? 0.16 : 0.08} />
            <circle cx="84.5" cy="74" r="13.2" fill="#22d3ee" opacity={m() === "working" ? 0.16 : 0.08} />
            <path d="M 48.6 67.4 L 55.6 67.4 M 48.6 70.2 L 52.8 70.2 M 55.4 80.6 L 62.4 80.6 M 57.8 83.4 L 62 83.4 M 77.6 67.4 L 84.6 67.4 M 77.6 70.2 L 81.8 70.2 M 84.4 80.6 L 91.4 80.6 M 86.8 83.4 L 91 83.4" fill="none" stroke="#67e8f9" stroke-width="1.3" stroke-linecap="round" opacity="0.85" />
            <Show when={m() === "working"}>
              <path d="M 46 77 L 51 77 M 47 64.6 L 50 64.6 M 59 64.4 L 64 64.4 M 60.6 70.2 L 65.6 70.2 M 75 77 L 80 77 M 76 64.6 L 79 64.6 M 88 64.4 L 93 64.4 M 89.6 70.2 L 94.6 70.2" fill="none" stroke="#a5f3fc" stroke-width="1.2" stroke-linecap="round" opacity="0.8" />
              <circle cx="55.5" cy="74" r="5.6" fill="none" stroke="#67e8f9" stroke-width="1.1" stroke-dasharray="2.2 2.2" />
              <circle cx="84.5" cy="74" r="5.6" fill="none" stroke="#67e8f9" stroke-width="1.1" stroke-dasharray="2.2 2.2" />
            </Show>
            <rect x="40" y="62" width="60" height="1.6" fill="#a5f3fc" opacity="0.9">
              <animate attributeName="y" values="61;86;61" dur={m() === "working" ? "1.1s" : "2.4s"} repeatCount="indefinite" />
            </rect>
            <circle cx="55.5" cy="74" r="4.6" fill="#22d3ee" opacity="0.28" />
            <circle cx="84.5" cy="74" r="4.6" fill="#22d3ee" opacity="0.28" />
            <circle class="tp-pupil" data-cx="55.5" data-cy="74" cx="55.5" cy="74" r="2.4" fill="#67e8f9" />
            <circle class="tp-pupil" data-cx="84.5" data-cy="74" cx="84.5" cy="74" r="2.4" fill="#67e8f9" />
          </Match>
          <Match when={m() === "frustrated"}>
            <circle cx="55.5" cy="76" r="11" fill="#ef4444" opacity="0.22" />
            <circle cx="84.5" cy="76" r="11" fill="#ef4444" opacity="0.22" />
            <path d="M 46.4 72.4 L 64.4 77.6 Q 56 83.6 47.6 78.4 Z M 93.6 72.4 L 75.6 77.6 Q 84 83.6 92.4 78.4 Z" fill="#ef4444" />
            <path d="M 50 75.6 L 61 78.4 Q 56 80.8 51 78.6 Z M 90 75.6 L 79 78.4 Q 84 80.8 89 78.6 Z" fill="#fecaca" />
          </Match>
          <Match when={m() === "smug-relief"}>
            <path d="M 44.6 84 L 58.6 60 L 62.4 60 L 48.4 84 Z M 52.6 86 L 66.4 62 L 67.6 62 L 53.8 86 Z M 73.6 84 L 87.6 60 L 91.4 60 L 77.4 84 Z M 81.6 86 L 95.4 62 L 96.6 62 L 82.8 86 Z" fill="#ffffff" opacity="0.9" />
          </Match>
          <Match when={onHat()}>
            <path d="M 42 78 L 54 60 L 59 60 L 47 78 Z M 71 78 L 83 60 L 88 60 L 76 78 Z" fill="#cbd5e1" opacity="0.4" />
          </Match>
        </Switch>
      </g>
      <circle cx="55.5" cy="74" r="13.2" fill="none" stroke={INK} stroke-width="4.8" />
      <circle cx="84.5" cy="74" r="13.2" fill="none" stroke={INK} stroke-width="4.8" />
      <path d="M 67.4 69.8 Q 70 67.2 72.6 69.8" fill="none" stroke={INK} stroke-width="4.6" stroke-linecap="round" />
      <circle cx="55.5" cy="74" r="13.2" fill="none" stroke={url("metal")} stroke-width="2.5" />
      <circle cx="84.5" cy="74" r="13.2" fill="none" stroke={url("metal")} stroke-width="2.5" />
      <path d="M 67.4 69.8 Q 70 67.2 72.6 69.8" fill="none" stroke="#cbd5e1" stroke-width="2.2" stroke-linecap="round" />
      <path d="M 46.4 68.6 A 10.6 10.6 0 0 1 52.6 63.6 M 75.4 68.6 A 10.6 10.6 0 0 1 81.6 63.6" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.55" />
    </g>
  );

  return (
    <g class="tp-body">
      <defs>
        <linearGradient id={id("coat")} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stop-color="#4a5366" />
          <stop offset="100%" stop-color="#252a36" />
        </linearGradient>
        <linearGradient id={id("lapel")} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#586176" />
          <stop offset="100%" stop-color="#2e3442" />
        </linearGradient>
        <linearGradient id={id("hat")} x1="18%" y1="0%" x2="82%" y2="100%">
          <stop offset="0%" stop-color="#5f697e" />
          <stop offset="55%" stop-color="#3b4252" />
          <stop offset="100%" stop-color="#272b37" />
        </linearGradient>
        <linearGradient id={id("brim")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#566074" />
          <stop offset="100%" stop-color="#2a2f3b" />
        </linearGradient>
        <linearGradient id={id("band")} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#0b0c11" />
          <stop offset="38%" stop-color="#272c38" />
          <stop offset="62%" stop-color="#0e1016" />
          <stop offset="100%" stop-color="#05060a" />
        </linearGradient>
        <radialGradient id={id("void")} cx="50%" cy="34%" r="70%">
          <stop offset="0%" stop-color="#262b37" />
          <stop offset="70%" stop-color="#0e1016" />
          <stop offset="100%" stop-color="#07080c" />
        </radialGradient>
        <radialGradient id={id("lens")} cx="34%" cy="28%" r="80%">
          <stop offset="0%" stop-color="#3f4759" />
          <stop offset="45%" stop-color="#151821" />
          <stop offset="100%" stop-color="#050609" />
        </radialGradient>
        <linearGradient id={id("metal")} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f8fafc" />
          <stop offset="45%" stop-color="#a3aec0" />
          <stop offset="100%" stop-color="#5b6577" />
        </linearGradient>
        <radialGradient id={id("sclera")} cx="50%" cy="50%" r="60%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="62%" stop-color="#fff1f2" />
          <stop offset="100%" stop-color={bloodshot() ? "#fda4af" : "#fecdd3"} />
        </radialGradient>
        <linearGradient id={id("tie")} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ef4444" />
          <stop offset="100%" stop-color="#7f1d1d" />
        </linearGradient>
        <clipPath id={id("lensclip")}>
          <circle cx="55.5" cy="74" r="13.2" />
          <circle cx="84.5" cy="74" r="13.2" />
        </clipPath>
      </defs>

      {/* ---------- Trenchcoat ---------- */}
      <path
        d="M 21 127.4 C 21 113 28 103.6 41 99.6 L 54 95.6 L 86 95.6 L 99 99.6 C 112 103.6 119 113 119 127.4 C 100 130.4 40 130.4 21 127.4 Z"
        fill={url("coat")}
        stroke={INK}
        stroke-width="2.6"
        stroke-linejoin="round"
      />
      <path d="M 99 100.6 C 111 104.6 117.6 113 117.8 126.4 C 112 127.6 104 128.4 96 128.8 C 102 120 103 110 99 100.6 Z" fill="#0d0f15" opacity="0.34" />
      <path d="M 57 96.6 L 83 96.6 L 70 126 Z" fill="#090a0e" />
      <path d="M 66.6 104.6 L 73.4 104.6 L 72 109 L 68 109 Z" fill="#b91c1c" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
      <path d="M 68 109 L 72 109 L 73.8 119.6 L 70 124.4 L 66.2 119.6 Z" fill={url("tie")} stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
      <path d="M 67.6 113.4 L 72.6 111.6 M 67 117.6 L 73.2 115.4" fill="none" stroke="#fca5a5" stroke-width="0.9" opacity="0.7" />
      <IncogCoatSide wing={url("lapel")} lapel={url("lapel")} />
      <IncogCoatSide right wing={url("lapel")} lapel={url("lapel")} />

      {/* ---------- Shadow face + giant aperture eye ---------- */}
      <g transform={headTransform()}>
        <ellipse cx="70" cy="77" rx="31" ry="27.5" fill={url("void")} stroke={INK} stroke-width="2.4" />
        <path d="M 46 90 C 51 99.4 60 103 70 103 C 80 103 89 99.4 94 90" fill="none" stroke="#434b5c" stroke-width="1.2" stroke-linecap="round" opacity="0.8" />

        <Show when={eye()}>
          {(e) => (
            <g class={m() === "spiral" ? "tp-twitch" : undefined}>
              <clipPath id={id("sclip")}>
                <ellipse cx="70" cy="73" rx={e().srx} ry={e().sry} />
              </clipPath>
              <ellipse class="tp-aura" cx="70" cy="73" rx={e().srx + 2.6} ry={e().sry + 2.6} fill={m() === "eureka" ? "#fde047" : "#ef4444"} fill-opacity="0.45" />
              <ellipse cx="70" cy="73" rx={e().srx} ry={e().sry} fill={url("sclera")} />
              <g clip-path={url("sclip")}>
                <ellipse cx="70" cy={n(73 - e().sry * 0.96)} rx={e().srx} ry={n(e().sry * 0.5)} fill="#7f1d1d" opacity="0.26" />
                <path d={IC_CAPS} fill="none" stroke="#dc2626" stroke-width={bloodshot() ? 1.4 : 1.1} stroke-linecap="round" stroke-linejoin="round" opacity="0.9" />
                <Show when={bloodshot()}>
                  <path d={IC_CAPS_EXTRA} fill="none" stroke="#dc2626" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" opacity="0.85" />
                </Show>
                <g class="tp-pupil-group" data-cx="70" data-cy="73">
                  <circle cx="70" cy="73" r={e().R + 1.7} fill={INK} />
                  <For each={iris()?.blades ?? []}>
                    {(d, i) => <path d={d} fill={IC_BLADE_COLORS[i() % 8]} stroke={INK} stroke-width="0.75" stroke-linejoin="round" />}
                  </For>
                  <circle cx="70" cy="73" r={e().R} fill="none" stroke="#ffffff" stroke-width="0.7" opacity="0.35" />
                  <path d={iris()?.hole ?? ""} fill="#04050a" stroke={INK} stroke-width="0.9" stroke-linejoin="round" />
                  <circle cx="70" cy="73" r={n(e().rv * 0.6)} fill="#1d4ed8" opacity="0.4" />
                  <circle cx="70" cy="73" r={n(Math.max(0.9, e().rv * 0.2))} fill="#ef4444" />
                  <path
                    d={`M ${n(70 - e().R * 0.8)} ${n(73 - e().R * 0.26)} A ${n(e().R * 0.86)} ${n(e().R * 0.86)} 0 0 1 ${n(70 - e().R * 0.08)} ${n(73 - e().R * 0.84)}`}
                    fill="none"
                    stroke="#ffffff"
                    stroke-width="1.9"
                    stroke-linecap="round"
                    opacity="0.6"
                  />
                  <ellipse
                    cx={n(70 - e().R * 0.4)}
                    cy={n(73 - e().R * 0.42)}
                    rx={n(e().R * 0.26)}
                    ry={n(e().R * 0.16)}
                    fill="#ffffff"
                    opacity="0.96"
                    transform={`rotate(-35 ${n(70 - e().R * 0.4)} ${n(73 - e().R * 0.42)})`}
                  />
                  <circle cx={n(70 + e().R * 0.44)} cy={n(73 + e().R * 0.46)} r={n(e().R * 0.1)} fill="#ffffff" opacity="0.85" />
                </g>
                <Show when={m() === "detective"}>
                  <rect x="40" y="50" width="60" height="10.6" fill="#0e1016" />
                  <line x1="40" y1="60.6" x2="100" y2="60.6" stroke={INK} stroke-width="2.6" />
                </Show>
              </g>
              <ellipse cx="70" cy="73" rx={e().srx} ry={e().sry} fill="none" stroke={INK} stroke-width="2.4" />
              <Show when={m() === "hyped"}>
                <path class="tp-spark" d={gem(64.6, 67.6, 10.5, 0.05, 0.14)} fill="#ffffff" />
                <circle cx="77.6" cy="80.4" r="3" fill="none" stroke="#67e8f9" stroke-width="1.1" opacity="0.9" />
                <circle cx="82.6" cy="84.6" r="1.5" fill="#f0abfc" opacity="0.9" />
              </Show>
              <Show when={m() === "eureka"}>
                <circle class="tp-flash" cx="70" cy="73" r="21" fill="none" stroke="#fde047" stroke-width="3" />
                <circle class="tp-flash" cx="70" cy="73" r="13" fill="none" stroke="#ffffff" stroke-width="2" style={{ "animation-delay": "0.3s" }} />
                <path class="tp-spark" d={gem(65.4, 68.2, 15, 0.03, 0.09)} fill="#ffffff" />
                <circle cx="65.4" cy="68.2" r="2.4" fill="#ffffff" />
              </Show>
            </g>
          )}
        </Show>

        {/* mouths, drawn in moonlight on the shadow */}
        <Switch>
          <Match when={m() === "idle"}>
            <path d="M 64 96.2 Q 70.6 98.6 77.8 95.2" fill="none" stroke="#aab4c5" stroke-width="2.3" stroke-linecap="round" />
          </Match>
          <Match when={m() === "thinking"}>
            <path d="M 65.4 97.6 L 75.4 95.8" fill="none" stroke="#aab4c5" stroke-width="2.3" stroke-linecap="round" />
          </Match>
          <Match when={m() === "working"}>
            <path d="M 64 96.8 L 76 96.8" fill="none" stroke="#aab4c5" stroke-width="2.3" stroke-linecap="round" />
          </Match>
          <Match when={m() === "hyped"}>
            <path d="M 54 91.6 Q 70 96.6 86 91.6 C 84 100 77 103.4 70 103.4 C 63 103.4 56 100 54 91.6 Z" fill="#f8fafc" stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
            <path d="M 55.6 96.6 Q 70 101 84.4 96.6 M 61 93.6 L 61.6 101 M 66.6 94.6 L 66.8 102.8 M 73.4 94.6 L 73.2 102.8 M 79 93.6 L 78.4 101" fill="none" stroke={INK} stroke-width="1.3" stroke-linecap="round" />
          </Match>
          <Match when={m() === "eureka"}>
            <path d="M 55 93 Q 68 99.6 86.4 89.6 C 84.6 98.6 76 102.6 68 101.6 C 62 100.8 57 97.6 55 93 Z" fill="#f8fafc" stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
            <path d="M 62 96.2 L 62.4 100.2 M 68 97.4 L 68 101.6 M 74 96.4 L 74 100.8 M 79.6 93.8 L 79.6 98" fill="none" stroke={INK} stroke-width="1.3" stroke-linecap="round" />
          </Match>
          <Match when={m() === "frustrated"}>
            <rect x="59" y="94" width="22" height="7.4" rx="2.6" fill="#f1f5f9" stroke={INK} stroke-width="2" />
            <path d="M 59.6 97.7 L 80.4 97.7 M 64.4 94.4 L 64.4 101 M 70 94.4 L 70 101 M 75.6 94.4 L 75.6 101" fill="none" stroke={INK} stroke-width="1.3" />
          </Match>
          <Match when={m() === "smug-relief"}>
            <path d="M 59.6 95 Q 70 101.4 82.6 92.4 M 82.4 90 Q 85 92.2 83.6 95" fill="none" stroke="#e2e8f0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          </Match>
          <Match when={m() === "spiral"}>
            <path d="M 56 99 q 2.4 -3.6 4.8 0 t 4.8 0 t 4.8 0" fill="none" stroke="#e2e8f0" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />
          </Match>
        </Switch>
      </g>

      {/* ---------- Popped collar ---------- */}
      <IncogWing fill={url("lapel")} />
      <IncogWing right fill={url("lapel")} />

      {/* spiral: tracking-cookie ticker tape unspooling from under the brim */}
      <Show when={m() === "spiral"}>
        <path d="M 50 46 C 38 50 40 64 30 70 C 20 76 30 88 22 96 C 15 103 23 112 18.6 120" fill="none" stroke={INK} stroke-width="10.4" stroke-linecap="round" />
        <path d="M 50 46 C 38 50 40 64 30 70 C 20 76 30 88 22 96 C 15 103 23 112 18.6 120" fill="none" stroke="#facc15" stroke-width="7.2" stroke-linecap="round" />
        <path d="M 50 46 C 38 50 40 64 30 70 C 20 76 30 88 22 96 C 15 103 23 112 18.6 120" fill="none" stroke="#713f12" stroke-width="3.4" stroke-dasharray="1.3 3.3" opacity="0.85" />
        <circle cx="19" cy="121" r="5.4" fill="#d99a4e" stroke={INK} stroke-width="1.7" />
        <path d="M 17 119.4 L 17.1 119.4 M 21 120.4 L 21.1 120.4 M 18.6 123.4 L 18.7 123.4" fill="none" stroke="#5b3a1e" stroke-width="1.7" stroke-linecap="round" />
      </Show>

      <g transform={headTransform()}>
        <Show when={!onHat()}>
          <Glasses />
        </Show>

        <Show when={m() === "frustrated"}>
          <path d="M 41.6 68 L 66 76.6 M 98.4 68 L 74 76.6" fill="none" stroke="#ef4444" stroke-width="8.6" stroke-linecap="round" opacity="0.32" />
          <path d="M 41.6 68 L 66 76.6 M 98.4 68 L 74 76.6" fill="none" stroke={INK} stroke-width="5.6" stroke-linecap="round" />
          <path d="M 41.6 68 L 66 76.6 M 98.4 68 L 74 76.6" fill="none" stroke="#ef4444" stroke-width="3.4" stroke-linecap="round" />
          <path d="M 43 67.8 L 64.6 75.4 M 97 67.8 L 75.4 75.4" fill="none" stroke="#fecaca" stroke-width="0.9" stroke-linecap="round" />
        </Show>

        {/* ---------- Fedora ---------- */}
        <g transform={hatTransform()}>
          <path
            d="M 21 49.4 C 21.6 44.6 33 43.6 45.6 44.6 L 94.4 44.6 C 107 43.6 118.4 44.6 119 49.4 C 119.8 54.6 104 58 70 58 C 36 58 20.2 54.6 21 49.4 Z"
            fill={url("brim")}
            stroke={INK}
            stroke-width="2.5"
            stroke-linejoin="round"
          />
          <path d="M 22.6 51.6 C 30 56.6 50 58 70 58 C 90 58 110 56.6 117.4 51.6 C 108 54.6 90 55.6 70 55.6 C 50 55.6 32 54.6 22.6 51.6 Z" fill="#0b0c11" opacity="0.6" />
          <path d="M 24.6 48.6 C 29 46.6 37 46 44.6 46.4 M 115.4 48.6 C 111 46.6 103 46 95.4 46.4" fill="none" stroke="#b6c0d2" stroke-width="1.3" stroke-linecap="round" opacity="0.85" />
          <path d="M 29 52.9 C 42 54.9 58 55.5 70 55.5" fill="none" stroke="#8b96a8" stroke-width="0.9" stroke-linecap="round" opacity="0.8" />
          <path
            d="M 44.6 46.6 C 42.2 31 45 16.6 55.6 14.6 C 61 13.5 65 17 70 17 C 75 17 79 13.5 84.4 14.6 C 95 16.6 97.8 31 95.4 46.6 C 86 49.8 54 49.8 44.6 46.6 Z"
            fill={url("hat")}
            stroke={INK}
            stroke-width="2.5"
            stroke-linejoin="round"
          />
          <path d="M 84.4 15.8 C 94 17.8 96.6 31 94.4 45.8 C 91 46.9 87.6 47.6 84 48 C 88.6 37 89 25 84.4 15.8 Z" fill="#0b0c11" opacity="0.4" />
          <path d="M 57.6 18.6 C 53.4 22.6 52.4 29 54.2 34.6 C 57.4 30 59.4 24 57.6 18.6 Z M 82.4 18.6 C 86.6 22.6 87.6 29 85.8 34.6 C 82.6 30 80.6 24 82.4 18.6 Z" fill="#12151c" opacity="0.5" />
          <path d="M 70 17.8 C 68.8 19 68.8 20.2 69.6 21.4" fill="none" stroke="#12151c" stroke-width="1.5" stroke-linecap="round" />
          <path d="M 48 40.6 C 46.8 30.6 49.4 21.6 55.2 17.8" fill="none" stroke="#aab4c5" stroke-width="1.6" stroke-linecap="round" opacity="0.85" />
          {/* silk band */}
          <path d="M 44.3 38.6 C 56 42.6 84 42.6 95.7 38.6 L 95.4 46.6 C 86 49.8 54 49.8 44.6 46.6 Z" fill={url("band")} stroke={INK} stroke-width="2" stroke-linejoin="round" />
          <path d="M 46.6 41 C 57 44 72 44.6 82 43.6" fill="none" stroke="#8b96a8" stroke-width="1.1" stroke-linecap="round" opacity="0.75" />
          <path d="M 45.6 45 C 56 48.2 84 48.2 94.4 45" fill="none" stroke="#ef4444" stroke-width="1" stroke-linecap="round" opacity="0.9" />
          <path d="M 49.6 40.2 L 54.4 41.6 L 54.2 48.6 L 49.6 47.6 Z" fill="#232733" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          {/* ● REC */}
          <rect x="57.6" y="21.8" width="24.8" height="10" rx="5" fill="#06070a" stroke="#5b6577" stroke-width="1" />
          <g class={recClass()}>
            <circle cx="63.2" cy="26.8" r="5.2" fill="#ef4444" opacity="0.38" />
            <circle cx="63.2" cy="26.8" r="2.6" fill="#ef4444" />
            <circle cx="62.4" cy="26" r="0.8" fill="#fecaca" />
          </g>
          <text x="67.2" y="29.5" font-family={FONT} font-size="7.4" font-weight="900" fill="#fca5a5" textLength="12.8" lengthAdjust="spacingAndGlyphs">
            REC
          </text>
          <Show when={onHat()}>
            <Glasses />
          </Show>
        </g>
      </g>

      {/* ---------- Mood props ---------- */}
      <Switch>
        <Match when={m() === "thinking"}>
          <circle class="tp-spark" cx="106" cy="33" r="2.2" fill="#67e8f9" stroke={INK} stroke-width="1.1" />
          <circle class="tp-spark" cx="113" cy="27" r="2.8" fill="#67e8f9" stroke={INK} stroke-width="1.2" />
          <circle class="tp-spark" cx="121" cy="20" r="3.6" fill="#a5f3fc" stroke={INK} stroke-width="1.3" />
        </Match>
        <Match when={m() === "working"}>
          <circle cx="110" cy="33" r="2.2" fill="#67e8f9" stroke={INK} stroke-width="1.1" />
          <g class="tp-rec-blink">
            <path d="M 104.6 28.6 Q 110 23 115.4 28.6 M 100.4 24.6 Q 110 14.6 119.6 24.6" fill="none" stroke={INK} stroke-width="4.2" stroke-linecap="round" />
            <path d="M 104.6 28.6 Q 110 23 115.4 28.6 M 100.4 24.6 Q 110 14.6 119.6 24.6" fill="none" stroke="#67e8f9" stroke-width="2" stroke-linecap="round" />
          </g>
          <g transform="rotate(14 21 70)">
            <rect class="tp-spark" x="18" y="67" width="6" height="6" rx="1.4" fill="#67e8f9" stroke={INK} stroke-width="1.3" />
          </g>
          <g transform="rotate(-12 14 83)">
            <rect class="tp-spark" x="11.6" y="80.6" width="4.8" height="4.8" rx="1.2" fill="#a5f3fc" stroke={INK} stroke-width="1.2" />
          </g>
        </Match>
        <Match when={m() === "hyped"}>
          <g class="tp-heart-float">
            <text x="19" y="80" text-anchor="middle" font-family={FONT} font-size="17" font-weight="900" fill="#4ade80" stroke={INK} stroke-width="3" stroke-linejoin="round" style={{ "paint-order": "stroke" }}>
              $
            </text>
          </g>
          <g class="tp-heart-float" style={{ "animation-delay": "0.55s" }}>
            <text x="122" y="76" text-anchor="middle" font-family={FONT} font-size="14" font-weight="900" fill="#fde047" stroke={INK} stroke-width="2.8" stroke-linejoin="round" style={{ "paint-order": "stroke" }}>
              $
            </text>
          </g>
          <path class="tp-spark" d={gem(24, 28, 6)} fill="#fde047" stroke={INK} stroke-width="1.4" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(114, 24, 7)} fill="#67e8f9" stroke={INK} stroke-width="1.4" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(124, 96, 3.6)} fill="#f0abfc" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "detective"}>
          <path d="M 70 73 L 124 62.6" fill="none" stroke="#ef4444" stroke-width="4.4" stroke-linecap="round" opacity="0.26" />
          <path d="M 70 73 L 124 62.6" fill="none" stroke="#ff5a5a" stroke-width="1.8" stroke-dasharray="3.4 2.6" stroke-linecap="round">
            <animate attributeName="stroke-dashoffset" from="0" to="-12" dur="0.5s" repeatCount="indefinite" />
          </path>
          <g class="tp-rec-blink">
            <circle cx="124" cy="62.6" r="4" fill="none" stroke="#ef4444" stroke-width="1.5" />
            <path d="M 124 56.4 L 124 59.6 M 124 65.6 L 124 68.8 M 117.8 62.6 L 121 62.6 M 127 62.6 L 130 62.6" fill="none" stroke="#ef4444" stroke-width="1.4" stroke-linecap="round" />
            <circle cx="124" cy="62.6" r="1.1" fill="#ef4444" />
          </g>
        </Match>
        <Match when={m() === "double-take"}>
          <Bang x={114} y={21.6} s={0.92} fill="#ef4444" rot={10} />
          <path d="M 22 30 L 15.6 25 M 18 40 L 10.6 38 M 29 22.6 L 25.6 15.6" fill="none" stroke={INK} stroke-width="4" stroke-linecap="round" />
          <path d="M 22 30 L 15.6 25 M 18 40 L 10.6 38 M 29 22.6 L 25.6 15.6" fill="none" stroke="#fca5a5" stroke-width="1.9" stroke-linecap="round" />
        </Match>
        <Match when={m() === "spiral"}>
          <Sweat x={117} y={62} />
          <g transform="rotate(-10 108 26)">
            <g class="tp-rec-panic">
              <rect x="86.6" y="17.6" width="42.8" height="16.4" rx="2.6" fill="#fff1f2" stroke="#dc2626" stroke-width="2.3" />
              <rect x="88.9" y="19.9" width="38.2" height="11.8" rx="1.2" fill="none" stroke="#dc2626" stroke-width="0.8" />
              <text x="108" y="29.3" text-anchor="middle" font-family={FONT} font-size="8.8" font-weight="900" fill="#dc2626" textLength="34" lengthAdjust="spacingAndGlyphs">
                $5B ERR
              </text>
            </g>
          </g>
        </Match>
        <Match when={m() === "eureka"}>
          <path class="tp-spark" d={gem(113, 27, 7.4)} fill="#fde047" stroke={INK} stroke-width="1.4" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(25, 31, 4.8)} fill="#ffffff" stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(18, 78, 3.4)} fill="#fde047" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "frustrated"}>
          <Vein x={110} y={38} s={1.1} />
          <Puff x={25} y={42} s={1} />
          <Puff x={17} y={31} s={0.68} />
        </Match>
        <Match when={m() === "smug-relief"}>
          <path class="tp-spark" d={gem(98.6, 64.6, 6.4)} fill="#ffffff" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          <path class="tp-spark" d={gem(20, 36, 4)} fill="#cbd5e1" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
        </Match>
        <Match when={m() === "waiting"}>
          <g transform="rotate(-4 106 115)">
            <rect x="83.2" y="108.4" width="47" height="17" rx="8.5" fill={INK} opacity="0.5" />
            <rect x="82" y="106.6" width="47" height="17" rx="8.5" fill="#fde047" stroke={INK} stroke-width="2.2" />
            <path d="M 86 112 C 88 109.6 92 108.8 98 108.8" fill="none" stroke="#fef9c3" stroke-width="1.3" stroke-linecap="round" />
            <circle cx="91" cy="115.1" r="4.4" fill="#d99a4e" stroke={INK} stroke-width="1.4" />
            <path d="M 89.4 113.6 L 89.5 113.6 M 92.6 114.8 L 92.7 114.8 M 90.4 117 L 90.5 117" fill="none" stroke="#5b3a1e" stroke-width="1.5" stroke-linecap="round" />
            <text x="111.6" y="118" text-anchor="middle" font-family={FONT} font-size="7.8" font-weight="900" fill={INK} textLength="30" lengthAdjust="spacingAndGlyphs">
              ALLOW?
            </text>
          </g>
          <path class="tp-spark" d={gem(126, 100, 3.6)} fill="#fde047" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
        </Match>
      </Switch>
    </g>
  );
}
