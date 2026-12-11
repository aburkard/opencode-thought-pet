import { Match, Show, Switch } from "solid-js";
import type { MoodId } from "../../core/types.js";

/* ============================================================================
   Cast B — SUNSET · NOOG · GLUEY · CHOMPER
   Each body renders inside the 140×140 viewBox supplied by sprites.tsx and
   returns a single <g class="tp-body">. Every gradient / filter / clip id is
   suffixed with props.uid so many cards can coexist on one page.
   ============================================================================ */

const INK = "#0d1017";
const SANS = "ui-sans-serif, system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
const SERIF = "Georgia, 'Times New Roman', serif";

type BodyProps = { readonly mood: MoodId; readonly uid: string };

/* ---------------------------------------------------------------- helpers */

const n2 = (v: number) => Number(v.toFixed(2));

function starPath(cx: number, cy: number, ro: number, ri: number, points = 5): string {
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? ro : ri;
    const a = ((-90 + (i * 180) / points) * Math.PI) / 180;
    d += `${i === 0 ? "M" : "L"} ${n2(cx + Math.cos(a) * r)} ${n2(cy + Math.sin(a) * r)} `;
  }
  return `${d}Z`;
}

function sparklePath(cx: number, cy: number, r: number): string {
  const k = r * 0.2;
  return (
    `M ${cx} ${cy - r} Q ${cx + k} ${cy - k} ${cx + r} ${cy} ` +
    `Q ${cx + k} ${cy + k} ${cx} ${cy + r} Q ${cx - k} ${cy + k} ${cx - r} ${cy} ` +
    `Q ${cx - k} ${cy - k} ${cx} ${cy - r} Z`
  );
}

function heartPath(cx: number, cy: number, s: number): string {
  return (
    `M ${cx} ${n2(cy + s * 0.95)} ` +
    `C ${n2(cx - s * 1.7)} ${n2(cy - s * 0.1)} ${n2(cx - s * 0.95)} ${n2(cy - s * 1.45)} ${cx} ${n2(cy - s * 0.5)} ` +
    `C ${n2(cx + s * 0.95)} ${n2(cy - s * 1.45)} ${n2(cx + s * 1.7)} ${n2(cy - s * 0.1)} ${cx} ${n2(cy + s * 0.95)} Z`
  );
}

function spiralPath(cx: number, cy: number, k: number): string {
  const a = (v: number) => n2(v * k);
  return (
    `M ${cx} ${n2(cy - a(0.8))} a ${a(0.8)} ${a(0.8)} 0 0 1 ${a(0.8)} ${a(0.8)} ` +
    `a ${a(1.6)} ${a(1.6)} 0 0 1 ${a(-1.6)} ${a(1.6)} ` +
    `a ${a(2.4)} ${a(2.4)} 0 0 1 ${a(-2.4)} ${a(-2.4)} ` +
    `a ${a(3.2)} ${a(3.2)} 0 0 1 ${a(3.2)} ${a(-3.2)} ` +
    `a ${a(4)} ${a(4)} 0 0 1 ${a(4)} ${a(4)}`
  );
}

function Sparkle(p: { x: number; y: number; r: number; fill: string; cls?: string }) {
  return (
    <path
      class={p.cls ?? "tp-spark"}
      d={sparklePath(p.x, p.y, p.r)}
      fill={p.fill}
      stroke={INK}
      stroke-width="1.1"
      stroke-linejoin="round"
    />
  );
}

function Heart(p: { x: number; y: number; s: number; fill?: string }) {
  return (
    <path
      class="tp-heart-float"
      d={heartPath(p.x, p.y, p.s)}
      fill={p.fill ?? "#f472b6"}
      stroke={INK}
      stroke-width="1.2"
      stroke-linejoin="round"
    />
  );
}

function Sweat(p: { x: number; y: number }) {
  return (
    <g class="tp-sweat">
      <path
        d={`M ${p.x} ${p.y - 5} Q ${p.x + 3.6} ${p.y + 0.6} ${p.x} ${p.y + 2.4} Q ${p.x - 3.6} ${p.y + 0.6} ${p.x} ${p.y - 5} Z`}
        fill="#7dd3fc"
        stroke={INK}
        stroke-width="1.3"
        stroke-linejoin="round"
      />
      <path d={`M ${p.x - 1.2} ${p.y - 0.6} Q ${p.x - 1.4} ${p.y + 0.8} ${p.x - 0.4} ${p.y + 1.4}`} fill="none" stroke="#ffffff" stroke-width="0.9" stroke-linecap="round" />
    </g>
  );
}

function AngerMark(p: { x: number; y: number; s?: number; color?: string }) {
  const s = p.s ?? 1;
  const c = p.color ?? "#dc2626";
  const d =
    `M ${n2(p.x - 4 * s)} ${n2(p.y - 1.5 * s)} Q ${n2(p.x - 1.5 * s)} ${n2(p.y - 1.5 * s)} ${n2(p.x - 1.5 * s)} ${n2(p.y - 4 * s)} ` +
    `M ${n2(p.x + 4 * s)} ${n2(p.y - 1.5 * s)} Q ${n2(p.x + 1.5 * s)} ${n2(p.y - 1.5 * s)} ${n2(p.x + 1.5 * s)} ${n2(p.y - 4 * s)} ` +
    `M ${n2(p.x - 4 * s)} ${n2(p.y + 1.5 * s)} Q ${n2(p.x - 1.5 * s)} ${n2(p.y + 1.5 * s)} ${n2(p.x - 1.5 * s)} ${n2(p.y + 4 * s)} ` +
    `M ${n2(p.x + 4 * s)} ${n2(p.y + 1.5 * s)} Q ${n2(p.x + 1.5 * s)} ${n2(p.y + 1.5 * s)} ${n2(p.x + 1.5 * s)} ${n2(p.y + 4 * s)}`;
  return (
    <g>
      <path d={d} fill="none" stroke={INK} stroke-width={n2(3.6 * s)} stroke-linecap="round" />
      <path d={d} fill="none" stroke={c} stroke-width={n2(2 * s)} stroke-linecap="round" />
    </g>
  );
}

/** Text label with a crisp ink halo so it reads on light and dark themes. */
function InkText(p: {
  x: number;
  y: number;
  size: number;
  fill: string;
  text: string;
  len?: number;
  family?: string;
  weight?: string;
}) {
  return (
    <g>
      <text
        x={p.x}
        y={p.y}
        text-anchor="middle"
        font-family={p.family ?? SANS}
        font-size={String(p.size)}
        font-weight={p.weight ?? "900"}
        fill={INK}
        stroke={INK}
        stroke-width="2.4"
        stroke-linejoin="round"
        textLength={p.len}
        lengthAdjust={p.len ? "spacingAndGlyphs" : undefined}
      >
        {p.text}
      </text>
      <text
        x={p.x}
        y={p.y}
        text-anchor="middle"
        font-family={p.family ?? SANS}
        font-size={String(p.size)}
        font-weight={p.weight ?? "900"}
        fill={p.fill}
        textLength={p.len}
        lengthAdjust={p.len ? "spacingAndGlyphs" : undefined}
      >
        {p.text}
      </text>
    </g>
  );
}

/* ============================================================================
   1. SUNSET — Haunted Google Graveyard Headstone + Ghost of Google Reader
   ============================================================================ */

const SS_STONE = "M 32 118 L 32 58 C 32 35 49 20 70 20 C 91 20 108 35 108 58 L 108 118 Z";
const SS_SIDE = "M 104 41 C 107 46 108 52 108 58 L 108 118 L 114 117 L 114 60 C 114 47 109 37 100 30 Z";
const SS_SPECKS: ReadonlyArray<readonly [number, number, number]> = [
  [44, 70, 0.9], [50, 88, 0.7], [62, 44, 0.8], [78, 36, 0.6], [92, 74, 0.9], [96, 96, 0.7],
  [46, 108, 0.8], [80, 112, 0.6], [58, 112, 0.7], [88, 50, 0.5], [38, 82, 0.6], [66, 92, 0.5],
  [102, 64, 0.7], [36, 64, 0.5], [74, 26, 0.6],
];
const SS_CRACKS = [
  "M 88 21.5 L 85.5 29 L 90 34 L 86.5 42 L 89.5 48",
  "M 90 34 L 95.5 36.5 L 97 40",
  "M 32.5 90 L 38.5 93.5 L 36.5 100 L 41.5 105",
  "M 108 76 L 103 80 L 105 85",
];

