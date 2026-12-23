"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface OpenLateProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What the sign says. A new line starts a new row of tube. Accents work too. */
  text?: string;
  /** One color for each line, and one for the frame at the end. */
  colors?: string[];
  /** A tube that runs around the words. */
  frame?: boolean;
  /** Which letter has a loose wire and stutters now and then, counted from 1. 0 for none. */
  loose?: number;
  /** Whether it is on. Leave it out, and the chain takes care of it. */
  on?: boolean;
  onOnChange?: (on: boolean) => void;
  /** The chain to pull. `false` leaves it out. */
  chain?: boolean;
}

const DEFAULT_COLORS = ["#ff4a3d", "#ff9d4d", "#3fd0ff"];

/** An alphabet bent from glass: width, then one path for each piece of tube. Letters stand 100 tall. */
const GLASS: Record<string, [number, ...string[]]> = {
  A: [64, "M0 100 27 8Q32-7 37 8L64 100", "M17 66H47"],
  B: [55, "M0 100V0H28A23 23 0 0 1 28 46H9", "M28 46A27 27 0 0 1 28 100H9"],
  C: [58, "M57 25C53 8 43 0 29 0 12 0 0 12 0 31V69C0 88 12 100 29 100 43 100 53 92 57 75"],
  D: [60, "M9 0H24C48 0 60 14 60 37V63C60 86 48 100 24 100H0V0"],
  E: [48, "M48 0H0V100H48", "M9 49H40"],
  F: [46, "M46 0H0V100", "M9 49H38"],
  G: [61, "M59 24C54 8 44 0 30 0 12 0 0 12 0 31V69C0 88 12 100 30 100S61 88 61 69V54H37"],
  H: [58, "M0 0V100", "M58 0V100", "M9 50H49"],
  I: [0, "M0 0V100"],
  J: [42, "M42 0V71C42 89 34 100 21 100 9 100 2 93 0 80"],
  K: [55, "M0 0V100", "M53 0 9 54", "M24 47 55 100"],
  L: [45, "M0 0V100H45"],
  M: [74, "M0 100V0L37 64 74 0V100"],
  N: [60, "M0 100V0L60 100V0"],
  O: [64, "M30 0C12 0 0 12 0 32V68C0 88 13 100 32 100S64 88 64 68V32C64 13 52 1 36 0"],
  P: [54, "M0 100V0H28A26 26 0 0 1 28 52H9"],
  Q: [64, "M30 0C12 0 0 12 0 32V68C0 88 13 100 32 100S64 88 64 68V32C64 13 52 1 36 0", "M38 72 64 106"],
  R: [56, "M0 100V0H28A25 25 0 0 1 28 50H9", "M30 57 56 100"],
  S: [54, "M52 21C48 7 39 0 27 0 11 0 1 9 1 24 1 41 14 46 27 50S54 59 54 76C54 91 43 100 27 100 13 100 4 93 0 79"],
  T: [58, "M0 0H58", "M29 9V100"],
  U: [60, "M0 0V68C0 88 12 100 30 100S60 88 60 68V0"],
  V: [64, "M0 0 27 92Q32 107 37 92L64 0"],
  W: [92, "M0 0 20 92Q24 105 28 92L46 28 64 92Q68 105 72 92L92 0"],
  X: [60, "M0 0 60 100", "M60 0 35 42", "M25 58 0 100"],
  Y: [60, "M0 0 30 48 60 0", "M30 57V100"],
  Z: [54, "M0 0H54L0 100H54"],
  0: [56, "M26 0C10 0 0 12 0 30V70C0 88 11 100 28 100S56 88 56 70V30C56 13 46 1 32 0"],
  1: [18, "M0 18 18 0V100"],
  2: [54, "M2 25C4 9 14 0 28 0 43 0 54 10 54 26 54 50 10 62 0 100H54"],
  3: [54, "M2 0H50L25 40C43 40 54 51 54 69 54 88 42 100 26 100 12 100 3 92 0 78"],
  4: [56, "M42 100V0L0 70H56"],
  5: [54, "M50 0H8L4 46C11 40 18 37 27 37 44 37 54 50 54 68 54 87 43 100 26 100 12 100 3 92 0 79"],
  6: [54, "M46 2C18 13 0 38 0 68 0 88 11 100 27 100S54 88 54 70 43 41 27 41C15 41 6 48 2 60"],
  7: [52, "M0 0H52L16 100"],
  8: [54, "M27 47C13 47 4 37 4 24S13 0 27 0 50 11 50 24 41 47 27 47C11 47 0 59 0 75S11 100 27 100 54 91 54 75 43 47 27 47"],
  9: [54, "M8 98C36 87 54 62 54 32 54 12 43 0 27 0S0 12 0 30 11 59 27 59C39 59 48 52 52 40"],
  "&": [62, "M62 100 15 37C4 22 11 0 29 0S50 24 36 34L17 47C-7 62 0 100 28 100 46 100 57 84 59 60"],
  "!": [0, "M0 0V66", "M0 95V100"],
  "?": [51, "M0 22C2 8 12 0 25 0 40 0 51 10 51 25 51 45 26 46 26 70", "M26 95V100"],
  ".": [0, "M0 97V100"],
  ",": [6, "M6 94 0 112"],
  ":": [0, "M0 32V36", "M0 82V86"],
  "'": [0, "M0 0V18"],
  "-": [28, "M0 52H28"],
  "+": [40, "M0 52H40", "M20 32V72"],
  "/": [36, "M36 0 0 100"],
  "·": [0, "M0 50V53"],
};
/** What goes above and below, counted from the middle of the letter. */
const ACCENTS: Record<string, string> = {
  "\u0300": "M-9-32 5-16",
  "\u0301": "M9-32-5-16",
  "\u0302": "M-15-14 0-28 15-14",
  "\u0303": "M-16-17C-12-28-5-27 0-22S12-16 16-27",
  "\u0306": "M-15-29C-12-14 12-14 15-29",
  "\u0308": "M-11-22V-19M11-22V-19",
  "\u0309": "M-6-32C-3-38 9-37 8-29 7-23 0-23 0-15",
  "\u030a": "M0-14A9 9 0 1 1 1-14",
  "\u030c": "M-15-28 0-14 15-28",
  "\u0323": "M0 119V122",
  "\u0327": "M3 102C12 112 6 122-7 118",
};
const THICK = 7;
const SPACE = 21;

