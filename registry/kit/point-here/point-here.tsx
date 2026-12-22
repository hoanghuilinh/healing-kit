"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export type CodeLevel = "L" | "M" | "Q" | "H";

export interface PointHereProps extends Omit<React.ComponentProps<"figure">, "children"> {
  /** What the code holds. A link also opens when the code is pressed, since nobody can scan their own screen. */
  value: string;
  /** How round the marks are, from 0 to 1. */
  round?: number;
  /** Color of the marks. Keep it dark, cameras look for dark on light. */
  ink?: string;
  /** Color behind the marks. */
  paper?: string;
  /** How much may wear off before it stops working: 7, 15, 25 or 30 percent. */
  level?: CodeLevel;
  /** A small mark for the middle, such as a logo. The code then uses the strongest level. */
  children?: React.ReactNode;
  /** Name for screen readers. */
  label?: string;
}

/** Marks with a rounded corner wherever nothing touches it, so neighbors flow together. */
function marksPath(size: number, on: (x: number, y: number) => boolean, round: number) {
  const r = round / 2;
  let path = "";
  const corner = (x: number, y: number, dx: number, dy: number) => (r ? `a${r} ${r} 0 0 1 ${x * r} ${y * r}` : `l${dx} ${dy}`);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [up, right, down, left] = [on(x, y - 1), on(x + 1, y), on(x, y + 1), on(x - 1, y)];
      if (on(x, y)) {
        const [tl, tr, br, bl] = [up || left, up || right, down || right, down || left].map((touched) => (touched ? 0 : r));
        path += `M${x + tl} ${y}H${x + 1 - tr}${tr ? corner(1, 1, 0, 0) : ""}V${y + 1 - br}${br ? corner(-1, 1, 0, 0) : ""}H${x + bl}${bl ? corner(-1, -1, 0, 0) : ""}V${y + tl}${tl ? corner(1, -1, 0, 0) : ""}z`;
      } else if (r) {
        // The inside of a bend gets a little ink, the way two drops join.
        const s = r * 0.7;
        if (up && left && on(x - 1, y - 1)) path += `M${x} ${y}h${s}a${s} ${s} 0 0 0 ${-s} ${s}z`;
        if (up && right && on(x + 1, y - 1)) path += `M${x + 1} ${y}v${s}a${s} ${s} 0 0 0 ${-s} ${-s}z`;
        if (down && right && on(x + 1, y + 1)) path += `M${x + 1} ${y + 1}h${-s}a${s} ${s} 0 0 0 ${s} ${-s}z`;
        if (down && left && on(x - 1, y + 1)) path += `M${x} ${y + 1}v${-s}a${s} ${s} 0 0 0 ${s} ${s}z`;
      }
    }
  }
  return path;
}

/** A code for a phone camera, with marks that flow together and room for your logo. */
export function PointHere({ value, round = 0.9, ink = "#171717", paper = "#ffffff", level = "M", children, label, className, style, ...props }: PointHereProps) {
  const [was, setWas] = React.useState(value);
  const middle = children !== undefined && children !== null;
  const link = /^https?:\/\//i.test(value);

  const draw = (text: string) => {
    const cells = encode(text, middle ? "H" : level);
    const size = cells.length;
    // An odd number of cells, so the hole sits on the middle one.
    const hole = middle ? Math.ceil(size * 0.22) | 1 : 0;
    const from = (size - hole) / 2;
    const eye = (x: number, y: number) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && cells[y][x] && !eye(x, y) && !(hole && x >= from && x < from + hole && y >= from && y < from + hole);
    return { size, hole, path: marksPath(size, on, Math.min(1, Math.max(0, round))) };
  };
  const picture = (text: string) => {
    const { size, hole, path } = draw(text);
    const soft = Math.min(1, Math.max(0, round));
    return (
      <>
        <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} className="block size-full" xmlns="http://www.w3.org/2000/svg">
          <rect x="-2" y="-2" width={size + 4} height={size + 4} fill={paper} />
          <path d={path} fill={ink} />
          {[
            [0, 0],
            [size - 7, 0],
            [0, size - 7],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <rect x={x + 0.5} y={y + 0.5} width="6" height="6" rx={soft * 2} fill="none" stroke={ink} />
              <rect x={x + 2} y={y + 2} width="3" height="3" rx={soft * 1.1} fill={ink} />
            </g>
          ))}
        </svg>
        {middle && (
          <span data-middle="" className="absolute top-1/2 left-1/2 grid -translate-1/2 place-items-center [&>*]:size-full" style={{ color: ink, width: `${((hole - 0.8) / (size + 4)) * 100}%`, aspectRatio: 1 }}>
            {children}
          </span>
        )}
      </>
    );
  };

  const code = (
    <span role="img" aria-label={label ?? `Code for ${value}`} className="relative block aspect-square w-full overflow-hidden rounded-[inherit]">
      {was !== value && <span className="absolute inset-0">{picture(was)}</span>}
      <span
        key={value}
        data-code=""
        onTransitionEnd={() => setWas(value)}
        className="absolute inset-0 transition-[clip-path] duration-500 ease-out [clip-path:circle(75%)] motion-reduce:transition-none starting:[clip-path:circle(0%)]"
      >
        {picture(value)}
      </span>
    </span>
  );
  return (
    <figure className={cn("w-56 rounded-2xl", className)} style={{ background: paper, ...style }} {...props}>
      {link ? (
        <a href={value} className="block rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background">
          {code}
        </a>
      ) : (
        code
      )}
    </figure>
  );
}