export function SunsetBody(props: BodyProps) {
  const m = () => props.mood;
  const id = (k: string) => `tp-ss-${k}-${props.uid}`;
  const url = (k: string) => `url(#${id(k)})`;

  const sticker = () => {
    switch (m()) {
      case "hyped":
        return { text: "NOT DEAD!", fill: "#22d3ee" };
      case "eureka":
        return { text: "REBRAND!", fill: "#e879f9" };
      case "smug-relief":
        return { text: "L7 PROMO", fill: "#4ade80" };
      case "waiting":
        return { text: "SIGN OFF", fill: "#fde047" };
      case "spiral":
      case "frustrated":
        return { text: "SUNSET Q3", fill: "#f87171" };
      default:
        return { text: "SUNSET Q3", fill: "#fb923c" };
    }
  };

  const ghostXform = () => {
    switch (m()) {
      case "hyped":
        return "translate(113 25) rotate(-12)";
      case "spiral":
        return "translate(112 25) scale(1.12)";
      case "double-take":
        return "translate(116 27) rotate(10)";
      case "frustrated":
        return "translate(115 28)";
      default:
        return "translate(114 26)";
    }
  };

  const ghostFace = (): "calm" | "happy" | "scared" | "grumpy" | "sly" => {
    switch (m()) {
      case "hyped":
      case "eureka":
      case "smug-relief":
        return "happy";
      case "spiral":
      case "double-take":
        return "scared";
      case "frustrated":
        return "grumpy";
      case "detective":
        return "sly";
      default:
        return "calm";
    }
  };

  /* chiseled groove: dark cut + light lower lip */
  const Groove = (p: { d: string; w?: number }) => (
    <g>
      <path
        d={p.d}
        fill="none"
        stroke="#f6f3ea"
        stroke-opacity="0.6"
        stroke-width={n2((p.w ?? 2.6) * 0.6)}
        stroke-linecap="round"
        stroke-linejoin="round"
        transform="translate(0.7 1.1)"
      />
      <path d={p.d} fill="none" stroke={INK} stroke-width={p.w ?? 2.6} stroke-linecap="round" stroke-linejoin="round" />
    </g>
  );

  const Socket = (p: { cx: number; cy: number; rx: number; ry: number; glow?: string }) => (
    <g>
      <ellipse cx={p.cx + 0.6} cy={p.cy + 1.4} rx={p.rx + 1.3} ry={p.ry + 1.3} fill="#f6f3ea" fill-opacity="0.5" />
      <ellipse cx={p.cx} cy={p.cy} rx={p.rx} ry={p.ry} fill={url("socket")} stroke={INK} stroke-width="2.3" />
      {p.glow ? (
        <ellipse cx={p.cx} cy={p.cy + 0.4} rx={n2(p.rx * 0.74)} ry={n2(p.ry * 0.7)} fill={p.glow} fill-opacity="0.24" />
      ) : null}
    </g>
  );

  const Lid = (p: { cx: number; cy: number; rx: number; ry: number; yl: number; yr: number }) => {
    const x1 = p.cx - p.rx - 0.7;
    const x2 = p.cx + p.rx + 0.7;
    const top = n2(p.cy - p.ry * 1.4 - 2);
    const mid = n2((p.yl + p.yr) / 2 + 1.6);
    return (
      <g>
        <path
          d={`M ${x1} ${p.yl} C ${x1} ${top} ${x2} ${top} ${x2} ${p.yr} Q ${p.cx} ${mid} ${x1} ${p.yl} Z`}
          fill="#b5afa1"
          stroke={INK}
          stroke-width="2.3"
          stroke-linejoin="round"
        />
        <path
          d={`M ${x1 + 2.5} ${n2(p.yl - 2.4)} Q ${p.cx} ${n2(mid - 4.6)} ${x2 - 2.5} ${n2(p.yr - 2.4)}`}
          fill="none"
          stroke="#f6f3ea"
          stroke-opacity="0.55"
          stroke-width="1.1"
          stroke-linecap="round"
        />
      </g>
    );
  };

  const Pupil = (p: { cx: number; cy: number; r: number; fill: string }) => (
    <circle
      class="tp-pupil"
      data-cx={p.cx}
      data-cy={p.cy}
      cx={p.cx}
      cy={p.cy}
      r={p.r}
      fill={p.fill}
      filter={url("glow")}
    />
  );

  const Ghost = () => (
    <g transform={ghostXform()}>
      <g class="tp-ghost-float">
        <Show when={m() === "spiral"}>
          <path
            d="M -10 20 Q -16 30 -10 38 M 0 19 Q -3 30 2 40 M 9 20 Q 15 28 10 36"
            fill="none"
            stroke="#fb923c"
            stroke-opacity="0.55"
            stroke-width="1.6"
            stroke-dasharray="2.5 2.5"
            stroke-linecap="round"
          />
        </Show>
        <path
          d="M -12 6 C -12 -8 -6.5 -14 0 -14 C 6.5 -14 12 -8 12 6 L 12 15 Q 9 12 6 15 Q 3 18 0 15 Q -3 12 -6 15 Q -9 18 -12 15 Z"
          fill={url("ghost")}
          stroke="#7c2d12"
          stroke-width="1.7"
          stroke-linejoin="round"
          filter={url("glow")}
        />
        <path d="M -8 -5 Q -7 -10 -2.5 -11.5" fill="none" stroke="#ffffff" stroke-opacity="0.75" stroke-width="1.5" stroke-linecap="round" />
        {/* RSS waves */}
        <circle cx="-4" cy="10" r="1.6" fill="#ffffff" />
        <path d="M -4 6 A 4 4 0 0 1 0 10" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" />
        <path d="M -4 2.5 A 7.5 7.5 0 0 1 3.5 10" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" />
        <Switch>
          <Match when={ghostFace() === "happy"}>
            <path d="M -6.2 -4.5 Q -4.2 -7.8 -2.2 -4.5 M 2.2 -4.5 Q 4.2 -7.8 6.2 -4.5" fill="none" stroke="#431407" stroke-width="1.5" stroke-linecap="round" />
            <path d="M 1 -1.5 Q 3 2 5 -1.5 Z" fill="#431407" />
            <ellipse cx="-7.5" cy="-1" rx="1.8" ry="1.1" fill="#f472b6" fill-opacity="0.7" />
          </Match>
          <Match when={ghostFace() === "scared"}>
            <circle cx="-4" cy="-5" r="2.6" fill="#ffffff" stroke="#431407" stroke-width="1" />
            <circle cx="4" cy="-5" r="2.6" fill="#ffffff" stroke="#431407" stroke-width="1" />
            <circle cx="-4" cy="-5" r="0.9" fill="#431407" />
            <circle cx="4" cy="-5" r="0.9" fill="#431407" />
            <ellipse cx="3" cy="0.4" rx="1.5" ry="2" fill="#431407" />
          </Match>
          <Match when={ghostFace() === "grumpy"}>
            <path d="M -6.5 -7.5 L -2 -5.5 M 6.5 -7.5 L 2 -5.5" stroke="#431407" stroke-width="1.4" stroke-linecap="round" />
            <ellipse cx="-4" cy="-4" rx="1.4" ry="1.6" fill="#431407" />
            <ellipse cx="4" cy="-4" rx="1.4" ry="1.6" fill="#431407" />
            <path d="M 0.5 0.5 Q 3 -1.5 5.5 0.5" fill="none" stroke="#431407" stroke-width="1.3" stroke-linecap="round" />
          </Match>
          <Match when={ghostFace() === "sly"}>
            <path d="M -6.2 -5 L -1.8 -5 M 1.8 -5 L 6.2 -5" stroke="#431407" stroke-width="1.6" stroke-linecap="round" />
            <circle cx="-3" cy="-4" r="1" fill="#431407" />
            <circle cx="5" cy="-4" r="1" fill="#431407" />
            <path d="M 1 -0.5 L 5 -1" stroke="#431407" stroke-width="1.2" stroke-linecap="round" />
          </Match>
          <Match when={true}>
            <ellipse cx="-4" cy="-5" rx="1.6" ry="2.2" fill="#431407" />
            <ellipse cx="4" cy="-5" rx="1.6" ry="2.2" fill="#431407" />
            <path d="M 1.5 -0.6 Q 3 0.8 4.5 -0.6" fill="none" stroke="#431407" stroke-width="1.2" stroke-linecap="round" />
          </Match>
        </Switch>
      </g>
    </g>
  );

  return (
    <g class="tp-body">
      <defs>
        <linearGradient id={id("stone")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#e7e3d8" />
          <stop offset="0.5" stop-color="#c3bdaf" />
          <stop offset="1" stop-color="#8d8677" />
        </linearGradient>
        <linearGradient id={id("side")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#736d61" />
          <stop offset="1" stop-color="#48433b" />
        </linearGradient>
        <linearGradient id={id("plinth")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#a8a294" />
          <stop offset="1" stop-color="#676155" />
        </linearGradient>
        <radialGradient id={id("socket")} cx="0.5" cy="0.38" r="0.62">
          <stop offset="0" stop-color="#1e293b" />
          <stop offset="1" stop-color="#05070c" />
        </radialGradient>
        <radialGradient id={id("ghost")} cx="0.42" cy="0.32" r="0.75">
          <stop offset="0" stop-color="#ffedd5" stop-opacity="0.96" />
          <stop offset="0.55" stop-color="#fb923c" stop-opacity="0.86" />
          <stop offset="1" stop-color="#ea580c" stop-opacity="0.72" />
        </radialGradient>
        <filter id={id("glow")} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={id("face")}>
          <path d={SS_STONE} />
        </clipPath>
      </defs>

      {/* Headstone body: side bevel + face */}
      <path d={SS_SIDE} fill={url("side")} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
      <path d={SS_STONE} fill={url("stone")} stroke={INK} stroke-width="2.7" stroke-linejoin="round" />
      <g clip-path={url("face")}>
        <ellipse cx="86" cy="102" rx="22" ry="12" fill="#5f584c" fill-opacity="0.16" />
        <ellipse cx="48" cy="40" rx="13" ry="7" fill="#ffffff" fill-opacity="0.22" />
        <path
          d="M 100 70 L 108 62 M 100 76 L 108 68 M 100 82 L 108 74 M 100 88 L 108 80 M 100 94 L 108 86 M 100 100 L 108 92 M 100 106 L 108 98 M 100 112 L 108 104 M 96 116 L 106 106"
          stroke={INK}
          stroke-opacity="0.2"
          stroke-width="0.9"
          stroke-linecap="round"
        />
        {SS_SPECKS.map(([x, y, r]) => (
          <circle cx={x} cy={y} r={r} fill="#5e574b" fill-opacity="0.5" />
        ))}
        <path d="M 35.5 60 C 35.5 39 51 24 70 23.5" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2.2" stroke-linecap="round" />
      </g>

      {/* Chiseled inner gothic arch */}
      <path
        d="M 41 112 L 41 61 C 41 43 54 30 70 30 C 86 30 99 43 99 61 L 99 112"
        fill="none"
        stroke="#f6f3ea"
        stroke-opacity="0.55"
        stroke-width="1.3"
        transform="translate(1 1)"
      />
      <path d="M 41 112 L 41 61 C 41 43 54 30 70 30 C 86 30 99 43 99 61 L 99 112" fill="none" stroke="#5e574b" stroke-width="1.7" />

      {/* Granite cracks (glowing during spiral) */}
      {SS_CRACKS.map((d) => (
        <>
          <path d={d} fill="none" stroke="#f6f3ea" stroke-opacity="0.5" stroke-width="1" transform="translate(0.8 0.8)" />
          <path d={d} fill="none" stroke={INK} stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" />
        </>
      ))}
      <Show when={m() === "spiral"}>
        <g filter={url("glow")}>
          {SS_CRACKS.map((d) => (
            <path d={d} fill="none" stroke="#fb923c" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" />
          ))}
        </g>
      </Show>

      {/* moss draped over the crown */}
      <path d="M 57 22.5 q 2 -4.5 5 -2 q 3 -4.5 6.5 -1 q 3 -2.5 5 1.6 Q 66 25.5 57 22.5 Z" fill="#65a30d" stroke="#1a2e05" stroke-width="1.1" stroke-linejoin="round" />
      <circle cx="62" cy="20.6" r="0.8" fill="#bef264" />
      <circle cx="68.5" cy="20" r="0.7" fill="#bef264" />

      {/* Plinth */}
      <path d="M 25 116.5 L 115 116.5 L 117.5 126 L 22.5 126 Z" fill={url("plinth")} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
      <path d="M 27.5 118.3 L 112.5 118.3" stroke="#e2dccf" stroke-opacity="0.85" stroke-width="1.2" stroke-linecap="round" />
      <path d="M 40 121 l 3 2 M 74 120.5 l 2 3 M 98 121 l 3 1.6" stroke={INK} stroke-opacity="0.35" stroke-width="0.9" stroke-linecap="round" />

      {/* Moss tufts, a wilted grave flower and pebbles */}
      <path d="M 30 117.5 q 1.5 -5 5 -2.5 q 2 -5.5 6 -1.5 q 3 -4 6 0.5 q 2 -2.5 4.5 1.5 Z" fill="#65a30d" stroke="#1a2e05" stroke-width="1.1" stroke-linejoin="round" />
      <path d="M 90 117.5 q 2 -4 5 -1.5 q 3 -5 6.5 -0.5 q 2.5 -3 5 1 q 2 -2 4 1 Z" fill="#4d7c0f" stroke="#1a2e05" stroke-width="1.1" stroke-linejoin="round" />
      <circle cx="37" cy="115" r="0.8" fill="#bef264" />
      <circle cx="43" cy="115.6" r="0.7" fill="#bef264" />
      <circle cx="100" cy="115.4" r="0.8" fill="#a3e635" />
      <path d="M 19.5 126 Q 17.5 119 20 113" fill="none" stroke="#3f6212" stroke-width="1.5" stroke-linecap="round" />
      <path d="M 18.7 120.5 q -4.4 -0.6 -5.4 -4.2 q 4.4 0.2 5.4 4.2 Z" fill="#65a30d" stroke="#1a2e05" stroke-width="0.8" />
      <circle cx="20" cy="109.6" r="2" fill="#f8fafc" stroke={INK} stroke-width="0.8" />
      <circle cx="22.4" cy="111.4" r="2" fill="#f8fafc" stroke={INK} stroke-width="0.8" />
      <circle cx="21.5" cy="114.2" r="2" fill="#f8fafc" stroke={INK} stroke-width="0.8" />
      <circle cx="18.5" cy="114.2" r="2" fill="#f8fafc" stroke={INK} stroke-width="0.8" />
      <circle cx="17.6" cy="111.4" r="2" fill="#f8fafc" stroke={INK} stroke-width="0.8" />
      <circle cx="20" cy="112.2" r="1.6" fill="#facc15" stroke={INK} stroke-width="0.7" />
      <ellipse cx="117.5" cy="125" rx="4.2" ry="2.7" fill="#9ca3af" stroke={INK} stroke-width="1.3" />
      <ellipse cx="124" cy="126.2" rx="2.5" ry="1.8" fill="#78716c" stroke={INK} stroke-width="1.1" />

      {/* R.I.P. + faded Google underline */}
      <text x="70.8" y="104.9" text-anchor="middle" font-family={SERIF} font-size="11.5" font-weight="800" fill="#f6f3ea" fill-opacity="0.6">
        R.I.P.
      </text>
      <text x="70" y="104" text-anchor="middle" font-family={SERIF} font-size="11.5" font-weight="800" fill="#4f493f">
        R.I.P.
      </text>
      <g opacity="0.78">
        <rect x="53" y="106.6" width="8.5" height="2.3" rx="0.8" fill="#4285F4" />
        <rect x="61.5" y="106.6" width="8.5" height="2.3" rx="0.8" fill="#EA4335" />
        <rect x="70" y="106.6" width="8.5" height="2.3" rx="0.8" fill="#FBBC05" />
        <rect x="78.5" y="106.6" width="8.5" height="2.3" rx="0.8" fill="#34A853" />
      </g>

      {/* ---------------------------------------------------------- FACE */}
      <Switch>
        <Match when={m() === "hyped"}>
          <Socket cx={55} cy={62} rx={9.5} ry={9} glow="#fde047" />
          <Socket cx={85} cy={62} rx={9.5} ry={9} glow="#fde047" />
          <path class="tp-spark" d={starPath(55, 62, 6.4, 2.7)} fill="#fde047" stroke="#92400e" stroke-width="1" filter={url("glow")} />
          <path class="tp-spark" d={starPath(85, 62, 6.4, 2.7)} fill="#fde047" stroke="#92400e" stroke-width="1" filter={url("glow")} />
          <Groove d="M 45 48 Q 55 42 64 47" />
          <Groove d="M 76 47 Q 85 42 95 48" />
          <path d="M 53 77 Q 70 99 87 77 Q 70 82 53 77 Z" fill={url("socket")} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
          <path d="M 55.5 78.6 Q 70 83.6 84.5 78.6 L 83 82 Q 70 86.5 57 82 Z" fill="#f1efe8" />
          <path d="M 62 89.5 Q 70 85 78 89.5 Q 70 94.5 62 89.5 Z" fill="#fb923c" filter={url("glow")} />
          <Heart x={24} y={58} s={3.4} />
          <Heart x={99} y={14} s={3} fill="#fb7185" />
          <Heart x={126} y={52} s={2.8} />
          <Sparkle x={33} y={24} r={4} fill="#fde047" />
          <Sparkle x={124} y={66} r={3.4} fill="#67e8f9" />
        </Match>

        <Match when={m() === "eureka"}>
          <Socket cx={55} cy={62} rx={9.5} ry={9} glow="#fde047" />
          <Socket cx={85} cy={62} rx={9.5} ry={9} glow="#fde047" />
          <path d={starPath(55, 62, 6, 2.6)} fill="#fde047" stroke="#92400e" stroke-width="1" filter={url("glow")} />
          <path d={starPath(85, 62, 6, 2.6)} fill="#fde047" stroke="#92400e" stroke-width="1" filter={url("glow")} />
          <circle cx="57" cy="59.5" r="1.1" fill="#ffffff" />
          <circle cx="87" cy="59.5" r="1.1" fill="#ffffff" />
          <Groove d="M 45 46 Q 55 40 64 45" />
          <Groove d="M 76 45 Q 85 40 95 46" />
          <path d="M 60 79 Q 70 95 80 79 Q 70 81.5 60 79 Z" fill={url("socket")} stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
          <path d="M 64.5 87.5 Q 70 84.5 75.5 87.5 Q 70 90.5 64.5 87.5 Z" fill="#fb923c" />
          <circle class="tp-flash" cx="64" cy="14" r="7" fill="none" stroke="#fde047" stroke-width="1.6" />
          <path class="tp-spark" d={starPath(64, 14, 7, 3)} fill="#fde047" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          <g>
            <rect x="83" y="8.5" width="16" height="10.5" rx="3.4" fill="#ffffff" stroke={INK} stroke-width="1.6" />
            <path d="M 95 18.6 L 101 22 L 97.5 18.4" fill="#ffffff" stroke={INK} stroke-width="1.4" stroke-linejoin="round" />
            <text x="91" y="16.6" text-anchor="middle" font-family={SANS} font-size="7.6" font-weight="900" fill="#7c3aed">
              v2
            </text>
          </g>
        </Match>

        <Match when={m() === "double-take"}>
          <Socket cx={55} cy={63} rx={8.6} ry={8.6} glow="#fde047" />
          <Socket cx={86} cy={61} rx={11.2} ry={11.2} glow="#fde047" />
          <Pupil cx={55} cy={63} r={2.6} fill="#fde047" />
          <Pupil cx={86} cy={61} r={3.2} fill="#fde047" />
          <Groove d="M 46 51 Q 55 49 63 51.5" />
          <Groove d="M 74 45 Q 86 36 98 44" w={2.9} />
          <ellipse cx="70" cy="86" rx="4.6" ry="5.6" fill={url("socket")} stroke={INK} stroke-width="2.4" />
          <g transform="translate(108 95) rotate(-14)">
            <rect x="-17" y="-7" width="34" height="14" rx="2" fill="#fff1f2" fill-opacity="0.88" stroke="#dc2626" stroke-width="2" />
            <rect x="-14.8" y="-4.8" width="29.6" height="9.6" rx="1" fill="none" stroke="#dc2626" stroke-width="0.8" />
            <text x="0" y="2.6" text-anchor="middle" font-family={MONO} font-size="7.2" font-weight="900" fill="#dc2626" textLength="26" lengthAdjust="spacingAndGlyphs">
              410 GONE
            </text>
          </g>
        </Match>

        <Match when={m() === "spiral"}>
          <Socket cx={55} cy={62} rx={9.5} ry={9} glow="#fb923c" />
          <Socket cx={85} cy={62} rx={9.5} ry={9} glow="#fb923c" />
          <g filter={url("glow")}>
            <circle cx="55" cy="62" r="6.4" fill="none" stroke="#fb923c" stroke-width="1.4" />
            <circle cx="85" cy="62" r="6.4" fill="none" stroke="#fb923c" stroke-width="1.4" />
            <path class="tp-spiral-pupil" d={spiralPath(55, 62, 1.05)} fill="none" stroke="#fdba74" stroke-width="1.4" stroke-linecap="round" />
            <path class="tp-spiral-pupil" d={spiralPath(85, 62, 1.05)} fill="none" stroke="#fdba74" stroke-width="1.4" stroke-linecap="round" />
          </g>
          <Groove d="M 45 50 Q 49 46 53 49.5 Q 57 53 62 48" />
          <Groove d="M 78 48 Q 83 53 87 49.5 Q 91 46 95 50" />
          <g class="tp-twitch">
            <rect x="56" y="79" width="28" height="9" rx="2" fill="#f1efe8" stroke={INK} stroke-width="2.3" />
            <path d="M 56.5 83.5 L 83.5 83.5 M 61 79 L 61 88 M 66 79 L 66 88 M 70 79 L 70 88 M 74 79 L 74 88 M 79 79 L 79 88" stroke={INK} stroke-width="1.2" />
          </g>
          <Sweat x={42} y={50} />
        </Match>

        <Match when={m() === "detective"}>
          <Socket cx={55} cy={63} rx={9.5} ry={4.6} glow="#60a5fa" />
          <Socket cx={85} cy={62} rx={9.5} ry={5.8} glow="#60a5fa" />
          <Pupil cx={57} cy={63} r={2.6} fill="#93c5fd" />
          <Pupil cx={87} cy={62} r={2.8} fill="#93c5fd" />
          <Groove d="M 45 56 L 64.5 57.5" w={2.9} />
          <Groove d="M 75 52 Q 85 42 96 50" w={2.9} />
          <Groove d="M 61 84 L 79 84" />
        </Match>

        <Match when={m() === "frustrated"}>
          <Socket cx={55} cy={62} rx={9.5} ry={8.5} glow="#ef4444" />
          <Socket cx={85} cy={62} rx={9.5} ry={8.5} glow="#ef4444" />
          <circle cx="56" cy="64" r="3" fill="#fca5a5" filter={url("glow")} />
          <circle cx="84" cy="64" r="3" fill="#fca5a5" filter={url("glow")} />
          <Lid cx={55} cy={62} rx={9.5} ry={8.5} yl={58} yr={63} />
          <Lid cx={85} cy={62} rx={9.5} ry={8.5} yl={63} yr={58} />
          <Groove d="M 44 48 L 64 55" w={3.2} />
          <Groove d="M 96 48 L 76 55" w={3.2} />
          <path d="M 57 81 L 83 81 L 83 88 L 57 88 Z" fill={url("socket")} stroke={INK} stroke-width="2.3" stroke-linejoin="round" />
          <path d="M 57.5 81.5 L 60.5 86 L 63.5 81.5 L 66.5 86 L 69.5 81.5 L 72.5 86 L 75.5 81.5 L 78.5 86 L 82.5 81.5" fill="none" stroke="#f1efe8" stroke-width="1.6" stroke-linejoin="round" />
          <AngerMark x={98} y={47} s={1} />
        </Match>

        <Match when={m() === "smug-relief"}>
          <ellipse cx="55" cy="63" rx="8.5" ry="3" fill="#22d3ee" fill-opacity="0.22" />
          <ellipse cx="85" cy="63" rx="8.5" ry="3" fill="#22d3ee" fill-opacity="0.22" />
          <Groove d="M 47 64 Q 55 55 63 64" w={3} />
          <Groove d="M 77 64 Q 85 55 93 64" w={3} />
          <Groove d="M 46 50 Q 55 47 63 49" />
          <Groove d="M 77 49 Q 85 47 94 50" />
          <Groove d="M 59 81 Q 71 90 82 78" w={2.8} />
          <path d="M 82 78 L 84.5 76.5" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
          <Sparkle x={97} y={54} r={5.2} fill="#fde047" />
          <Sparkle x={30} y={56} r={3} fill="#86efac" />
        </Match>

        <Match when={m() === "waiting"}>
          <Socket cx={55} cy={61} rx={10} ry={10} glow="#22d3ee" />
          <Socket cx={85} cy={61} rx={10} ry={10} glow="#22d3ee" />
          <Pupil cx={56} cy={59} r={3.6} fill="#a5f3fc" />
          <Pupil cx={86} cy={59} r={3.6} fill="#a5f3fc" />
          <Groove d="M 45 46 Q 54 43 63 45" />
          <Groove d="M 77 45 Q 86 43 95 46" />
          <Groove d="M 64.5 84 Q 70 87.5 75.5 84" />
          <g transform="translate(111 86) rotate(9)">
            <g class="tp-ghost-float">
              <path d="M -2 -14 L 6 -6" stroke={INK} stroke-width="1" stroke-dasharray="1.6 1.4" />
              <path d="M -13 -6 L 7 -6 L 12.5 0 L 7 6 L -13 6 Z" fill="#fef08a" stroke={INK} stroke-width="1.7" stroke-linejoin="round" />
              <circle cx="7" cy="0" r="1.4" fill={INK} />
              <text x="-3" y="2.5" text-anchor="middle" font-family={SANS} font-size="6.6" font-weight="900" fill={INK} textLength="17" lengthAdjust="spacingAndGlyphs">
                CLICK!
              </text>
            </g>
          </g>
        </Match>

        {/* idle / thinking / working — haunted tired sockets */}
        <Match when={true}>
          <Socket cx={55} cy={62} rx={9.5} ry={8.5} glow="#22d3ee" />
          <Socket cx={85} cy={62} rx={9.5} ry={8.5} glow="#22d3ee" />
          <Pupil cx={m() === "thinking" ? 57 : 55} cy={m() === "thinking" ? 62 : m() === "working" ? 65 : 64} r={3.4} fill="#a5f3fc" />
          <Pupil cx={m() === "thinking" ? 87 : 85} cy={m() === "thinking" ? 62 : m() === "working" ? 65 : 64} r={3.4} fill="#a5f3fc" />
          <Lid cx={55} cy={62} rx={9.5} ry={8.5} yl={61} yr={60} />
          <Lid cx={85} cy={62} rx={9.5} ry={8.5} yl={60} yr={61} />
          <Show
            when={m() === "thinking"}
            fallback={
              <>
                <Groove d="M 45 50 Q 55 47.5 64 50.5" />
                <Groove d="M 76 50.5 Q 85 47.5 95 50" />
              </>
            }
          >
            <Groove d="M 45 51 Q 55 49.5 64 51" />
            <Groove d="M 76 47 Q 85 41 95 46" />
          </Show>
          <Switch>
            <Match when={m() === "thinking"}>
              <Groove d="M 64 85 Q 70 83 75 85.6" />
              <circle cx="78" cy="84" r="1.2" fill={INK} />
              <InkText x={98} y={18} size={11} fill="#a5f3fc" text="?" />
            </Match>
            <Match when={m() === "working"}>
              <Groove d="M 60 84 L 80 84" />
              <circle class="tp-spark" cx="60" cy="92" r="1.8" fill="#4285F4" stroke={INK} stroke-width="0.8" />
              <circle class="tp-spark" cx="66.5" cy="92" r="1.8" fill="#EA4335" stroke={INK} stroke-width="0.8" />
              <circle class="tp-spark" cx="73" cy="92" r="1.8" fill="#FBBC05" stroke={INK} stroke-width="0.8" />
              <circle class="tp-spark" cx="79.5" cy="92" r="1.8" fill="#34A853" stroke={INK} stroke-width="0.8" />
            </Match>
            <Match when={true}>
              <Groove d="M 61 84 Q 70 81.5 79 84.5" />
            </Match>
          </Switch>
        </Match>
      </Switch>

      {/* Peeling neon hazard sticker */}
      <g transform="translate(14, 34)">
        <g class="tp-sticker">
          <path d="M 0 -7 H 50 V 0.5 L 43 7 H 0 Z" fill={sticker().fill} stroke={INK} stroke-width="1.9" stroke-linejoin="round" />
          <rect x="0" y="-7" width="8" height="14" fill={INK} />
          <path d="M 0 -3.5 L 3.5 -7 M 0 2.5 L 8 -5.5 M 1.5 7 L 8 0.5" stroke={sticker().fill} stroke-width="1.8" />
          <path d="M 10.5 -5 H 46.5" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.2" stroke-linecap="round" />
          <text
            x="28.6"
            y="2.9"
            text-anchor="middle"
            font-family={SANS}
            font-size="7.4"
            font-weight="900"
            fill={INK}
            textLength="35"
            lengthAdjust="spacingAndGlyphs"
          >
            {sticker().text}
          </text>
          <path d="M 50 0.5 L 43 7 L 48 9 Q 49.8 4.6 50 0.5 Z" fill="#fffbeb" stroke={INK} stroke-width="1.2" stroke-linejoin="round" />
        </g>
      </g>

      {/* Ghost of Google Reader */}
      <Ghost />
    </g>
  );
}

/* ============================================================================
   2. NOOG — Burnt-out L4 gremlin in a painfully cheerful Noogler beanie
   ============================================================================ */

const NOOG_HEAD = "M 38 68 C 37 52 50 44 70 44 C 90 44 103 52 102 68 L 102 84 C 102 100 88 109 70 109 C 52 109 38 100 38 84 Z";
const NOOG_DOME = "M 35 63 C 35 38 50 25 70 25 C 90 25 105 38 105 63 Z";
const NOOG_CUP = "M 103 101 L 123 101 L 121.5 108 L 117.5 111.5 L 120.8 115 L 119.5 124 L 106 124 L 104.4 113.5 L 107 110 L 103.8 106 Z";

export function NoogBody(props: BodyProps) {
  const m = () => props.mood;
  const id = (k: string) => `tp-noog-${k}-${props.uid}`;
  const url = (k: string) => `url(#${id(k)})`;

  const propClass = () => {
    switch (m()) {
      case "hyped":
      case "spiral":
        return "tp-prop-fast";
      case "frustrated":
        return undefined;
      case "thinking":
      case "working":
      case "eureka":
      case "double-take":
      case "waiting":
        return "tp-prop-med";
      default:
        return "tp-prop-slow";
    }
  };

  const badgeTilt = () => (m() === "waiting" ? "rotate(-17 70 115)" : m() === "spiral" ? "rotate(6 70 115)" : "rotate(-7 70 115)");

  const Sclera = (p: { cx: number; cy: number; rx: number; ry: number; fill?: string }) => (
    <ellipse cx={p.cx} cy={p.cy} rx={p.rx} ry={p.ry} fill={p.fill ?? "#fffdf5"} stroke={INK} stroke-width="2.3" />
  );

  const Pupil = (p: { cx: number; cy: number; r: number }) => (
    <circle class="tp-pupil" data-cx={p.cx} data-cy={p.cy} cx={p.cx} cy={p.cy} r={p.r} fill={INK} />
  );

  /** Heavy upper lid with a flat-ish lower edge at `y`. */
  const Lid = (p: { cx: number; cy: number; rx: number; ry: number; yl: number; yr: number }) => {
    const x1 = p.cx - p.rx - 0.4;
    const x2 = p.cx + p.rx + 0.4;
    const top = n2(p.cy - p.ry * 1.45 - 1.5);
    return (
      <g>
        <path
          d={`M ${x1} ${p.yl} C ${x1} ${top} ${x2} ${top} ${x2} ${p.yr} Q ${p.cx} ${n2((p.yl + p.yr) / 2 + 1)} ${x1} ${p.yl} Z`}
          fill="#ddd3bf"
          stroke={INK}
          stroke-width="2.3"
          stroke-linejoin="round"
        />
        <path
          d={`M ${x1 + 2} ${n2(p.cy - p.ry + 1.2)} Q ${p.cx} ${n2(p.cy - p.ry - 2.6)} ${x2 - 2} ${n2(p.cy - p.ry + 1.2)}`}
          fill="none"
          stroke={INK}
          stroke-opacity="0.45"
          stroke-width="1"
          stroke-linecap="round"
        />
      </g>
    );
  };

  const Bags = (p: { faint?: boolean }) => (
    <g opacity={p.faint ? 0.5 : 1}>
      <path d="M 48.5 85.5 Q 57 94 65.5 85.5 Q 57 90 48.5 85.5 Z" fill="#a49ddb" fill-opacity="0.6" />
      <path d="M 74.5 85.5 Q 83 94 91.5 85.5 Q 83 90 74.5 85.5 Z" fill="#a49ddb" fill-opacity="0.6" />
      <path d="M 48.5 86 Q 57 93 65.5 86 M 74.5 86 Q 83 93 91.5 86" fill="none" stroke="#6d5fc0" stroke-width="1.9" stroke-linecap="round" />
      <path d="M 50.5 90.5 Q 57 94 63.5 90.5 M 76.5 90.5 Q 83 94 89.5 90.5" fill="none" stroke="#6d5fc0" stroke-opacity="0.6" stroke-width="1.1" stroke-linecap="round" />
    </g>
  );

  const Brows = (p: { l: string; r: string; w?: number }) => (
    <g>
      <path d={p.l} fill="none" stroke={INK} stroke-width={p.w ?? 2.8} stroke-linecap="round" stroke-linejoin="round" />
      <path d={p.r} fill="none" stroke={INK} stroke-width={p.w ?? 2.8} stroke-linecap="round" stroke-linejoin="round" />
    </g>
  );

  const Hand = (p: { x: number; y: number; flip?: boolean }) => (
    <g transform={`translate(${p.x} ${p.y}) ${p.flip ? "scale(-1 1)" : ""} rotate(-14)`}>
      <path
        d="M -5 -10 Q -10 -2 -6 8 Q -1 12 5 8 Q 8 0 5 -10 Q 0 -13.5 -5 -10 Z"
        fill="#f4efe4"
        stroke={INK}
        stroke-width="2.1"
        stroke-linejoin="round"
      />
      <path d="M -2 -11 L -1.4 -3 M 1.8 -11.2 L 2.2 -3" stroke={INK} stroke-width="1.2" stroke-linecap="round" />
      <path d="M 6 2 Q 10 0 9.5 -4 Q 7.5 -5 5.6 -2" fill="#f4efe4" stroke={INK} stroke-width="1.6" stroke-linejoin="round" />
    </g>
  );

  return (
    <g class="tp-body">
      <defs>
        <radialGradient id={id("skin")} cx="0.42" cy="0.36" r="0.72">
          <stop offset="0" stop-color="#fbf8f1" />
          <stop offset="0.55" stop-color="#ebe5d8" />
          <stop offset="1" stop-color="#cdc2ab" />
        </radialGradient>
        <linearGradient id={id("ear")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ede7da" />
          <stop offset="1" stop-color="#cbbfa6" />
        </linearGradient>
        <linearGradient id={id("shade")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.38" />
          <stop offset="0.42" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="0.7" stop-color="#000000" stop-opacity="0.05" />
          <stop offset="1" stop-color="#000000" stop-opacity="0.32" />
        </linearGradient>
        <linearGradient id={id("cup")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.6" stop-color="#e7e5e4" />
          <stop offset="1" stop-color="#a8a29e" />
        </linearGradient>
        <clipPath id={id("dome")}>
          <path d={NOOG_DOME} />
        </clipPath>
        <clipPath id={id("cupclip")}>
          <path d={NOOG_CUP} />
        </clipPath>
      </defs>

      {/* Crushed lukewarm takeaway coffee */}
      <g>
        <path d="M 113 93 Q 110.5 89.5 113.5 86.5 Q 116 83.5 113.5 80" fill="none" stroke="#94a3b8" stroke-opacity="0.55" stroke-width="1.3" stroke-linecap="round" />
        <path d={NOOG_CUP} fill={url("cup")} stroke={INK} stroke-width="2.1" stroke-linejoin="round" />
        <g clip-path={url("cupclip")}>
          <rect x="100" y="107.5" width="26" height="9.5" fill="#b45309" />
          <rect x="100" y="107.5" width="26" height="1.2" fill="#78350f" fill-opacity="0.6" />
          <circle cx="112" cy="112.3" r="2.4" fill="#fef3c7" stroke="#78350f" stroke-width="0.7" />
          <path d="M 110 102 L 112 109 L 109 116 L 111 123" fill="none" stroke={INK} stroke-opacity="0.45" stroke-width="0.9" />
          <path d="M 116 102 L 114.5 107" fill="none" stroke={INK} stroke-opacity="0.35" stroke-width="0.8" />
        </g>
        <path d={NOOG_CUP} fill="none" stroke={INK} stroke-width="2.1" stroke-linejoin="round" />
        <path d="M 101 101.8 L 125 100.2 L 124.4 97.2 Q 113 94 101.4 98.2 Z" fill="#e7e5e4" stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
        <path d="M 103 99.2 Q 112 96.6 122 97.6" fill="none" stroke="#ffffff" stroke-width="1" stroke-linecap="round" />
        <path d="M 122.4 103 q 1.3 3 0.2 5.6" fill="none" stroke="#78350f" stroke-width="1.3" stroke-linecap="round" />
      </g>

      {/* Pointy gremlin ears */}
      <path d="M 41 70 C 31 63 22 58 13 57 C 17 66 24 78 41 88 Z" fill={url("ear")} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
      <path d="M 38 73 C 31 68 25 64 19.5 62.5 C 23 69 28 77 38 83 Z" fill="#e5a89b" fill-opacity="0.65" />
      <path d="M 99 70 C 109 63 118 58 127 57 C 123 66 116 78 99 88 Z" fill={url("ear")} stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
      <path d="M 102 73 C 109 68 115 64 120.5 62.5 C 117 69 112 77 102 83 Z" fill="#e5a89b" fill-opacity="0.65" />

      {/* Head */}
      <path d={NOOG_HEAD} fill={url("skin")} stroke={INK} stroke-width="2.7" stroke-linejoin="round" />
      <path d="M 39 64 Q 70 57 101 64 L 101.5 70 Q 70 63 38.5 70 Z" fill="#a99a7c" fill-opacity="0.35" />
      <path
        d="M 42 88 L 46 84 M 43 92.5 L 48.5 87 M 45.5 96.5 L 51 91 M 49 100 L 53.5 95.5 M 98 88 L 94 84 M 97 92.5 L 91.5 87 M 94.5 96.5 L 89 91 M 91 100 L 86.5 95.5 M 63 106.5 L 66.5 103 M 68 107.5 L 71.5 104 M 73 106.5 L 76 103.5"
        stroke={INK}
        stroke-opacity="0.3"
        stroke-width="0.9"
        stroke-linecap="round"
      />
      <path d="M 68 88.5 Q 70 91 72 88.5" fill="none" stroke={INK} stroke-width="1.7" stroke-linecap="round" />
      <circle cx="68.4" cy="90.4" r="0.6" fill={INK} />
      <circle cx="71.6" cy="90.4" r="0.6" fill={INK} />
      <circle cx="95.5" cy="93" r="1.3" fill="#d6c7a8" stroke={INK} stroke-width="0.7" />

      {/* -------------------------------------------------------- FACE */}
      <Switch>
        <Match when={m() === "hyped"}>
          <Bags />
          <Sclera cx={57} cy={78} rx={10} ry={10} />
          <Sclera cx={83} cy={78} rx={10} ry={10} />
          <circle cx="57.5" cy="79" r="6" fill="#3b2410" />
          <circle cx="82.5" cy="79" r="6" fill="#3b2410" />
          <circle cx="57.5" cy="79" r="3.2" fill={INK} />
          <circle cx="82.5" cy="79" r="3.2" fill={INK} />
          <circle cx="60" cy="76" r="2.4" fill="#ffffff" />
          <circle cx="85" cy="76" r="2.4" fill="#ffffff" />
          <path d={starPath(55.5, 81.5, 1.6, 0.7, 4)} fill="#fde047" />
          <path d={starPath(80.5, 81.5, 1.6, 0.7, 4)} fill="#fde047" />
          <Brows l="M 47 66 Q 56 61 65 65" r="M 75 65 Q 84 61 93 66" />
          <path d="M 55 94 Q 70 112 85 94 Q 70 98.5 55 94 Z" fill="#3f1d1d" stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
          <path d="M 57.5 95.2 Q 70 99.6 82.5 95.2 L 81.5 98.2 Q 70 101.5 58.5 98.2 Z" fill="#ffffff" />
          <path d="M 63 103.5 Q 70 99 77 103.5 Q 70 107.5 63 103.5 Z" fill="#f472b6" />
          <Sparkle x={24} y={40} r={4.6} fill="#fde047" />
          <Sparkle x={117} y={40} r={4} fill="#fde047" />
          <Sparkle x={30} y={98} r={3} fill="#fde047" />
          <Heart x={110} y={26} s={3} />
          <Heart x={28} y={24} s={2.6} fill="#fb7185" />
        </Match>

        <Match when={m() === "eureka"}>
          <Bags />
          <Sclera cx={57} cy={78} rx={9.5} ry={9.5} />
          <Sclera cx={83} cy={78} rx={9.5} ry={9.5} />
          <circle cx="57" cy="78" r="4.4" fill={INK} />
          <circle cx="83" cy="78" r="4.4" fill={INK} />
          <circle cx="59.2" cy="75.6" r="2" fill="#ffffff" />
          <circle cx="85.2" cy="75.6" r="2" fill="#ffffff" />
          <circle cx="55.4" cy="80.6" r="0.9" fill="#ffffff" />
          <circle cx="81.4" cy="80.6" r="0.9" fill="#ffffff" />
          <Brows l="M 47 65 Q 56 60 65 64" r="M 75 64 Q 84 60 93 65" />
          <path d="M 58 94 Q 70 110 82 94 Z" fill="#3f1d1d" stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
          <path d="M 64 101.5 Q 70 98 76 101.5 Q 70 105 64 101.5 Z" fill="#f472b6" />
          <circle class="tp-flash" cx="104" cy="18" r="7" fill="none" stroke="#fde047" stroke-width="1.6" />
          <path class="tp-spark" d={starPath(104, 18, 7, 3)} fill="#fde047" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
          <Sparkle x={34} y={22} r={3.6} fill="#fde047" />
        </Match>

        <Match when={m() === "double-take"}>
          <Bags />
          <Sclera cx={56} cy={80} rx={8} ry={7} />
          <Pupil cx={56} cy={81} r={2.8} />
          <Lid cx={56} cy={80} rx={8} ry={7} yl={79} yr={79} />
          <Sclera cx={84} cy={78} rx={12} ry={12} />
          <Pupil cx={84} cy={78} r={2.4} />
          <Brows l="M 47 70.5 Q 56 69 64 71" r="M 72 63.5 Q 84 57.5 96 63" w={3} />
          <ellipse cx="70" cy="99" rx="2.7" ry="3.3" fill="#3f1d1d" stroke={INK} stroke-width="1.8" />
          <path d="M 114.6 26 L 121.4 26 L 119.6 43 L 116.4 43 Z" fill="#f97316" stroke={INK} stroke-width="1.9" stroke-linejoin="round" />
          <circle cx="118" cy="48.6" r="2.8" fill="#f97316" stroke={INK} stroke-width="1.9" />
        </Match>

        <Match when={m() === "spiral"}>
          <Bags />
          <g class="tp-twitch">
            <Sclera cx={57} cy={79} rx={10} ry={10} fill="#fff5f5" />
            <Sclera cx={83} cy={79} rx={10} ry={10} fill="#fff5f5" />
            <path
              d="M 47.5 77 L 51.5 78 L 50 81 M 48.5 84 L 52.5 82.5 M 66.5 76 L 62.5 77.5 L 64 80 M 73.5 76 L 77.5 77.5 L 76 80 M 92.5 77 L 88.5 78 L 90 81 M 91.5 84 L 87.5 82.5"
              fill="none"
              stroke="#ef4444"
              stroke-width="1.1"
              stroke-linecap="round"
            />
            <circle cx="57" cy="79" r="1.9" fill={INK} />
            <circle cx="83" cy="79" r="1.9" fill={INK} />
          </g>
          <Brows l="M 46 68 Q 50 63.5 54.5 66.5 Q 59 69.5 64.5 64.5" r="M 75.5 64.5 Q 81 69.5 85.5 66.5 Q 90 63.5 94 68" />
          <ellipse cx="70" cy="99" rx="6.6" ry="8" fill="#3f1d1d" stroke={INK} stroke-width="2.4" />
          <path d="M 65.5 104 Q 70 100.5 74.5 104 Q 70 106.5 65.5 104 Z" fill="#f472b6" />
          <ellipse cx="70" cy="92.6" rx="1.4" ry="1.8" fill="#f472b6" />
          <Hand x={35} y={82} />
          <Hand x={105} y={82} flip />
          <Sweat x={100} y={60} />
        </Match>

        <Match when={m() === "detective"}>
          <Bags />
          <Sclera cx={57} cy={80} rx={8.5} ry={7.5} />
          <Sclera cx={83} cy={80} rx={8.5} ry={7.5} />
          <Pupil cx={60} cy={81} r={3} />
          <Pupil cx={86} cy={81} r={3} />
          <Lid cx={57} cy={80} rx={8.5} ry={7.5} yl={79} yr={78} />
          <Lid cx={83} cy={80} rx={8.5} ry={7.5} yl={77} yr={79} />
          <path d="M 48.2 82.5 Q 57 85 65.8 82.5 C 65 89 49 89 48.2 82.5 Z" fill="#ddd3bf" stroke={INK} stroke-width="2" stroke-linejoin="round" />
          <path d="M 74.2 82.5 Q 83 85 91.8 82.5 C 91 89 75 89 74.2 82.5 Z" fill="#ddd3bf" stroke={INK} stroke-width="2" stroke-linejoin="round" />
          <Brows l="M 47 71 L 65 72" r="M 75 69 Q 84 63.5 93 67" />
          <path d="M 61 98.5 Q 67 99.5 72 97.6 Q 76 96 79.5 95.6" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
        </Match>

        <Match when={m() === "frustrated"}>
          <Bags />
          <path d="M 49 79 L 65 82" stroke={INK} stroke-width="3" stroke-linecap="round" />
          <path d="M 91 79 L 75 82" stroke={INK} stroke-width="3" stroke-linecap="round" />
          <Brows l="M 46 68.5 L 65 75" r="M 94 68.5 L 75 75" w={3.3} />
          <path d="M 59.5 101 Q 70 93 80.5 101" fill="none" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
          <AngerMark x={95} y={72} s={0.85} />
          <path d="M 116 46 q 3 -2 2 -5 q 3 -1 2 -4" fill="none" stroke="#94a3b8" stroke-width="1.4" stroke-linecap="round" />
          <path d="M 23 46 q -3 -2 -2 -5 q -3 -1 -2 -4" fill="none" stroke="#94a3b8" stroke-width="1.4" stroke-linecap="round" />
        </Match>

        <Match when={m() === "smug-relief"}>
          <Bags faint />
          <path d="M 49 81 Q 57 73.5 65 81 M 75 81 Q 83 73.5 91 81" fill="none" stroke={INK} stroke-width="2.9" stroke-linecap="round" />
          <Brows l="M 48 71 Q 56 69 64 70.5" r="M 76 70.5 Q 84 69 92 71" />
          <path d="M 59.5 96 Q 71 104 81.5 94" fill="none" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
          <path d="M 81.5 94 L 84 92.8" stroke={INK} stroke-width="2.2" stroke-linecap="round" />
          <ellipse cx="47" cy="93.5" rx="4" ry="2" fill="#f9a8d4" fill-opacity="0.55" />
          <ellipse cx="93" cy="93.5" rx="4" ry="2" fill="#f9a8d4" fill-opacity="0.55" />
          <Sparkle x={26} y={44} r={4.6} fill="#fde047" />
        </Match>

        <Match when={m() === "waiting"}>
          <Bags />
          <Sclera cx={57} cy={79} rx={9} ry={9} />
          <Sclera cx={83} cy={79} rx={9} ry={9} />
          <Pupil cx={57} cy={76.6} r={3.8} />
          <Pupil cx={83} cy={76.6} r={3.8} />
          <circle cx="60" cy="82.5" r="1.1" fill="#cbd5e1" />
          <circle cx="86" cy="82.5" r="1.1" fill="#cbd5e1" />
          <Brows l="M 48 70 Q 56 66.5 64 68" r="M 76 68 Q 84 66.5 92 70" />
          <path d="M 65 98 Q 70 101 75 98" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
          <InkText x={117} y={45} size={17} fill="#fde047" text="?" />
        </Match>

        {/* idle / thinking / working — thousand-yard stare */}
        <Match when={true}>
          <Bags />
          <Sclera cx={57} cy={80} rx={8.5} ry={7.5} />
          <Sclera cx={83} cy={80} rx={8.5} ry={7.5} />
          <Pupil cx={m() === "thinking" ? 59 : 57} cy={m() === "thinking" ? 80 : m() === "working" ? 83 : 82} r={3} />
          <Pupil cx={m() === "thinking" ? 85 : 83} cy={m() === "thinking" ? 80 : m() === "working" ? 83 : 82} r={3} />
          <Lid cx={57} cy={80} rx={8.5} ry={7.5} yl={79.6} yr={79.6} />
          <Lid cx={83} cy={80} rx={8.5} ry={7.5} yl={79.6} yr={79.6} />
          <Switch>
            <Match when={m() === "thinking"}>
              <Brows l="M 48 71 Q 57 69.5 65 71.5" r="M 75 69 Q 83 64.5 92 68" />
              <path d="M 64 98 Q 70 96.2 76 97.6" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
              <circle cx="104.5" cy="45" r="1.8" fill="#fffdf5" stroke={INK} stroke-width="1.2" />
              <circle cx="110.5" cy="40" r="2.5" fill="#fffdf5" stroke={INK} stroke-width="1.2" />
              <circle cx="118" cy="33.5" r="3.3" fill="#fffdf5" stroke={INK} stroke-width="1.3" />
            </Match>
            <Match when={m() === "working"}>
              <Brows l="M 48 72 L 65 72.5" r="M 75 72.5 L 92 72" />
              <path d="M 62 98 Q 70 96.5 78 97.6" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
              <path d="M 74.5 97.6 Q 76.5 103 80.2 100 Q 79.6 97.6 77.4 97.2" fill="#f472b6" stroke={INK} stroke-width="1.4" stroke-linejoin="round" />
              <Sweat x={99} y={74} />
            </Match>
            <Match when={true}>
              <Brows l="M 48 71 Q 57 69.5 65 71.5" r="M 75 71.5 Q 83 69.5 92 71" />
              <path d="M 62 98 Q 66 96.6 70 97.6 Q 74 98.6 78 97" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
            </Match>
          </Switch>
        </Match>
      </Switch>

      {/* Noogler propeller beanie */}
      <g>
        <g clip-path={url("dome")}>
          <rect x="30" y="20" width="80" height="48" fill="#34A853" />
          <path d="M 70 24 Q 52 36 48 66 L 70 66 Z" fill="#EA4335" />
          <path d="M 70 24 L 70 66 L 92 66 Q 88 36 70 24 Z" fill="#FBBC05" />
          <path d="M 70 24 Q 88 36 92 66 L 112 66 L 112 20 Z" fill="#4285F4" />
          <rect x="30" y="20" width="80" height="48" fill={url("shade")} />
        </g>
        <path d="M 70 25 Q 52 36 48 63 M 70 25 L 70 63 M 70 25 Q 88 36 92 63" fill="none" stroke={INK} stroke-width="1.5" />
        <path d={NOOG_DOME} fill="none" stroke={INK} stroke-width="2.6" stroke-linejoin="round" />
        <path d="M 41 52 Q 44 38 56 31" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="2.2" stroke-linecap="round" />
        <path d="M 33.5 60 Q 70 53 106.5 60 L 106.5 65.5 Q 70 58.5 33.5 65.5 Z" fill="#1e3a8a" stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
        <path d="M 50 62.5 Q 70 57.5 90 62.5 Q 89 69.5 70 70.5 Q 51 69.5 50 62.5 Z" fill="#2563eb" stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
        <path d="M 56 64.6 Q 70 62 84 64.6" fill="none" stroke="#93c5fd" stroke-width="1.2" stroke-linecap="round" />
        <rect x="68.7" y="15.5" width="2.6" height="10" rx="1" fill="#94a3b8" stroke={INK} stroke-width="1.2" />
        <ellipse cx="70" cy="25.6" rx="4.2" ry="2" fill="#FBBC05" stroke={INK} stroke-width="1.4" />
        <g transform={m() === "frustrated" ? "rotate(16 70 16)" : undefined}>
          <Show when={m() === "hyped" || m() === "spiral"}>
            <ellipse cx="70" cy="16" rx="22" ry="4.2" fill="#ffffff" fill-opacity="0.22" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.8" />
          </Show>
          <g class={propClass()}>
            <ellipse cx="59.5" cy="16" rx="10" ry="3.2" fill="#EA4335" stroke={INK} stroke-width="1.7" />
            <ellipse cx="80.5" cy="16" rx="10" ry="3.2" fill="#34A853" stroke={INK} stroke-width="1.7" />
            <path d="M 52 15 Q 57 13.8 62 14.6 M 73 14.6 Q 78 13.8 83 15" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="1" stroke-linecap="round" />
          </g>
          <circle cx="70" cy="16" r="2.6" fill="#FBBC05" stroke={INK} stroke-width="1.3" />
        </g>
      </g>

      {/* Lanyard + crooked DON'T BE EVIL badge */}
      <path d="M 52 102.5 Q 56 106 62 107.5 M 88 102.5 Q 84 106 78 107.5" fill="none" stroke="#4285F4" stroke-width="2.6" stroke-linecap="round" />
      <g transform={badgeTilt()}>
        <rect x="66" y="103" width="8" height="4.2" rx="1" fill="#94a3b8" stroke={INK} stroke-width="1.2" />
        <rect x="55" y="106" width="30" height="19" rx="2.6" fill="#fdf6e3" stroke={INK} stroke-width="2.1" />
        <rect x="56.6" y="107.5" width="6.7" height="2" fill="#4285F4" />
        <rect x="63.3" y="107.5" width="6.7" height="2" fill="#EA4335" />
        <rect x="70" y="107.5" width="6.7" height="2" fill="#FBBC05" />
        <rect x="76.7" y="107.5" width="6.7" height="2" fill="#34A853" />
        <text x="70" y="115.2" text-anchor="middle" font-family={SANS} font-size="5.6" font-weight="800" fill="#57534e" textLength="17" lengthAdjust="spacingAndGlyphs">
          DON'T
        </text>
        <path d="M 59.5 113.6 L 80.5 112.6" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round" />
        <path d="M 61 115 L 64 111.8 L 67 115 L 70 111.8 L 73 115 L 76 111.8 L 79 114" fill="none" stroke="#b91c1c" stroke-opacity="0.85" stroke-width="0.9" stroke-linejoin="round" />
        <text x="70" y="122.6" text-anchor="middle" font-family={SANS} font-size="7.2" font-weight="900" fill={INK} textLength="25" lengthAdjust="spacingAndGlyphs">
          BE EVIL
        </text>
        <Show when={m() === "waiting"}>
          <circle cx="84" cy="107" r="4.4" fill="#fde047" stroke={INK} stroke-width="1.5" />
          <text x="84" y="109.6" text-anchor="middle" font-family={SANS} font-size="7" font-weight="900" fill={INK}>
            ?
          </text>
        </Show>
      </g>
    </g>
  );
}

/* ============================================================================
   3. GLUEY — AI Overviews "non-toxic glue pizza" gremlin
   ============================================================================ */

const GLUE_BODY =
  "M 37 64 C 37 56 43 53 50 52.5 L 67 52.5 C 74 53 80 56 80 64 L 80 117 C 80 122.5 76 124.5 70 124.5 L 47 124.5 C 41 124.5 37 122.5 37 117 Z";

export function GlueyBody(props: BodyProps) {
  const m = () => props.mood;
  const id = (k: string) => `tp-gluey-${k}-${props.uid}`;
  const url = (k: string) => `url(#${id(k)})`;

  const capXform = () => {
    switch (m()) {
      case "hyped":
        return "translate(0 -5)";
      case "eureka":
        return "translate(0 -8)";
      case "double-take":
        return "translate(0 -15) rotate(-8 58.5 36)";
      case "spiral":
        return "translate(12 -14) rotate(35 58.5 36)";
      case "waiting":
        return "rotate(14 58.5 47)";
      case "frustrated":
        return "translate(0 1)";
      default:
        return undefined;
    }
  };
  const capOff = () => m() === "double-take" || m() === "spiral" || m() === "eureka" || m() === "hyped";

  const ribs = [43, 39, 35, 31].map((y) => {
    const hw = 3.5 + (y - 26) * (6.5 / 21.5);
    return `M ${n2(58.5 - hw + 0.8)} ${y} L ${n2(58.5 + hw - 0.8)} ${y}`;
  });

  const Eye = (p: { cx: number; cy: number; r: number; pr: number; px?: number; py?: number; track?: boolean }) => (
    <g>
      <circle cx={p.cx} cy={p.cy} r={p.r} fill="#ffffff" stroke={INK} stroke-width="2.2" />
      <Show
        when={p.track !== false}
        fallback={<circle cx={p.cx + (p.px ?? 0)} cy={p.cy + (p.py ?? 0)} r={p.pr} fill={INK} />}
      >
        <circle
          class="tp-pupil"
          data-cx={p.cx + (p.px ?? 0)}
          data-cy={p.cy + (p.py ?? 0)}
          cx={p.cx + (p.px ?? 0)}
          cy={p.cy + (p.py ?? 0)}
          r={p.pr}
          fill={INK}
        />
      </Show>
      <circle cx={n2(p.cx + p.r * 0.38)} cy={n2(p.cy - p.r * 0.4)} r={n2(Math.max(0.8, p.r * 0.17))} fill="#ffffff" stroke={INK} stroke-width="0.4" />
    </g>
  );

  const Brow = (p: { d: string; w?: number }) => (
    <path d={p.d} fill="none" stroke={INK} stroke-width={p.w ?? 2.5} stroke-linecap="round" stroke-linejoin="round" />
  );

  const Blush = (p: { color?: string; o?: number }) => (
    <g>
      <ellipse cx="42.5" cy="76" rx="3.4" ry="2" fill={p.color ?? "#f9a8d4"} fill-opacity={p.o ?? 0.6} />
      <ellipse cx="74.5" cy="76" rx="3.4" ry="2" fill={p.color ?? "#f9a8d4"} fill-opacity={p.o ?? 0.6} />
    </g>
  );

  return (
    <g class="tp-body">
      <defs>
        <linearGradient id={id("bottle")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.35" stop-color="#f8fafc" />
          <stop offset="0.72" stop-color="#e2e8f0" />
          <stop offset="1" stop-color="#94a3b8" />
        </linearGradient>
        <linearGradient id={id("shade")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.25" />
          <stop offset="0.5" stop-color="#000000" stop-opacity="0" />
          <stop offset="1" stop-color="#0f172a" stop-opacity="0.28" />
        </linearGradient>
        <linearGradient id={id("cap")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fed7aa" />
          <stop offset="0.4" stop-color="#fb923c" />
          <stop offset="0.78" stop-color="#ea580c" />
          <stop offset="1" stop-color="#9a3412" />
        </linearGradient>
        <linearGradient id={id("label")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#3b82f6" />
          <stop offset="0.55" stop-color="#2563eb" />
          <stop offset="1" stop-color="#1e3a8a" />
        </linearGradient>
        <linearGradient id={id("pin")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#c4b5fd" />
          <stop offset="0.35" stop-color="#818cf8" />
          <stop offset="0.65" stop-color="#38bdf8" />
          <stop offset="1" stop-color="#f0abfc" />
        </linearGradient>
        <radialGradient id={id("pebble")} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stop-color="#d1d5db" />
          <stop offset="0.55" stop-color="#6b7280" />
          <stop offset="1" stop-color="#374151" />
        </radialGradient>
        <linearGradient id={id("cheese")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fde68a" />
          <stop offset="1" stop-color="#f59e0b" />
        </linearGradient>
        <linearGradient id={id("crust")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f59e0b" />
          <stop offset="1" stop-color="#9a3412" />
        </linearGradient>
        <radialGradient id={id("burst")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#fef08a" stop-opacity="0.95" />
          <stop offset="1" stop-color="#facc15" stop-opacity="0" />
        </radialGradient>
        <clipPath id={id("body")}>
          <path d={GLUE_BODY} />
        </clipPath>
      </defs>

      {/* Geologist-recommended daily pebble */}
      <path d="M 104 121 Q 102 113 110 111 Q 119 109 125 114 Q 129 120 123 123.5 Q 112 126.5 104 121 Z" fill={url("pebble")} stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
      <path d="M 108 114.5 Q 112 112 117 112.6" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.3" stroke-linecap="round" />
      <circle cx="120" cy="117" r="0.7" fill="#1f2937" />
      <circle cx="109" cy="120" r="0.6" fill="#1f2937" />
      <circle cx="124" cy="120.5" r="0.6" fill="#e5e7eb" />
      <text x="116" y="121.4" text-anchor="middle" font-family={SANS} font-size="4.4" font-weight="900" fill="#f3f4f6" textLength="11" lengthAdjust="spacingAndGlyphs">
        1/DAY
      </text>

      {/* Horrified glue-coated pepperoni slice */}
      <g>
        <path d="M 104 56 L 125 96.5 Q 105 101.5 85 96.5 Z" fill={url("cheese")} stroke={INK} stroke-width="2.3" stroke-linejoin="round" />
        <circle cx="95" cy="89.5" r="3.6" fill="#dc2626" stroke={INK} stroke-width="1.2" />
        <circle cx="115" cy="89.5" r="3.4" fill="#dc2626" stroke={INK} stroke-width="1.2" />
        <circle cx="104.5" cy="69" r="2.8" fill="#dc2626" stroke={INK} stroke-width="1.2" />
        <circle cx="94" cy="88.5" r="0.7" fill="#7f1d1d" />
        <circle cx="116" cy="90.5" r="0.7" fill="#7f1d1d" />
        {/* glossy glue glaze */}
        <path
          d="M 100 64 Q 104 60 108 64 L 118 84 Q 119.5 88.5 117 88 Q 115.5 84 113 86.5 Q 110 83 106 86 Q 102.5 82.6 99 86 Q 96 83.5 93 87 Q 90.5 88 91.6 84 Z"
          fill="#ffffff"
          fill-opacity="0.5"
          stroke="#ffffff"
          stroke-width="0.8"
        />
        <path d="M 102.5 63 Q 99 70 96 77" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" />
        <path d="M 92 96 q 1.2 5 -0.4 7.4 q -1.8 -2.2 0.4 -7.4 Z M 113.5 97.5 q 1.4 4 0 6 q -1.6 -2 0 -6 Z" fill="#ffffff" stroke={INK} stroke-width="1" />
        <path d="M 84.5 95.5 Q 105 101.5 125.5 95.5 L 126.5 101.5 Q 105 108.5 83.5 101.5 Z" fill={url("crust")} stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
        <path d="M 90 101 l 1 0.6 M 98 102.6 l 1.2 0.4 M 108 103 l 1.2 -0.2 M 118 101.4 l 1.2 -0.5" stroke="#fef3c7" stroke-width="1" stroke-linecap="round" />
        {/* terrified little face */}
        <circle cx="100.5" cy="79" r="2.4" fill="#ffffff" stroke={INK} stroke-width="1" />
        <circle cx="108.5" cy="79" r="2.4" fill="#ffffff" stroke={INK} stroke-width="1" />
        <circle cx="100.5" cy="79.3" r="0.95" fill={INK} />
        <circle cx="108.5" cy="79.3" r="0.95" fill={INK} />
        <path d="M 98 75 L 101.6 76.2 M 111 75 L 107.4 76.2" stroke={INK} stroke-width="1" stroke-linecap="round" />
        <path d="M 102.4 85.5 Q 103.4 83.4 104.5 85.2 Q 105.6 83.4 106.6 85.5" fill="none" stroke={INK} stroke-width="1.1" stroke-linecap="round" />
        <path d="M 113 73 Q 114.6 75.6 113 76.6 Q 111.4 75.6 113 73 Z" fill="#7dd3fc" stroke={INK} stroke-width="0.8" />
      </g>

      {/* Glue spray (cap blown off) */}
      <Show when={m() === "double-take"}>
        <path d="M 55 47 Q 53.6 39 56.6 33 L 60.4 33 Q 63.4 39 62 47 Z" fill="#ffffff" stroke={INK} stroke-width="1.6" stroke-linejoin="round" />
        <circle cx="52" cy="35" r="1.6" fill="#ffffff" stroke={INK} stroke-width="1" />
        <circle cx="65.5" cy="37" r="1.3" fill="#ffffff" stroke={INK} stroke-width="1" />
      </Show>
      <Show when={m() === "spiral"}>
        <path d="M 56 46 Q 42 30 27 33 M 61 46 Q 70 24 88 20 M 58.5 46 Q 52 30 40 16" fill="none" stroke={INK} stroke-width="6.4" stroke-linecap="round" />
        <path d="M 56 46 Q 42 30 27 33 M 61 46 Q 70 24 88 20 M 58.5 46 Q 52 30 40 16" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" />
        <path class="tp-drip" d="M 24 31 Q 20 34 23 38 Q 28 40 29.5 35 Q 29 30 24 31 Z" fill="#ffffff" stroke={INK} stroke-width="1.5" />
        <path class="tp-drip" d="M 37 13 Q 33 16 36 20 Q 41 21 42 17 Q 41.5 12 37 13 Z" fill="#ffffff" stroke={INK} stroke-width="1.5" />
        <path d="M 89 17 Q 85 19 88 23.5 Q 93 24 93.6 20 Q 93 16 89 17 Z" fill="#ffffff" stroke={INK} stroke-width="1.5" />
        <circle class="tp-drip" cx="18" cy="48" r="2.2" fill="#ffffff" stroke={INK} stroke-width="1.2" />
        <circle cx="96" cy="34" r="1.8" fill="#ffffff" stroke={INK} stroke-width="1.1" />
        <circle cx="30" cy="22" r="1.5" fill="#ffffff" stroke={INK} stroke-width="1" />
      </Show>

      {/* Neck collar */}
      <path d="M 50 53 L 50 46.5 Q 58.5 44.5 67 46.5 L 67 53 Z" fill={url("bottle")} stroke={INK} stroke-width="2.1" stroke-linejoin="round" />
      <path d="M 50.6 49.2 Q 58.5 47.6 66.4 49.2 M 50.6 51.4 Q 58.5 49.8 66.4 51.4" fill="none" stroke="#94a3b8" stroke-width="0.9" />
      <Show when={m() === "double-take" || m() === "spiral"}>
        <ellipse cx="58.5" cy="46.2" rx="7.8" ry="1.8" fill="#cbd5e1" stroke={INK} stroke-width="1.3" />
      </Show>

      {/* Bottle body */}
      <path d={GLUE_BODY} fill={url("bottle")} stroke={INK} stroke-width="2.7" stroke-linejoin="round" />
      <g clip-path={url("body")}>
        <path d="M 30 88 Q 58.5 91 87 88 L 87 113 Q 58.5 116 30 113 Z" fill={url("label")} />
        <path d="M 30 88 Q 58.5 91 87 88 L 87 97 Q 58.5 100 30 97 Z" fill="#facc15" />
        <path d="M 30 97 Q 58.5 100 87 97" fill="none" stroke={INK} stroke-width="1.3" />
        <path d="M 30 88 Q 58.5 91 87 88 M 30 113 Q 58.5 116 87 113" fill="none" stroke={INK} stroke-width="1.6" />
        <rect x="34" y="50" width="48" height="78" fill={url("shade")} />
        <path d="M 75.6 64 L 75.6 117" stroke="#64748b" stroke-opacity="0.35" stroke-width="1.6" stroke-linecap="round" />
      </g>
      <text x="58.5" y="95.8" text-anchor="middle" font-family={SANS} font-size="6" font-weight="900" fill="#1e3a8a" textLength="34" lengthAdjust="spacingAndGlyphs">
        NON-TOXIC
      </text>
      <text x="58.5" y="109" text-anchor="middle" font-family={SANS} font-size="9" font-weight="900" fill="#ffffff" textLength="33" lengthAdjust="spacingAndGlyphs">
        AI GLUE
      </text>
      <path d="M 41.2 60 L 41.2 75 M 41.2 82 L 41.2 117" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" />
      <path d={GLUE_BODY} fill="none" stroke={INK} stroke-width="2.7" stroke-linejoin="round" />

      {/* Ribbed orange twist-nozzle cap */}
      <g transform={capXform()}>
        <Show when={m() === "eureka" || m() === "hyped"}>
          <circle class="tp-flash" cx="58.5" cy="22" r="9" fill={url("burst")} />
          <path
            d="M 58.5 6 L 58.5 11 M 46 12 L 49.5 15.5 M 71 12 L 67.5 15.5 M 42 22 L 46.5 22 M 75 22 L 70.5 22"
            stroke="#facc15"
            stroke-width="2.2"
            stroke-linecap="round"
          />
        </Show>
        <path d="M 48.5 47.5 Q 58.5 49.5 68.5 47.5 L 62 26 L 55 26 Z" fill={url("cap")} stroke={INK} stroke-width="2.3" stroke-linejoin="round" />
        {ribs.map((d) => (
          <path d={d} stroke="#7c2d12" stroke-opacity="0.7" stroke-width="1.1" stroke-linecap="round" />
        ))}
        <path d="M 53 44.5 L 56.4 29" stroke="#ffffff" stroke-opacity="0.6" stroke-width="1.6" stroke-linecap="round" />
        <rect x="56" y="19" width="5" height="8" rx="1.6" fill={url("cap")} stroke={INK} stroke-width="1.9" />
        <ellipse cx="58.5" cy="19.4" rx="1.4" ry="0.7" fill={INK} />
        <path d="M 56.6 20 Q 55 24 55.6 28 Q 56.4 30.6 57.4 28 Q 57.6 24 58.6 20.5 Z" fill="#ffffff" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
        <Show when={!capOff()}>
          <path class="tp-drip" d="M 55.8 31 Q 57.8 34.2 55.8 35.8 Q 53.8 34.2 55.8 31 Z" fill="#ffffff" stroke={INK} stroke-width="1" />
        </Show>
      </g>

      {/* Iridescent AI ✨ lapel pin */}
      <g transform="translate(3 -4) rotate(-14 80 60)">
        <path d="M 74 54 L 74 52" stroke="#94a3b8" stroke-width="1.4" stroke-linecap="round" />
        <rect x="71.5" y="55" width="17.5" height="10" rx="5" fill={url("pin")} stroke={INK} stroke-width="1.7" />
        <path d="M 74 57.2 L 83 57.2" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1" stroke-linecap="round" />
        <text x="77.8" y="62.6" text-anchor="middle" font-family={SANS} font-size="6" font-weight="900" fill="#ffffff" stroke="#312e81" stroke-width="0.5">
          AI
        </text>
        <path d={sparklePath(84.6, 60, 2.8)} fill="#fef9c3" stroke="#312e81" stroke-width="0.6" />
      </g>

      {/* ---------------------------------------------------------- FACE */}
      <Switch>
        <Match when={m() === "hyped"}>
          <path class="tp-spark" d={starPath(49, 67.5, 7.6, 3.4)} fill="#fde047" stroke="#6d28d9" stroke-width="1.6" stroke-linejoin="round" />
          <path class="tp-spark" d={starPath(68, 67, 6.4, 2.8)} fill="#c4b5fd" stroke="#6d28d9" stroke-width="1.6" stroke-linejoin="round" />
          <path d="M 44 75 Q 58.5 93 73 75 Q 58.5 79.5 44 75 Z" fill="#3b0764" stroke={INK} stroke-width="2.3" stroke-linejoin="round" />
          <path d="M 46.5 76.2 Q 58.5 80.6 70.5 76.2 L 69.4 78.6 Q 58.5 82.4 47.6 78.6 Z" fill="#ffffff" />
          <path d="M 53 85 Q 58.5 81.5 64 85 Q 58.5 88.6 53 85 Z" fill="#f472b6" />
          <Blush />
          <Sparkle x={22} y={44} r={4.6} fill="#fde047" />
          <Sparkle x={86} y={30} r={3.6} fill="#c4b5fd" />
          <Heart x={26} y={64} s={3} />
          <Heart x={34} y={28} s={2.6} fill="#a78bfa" />
          <Heart x={94} y={44} s={2.4} fill="#fb7185" />
        </Match>

        <Match when={m() === "eureka"}>
          <circle cx="49" cy="67.5" r="7" fill="#ffffff" stroke={INK} stroke-width="2.2" />
          <circle cx="68" cy="67" r="5.8" fill="#ffffff" stroke={INK} stroke-width="2.2" />
          <path class="tp-spark" d={starPath(49, 67.5, 5, 2.1)} fill="#facc15" stroke="#92400e" stroke-width="0.9" />
          <path class="tp-spark" d={starPath(68, 67, 4.2, 1.8)} fill="#facc15" stroke="#92400e" stroke-width="0.9" />
          <Brow d="M 42 57 Q 49 53 56 56.5" />
          <Brow d="M 62 56.5 Q 68 53 74 56.5" />
          <path d="M 49 76 Q 58.5 90 68 76 Q 58.5 78 49 76 Z" fill="#3b0764" stroke={INK} stroke-width="2.3" stroke-linejoin="round" />
          <path d="M 54 83.6 Q 58.5 80.6 63 83.6 Q 58.5 86.6 54 83.6 Z" fill="#f472b6" />
          <Blush />
          <Sparkle x={26} y={40} r={4} fill="#fde047" />
        </Match>

        <Match when={m() === "double-take"}>
          <Eye cx={48.5} cy={68} r={8.2} pr={2.2} />
          <Eye cx={69} cy={67.5} r={5.6} pr={1.8} />
          <Brow d="M 40 56.5 Q 48.5 50 57 55.5" w={2.7} />
          <Brow d="M 64 59.5 L 74 59" />
          <ellipse cx="58.5" cy="80" rx="3.8" ry="4.6" fill="#3b0764" stroke={INK} stroke-width="2.1" />
        </Match>

        <Match when={m() === "spiral"}>
          <g class="tp-twitch">
            <circle cx="48" cy="68" r="9.6" fill="#ffffff" stroke={INK} stroke-width="2.3" />
            <path class="tp-spiral-pupil" d={spiralPath(48, 68, 1.25)} fill="none" stroke={INK} stroke-width="1.6" stroke-linecap="round" />
          </g>
          <circle cx="70" cy="66" r="3.2" fill="#ffffff" stroke={INK} stroke-width="1.8" />
          <circle cx="70.4" cy="66.2" r="1" fill={INK} />
          <Brow d="M 38 55 Q 43 52 47 55 Q 51 58 56 54" />
          <Brow d="M 65 60 L 75 57" />
          <path d="M 45 80 Q 48 76 51 80 Q 54 84 57 80 Q 60 76 63 80 Q 66 84 69 80 Q 71 77.5 73 79" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          <Sweat x={33} y={54} />
        </Match>

        <Match when={m() === "detective"}>
          <Eye cx={49} cy={68} r={6.5} pr={2.5} px={1.6} />
          <Eye cx={68} cy={67.5} r={5} pr={2.1} px={1.4} />
          <path d="M 41.8 67 L 56.2 66 L 56.2 60 L 41.8 60 Z" fill="#f1f5f9" stroke="none" />
          <path d="M 62.6 66.4 L 73.4 65.4 L 73.4 61 L 62.6 61 Z" fill="#f1f5f9" stroke="none" />
          <path d="M 42 67 L 56.4 66 M 62.6 66.4 L 73.6 65.4" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
          <path d="M 43 72.5 L 55.5 72 M 63.5 71.4 L 72.6 71" stroke={INK} stroke-width="1.6" stroke-linecap="round" />
          <Brow d="M 41.5 62 L 56 63" w={2.7} />
          <Brow d="M 62.5 59.5 Q 67.5 53.5 74.5 57.5" w={2.7} />
          <path d="M 49.5 80 Q 56 81.2 61 79.6 Q 65 78 68.6 75.2" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
        </Match>

        <Match when={m() === "frustrated"}>
          <Eye cx={49} cy={69} r={5.4} pr={2.2} track={false} />
          <Eye cx={68} cy={68.5} r={4.4} pr={1.9} track={false} />
          <path d="M 43 64 L 55 69 L 55 62 L 43 62 Z" fill="#f1f5f9" />
          <path d="M 74 63.5 L 63.5 68 L 63.5 62 L 74 62 Z" fill="#f1f5f9" />
          <Brow d="M 41 60 L 56 67" w={3} />
          <Brow d="M 75.5 60 L 62 66.5" w={3} />
          <rect x="48" y="75" width="21" height="7.4" rx="2" fill="#ffffff" stroke={INK} stroke-width="2.1" />
          <path d="M 48.4 78.7 L 68.6 78.7 M 53.2 75 L 53.2 82.4 M 58.5 75 L 58.5 82.4 M 63.8 75 L 63.8 82.4" stroke={INK} stroke-width="1.1" />
          <Blush color="#ef4444" o={0.55} />
          <AngerMark x={27} y={58} />
        </Match>

        <Match when={m() === "smug-relief"}>
          <Brow d="M 43 69 Q 49 62.5 55 69" w={2.7} />
          <Brow d="M 63 68.5 Q 68 63 73 68.5" w={2.7} />
          <path d="M 48 77 Q 59.5 85 70.5 75" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
          <path d="M 70.5 75 L 73 74.2" stroke={INK} stroke-width="2.1" stroke-linecap="round" />
          <Blush />
          <Sparkle x={93} y={50} r={5} fill="#fde047" />
          <Sparkle x={26} y={48} r={3} fill="#e9d5ff" />
        </Match>

        <Match when={m() === "waiting"}>
          <Eye cx={49} cy={67.5} r={7.4} pr={3} py={-2} />
          <Eye cx={68.5} cy={67} r={5.6} pr={2.4} py={-1.6} />
          <Brow d="M 42 57 Q 49 54 56 56" />
          <Brow d="M 63 56.6 Q 68.5 54 74 56.6" />
          <path d="M 53.5 79 Q 58.5 83 63.5 79" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
          <Blush o={0.45} />
          <InkText x={88} y={44} size={15} fill="#c4b5fd" text="?" />
        </Match>

        {/* idle / thinking / working — serene "corporate helpfulness" */}
        <Match when={true}>
          <Eye cx={49} cy={68} r={6.5} pr={2.7} py={m() === "thinking" ? -2 : m() === "working" ? 1.6 : 0} px={m() === "thinking" ? 1.2 : 0} />
          <Eye cx={68} cy={67.5} r={5} pr={2.1} py={m() === "thinking" ? -1.6 : m() === "working" ? 1.3 : 0} px={m() === "thinking" ? 1 : 0} />
          <Brow d="M 43 58.6 Q 49 56 55 58.6" w={2.2} />
          <Brow d="M 64 59 Q 68 57.5 72 59" w={2.2} />
          <path d="M 46.5 77.4 Q 58.5 85.6 70.5 77" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
          <path d="M 45.4 76 L 46.8 78.6 M 71.6 75.6 L 70.2 78.2" stroke={INK} stroke-width="1.5" stroke-linecap="round" />
          <Blush o={0.5} />
          <Switch>
            <Match when={m() === "thinking"}>
              <circle cx="20" cy="56" r="1.8" fill="#a78bfa" stroke={INK} stroke-width="0.9" />
              <circle cx="25.5" cy="50" r="2.4" fill="#818cf8" stroke={INK} stroke-width="0.9" />
              <circle cx="31" cy="43" r="3" fill="#38bdf8" stroke={INK} stroke-width="1" />
            </Match>
            <Match when={m() === "working"}>
              <path d="M 32 74 L 26 74 M 31 82 L 24.5 83.5 M 31 66 L 25 64" stroke={INK} stroke-width="1.8" stroke-linecap="round" />
              <path class="tp-drip" d="M 81 70 Q 83 73.4 81 75 Q 79 73.4 81 70 Z" fill="#ffffff" stroke={INK} stroke-width="1" />
            </Match>
          </Switch>
        </Match>
      </Switch>
    </g>
  );
}

/* ============================================================================
   4. CHOMPER — feral 64GB DDR5 RAM-eating Chrome wheel
   ============================================================================ */

const CH_UPPER = "M 26.7 80 A 42 42 0 1 1 89.3 80 Z";
const CH_LOWER = "M 27 96 L 89.5 96 Q 91 117 58.25 119.5 Q 25.5 117 27 96 Z";
const EYE_X = 58;
const EYE_Y = 46;

function fangPath(x: number, base: number, h: number, dir: 1 | -1): string {
  const tip = base + h * dir;
  return `M ${x - 3.4} ${base} Q ${n2(x - 1)} ${n2(base + h * 0.7 * dir)} ${x} ${n2(tip)} Q ${n2(x + 1.2)} ${n2(base + h * 0.6 * dir)} ${x + 3.4} ${base} Z`;
}

const UPPER_FANGS: ReadonlyArray<readonly [number, number]> = [
  [31.5, 10], [40.5, 6.5], [49.5, 6.5], [58.5, 6.5], [67.5, 6.5], [76.5, 6.5], [85.5, 10],
];
const LOWER_FANGS: ReadonlyArray<readonly [number, number]> = [
  [35.5, 9], [44.5, 6], [53.5, 6], [62.5, 6], [71.5, 6], [81, 9],
];

export function ChomperBody(props: BodyProps) {
  const m = () => props.mood;
  const id = (k: string) => `tp-chomp-${k}-${props.uid}`;
  const url = (k: string) => `url(#${id(k)})`;

  const jawClass = () => {
    switch (m()) {
      case "thinking":
      case "working":
      case "eureka":
        return "tp-chomp";
      case "hyped":
      case "spiral":
      case "frustrated":
        return "tp-chomp-fast";
      default:
        return undefined;
    }
  };

  const jawStatic = () => {
    switch (m()) {
      case "double-take":
        return "rotate(9 27 104)";
      case "waiting":
        return "rotate(6 27 104)";
      case "smug-relief":
        return "rotate(4 27 104)";
      default:
        return undefined;
    }
  };

  const badge = () => {
    switch (m()) {
      case "hyped":
        return { text: "YUM!", bg: "#ec4899", fg: "#ffffff", len: 22 };
      case "eureka":
        return { text: "MAX!", bg: "#f59e0b", fg: INK, len: 22 };
      case "spiral":
        return { text: "OOM", bg: "#991b1b", fg: "#ffffff", len: undefined };
      case "smug-relief":
        return { text: "11GB", bg: "#16a34a", fg: "#ffffff", len: 22 };
      case "waiting":
        return { text: "FEED", bg: "#f59e0b", fg: INK, len: 22 };
      case "frustrated":
        return { text: "99+", bg: "#b91c1c", fg: "#ffffff", len: undefined };
      default:
        return { text: "99+", bg: "#EA4335", fg: "#ffffff", len: undefined };
    }
  };

  const sparks = (): ReadonlyArray<readonly [number, number, number, string]> => {
    switch (m()) {
      case "thinking":
      case "working":
        return [
          [100, 70, 3.4, "#4ade80"], [114, 64, 2.8, "#facc15"], [124, 74, 2.4, "#4ade80"], [104, 106, 3, "#facc15"], [120, 108, 2.6, "#4ade80"],
        ];
      case "eureka":
        return [
          [100, 68, 3.6, "#facc15"], [116, 60, 3, "#4ade80"], [124, 74, 2.6, "#facc15"], [106, 106, 3.2, "#4ade80"], [122, 110, 2.6, "#facc15"],
        ];
      case "hyped":
        return [
          [98, 68, 4, "#4ade80"], [112, 60, 3.4, "#facc15"], [125, 70, 3, "#22d3ee"], [102, 106, 3.6, "#facc15"], [118, 112, 3, "#4ade80"], [20, 108, 3, "#facc15"],
        ];
      case "spiral":
        return [
          [100, 64, 3.6, "#f87171"], [116, 58, 3, "#facc15"], [125, 72, 2.6, "#4ade80"], [106, 110, 3.2, "#f87171"], [16, 70, 2.6, "#facc15"],
        ];
      case "frustrated":
        return [
          [100, 68, 3.4, "#ef4444"], [114, 62, 2.8, "#facc15"], [124, 74, 2.4, "#ef4444"], [104, 106, 3, "#facc15"], [120, 110, 2.6, "#ef4444"],
        ];
      default:
        return [];
    }
  };

  const fingers = (() => {
    let d = "";
    for (let x = 46; x < 127; x += 2.7) d += `M ${n2(x)} 92 L ${n2(x)} 95.4 `;
    return d;
  })();

  const IrisCore = (p: { r: number; pr: number; star?: boolean; burst?: boolean }) => (
    <>
      <circle cx={EYE_X} cy={EYE_Y} r={p.r} fill={url("iris")} stroke="#1e3a8a" stroke-width="1.5" />
      <path
        d={`M ${EYE_X} ${n2(EYE_Y - p.r + 1.5)} L ${EYE_X} ${n2(EYE_Y - p.pr - 1)} M ${n2(EYE_X + p.r - 1.5)} ${EYE_Y} L ${n2(EYE_X + p.pr + 1)} ${EYE_Y} M ${EYE_X} ${n2(EYE_Y + p.r - 1.5)} L ${EYE_X} ${n2(EYE_Y + p.pr + 1)} M ${n2(EYE_X - p.r + 1.5)} ${EYE_Y} L ${n2(EYE_X - p.pr - 1)} ${EYE_Y}`}
        stroke="#bfdbfe"
        stroke-opacity="0.55"
        stroke-width="0.9"
      />
      <Show when={p.burst}>
        <path
          d={starPath(EYE_X, EYE_Y, p.r - 1.2, p.pr * 0.7, 8)}
          fill="#fde047"
          fill-opacity="0.85"
          stroke="#b45309"
          stroke-width="0.8"
        />
      </Show>
      <Show
        when={p.star}
        fallback={<circle cx={EYE_X} cy={EYE_Y} r={p.pr} fill={INK} />}
      >
        <path class="tp-spark" d={starPath(EYE_X, EYE_Y, p.pr + 2.4, p.pr * 0.55)} fill="#fde047" stroke="#92400e" stroke-width="1" />
      </Show>
      <circle cx={n2(EYE_X + p.r * 0.3)} cy={n2(EYE_Y - p.r * 0.32)} r={n2(Math.max(1.4, p.r * 0.2))} fill="#ffffff" />
      <circle cx={n2(EYE_X - p.r * 0.32)} cy={n2(EYE_Y + p.r * 0.36)} r="1" fill="#ffffff" fill-opacity="0.9" />
    </>
  );

  return (
    <g class="tp-body">
      <defs>
        <linearGradient id={id("red")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ff6b5e" />
          <stop offset="0.5" stop-color="#EA4335" />
          <stop offset="1" stop-color="#b3261e" />
        </linearGradient>
        <linearGradient id={id("green")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#4ccf73" />
          <stop offset="0.6" stop-color="#34A853" />
          <stop offset="1" stop-color="#1e7e3c" />
        </linearGradient>
        <linearGradient id={id("yellow")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fde68a" />
          <stop offset="0.35" stop-color="#FBBC05" />
          <stop offset="1" stop-color="#c98a00" />
        </linearGradient>
        <radialGradient id={id("iris")} cx="0.4" cy="0.36" r="0.7">
          <stop offset="0" stop-color="#93c5fd" />
          <stop offset="0.55" stop-color="#4285F4" />
          <stop offset="1" stop-color="#1d4ed8" />
        </radialGradient>
        <radialGradient id={id("sclera")} cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.75" stop-color="#f1f5f9" />
          <stop offset="1" stop-color="#cbd5e1" />
        </radialGradient>
        <radialGradient id={id("bloodshot")} cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.7" stop-color="#fee2e2" />
          <stop offset="1" stop-color="#fca5a5" />
        </radialGradient>
        <linearGradient id={id("pcb")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#22c55e" />
          <stop offset="1" stop-color="#166534" />
        </linearGradient>
        <linearGradient id={id("visor")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#38bdf8" />
          <stop offset="0.5" stop-color="#1d4ed8" />
          <stop offset="1" stop-color="#0f172a" />
        </linearGradient>
        <linearGradient id={id("lid")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ff6b5e" />
          <stop offset="1" stop-color="#b3261e" />
        </linearGradient>
        <clipPath id={id("upper")}>
          <path d={CH_UPPER} />
        </clipPath>
        <clipPath id={id("lowerclip")}>
          <path d={CH_LOWER} />
        </clipPath>
        <clipPath id={id("eye")}>
          <circle cx={EYE_X} cy={EYE_Y} r="20.6" />
        </clipPath>
      </defs>

      {/* mouth interior + tongue */}
      <path d="M 27 79 L 90 79 L 89.8 96 Q 91 117 58.25 119.5 Q 25.5 117 27 96 Z" fill="#2a0710" />
      <path d="M 38 106 Q 62 96 88 104 Q 72 116 38 106 Z" fill="#db2777" stroke={INK} stroke-width="1.4" />

      {/* 64GB DDR5 stick */}
      <g transform={m() === "spiral" ? "rotate(-14 90 88)" : undefined}>
        <rect x="44" y="80.5" width="84" height="15" rx="1.6" fill={url("pcb")} stroke={INK} stroke-width="2.1" />
        <path d="M 47 90.5 L 91 90.5 M 92 82 L 92 90" stroke="#86efac" stroke-opacity="0.5" stroke-width="0.7" />
        <rect x="48" y="82.4" width="8.4" height="7" rx="0.8" fill="#111827" stroke="#000000" stroke-width="0.8" />
        <rect x="58.5" y="82.4" width="8.4" height="7" rx="0.8" fill="#111827" stroke="#000000" stroke-width="0.8" />
        <rect x="69" y="82.4" width="8.4" height="7" rx="0.8" fill="#111827" stroke="#000000" stroke-width="0.8" />
        <rect x="79.5" y="82.4" width="8.4" height="7" rx="0.8" fill="#111827" stroke="#000000" stroke-width="0.8" />
        <rect x="120" y="82.4" width="6.4" height="7" rx="0.8" fill="#111827" stroke="#000000" stroke-width="0.8" />
        <path d="M 49.5 83.6 L 54 83.6 M 121.2 83.6 L 125 83.6" stroke="#4b5563" stroke-width="0.8" />
        <rect x="93" y="82" width="25" height="8.6" rx="1.8" fill="#052e16" stroke="#4ade80" stroke-width="0.9" />
        <text x="105.5" y="88.7" text-anchor="middle" font-family={MONO} font-size="7" font-weight="900" fill="#4ade80" textLength="20" lengthAdjust="spacingAndGlyphs">
          64GB
        </text>
        <rect x="44.8" y="91.6" width="82.4" height="3.6" fill="#eab308" />
        <path d={fingers} stroke="#a16207" stroke-width="0.7" />
        <rect x="104" y="92.4" width="2.2" height="3.4" fill="#2a0710" />
        <rect x="44" y="80.5" width="84" height="15" rx="1.6" fill="none" stroke={INK} stroke-width="2.1" />
      </g>

      {/* hinged lower jaw (yellow) */}
      <g transform={jawStatic()}>
        <g class={jawClass()}>
          {LOWER_FANGS.map(([x, h]) => (
            <path d={fangPath(x, 96.5, h, -1)} fill="#ffffff" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
          ))}
          <path d={CH_LOWER} fill={url("yellow")} stroke={INK} stroke-width="2.6" stroke-linejoin="round" />
          <g clip-path={url("lowerclip")}>
            <path d="M 27 97.6 L 90 97.6" stroke="#7c2d12" stroke-width="3" stroke-opacity="0.55" />
            <path d="M 35 106 Q 58 113 84 105" fill="none" stroke="#fef3c7" stroke-opacity="0.7" stroke-width="1.8" stroke-linecap="round" />
            <path d="M 64 116 L 68 112 M 70 116 L 74 112 M 76 114.5 L 80 110.5" stroke={INK} stroke-opacity="0.22" stroke-width="0.9" />
          </g>
          <path d={CH_LOWER} fill="none" stroke={INK} stroke-width="2.6" stroke-linejoin="round" />
        </g>
      </g>

      {/* upper jaw (red + green Chrome wedges) */}
      <g clip-path={url("upper")}>
        <rect x="10" y="6" width="90" height="80" fill={url("red")} />
        <path d={`M ${EYE_X} ${EYE_Y} L 8 30 L 8 84 L ${EYE_X} 84 Z`} fill={url("green")} />
        <circle cx="58" cy="52" r="39.5" fill="none" stroke="#000000" stroke-opacity="0.16" stroke-width="5" />
        <path d="M 27.5 78.6 L 89 78.6" stroke="#7f1d1d" stroke-width="3" stroke-opacity="0.6" />
        <path d="M 30 70 L 34 66 M 33 74 L 38 69 M 82 70 L 78 66 M 79 74 L 75 70" stroke={INK} stroke-opacity="0.2" stroke-width="0.9" />
      </g>
      <path d={`M ${EYE_X} ${EYE_Y} L 16.5 33 M ${EYE_X} ${EYE_Y} L ${EYE_X} 79.5`} stroke={INK} stroke-width="1.7" />
      <path d="M 24 44 A 35 35 0 0 1 50 15.5" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="3.2" stroke-linecap="round" />
      <path d={CH_UPPER} fill="none" stroke={INK} stroke-width="2.7" stroke-linejoin="round" />
      {UPPER_FANGS.map(([x, h]) => (
        <path d={fangPath(x, 79.5, h, 1)} fill="#ffffff" stroke={INK} stroke-width="1.5" stroke-linejoin="round" />
      ))}
      <path d="M 29 80.6 L 87 80.6" stroke="#cbd5e1" stroke-width="0.8" stroke-opacity="0.8" />

      {/* hinge bolt */}
      <circle cx="28" cy="89" r="3.6" fill="#cbd5e1" stroke={INK} stroke-width="1.7" />
      <path d="M 26 89 L 30 89" stroke={INK} stroke-width="1.2" />

      {/* --------------------------------------------- CORE EYE */}
      <circle cx={EYE_X} cy={EYE_Y} r="21.5" fill={m() === "spiral" ? url("bloodshot") : url("sclera")} stroke={INK} stroke-width="2.6" />
      <Switch>
        <Match when={m() === "spiral"}>
          <path
            d="M 38 42 L 43.5 44 L 42 47.5 M 39.5 55 L 45 52.5 M 78 41 L 72.5 43.5 L 74.5 47 M 76.5 56 L 71.5 53 L 73 50 M 52 26.5 L 54 31.5 M 64 66 L 62 61.5 L 64.5 59"
            fill="none"
            stroke="#dc2626"
            stroke-width="1.2"
            stroke-linecap="round"
          />
          <g class="tp-twitch">
            <IrisCore r={9.6} pr={2.2} />
          </g>
          <Sweat x={96} y={30} />
        </Match>

        <Match when={m() === "smug-relief"}>
          <IrisCore r={12.5} pr={5} />
          <path d="M 18 45 L 31 44 M 85 44 L 98 45" stroke={INK} stroke-width="2.4" stroke-linecap="round" />
          <path d="M 30.5 39.5 Q 58 33.5 85.5 39.5 L 84 52.5 Q 58 58.5 32 52.5 Z" fill={url("visor")} stroke={INK} stroke-width="2.3" stroke-linejoin="round" />
          <path d="M 33 41.6 Q 58 36.4 83 41.6" fill="none" stroke="#67e8f9" stroke-width="1.4" stroke-linecap="round" />
          <path d="M 38 45 L 50 43.4 M 42 49 L 47 48.4" stroke="#ffffff" stroke-opacity="0.8" stroke-width="1.6" stroke-linecap="round" />
          <Sparkle x={88} y={28} r={4.4} fill="#67e8f9" />
        </Match>

        <Match when={m() === "detective"}>
          <g class="tp-pupil-group" data-cx={EYE_X} data-cy={EYE_Y}>
            <IrisCore r={11} pr={3} />
          </g>
          <g clip-path={url("eye")}>
            <path d="M 30 18 L 90 18 L 90 43.5 L 30 41.5 Z" fill={url("lid")} />
            <path d="M 30 55.5 L 90 54 L 90 74 L 30 74 Z" fill={url("lid")} />
          </g>
          <path d="M 35 41.7 L 81.5 43.4 M 35.5 55.4 L 81 54.2" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
          <path d="M 63 48 L 104 86" stroke="#ef4444" stroke-width="1.1" stroke-dasharray="2.2 1.8" stroke-opacity="0.9" />
          <circle cx="105.5" cy="86.3" r="5.6" fill="none" stroke="#ef4444" stroke-width="1" />
          <path d="M 105.5 79 L 105.5 81.4 M 105.5 91.2 L 105.5 93.6 M 98.2 86.3 L 100.6 86.3 M 110.4 86.3 L 112.8 86.3" stroke="#ef4444" stroke-width="1" />
        </Match>

        <Match when={m() === "frustrated"}>
          <g class="tp-pupil-group" data-cx={EYE_X} data-cy={EYE_Y}>
            <IrisCore r={11.5} pr={4} />
          </g>
          <g clip-path={url("eye")}>
            <path d="M 30 18 L 90 18 L 90 54 L 30 32 Z" fill={url("lid")} />
          </g>
          <path d="M 32 31.5 L 85 52.5" stroke={INK} stroke-width="3.4" stroke-linecap="round" />
          <AngerMark x={92} y={24} s={1.1} />
        </Match>

        <Match when={m() === "double-take"}>
          <circle cx={EYE_X} cy={EYE_Y} r="21.5" fill="none" stroke={INK} stroke-width="2.6" />
          <g class="tp-pupil-group" data-cx={EYE_X} data-cy={EYE_Y}>
            <IrisCore r={9} pr={3.2} />
          </g>
          <path d="M 33 21 Q 58 7 83 21" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
          <path d="M 38 18.6 Q 58 9.4 78 18.6" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.2" stroke-linecap="round" />
          <path d="M 96 18 L 100 10 M 104 24 L 112 20 M 100 32 L 108 33" stroke={INK} stroke-width="2.2" stroke-linecap="round" />
        </Match>

        <Match when={m() === "hyped"}>
          <IrisCore r={12.5} pr={4.4} star />
          <Heart x={108} y={26} s={3.4} />
          <Heart x={122} y={44} s={2.8} fill="#fb7185" />
          <Heart x={96} y={14} s={2.4} fill="#f472b6" />
        </Match>

        <Match when={m() === "eureka"}>
          <IrisCore r={13} pr={3.6} burst star />
          <circle class="tp-flash" cx="104" cy="26" r="7" fill="none" stroke="#fde047" stroke-width="1.6" />
          <path class="tp-spark" d={starPath(104, 26, 6.6, 2.8)} fill="#fde047" stroke={INK} stroke-width="1.3" stroke-linejoin="round" />
        </Match>

        <Match when={m() === "waiting"}>
          <g class="tp-pupil-group" data-cx={EYE_X} data-cy={EYE_Y}>
            <IrisCore r={13.5} pr={5.6} />
            <circle cx="62" cy="40.5" r="2.8" fill="#ffffff" />
          </g>
          <path d="M 38 23 Q 47 17.5 56 21" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
          <path d="M 60 21 Q 69 17.5 78 23" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
        </Match>

        {/* idle / thinking / working */}
        <Match when={true}>
          <g class="tp-pupil-group" data-cx={EYE_X} data-cy={EYE_Y}>
            <IrisCore r={12.5} pr={5.2} />
          </g>
          <Show when={m() === "thinking"}>
            <path d="M 60 21.5 Q 70 16 80 22" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" />
          </Show>
        </Match>
      </Switch>

      {/* flying data sparks */}
      {sparks().map(([x, y, r, c]) => (
        <Sparkle x={x} y={y} r={n2(r * 1.35)} fill={c} />
      ))}
      <Show when={m() === "thinking" || m() === "working"}>
        <InkText x={113} y={120} size={6} fill="#4ade80" text="01" family={MONO} />
      </Show>

      {/* notification pill badge */}
      <g transform="translate(10 8)">
        <g class={m() === "double-take" || m() === "spiral" ? "tp-twitch" : undefined}>
          <rect x="0" y="0" width="32" height="15" rx="7.5" fill={badge().bg} stroke={INK} stroke-width="2.1" />
          <path d="M 6 3.6 L 22 3.6" stroke="#ffffff" stroke-opacity="0.5" stroke-width="1.2" stroke-linecap="round" />
          <text
            x="16"
            y="11"
            text-anchor="middle"
            font-family={SANS}
            font-size="9"
            font-weight="900"
            fill={badge().fg}
            textLength={badge().len}
            lengthAdjust={badge().len ? "spacingAndGlyphs" : undefined}
          >
            {badge().text}
          </text>
        </g>
      </g>
    </g>
  );
}