/** Bends one line of text. `at` is where each letter starts. */
function bend(line: string, space = SPACE) {
  let x = 0;
  const letters: { name: string; at: number; tubes: string[] }[] = [];
  for (const name of line.toLocaleUpperCase().match(/\P{M}\p{M}*/gu) ?? []) {
    if (!name.trim()) {
      x += 34;
      continue;
    }
    const [plain, ...marks] = name.replace("\u0110", "D\u0335").replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, "-").normalize("NFD");
    const [wide, ...glass] = GLASS[plain] ?? GLASS["?"];
    const tubes = glass.map((d) => ({ d, x: 0, y: 0 }));
    let high = 0;
    for (const mark of marks) {
      if (mark === "\u0335") tubes.push({ d: "M-11 50H22", x: 0, y: 0 });
      else if (mark === "\u031b") tubes.push({ d: "M0 9C12 8 16-2 11-14", x: wide - (plain === "O" ? 7 : -1), y: 0 });
      else if (ACCENTS[mark]) {
        // A second accent sits beside the first, up and to the right.
        tubes.push({ d: ACCENTS[mark], x: wide / 2 + high * 20, y: -high * 11 });
        if (mark < "\u0323") high++;
      }
    }
    letters.push({ name, at: x, tubes: tubes.map(({ d, x, y }) => (x || y ? `${x} ${y}|${d}` : `0 0|${d}`)) });
    x += wide + space;
  }
  const marks = line.normalize("NFD");
  return { letters, wide: Math.max(1, x - space), up: /[\u0300-\u030f]/.test(marks) ? 36 : 0, down: /[\u0323\u0327,]/.test(marks) ? 20 : 0 };
}

/** Always the same, but looks like chance. */
const chance = (seed: number) => Math.abs((Math.sin(seed * 127.1) * 43758.5) % 1);