/** Saves the code inside an element as a file. SVG for print, PNG for everything else. */
export async function saveCode(element: HTMLElement, name = "code", kind: "svg" | "png" = "svg", pixels = 1200) {
  const layer = element.querySelector("[data-code]");
  const svg = layer?.querySelector("svg")?.cloneNode(true) as SVGSVGElement | undefined;
  if (!layer || !svg) return;
  const logo = layer.querySelector("[data-middle] svg");
  if (logo) {
    const [frame, box] = [layer.getBoundingClientRect(), logo.getBoundingClientRect()];
    const view = svg.viewBox.baseVal;
    const mark = logo.cloneNode(true) as SVGSVGElement;
    const scale = view.width / frame.width;
    Object.entries({ x: view.x + (box.x - frame.x) * scale, y: view.y + (box.y - frame.y) * scale, width: box.width * scale, height: box.height * scale }).forEach(([key, number]) => mark.setAttribute(key, number.toFixed(3)));
    mark.setAttribute("color", getComputedStyle(logo).color);
    svg.append(mark);
  }
  svg.setAttribute("width", String(pixels));
  svg.setAttribute("height", String(pixels));
  let file = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
  if (kind === "png") {
    const image = new Image();
    image.src = URL.createObjectURL(file);
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: pixels, height: pixels });
    canvas.getContext("2d")!.drawImage(image, 0, 0, pixels, pixels);
    URL.revokeObjectURL(image.src);
    file = await new Promise((done) => canvas.toBlob((blob) => done(blob!), "image/png"));
  }
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: `${name}.${kind}` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* From here on: turning text into cells, after the QR code standard (ISO 18004), versions 1 to 20. */

/** For each level: its two bits, repair bytes in one block, and number of blocks, by version. */
const LEVELS: Record<CodeLevel, [number, number[], number[]]> = {
  L: [1, [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28], [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8]],
  M: [0, [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16]],
  Q: [3, [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30], [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20]],
  H: [2, [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28], [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25]],
};
const POWER = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  POWER[i] = POWER[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}

/** Bytes that let a camera repair the ones it could not read. */
function repair(data: number[], count: number) {
  let rule = [1];
  for (let i = 0; i < count; i++) {
    const next = [...rule, 0];
    rule.forEach((value, k) => value && (next[k + 1] ^= POWER[LOG[value] + i]));
    rule = next;
  }
  const rest = [...data, ...Array<number>(count).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i];
    if (lead) rule.forEach((value, k) => value && (rest[i + k] ^= POWER[LOG[value] + LOG[lead]]));
  }
  return rest.slice(data.length);
}

/** How many bytes fit in a code of this version, before any are set aside for repair. */
function room(version: number) {
  const steps = version > 1 ? Math.floor(version / 7) + 2 : 0;
  const taken = steps ? (25 * steps - 10) * steps - 55 + (version > 6 ? 36 : 0) : 0;
  return Math.floor(((16 * version + 128) * version + 64 - taken) / 8);
}

function encode(text: string, level: CodeLevel): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const [bits, perBlock, blockCount] = LEVELS[level];
  let version = 1;
  const holds = (v: number) => room(v) - perBlock[v - 1] * blockCount[v - 1];
  while (version <= 20 && holds(version) * 8 < 4 + (version > 9 ? 16 : 8) + bytes.length * 8) version++;
  if (version > 20) throw new Error(`Too long for one code: ${bytes.length} bytes at level ${level}.`);

  // The message: kind, length, text, then filler.
  const stream: number[] = [];
  const write = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) stream.push((value >> i) & 1);
  };
  write(4, 4);
  write(bytes.length, version > 9 ? 16 : 8);
  bytes.forEach((byte) => write(byte, 8));
  write(0, Math.min(4, holds(version) * 8 - stream.length));
  write(0, (8 - (stream.length % 8)) % 8);
  for (let i = 0; stream.length < holds(version) * 8; i++) write(i % 2 ? 17 : 236, 8);
  const message = Array.from({ length: stream.length / 8 }, (_, i) => stream.slice(i * 8, i * 8 + 8).reduce((sum, bit) => sum * 2 + bit, 0));

  // Split in blocks, each with its own repair bytes, then dealt out like cards.
  const [blocks, extra] = [blockCount[version - 1], perBlock[version - 1]];
  const short = Math.floor(message.length / blocks);
  const long = message.length % blocks;
  let at = 0;
  const parts = Array.from({ length: blocks }, (_, i) => message.slice(at, (at += short + (i >= blocks - long ? 1 : 0))));
  const repairs = parts.map((part) => repair(part, extra));
  const dealt: number[] = [];
  for (let i = 0; i <= short; i++) parts.forEach((part) => i < part.length && dealt.push(part[i]));
  for (let i = 0; i < extra; i++) repairs.forEach((part) => dealt.push(part[i]));

  // The parts every code has: three eyes, small targets, and two dotted rulers.
  const size = version * 4 + 17;
  const cells = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const fixed = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const put = (x: number, y: number, on: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    cells[y][x] = on;
    fixed[y][x] = true;
  };
  const target = (cx: number, cy: number, reach: number) => {
    for (let y = -reach; y <= reach; y++)
      for (let x = -reach; x <= reach; x++) {
        const ring = Math.max(Math.abs(x), Math.abs(y));
        put(cx + x, cy + y, reach === 4 ? ring !== 2 && ring !== 4 : ring !== 1);
      }
  };
  for (let i = 0; i < size; i++) {
    put(6, i, i % 2 === 0);
    put(i, 6, i % 2 === 0);
  }
  if (version > 1) {
    const many = Math.floor(version / 7) + 2;
    const step = Math.ceil((size - 13) / (many * 2 - 2)) * 2;
    const spots = [6, ...Array.from({ length: many - 1 }, (_, i) => size - 7 - (many - 2 - i) * step)];
    const last = many - 1;
    spots.forEach((x, i) => spots.forEach((y, k) => !((!i && !k) || (!i && k === last) || (i === last && !k)) && target(x, y, 2)));
  }
  for (const [x, y] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ])
    target(x, y, 4);
  const sign = (mask: number) => {
    const data = (bits << 3) | mask;
    let rest = data;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
    const word = ((data << 10) | rest) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const on = ((word >> i) & 1) === 1;
      put(8, i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, on);
      put(i < 8 ? size - 1 - i : i === 8 ? 7 : 14 - i, 8, on);
    }
    put(8, size - 8, true);
  };
  sign(0);
  if (version > 6) {
    let rest = version;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >> 11) * 0x1f25);
    const word = (version << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const [a, b] = [size - 11 + (i % 3), Math.floor(i / 3)];
      put(a, b, ((word >> i) & 1) === 1);
      put(b, a, ((word >> i) & 1) === 1);
    }
  }

  // The message snakes up and down in columns of two, from the right.
  let next = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let i = 0; i < size; i++) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (fixed[y][x]) continue;
        cells[y][x] = next < dealt.length * 8 && ((dealt[next >> 3] >> (7 - (next & 7))) & 1) === 1;
        next++;
      }
    }
  }

  // Eight patterns may be laid over it. The one with the fewest blotches is the easiest to read.
  const masks = [
    (x: number, y: number) => (x + y) % 2,
    (_: number, y: number) => y % 2,
    (x: number) => x % 3,
    (x: number, y: number) => (x + y) % 3,
    (x: number, y: number) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x: number, y: number) => ((x * y) % 2) + ((x * y) % 3),
    (x: number, y: number) => (((x * y) % 2) + ((x * y) % 3)) % 2,
    (x: number, y: number) => (((x + y) % 2) + ((x * y) % 3)) % 2,
  ];
  const lay = (mask: number) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && masks[mask](x, y) === 0) cells[y][x] = !cells[y][x];
  };
  const blotches = () => {
    let sum = 0;
    let dark = 0;
    for (const line of [cells, cells.map((_, x) => cells.map((row) => row[x]))]) {
      for (const row of line) {
        for (let i = 0, run = 0; i < size; i++) {
          run = i && row[i] === row[i - 1] ? run + 1 : 1;
          sum += run === 5 ? 3 : run > 5 ? 1 : 0;
        }
        const text = row.map(Number).join("");
        for (const eye of ["10111010000", "00001011101"]) for (let i = text.indexOf(eye); i >= 0; i = text.indexOf(eye, i + 1)) sum += 40;
      }
    }
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        dark += Number(cells[y][x]);
        if (x && y && cells[y][x] === cells[y][x - 1] && cells[y][x] === cells[y - 1][x] && cells[y][x] === cells[y - 1][x - 1]) sum += 3;
      }
    return sum + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
  };
  let [best, least] = [0, Infinity];
  for (let mask = 0; mask < 8; mask++) {
    lay(mask);
    sign(mask);
    const sum = blotches();
    if (sum < least) [best, least] = [mask, sum];
    lay(mask);
  }
  lay(best);
  sign(best);
  return cells;
}