/** One tile of painted brick, with the light coming from the upper left. */
const BRICKS = (() => {
  const [wide, high, rows] = [96, 32, 12];
  const all = Array.from({ length: rows * 8 }, (_, i) => {
    const [row, col] = [Math.floor(i / 8), i % 8];
    const x = col * wide + (row % 2 ? -wide / 2 : 0);
    const tone = 176 + Math.round(chance(i + 3) * 44);
    const box = (left: number) => `<rect x='${left + 3}' y='${row * high + 3}' width='${wide - 6}' height='${high - 6}' rx='3' fill='rgb(${tone},${tone - 7},${tone - 12})'/>`;
    return box(x) + (x < 0 ? box(x + wide * 8) : "");
  }).join("");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='768' height='384'><filter id='a' x='-2%' y='-2%' width='104%' height='104%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='.045 .07' numOctaves='5' seed='8' stitchTiles='stitch' result='n'/><feGaussianBlur in='SourceAlpha' stdDeviation='1.2'/><feComposite in2='n' operator='arithmetic' k2='.75' k3='.24'/><feDiffuseLighting surfaceScale='2.6' diffuseConstant='1.25' lighting-color='white' result='l'><feDistantLight azimuth='235' elevation='52'/></feDiffuseLighting><feFlood flood-color='rgb(128,122,118)'/><feMerge><feMergeNode/><feMergeNode in='SourceGraphic'/></feMerge><feComposite in2='l' operator='arithmetic' k1='1'/></filter><g filter='url(#a)'>${all}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
})();

/** A neon sign bent from your own words, on a wall it really lights. Pull the chain to switch it off. */
export function OpenLate({ text = "Open late", colors = DEFAULT_COLORS, frame = true, loose = 7, on, onOnChange, chain = true, className, style, ...props }: OpenLateProps) {
  const [own, setOwn] = React.useState(true);
  const [pulls, setPulls] = React.useState(0);
  const lit = on ?? own;

  const sign = React.useMemo(() => {
    const words = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const rows = words.map((line) => bend(line));
    // Every line is as wide as the first one, as far as that still looks like a letter.
    const across = Math.max(rows[0]?.wide ?? 1, ...rows.map(({ wide }) => wide * 0.4));
    const lines: { row: number; scale: number; x: number; y: number; letters: ((typeof rows)[0]["letters"][0] & { index: number })[] }[] = [];
    let [y, count] = [0, 1];
    for (const row of rows.keys()) {
      // Glass is as thick in a small letter as in a big one, so small letters stand further apart.
      const { letters, wide, up, down } = bend(words[row], SPACE * Math.max(1, Math.min(2.5, rows[row].wide / across)));
      const scale = Math.min(1.5, across / wide);
      const first = count;
      lines.push({ row, scale, x: (across - wide * scale) / 2, y: y + up * scale, letters: letters.map((letter, i) => ({ ...letter, index: first + i })) });
      count += letters.length;
      y += (100 + up + down) * scale + (row < rows.length - 1 ? 34 : 0);
    }
    const edge = frame ? 44 : 0;
    return { lines, edge, wide: across + edge * 2, tall: y + edge * 2 };
  }, [text, frame]);
  const { lines, edge, wide, tall } = sign;

  const color = (row: number) => colors[Math.min(row, Math.max(0, colors.length - 2))] ?? DEFAULT_COLORS[0];
  const around = colors.at(-1) ?? DEFAULT_COLORS[2];
  /** The same glass, drawn as thick as this layer needs it. */
  const glass = (thick: number, paint: (color: string) => string, live: boolean) => (
    <>
      {frame && (
        <g className={live ? "motion-safe:animate-[open-late-strike_900ms_linear_200ms_backwards]" : undefined}>
          <path d={`M${wide * 0.56} ${tall}H${wide - 34}Q${wide} ${tall} ${wide} ${tall - 34}V34Q${wide} 0 ${wide - 34} 0H34Q0 0 0 34V${tall - 34}Q0 ${tall} 34 ${tall}H${wide * 0.44}`} stroke={paint(around)} strokeWidth={thick} />
        </g>
      )}
      {lines.map(({ row, scale, x, y, letters }) => (
        <g key={row} transform={`translate(${(edge + x).toFixed(2)} ${(edge + y).toFixed(2)}) scale(${scale.toFixed(4)})`} stroke={paint(color(row))} strokeWidth={thick / scale}>
          {letters.map(({ index, at, tubes }) => (
            <g key={index} className={live ? "motion-safe:animate-[open-late-strike_900ms_linear_var(--wait)_backwards]" : undefined} style={{ "--wait": `${Math.round(chance(index) * 700)}ms` } as React.CSSProperties}>
              <g className={live && index === loose ? "motion-safe:animate-[open-late-loose_9s_linear_3s_infinite]" : undefined}>
                {tubes.map((tube, i) => {
                  const [by, d] = tube.split("|");
                  return <path key={i} d={d} transform={`translate(${at + Number(by.split(" ")[0])} ${by.split(" ")[1]})`} />;
                })}
              </g>
            </g>
          ))}
        </g>
      ))}
    </>
  );
  const sheet = { viewBox: `0 0 ${wide.toFixed(1)} ${tall.toFixed(1)}`, fill: "none", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "absolute inset-0 size-full overflow-visible" } as const;

  return (
    <div className={cn("relative isolate grid min-h-96 place-items-center overflow-hidden bg-[#131116] p-[8%] text-white", className)} style={style} {...props}>
      <style href="open-late" precedence="default">{`@keyframes open-late-strike{0%{opacity:0}9%{opacity:.85}15%{opacity:.12}48%{opacity:.18}54%{opacity:1}60%{opacity:.5}70%,to{opacity:1}}@keyframes open-late-loose{0%,90%,93.4%,96%,to{opacity:1}91%,92.6%{opacity:.16}94.6%{opacity:.45}}`}</style>
      <div aria-hidden className="absolute inset-0 -z-20" style={{ backgroundImage: BRICKS, backgroundSize: "576px" }} />
      {/* The light in the room, laid over the wall. What the sign adds to it is the sign itself, out of focus. */}
      <div aria-hidden className={cn("absolute inset-0 -z-10 grid place-items-center p-[8%] mix-blend-multiply transition-colors duration-500", lit ? "bg-[#211d28]" : "bg-[#3b3742]")}>
        <div className="@container relative w-full max-w-4xl" style={{ aspectRatio: `${wide} / ${tall}` }}>
          {lit && (
            <div className="absolute inset-0" style={{ "--u": `calc(100cqw / ${wide.toFixed(1)})` } as React.CSSProperties}>
              {[[80, 34, 0.7], [26, 20, 0.8], [8, 14, 0.85]].map(([far, thick, much]) => (
                <svg key={far} {...sheet} className={cn(sheet.className, "mix-blend-plus-lighter")} style={{ filter: `blur(calc(var(--u) * ${far}))`, opacity: much }}>
                  {glass(thick, (one) => one, true)}
                </svg>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="@container relative w-full max-w-4xl" style={{ aspectRatio: `${wide} / ${tall}`, "--u": `calc(100cqw / ${wide.toFixed(1)})` } as React.CSSProperties}>
        <p className="sr-only">{text}</p>
        {/* Its shadow, then the cold glass. */}
        <svg {...sheet} className={cn(sheet.className, "translate-y-[2.5%] opacity-50 blur-xs")}>{glass(THICK, () => "#000", false)}</svg>
        <svg {...sheet}>
          {glass(THICK + 1.2, () => "#77727e", false)}
          {glass(THICK - 1.6, () => "#a9a4b0", false)}
          <g transform="translate(-1 -1.4)">{glass(1.3, () => "#f3f1f6", false)}</g>
        </svg>
        {lit && (
          <>
            <svg {...sheet}>
              {glass(THICK + 1.6, (one) => one, true)}
              {glass(THICK - 1, (one) => `color-mix(in oklab, ${one}, white 42%)`, true)}
            </svg>
            <svg {...sheet} style={{ filter: "blur(0.6px)" }}>{glass(THICK * 0.42, (one) => `color-mix(in oklab, ${one}, white 88%)`, true)}</svg>
          </>
        )}
        {chain && (
          <button
            type="button"
            aria-label="Light"
            aria-pressed={lit}
            onClick={() => {
              setPulls(pulls + 1);
              if (on === undefined) setOwn(!lit);
              onOnChange?.(!lit);
            }}
            className="group absolute top-full right-[14%] -mt-1 flex w-11 justify-center rounded-full pb-3 outline-none"
          >
            <span key={pulls} className={cn("flex origin-top flex-col items-center transition-[rotate] duration-500 ease-out group-hover:rotate-3", pulls > 0 && "motion-safe:animate-[open-late-pull_620ms_ease-out]")}>
              <span className="h-14 border-l-3 border-dotted border-[#b9b3bf]" />
              <span className="h-5 w-2.5 rounded-t-xs rounded-b-full bg-linear-to-b from-[#e9e5ee] to-[#8b8593] group-focus-visible:ring-3 group-focus-visible:ring-white" />
            </span>
            <style href="open-late-pull" precedence="default">{`@keyframes open-late-pull{0%{translate:0 0}22%{translate:0 14px}48%{translate:0 -5px}72%{translate:0 2px}to{translate:0 0}}`}</style>
          </button>
        )}
      </div>
    </div>
  );
}
