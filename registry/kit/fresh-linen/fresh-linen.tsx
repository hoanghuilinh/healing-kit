"use client";

import * as React from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface LinenPrint {
  /** Files from another site have to allow it (CORS). Otherwise the prints stay flat. */
  src: string;
  alt: string;
  /** Size of the file. Only its shape matters here. */
  width: number;
  height: number;
  title?: string;
  note?: string;
  href?: string;
}
export interface FreshLinenProps extends Omit<React.ComponentProps<"section">, "children"> {
  prints: LinenPrint[];
  /** What is on the line, for people who cannot see it. */
  label?: string;
  /** The print that hangs in the middle to begin with. */
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Side of a square print, in pixels. The other shapes get the same amount of cloth. */
  size?: number;
  /** 0 is a day without any. */
  wind?: number;
  /** Color of the pegs. */
  peg?: string;
  /** Color of the cloth where nothing is printed. */
  cloth?: string;
}

/** Room above the line, and the gap between two prints as a share of their size. */
const [LINE, GAP] = [52, 0.2];
/** How far away you stand. */
const DEEP = 1100;
/** Everything moves in steps this short, in seconds. */
const STEP = 1 / 480;
/** Points along the rope. */
const KNOTS = 49;
/** The pegs are a little closer together than the cloth is wide. */
const SLACK = 0.95;
/** How many pixels the cloth can be overstretched before a peg lets go. */
const HOLD = 74;

/** A print for each shape: as wide and as tall as it takes to use the same amount of cloth. */
const cut = ({ width, height }: LinenPrint) => ({ wide: Math.sqrt(width / height), tall: Math.sqrt(height / width) });
/** Where the middle of every print is along the line, and how long the line is before it starts over. */
function measure(prints: LinenPrint[]) {
  const homes: number[] = [];
  let along = 0;
  for (const print of prints) {
    const { wide } = cut(print);
    homes.push(along + (wide + GAP) / 2);
    along += wide + GAP;
  }
  return { homes, around: along };
}
const wrap = (value: number, around: number) => value - Math.round(value / around) * around;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

const VERTEX = `#version 300 es
in vec3 aAt, aTurn;
in vec2 aUv;
uniform vec2 uYard;
uniform vec3 uFall;
out vec3 vTurn;
out vec2 vUv;
out float vDeep;
void main() {
  vec2 p = aAt.xy;
  float deep = aAt.z;
  // A shadow is the same cloth flat on the wall, a little larger and out of focus.
  if (uFall.z > 0.) { p += uFall.xy * (1. + deep * .008) + (aUv - .5) * uFall.z * 2.; deep = 0.; }
  p = uYard * .5 + (p - uYard * .5) * (${DEEP}. / (${DEEP}. - deep));
  gl_Position = vec4(p.x / uYard.x * 2. - 1., 1. - p.y / uYard.y * 2., -deep / 600., 1.);
  vTurn = aTurn;
  vUv = aUv;
  vDeep = deep;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vTurn;
in vec2 vUv;
in float vDeep;
uniform sampler2D uPrint;
uniform vec3 uFall, uCloth, uPeg;
uniform vec2 uWide;
uniform float uKind, uInk, uNight, uPer;
out vec4 color;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float box(vec2 p, vec2 half_, float r) { p = abs(p) - half_ + r; return length(max(p, 0.)) + min(max(p.x, p.y), 0.) - r; }

vec4 linen() {
  vec3 n = normalize(vTurn);
  float side = n.z < 0. ? -1. : 1.;
  n *= side;
  vec2 at = vUv * uWide;
  vec2 rim = min(at, uWide - at);
  float edge = min(rim.x, rim.y);
  float along = rim.x < rim.y ? at.y : at.x;

  // Linen is never even: here and there a thread is thicker than the rest, for a good part of its length.
  float slubs = smoothstep(.6, 1., noise(vec2(at.x * .7, at.y * .022))) + smoothstep(.6, 1., noise(vec2(at.x * .022 + 50., at.y * .7)));
  float weave = noise(at * vec2(.9, .3)) + noise(at.yx * vec2(.9, .3) + 90.);
  vec3 raw = uCloth * (.985 + .03 * (weave - 1.) - .075 * slubs);
  float margin = min(uWide.x, uWide.y) * .055;
  float ink = smoothstep(-.6, .6, edge - margin) * uInk;
  vec3 dye = texture(uPrint, (at - margin) / (uWide - margin * 2.)).rgb;
  // Printed on one side. The other side shows what came through.
  vec3 c = mix(raw, raw * (dye * 1.06 + .015), ink * (side > 0. ? 1. : .38));
  // The hem is folded over, and sewn down.
  float hem = 1. - smoothstep(6., 6.8, edge);
  c *= 1. - .045 * hem;
  c *= 1. - .16 * smoothstep(.75, .2, abs(edge - 6.4)) * smoothstep(.3, .42, abs(fract(along / 5.) - .5));

  float sun = dot(n, normalize(vec3(-.55, -.5, .67)));
  float light = .6 + .52 * max(sun, 0.) + .1 * max(-sun, 0.);
  light *= 1. + clamp(vDeep, -70., 70.) * .0014;
  c *= light;
  c += .05 * pow(max(sun, 0.), 12.);
  c *= mix(vec3(1.), vec3(.8, .79, .8), uNight);
  return vec4(c, 1.);
}

vec4 rope() {
  float round_ = sqrt(max(0., 1. - vTurn.y * vTurn.y));
  float twist = sin(vTurn.x * 1.25 + vTurn.y * 1.5);
  vec3 c = mix(vec3(.72, .64, .5), vec3(.6, .56, .5), uNight) * (.55 + .5 * round_) * (.86 + .16 * twist);
  float a = smoothstep(1., .55, abs(vTurn.y));
  return vec4(c, 1.) * a;
}

vec4 peg() {
  vec2 p = vTurn.xy;
  float taper = 4.9 - .8 * smoothstep(6., 21., abs(p.y));
  float wood = box(p, vec2(taper, 20.), 1.8);
  float grain = noise(vec2(p.x * 1.5 + vTurn.z * 9., p.y * .12)) * .12;
  vec3 c = uPeg * (.82 + grain + .2 * smoothstep(4., -4., p.x));
  // The jaw has two notches, and the legs are cut at an angle.
  c *= 1. - .3 * smoothstep(1., .2, abs(p.y - 11.)) - .22 * smoothstep(.9, .2, abs(p.y + 12.5));
  float a = smoothstep(.55, -.55, wood * min(uPer, 2.) * .75);
  // The spring, wound around the middle.
  float wire = box(p - vec2(0., -2.5), vec2(6.6, 2.6), 1.3);
  float wound = smoothstep(.55, -.55, wire * min(uPer, 2.) * .75);
  vec3 steel = vec3(.62, .63, .65) * (.65 + .55 * abs(sin(p.x * 1.55))) * (1.1 - .1 * abs(p.y + 3.5));
  c = mix(c, steel, wound);
  c *= mix(vec3(1.), vec3(.8, .79, .8), uNight);
  a = max(a, wound);
  return vec4(c * a, a);
}

void main() {
  if (uKind == 0.) color = linen();
  else if (uKind == 1.) {
    vec2 rim = min(vUv, 1. - vUv) * (uWide + uFall.z * 2.) / (uFall.z * 2.);
    vec2 soft = smoothstep(0., 1., clamp(rim, 0., 1.));
    color = vec4(vec3(0.), soft.x * soft.y * mix(.14, .5, uNight));
  }
  else if (uKind == 2.) color = rope();
  else color = peg();
}`;

interface Peg {
  /** Which point of the top edge it holds, and where that is from the left. */
  at: number;
  x: number;
  on: boolean;
  /** How far a corner that came off is on its way back up, from 0 to 1. */
  back: number;
  from: [number, number, number];
  /** Where it flies when it comes off. */
  fly: { x: number; y: number; vx: number; vy: number; turn: number; spin: number } | null;
}
interface Cloth {
  wide: number;
  tall: number;
  across: number;
  down: number;
  at: Float32Array;
  was: Float32Array;
  turn: Float32Array;
  free: Float32Array;
  links: Uint16Array;
  rest: Float32Array;
  firm: Float32Array;
  /** Where every point is when the cloth hangs flat, from the middle of its top edge. */
  flat: Float32Array;
  /** Middle of the cloth: along the line, and in the yard. */
  home: number;
  x: number;
  awake: boolean;
  pegs: [Peg, Peg];
  sheet: WebGLVertexArrayObject;
  points: WebGLBuffer;
  data: Float32Array;
  count: number;
}

/** A piece of cloth: points in a grid, and the threads that keep them together. */
function weave(gl: WebGL2RenderingContext, wide: number, tall: number, home: number): Cloth {
  const step = Math.sqrt(wide * tall) / 15;
  const [across, down] = [Math.round(wide / step) + 1, Math.round(tall / step) + 1];
  const many = across * down;
  const links: number[] = [];
  const [rest, firm]: [number[], number[]] = [[], []];
  const link = (x: number, y: number, dx: number, dy: number, hard: number) => {
    const [u, v] = [x + dx, y + dy];
    if (u < 0 || u >= across || v >= down) return;
    links.push(y * across + x, v * across + u);
    rest.push(Math.hypot((dx * wide) / (across - 1), (dy * tall) / (down - 1)));
    firm.push(hard);
  };
  for (let y = 0; y < down; y++)
    for (let x = 0; x < across; x++) {
      link(x, y, 1, 0, 1);
      link(x, y, 0, 1, 1);
      link(x, y, 1, 1, 0.3);
      link(x, y, -1, 1, 0.3);
      link(x, y, 2, 0, 0.05);
      link(x, y, 0, 2, 0.05);
    }
  const uv = new Float32Array(many * 2);
  const faces: number[] = [];
  for (let i = 0; i < many; i++) {
    const [x, y] = [i % across, Math.floor(i / across)];
    uv.set([x / (across - 1), y / (down - 1)], i * 2);
    if (x < across - 1 && y < down - 1) faces.push(i, i + across, i + 1, i + 1, i + across, i + across + 1);
  }
  const sheet = gl.createVertexArray();
  gl.bindVertexArray(sheet);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
  const points = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, points);
  gl.bufferData(gl.ARRAY_BUFFER, many * 24, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.bindVertexArray(null);
  const peg = (at: number): Peg => ({ at, x: (at / (across - 1)) * wide, on: true, back: 1, from: [0, 0, 0], fly: null });
  return {
    wide,
    tall,
    across,
    down,
    at: new Float32Array(many * 3),
    was: new Float32Array(many * 3),
    turn: new Float32Array(many * 3),
    free: new Float32Array(many).fill(1),
    links: new Uint16Array(links),
    rest: new Float32Array(rest),
    firm: new Float32Array(firm),
    flat: uv.map((value, i) => (i % 2 ? value * tall : (value - 0.5) * wide * SLACK)),
    home,
    x: 0,
    awake: false,
    pegs: [peg(1), peg(across - 2)],
    sheet,
    points,
    data: new Float32Array(many * 6),
    count: faces.length,
  };
}

interface Weather {
  wind: number;
  peg: string;
  cloth: string;
}
const rgb = (color: string) => {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  pen.fillStyle = color;
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((value) => value / 255);
};

/** The yard: a rope over two pulleys, and everything on it. Returns null without WebGL2. */
function hang(yard: HTMLElement, prints: LinenPrint[], start: number, on: { arrive: (index: number) => void; ready: () => void; fail: () => void }) {
  const board = document.createElement("canvas");
  const gl = board.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  board.setAttribute("aria-hidden", "true");
  board.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0";
  const items = [...yard.querySelectorAll<HTMLElement>("li")];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  ["aAt", "aTurn", "aUv"].forEach((name, i) => gl.bindAttribLocation(program, i, name));
  gl.linkProgram(program);
  const places = new Map<string, WebGLUniformLocation | null>();
  const tell = (name: string, ...value: number[]) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    const place = places.get(name)!;
    if (value.length === 1) gl.uniform1f(place, value[0]);
    else if (value.length === 2) gl.uniform2fv(place, value);
    else gl.uniform3fv(place, value);
  };
  const strip = gl.createVertexArray();
  const strands = gl.createBuffer();
  gl.bindVertexArray(strip);
  gl.bindBuffer(gl.ARRAY_BUFFER, strands);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.bindVertexArray(null);

  const dyes: (WebGLTexture | null)[] = prints.map(() => null);
  const { homes, around } = measure(prints);
  let cloths: Cloth[] = [];
  let weather: Weather = { wind: 1, peg: "#d9b384", cloth: "#f6f1e7" };
  let colors = { peg: rgb(weather.peg), cloth: rgb(weather.cloth) };
  let [wide, tall, size, per] = [0, 0, 0, 1];
  let [linked, open, gone, visible] = [false, false, false, true];
  let [night, time, last, owed, frame, slow, shown, since, calm] = [0, 7, 0, 0, 0, 0, 0, 0, 0];
  /** Milliseconds it takes to work out one step. */
  let cost = 0.4;
  /** On a device that hardly keeps up the wind stands still, and only blows while somebody is busy with it: until this time. */
  let [weak, rest, fine, enough] = [false, 0, 0, 40];
  /** How far the line has been pulled along, how fast it goes, and where it is heading. */
  let [travel, speed, goal, index, thrown] = [0, 0, 0, start, false];
  /** How far the rope hangs down at every knot, and how fast it moves there. */
  const [sag, sway] = [new Float32Array(KNOTS), new Float32Array(KNOTS)];
  const load = new Float32Array(KNOTS);
  let grip: { cloth: Cloth | null; picks: { i: number; x: number; y: number; share: number }[]; u: number; v: number; x: number; y: number; from: [number, number]; travel: number; moved: boolean; strain: number; fast: number; when: number } | null = null;
  const hand = { x: 0, y: 0, vx: 0, vy: 0, when: 0 };

  const loops = () => around * size > wide + 1.4 * size;
  const ropeAt = (x: number) => {
    const k = clamp((x / wide) * (KNOTS - 1), 0, KNOTS - 1.001);
    const i = Math.floor(k);
    return LINE + sag[i] + (sag[i + 1] - sag[i]) * (k - i);
  };
  /** Where the line has to be for a print to hang in the middle, or as close to it as the ends allow. */
  const aim = (i: number) => {
    const home = homes[i] * size;
    if (loops()) return travel + wrap(home - travel, around * size);
    // The first and the last one stop short of the edge, where everything fades out.
    const room = wide * 0.42 + (GAP * size) / 2;
    return room * 2 >= around * size ? (around * size) / 2 : clamp(home, room, around * size - room);
  };
  const place = (cloth: Cloth, fresh = false) => {
    const off = loops() ? wrap(cloth.home - travel, around * size) : cloth.home - travel;
    const x = wide / 2 + off;
    // Around the pulley and back to the other side, where nobody is looking.
    if (!fresh && Math.abs(x - cloth.x) > size * 1.5) for (let i = 0; i < cloth.at.length; i += 3) [cloth.at[i], cloth.was[i]] = [cloth.at[i] + x - cloth.x, cloth.was[i] + x - cloth.x];
    cloth.x = x;
    cloth.awake = Math.abs(x - wide / 2) < wide / 2 + cloth.wide * 0.8;
  };
  /** Hangs a cloth up in a shape that is close to how it will hang. */
  const drape = (cloth: Cloth) => {
    const { across, down, at, was, wide: w, tall: t } = cloth;
    for (let i = 0; i < across * down; i++) {
      const [u, v] = [(i % across) / (across - 1), Math.floor(i / across) / (down - 1)];
      const x = cloth.x + (u - 0.5) * w * SLACK;
      at.set([x, ropeAt(x) + v * t + 5 * Math.sin(u * Math.PI), 9 * Math.sin(u * 11 + cloth.home) * (0.35 + v)], i * 3);
    }
    was.set(at);
    for (const peg of cloth.pegs) cloth.free[peg.at] = peg.on ? 0 : 1;
  };
  const layOut = () => {
    [wide, tall] = [yard.clientWidth, yard.clientHeight];
    per = Math.min(window.devicePixelRatio, slow ? 1 : 2);
    [board.width, board.height] = [Math.round(wide * per), Math.round(tall * per)];
    const next = items[0].offsetWidth / cut(prints[0]).wide;
    const other = Math.abs(next - size) > 0.5;
    size = next;
    if (other) {
      for (const { sheet, points } of cloths) {
        gl.deleteVertexArray(sheet);
        gl.deleteBuffer(points);
      }
      cloths = prints.map((print, i) => {
        const shape = cut(print);
        return weave(gl, shape.wide * size, shape.tall * size, homes[i] * size);
      });
    }
    travel = goal = aim(index);
    speed = calm = 0;
    cloths.forEach((cloth) => place(cloth, true));
    settleRope();
    cloths.forEach(drape);
    cloths.forEach(face);
    report();
  };
  /** Weighs the rope down with everything that hangs from it, all at once. */
  const settleRope = () => {
    weigh();
    for (let i = 0; i < 900; i++) swing(1 / 240, 14);
    sway.fill(0);
  };
  const weigh = () => {
    load.fill(0);
    for (const cloth of cloths)
      if (cloth.awake)
        for (const peg of cloth.pegs) {
          const k = Math.round(((cloth.x + (peg.x - cloth.wide / 2) * SLACK) / wide) * (KNOTS - 1));
          if (peg.on && k > 0 && k < KNOTS - 1) load[k] += (1500 * cloth.wide) / 240;
        }
  };
  const swing = (h: number, calm: number) => {
    // A longer line is strung tighter, so that it hangs down about as far.
    const pull = (520000 * Math.max(1, wide / 700) ** 1.7) / (wide / (KNOTS - 1)) ** 2;
    for (let i = 1; i < KNOTS - 1; i++) sway[i] = (sway[i] + (pull * (sag[i - 1] - 2 * sag[i] + sag[i + 1]) + load[i]) * h) * (1 - calm * h);
    for (let i = 1; i < KNOTS - 1; i++) sag[i] += sway[i] * h;
  };

  /** Where a peg holds its corner. */
  const pin = (cloth: Cloth, peg: Peg): [number, number, number] => {
    const x = cloth.x + (peg.x - cloth.wide / 2) * SLACK;
    return [x, ropeAt(x) - 4, 0];
  };
  const step = () => {
    // The line runs to where it should be, unless somebody holds it.
    if (!grip?.moved) {
      // Somebody pulls it along at an easy pace, so that nothing flies over the rope. After a throw it finds its own way.
      if (thrown) speed += ((goal - travel) * 34 - speed * 11) * STEP;
      else speed += clamp(clamp((goal - travel) * 4.4, -2.6 * size, 2.6 * size) - speed, -7 * size * STEP, 7 * size * STEP);
    }
    travel += speed * STEP;
    swing(STEP, 5);
    for (const cloth of cloths) {
      place(cloth);
      if (!cloth.awake) continue;
      const { at, was, free, turn, across, flat } = cloth;
      const air = 1 - 0.5 * STEP;
      // Left alone, a cloth finds its way out of every tangle.
      const ease = grip?.cloth === cloth || cloth.pegs.some((peg) => !peg.on && !peg.back) ? 0 : 11 * STEP;
      const top = ropeAt(cloth.x);
      for (let i = 0; i < at.length; i += 3) {
        if (!free[i / 3]) continue;
        const vx = (at[i] - was[i]) / STEP;
        const vy = (at[i + 1] - was[i + 1]) / STEP;
        const vz = (at[i + 2] - was[i + 2]) / STEP;
        const k = i / 3;
        const g = gusts[Math.min(gusts.length - 1, Math.max(0, Math.floor((at[i] / wide) * 24) + 4))];
        const wx = g * 260;
        const wz = g * 420 * (0.62 + 0.38 * Math.sin(time * 3.1 + at[i] * 0.013 + Math.floor(k / across) * 0.33));
        // Air pushes on what stands in its way, and holds back what moves through it.
        const push = ((wx - vx) * turn[i] - vy * turn[i + 1] + (wz - vz) * turn[i + 2]) * 7;
        was[i] = at[i];
        was[i + 1] = at[i + 1];
        was[i + 2] = at[i + 2];
        at[i] += (vx * air + push * turn[i] * STEP + (cloth.x + flat[k * 2] - at[i]) * ease) * STEP;
        at[i + 1] += (vy * air + (push * turn[i + 1] + 1700) * STEP + (top + flat[k * 2 + 1] - at[i + 1]) * ease) * STEP;
        at[i + 2] += (vz * air + push * turn[i + 2] * STEP) * STEP;
        // There is a wall.
        if (at[i + 2] < -58) at[i + 2] = -58;
      }
      for (const peg of cloth.pegs) {
        if (!peg.on && peg.back === 0) continue;
        const to = pin(cloth, peg);
        const i = peg.at * 3;
        if (peg.back < 1) {
          peg.back = Math.min(1, peg.back + STEP / 0.7);
          const t = peg.back * peg.back * (3 - 2 * peg.back);
          to[2] = 50 * Math.sin(t * Math.PI);
          for (let k = 0; k < 3; k++) to[k] = k === 2 ? to[2] + peg.from[2] * (1 - t) : peg.from[k] + (to[k] - peg.from[k]) * t;
          if (peg.back === 1) {
            peg.on = true;
            loosen();
          }
        }
        at.set(to, i);
        was.set(to, i);
      }
      if (grip?.cloth === cloth) hold(cloth);
      pull(cloth);
    }
  };
  const gusts = new Float32Array(33);
  const pull = ({ at, links, rest, firm, free }: Cloth) => {
    for (let k = 0; k < rest.length; k++) {
      const p = links[k * 2];
      const q = links[k * 2 + 1];
      const both = free[p] + free[q];
      if (!both) continue;
      const a = p * 3;
      const b = q * 3;
      const dx = at[b] - at[a];
      const dy = at[b + 1] - at[a + 1];
      const dz = at[b + 2] - at[a + 2];
      const long = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6;
      const off = (((long - rest[k]) / long) * firm[k]) / both;
      const l = off * free[p];
      const r = off * free[q];
      at[a] += dx * l;
      at[a + 1] += dy * l;
      at[a + 2] += dz * l;
      at[b] -= dx * r;
      at[b + 1] -= dy * r;
      at[b + 2] -= dz * r;
    }
  };
  /** Brings the pinched points to the hand, as far as the pegs let them. */
  const hold = (cloth: Cloth) => {
    const { picks, u, v } = grip!;
    let [x, y] = [grip!.x, grip!.y];
    grip!.strain = 0;
    for (let turn = 0; turn < 2; turn++)
      for (const peg of cloth.pegs) {
        if (!peg.on) continue;
        const [px, py] = pin(cloth, peg);
        const most = Math.hypot(u * cloth.wide - peg.x, v * cloth.tall) * 1.03 + 6;
        const far = Math.hypot(x - px, y - py);
        if (far <= most) continue;
        if (!turn) grip!.strain = Math.max(grip!.strain, far - most);
        [x, y] = [px + ((x - px) * most) / far, py + ((y - py) * most) / far];
      }
    const { at } = cloth;
    for (const { i, x: dx, y: dy, share } of picks) {
      if (!cloth.free[i]) continue;
      at[i * 3] += (x + dx - at[i * 3]) * share;
      at[i * 3 + 1] += (y + dy - at[i * 3 + 1]) * share;
      at[i * 3 + 2] += (34 - at[i * 3 + 2]) * share * 0.4;
    }
  };
  const loosen = () => cloths.forEach((cloth, i) => items[i].toggleAttribute("data-loose", cloth.pegs.some((peg) => !peg.on)));

  /** What only has to happen once for every picture: the wind, the pegs in the air, and the way the cloth faces. */
  const look = (late: number) => {
    time += late * (weak ? clamp((rest - performance.now()) / 1200, 0, 1) : 1);
    const { wind } = weather;
    const fade = Math.exp(-late * 9);
    for (let i = 0; i < gusts.length; i++) {
      // Gusts come in from the left and take a while to get across.
      const t = time - i * 0.055;
      const g = 0.5 + 0.5 * Math.sin(t * 0.83 + 1.7 * Math.sin(t * 0.31));
      gusts[i] = wind * (0.12 + 0.75 * g * g * g + 0.13 * Math.sin(t * 2.3));
    }
    weigh();
    for (const cloth of cloths) {
      if (!cloth.awake) continue;
      for (const peg of cloth.pegs) {
        if (!peg.fly) continue;
        const { fly } = peg;
        fly.vy += 1500 * late;
        fly.x += fly.vx * late;
        fly.y += fly.vy * late;
        fly.turn += fly.spin * late;
      }
      if (grip?.cloth === cloth && grip.strain > 0)
        for (const peg of cloth.pegs) {
          const k = clamp(Math.round((pin(cloth, peg)[0] / wide) * (KNOTS - 1)), 1, KNOTS - 2);
          if (peg.on) load[k] += Math.min(grip.strain, 90) * 70 * (grip.y > ropeAt(grip.x) ? 1 : -1);
        }
      // A hand that passes by takes the cloth along a little.
      const quick = Math.hypot(hand.vx, hand.vy);
      if (quick > 40 && !grip)
        for (let i = 0; i < cloth.at.length; i += 3) {
          const near = 1 - Math.hypot(cloth.at[i] - hand.x, cloth.at[i + 1] - hand.y) / 90;
          if (near <= 0 || !cloth.free[i / 3]) continue;
          const by = near * near * (1 - fade) * 0.67;
          cloth.was[i] -= clamp(hand.vx, -1400, 1400) * by * STEP;
          cloth.was[i + 1] -= clamp(hand.vy, -1400, 1400) * by * 0.4 * STEP;
          cloth.was[i + 2] += Math.min(quick, 1400) * by * 0.7 * STEP;
        }
    }
    hand.vx *= fade;
    hand.vy *= fade;
    if (grip?.cloth && grip.strain > HOLD && !still.matches) letGo(grip.cloth);
  };
  /** One peg gives in: the one that has to hold the most. */
  const letGo = (cloth: Cloth) => {
    if (cloth.pegs.some((peg) => !peg.on)) return;
    const [left, right] = cloth.pegs.map((peg) => {
      const [x, y] = pin(cloth, peg);
      return Math.hypot(grip!.x - x, grip!.y - y) - Math.hypot(grip!.u * cloth.wide - peg.x, grip!.v * cloth.tall);
    });
    const peg = cloth.pegs[left > right ? 0 : 1];
    const [x, y] = pin(cloth, peg);
    Object.assign(peg, { on: false, back: 0, fly: { x, y, vx: left > right ? -110 : 110, vy: -430, turn: 0, spin: left > right ? -11 : 11 } });
    cloth.free[peg.at] = 1;
    loosen();
  };
  const face = (cloth: Cloth) => {
    const { at, turn, across, down, data } = cloth;
    for (let y = 0; y < down; y++)
      for (let x = 0; x < across; x++) {
        const i = (y * across + x) * 3;
        const l = i - (x ? 3 : 0);
        const r = i + (x < across - 1 ? 3 : 0);
        const t = i - (y ? across * 3 : 0);
        const b = i + (y < down - 1 ? across * 3 : 0);
        const ax = at[r] - at[l];
        const ay = at[r + 1] - at[l + 1];
        const az = at[r + 2] - at[l + 2];
        const bx = at[b] - at[t];
        const by = at[b + 1] - at[t + 1];
        const bz = at[b + 2] - at[t + 2];
        const nx = ay * bz - az * by;
        const ny = az * bx - ax * bz;
        const nz = ax * by - ay * bx;
        const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        turn[i] = nx / long;
        turn[i + 1] = ny / long;
        turn[i + 2] = nz / long;
        for (let k = 0; k < 3; k++) {
          data[i * 2 + k] = at[i + k];
          data[i * 2 + 3 + k] = turn[i + k];
        }
      }
  };

  const draw = () => {
    if (!wide) return;
    if (shown++ % 30 === 0) night = +getComputedStyle(yard).getPropertyValue("--night") || 0;
    const awake = cloths.map((cloth, i) => ({ cloth, dye: dyes[i] })).filter(({ cloth }) => cloth.awake);
    gl.viewport(0, 0, board.width, board.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
    tell("uYard", wide, tall);
    tell("uNight", night);
    tell("uPer", per);
    tell("uCloth", ...colors.cloth);
    tell("uPeg", ...colors.peg);
    tell("uKind", 1);
    tell("uFall", 14, 22, 26);
    for (const { cloth } of awake) {
      tell("uWide", cloth.wide, cloth.tall);
      gl.bindVertexArray(cloth.sheet);
      gl.bindBuffer(gl.ARRAY_BUFFER, cloth.points);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloth.data);
      gl.drawElements(gl.TRIANGLES, cloth.count, gl.UNSIGNED_SHORT, 0);
    }
    tell("uFall", 0, 0, 0);

    const line: number[] = [];
    for (let i = 0; i < KNOTS; i++) {
      const x = (i / (KNOTS - 1)) * wide;
      for (const side of [-1, 1]) line.push(x, LINE + sag[i] + side * 1.9, 0, x + travel, side, 0);
    }
    const rope = line.length / 6;
    for (const { cloth } of awake)
      for (const peg of cloth.pegs) {
        let [x, y, turn] = [0, 0, 0];
        if (peg.fly && peg.back < 0.75) [x, y, turn] = [peg.fly.x, peg.fly.y, peg.fly.turn];
        else {
          [x, y] = pin(cloth, peg);
          // The peg leans the way its cloth pulls.
          const under = (peg.at + cloth.across * 2) * 3;
          turn = clamp((x - cloth.at[under]) / 60, -0.5, 0.5);
          if (peg.back < 1) y -= (1 - (peg.back - 0.75) * 4) ** 2 * 70;
        }
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        const corner = (u: number, v: number) => line.push(x + u * c - v * s, y - 2 + u * s + v * c, 0, u, v, peg.at + cloth.home);
        for (const [u, v] of [[-9, -23], [9, -23], [-9, 23], [-9, 23], [9, -23], [9, 23]]) corner(u, v);
      }
    gl.bindVertexArray(strip);
    gl.bindBuffer(gl.ARRAY_BUFFER, strands);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(line), gl.DYNAMIC_DRAW);
    tell("uKind", 2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, rope);

    gl.enable(gl.DEPTH_TEST);
    tell("uKind", 0);
    for (const { cloth, dye } of awake) {
      gl.bindTexture(gl.TEXTURE_2D, dye);
      tell("uInk", dye ? 1 : 0);
      tell("uWide", cloth.wide, cloth.tall);
      gl.bindVertexArray(cloth.sheet);
      gl.drawElements(gl.TRIANGLES, cloth.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.DEPTH_TEST);
    tell("uKind", 3);
    gl.bindVertexArray(strip);
    gl.drawArrays(gl.TRIANGLES, rope, line.length / 6 - rope);
    gl.bindVertexArray(null);
  };

  /** Tells the page where the prints hang, for links and for screen readers. */
  const report = () => cloths.forEach((cloth, i) => items[i].style.setProperty("--x", `${(wide / 2 + (loops() ? wrap(cloth.home - goal, around * size) : cloth.home - goal)).toFixed(1)}px`));

  const run = () => {
    if (!frame && !gone && visible && !document.hidden) frame = requestAnimationFrame(tick);
  };
  /** Lets it move for a while, also where it otherwise hangs still. */
  const stir = () => {
    const now = performance.now();
    if (!frame) last = now;
    rest = now + 2000;
    run();
  };
  /** Takes over from the flat pictures as soon as there is something on every cloth in sight. */
  const unveil = (now: number) => {
    if (open || (now - since < 3000 && cloths.some((cloth, i) => cloth.awake && !dyes[i]))) return;
    open = true;
    board.style.opacity = "1";
    on.ready();
  };

  /** Waits for the graphics card, one frame at a time. The page carries on in the meantime. */
  const until = (done: () => boolean) =>
    new Promise<void>((resolve) => {
      const look = () => {
        if (gone || gl.isContextLost()) return;
        if (done()) resolve();
        else requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
  /** Draws off stage, and tells how many milliseconds that took. */
  const rehearse = async (many: number) => {
    const asked = performance.now();
    for (let i = 0; i < many; i++) draw();
    const answer = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
    gl.flush();
    await until(() => gl.getSyncParameter(answer, gl.SYNC_STATUS) === gl.SIGNALED);
    return performance.now() - asked;
  };
  const begin = async () => {
    await until(() => !parallel || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR));
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return on.fail();
    yard.append(board);
    layOut();
    // The first picture gets everything ready. The next ones tell whether this device can keep up.
    if (!still.matches) {
      const least = Math.min(await rehearse(1), await rehearse(0));
      const each = async () => ((await rehearse(3)) - least) / 3;
      if ((await each()) > 8) {
        trim();
        weak = (await each()) > 10;
      }
    }
    linked = true;
    if (yard.clientWidth !== wide || yard.clientHeight !== tall) layOut();
    since = last = performance.now();
    // Whatever is on the cloths by then has to do.
    setTimeout(run, 3050);
    run();
  };
  /** Half the pixels, for a device that needs the time. */
  const trim = () => {
    per = 1;
    [board.width, board.height] = [wide, tall];
  };
  const tick = (now: number) => {
    frame = 0;
    if (!linked) return;
    if (still.matches || (weak && now > rest + 800)) {
      // Nothing moves: it hangs itself up behind the scenes, and shows one picture.
      for (const begun = performance.now(); calm < 240 && performance.now() - begun < 8; calm++) {
        if (calm % 4 === 0) {
          look(1 / 120);
          cloths.forEach(face);
        }
        step();
      }
      if (calm < 240) return run();
      draw();
      return unveil(now);
    }
    if (grip || Math.abs(goal - travel) > 0.5 || cloths.some((cloth) => cloth.pegs.some((peg) => !peg.on))) rest = now + 2000;
    // After a slow frame it catches up, unless working out the cloth is what was slow.
    const late = Math.min((now - last) / 1000, clamp((STEP * 30) / cost, 0.05, 0.3));
    last = now;
    look(late);
    owed += late;
    const [begun, many] = [performance.now(), Math.floor(owed / STEP)];
    for (; owed >= STEP; owed -= STEP) step();
    if (many) cost += ((performance.now() - begun) / many - cost) * 0.2;
    cloths.forEach((cloth) => cloth.awake && face(cloth));
    draw();
    unveil(now);
    // Too much for this device: half the pixels from here on, and after that no more wind of its own.
    slow = late > 0.04 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 30) {
      if (per > 1) trim();
      else if (!weak) [weak, rest, calm] = [true, now + 1200, 240];
      slow = 0;
    }
    // Or it was only the rest of the page that kept it busy.
    fine = weak && late < 0.025 ? fine + 1 : 0;
    if (fine > enough) [weak, enough] = [false, enough * 4];
    run();
  };

  const goTo = (next: number) => {
    const other = next !== index;
    if (other && !grip && Math.abs(speed) < 60) thrown = false;
    index = next;
    goal = aim(next);
    // With room for everything the line stays where it is. A puff of wind tells which one is meant.
    if (other && cloths[next] && Math.abs(goal - travel) < 1) for (let i = 2; i < cloths[next].was.length; i += 3) cloths[next].was[i] -= 460 * STEP;
    report();
    if (still.matches) {
      const by = goal - travel;
      travel = goal;
      for (const cloth of cloths) {
        const before = cloth.x;
        place(cloth, true);
        for (let i = 0; i < cloth.at.length; i += 3) cloth.at[i] += cloth.x - before;
        if (Math.abs(cloth.x - before + by) > size) drape(cloth);
        face(cloth);
      }
      run();
    } else stir();
  };

  const spot = (event: PointerEvent | MouseEvent): [number, number] => {
    const box = yard.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  /** Which cloth is under the pointer, and where on it. */
  const find = (x: number, y: number) => {
    let best: { cloth: Cloth; u: number; v: number; deep: number } | null = null;
    for (const cloth of cloths) {
      if (!cloth.awake || Math.abs(x - cloth.x) > cloth.wide) continue;
      const { at, across, down } = cloth;
      const see = (i: number) => {
        const near = DEEP / (DEEP - at[i * 3 + 2]);
        return [wide / 2 + (at[i * 3] - wide / 2) * near, tall / 2 + (at[i * 3 + 1] - tall / 2) * near];
      };
      for (let i = 0; i < across * (down - 1); i++) {
        if (i % across === across - 1) continue;
        for (const [a, b, c, flip] of [[i, i + 1, i + across, 0], [i + across + 1, i + across, i + 1, 1]]) {
          const [[ax, ay], [bx, by], [cx, cy]] = [see(a), see(b), see(c)];
          const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
          const s = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area;
          const t = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area;
          if (s < 0 || t < 0 || s + t > 1 || (best && best.deep > at[a * 3 + 2])) continue;
          const [col, row] = [i % across, Math.floor(i / across)];
          best = { cloth, u: (col + (flip ? 1 - s : s)) / (across - 1), v: (row + (flip ? 1 - t : t)) / (down - 1), deep: at[a * 3 + 2] };
        }
      }
    }
    return best;
  };
  const down = (event: PointerEvent) => {
    if (event.button || still.matches || !linked) return;
    const [x, y] = spot(event);
    const hit = find(x, y);
    grip = { cloth: hit?.cloth ?? null, picks: [], u: hit?.u ?? 0, v: hit?.v ?? 0, x, y, from: [x, y], travel, moved: false, strain: 0, fast: 0, when: event.timeStamp };
    stir();
    if (!hit) return;
    const { cloth, u, v } = hit;
    for (let i = 0; i < cloth.free.length; i++) {
      const [dx, dy] = [((i % cloth.across) / (cloth.across - 1) - u) * cloth.wide, (Math.floor(i / cloth.across) / (cloth.down - 1) - v) * cloth.tall];
      const share = 1 - Math.hypot(dx, dy) / 34;
      // What is between the fingers is gathered up.
      if (share > 0) grip.picks.push({ i, x: dx * 0.5, y: dy * 0.5, share: share * 0.5 });
    }
  };
  const move = (event: PointerEvent) => {
    const [x, y] = spot(event);
    const gap = Math.max(event.timeStamp - hand.when, 4) / 1000;
    if (gap < 0.1 && event.pointerType === "mouse") [hand.vx, hand.vy] = [(x - hand.x) / gap, (y - hand.y) / gap];
    Object.assign(hand, { x, y, when: event.timeStamp });
    if (!grip) {
      if (event.pointerType !== "mouse" || !linked) return;
      yard.style.cursor = find(x, y) || Math.abs(y - ropeAt(x)) < 26 ? "grab" : "";
      return stir();
    }
    if (!grip.moved && Math.hypot(x - grip.from[0], y - grip.from[1]) > 5) {
      grip.moved = true;
      speed = 0;
      yard.setPointerCapture(event.pointerId);
      yard.style.cursor = "grabbing";
    }
    [grip.x, grip.y] = [x, y];
    if (!grip.moved) return;
    // The cloth gives a little first. After that the whole line comes along.
    const slack = grip.cloth ? (event.pointerType === "mouse" ? 64 : 22) : 0;
    const dx = x - grip.from[0];
    let to = grip.travel - Math.sign(dx) * Math.max(0, Math.abs(dx) - slack);
    if (!loops()) {
      const [low, high] = [aim(0), aim(prints.length - 1)];
      to = clamp(to, low, high) + (to - clamp(to, low, high)) * 0.25;
    }
    const since = Math.max(event.timeStamp - grip.when, 4) / 1000;
    grip.fast += ((to - travel) / since - grip.fast) * 0.4;
    grip.when = event.timeStamp;
    speed = 0;
    travel = to;
  };
  const up = (event: PointerEvent) => {
    if (!grip) return;
    const { moved, cloth, fast, travel: from, when } = grip;
    grip = null;
    yard.style.cursor = "";
    if (moved) window.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", stop, true), 0);
    for (const one of cloths)
      for (const peg of one.pegs) {
        if (peg.on || peg.back > 0) continue;
        // Somebody hangs it up again after a moment.
        setTimeout(() => {
          if (gone || peg.on || peg.back > 0 || grip?.cloth === one) return;
          peg.from = [...one.at.slice(peg.at * 3, peg.at * 3 + 3)] as [number, number, number];
          one.free[peg.at] = 0;
          peg.back = 0.001;
        }, 1100);
      }
    if (!moved) {
      // A print that is off to the side comes to the middle.
      if (!cloth || event.type !== "pointerup") return;
      const at = cloths.indexOf(cloth);
      const link = items[at].querySelector("a");
      if (!link) on.arrive(at);
      // The wind can carry a cloth away from its link.
      else if (!link.contains(event.target as Node)) link.click();
      return;
    }
    speed = event.timeStamp - when < 80 ? clamp(fast, -1500, 1500) : 0;
    thrown = true;
    const aimed = travel + speed * 0.16;
    // A pull far enough to mean it goes at least one further.
    const far = Math.abs(travel - from) > size * 0.18;
    const near = homes.map((home, i) => ({ i, off: Math.abs(loops() ? wrap(home * size - aimed, around * size) : home * size - aimed) })).sort((a, b) => a.off - b.off);
    const next = near[0].i === index && far ? (index + Math.sign(travel - from) + prints.length) % prints.length : near[0].i;
    on.arrive(far || Math.abs(speed) > 500 ? next : index);
  };
  const stop = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const leave = () => Object.assign(hand, { when: 0 });
  const listen = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: leave } as const;
  for (const [name, does] of Object.entries(listen)) yard.addEventListener(name, does as EventListener);

  /** Takes the picture from the page once it is there, and prints it. */
  const images = items.map((item) => item.querySelector("img")!);
  const print = async (i: number) => {
    const image = images[i];
    if (gone || dyes[i] || !image.naturalWidth) return;
    try {
      const picture = await createImageBitmap(image, { resizeWidth: Math.min(image.naturalWidth, 640), resizeQuality: "high" });
      if (gone) return;
      const dye = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, dye);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      picture.close();
      dyes[i] = dye;
      run();
    } catch {
      on.fail();
    }
  };
  const printed = images.map((image, i) => {
    const load = () => print(i);
    image.addEventListener("load", load);
    if (image.complete) load();
    return () => image.removeEventListener("load", load);
  });

  const resize = new ResizeObserver(() => {
    if (!linked || (yard.clientWidth === wide && yard.clientHeight === tall)) return;
    layOut();
    run();
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    // The ones around the corner are next.
    if (visible) for (const image of images) image.loading = "eager";
    last = performance.now();
    run();
  });
  const wake = () => {
    last = performance.now();
    run();
  };
  board.addEventListener("webglcontextlost", () => gone || on.fail());
  begin();
  resize.observe(yard);
  seen.observe(yard);
  document.addEventListener("visibilitychange", wake);
  still.addEventListener("change", wake);

  return {
    goTo,
    set(next: Weather) {
      if (linked && next.wind !== weather.wind) stir();
      weather = next;
      colors = { peg: rgb(next.peg), cloth: rgb(next.cloth) };
      run();
    },
    destroy() {
      gone = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      printed.forEach((off) => off());
      document.removeEventListener("visibilitychange", wake);
      still.removeEventListener("change", wake);
      for (const [name, does] of Object.entries(listen)) yard.removeEventListener(name, does as EventListener);
      yard.style.cursor = "";
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      board.remove();
    },
  };
}

const button =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border bg-background text-foreground transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** A gallery on a clothesline. The pictures are cloth: they move with the wind, and with you. */
export function FreshLinen({ prints, label = "Prints", defaultIndex = 0, onIndexChange, size = 240, wind = 1, peg = "#d9b384", cloth = "#f6f1e7", className, ...props }: FreshLinenProps) {
  const [index, setIndex] = React.useState(defaultIndex);
  const [state, setState] = React.useState<"flat" | "cloth" | "failed">("flat");
  const yard = React.useRef<HTMLDivElement>(null);
  const line = React.useRef<ReturnType<typeof hang>>(null);

  const go = (next: number) => {
    const at = (next + prints.length) % prints.length;
    if (at === index) return;
    setIndex(at);
    onIndexChange?.(at);
  };
  const arrive = React.useEffectEvent((next: number) => {
    line.current?.goTo(next);
    go(next);
  });
  const begin = React.useEffectEvent((host: HTMLElement) => {
    const made = hang(host, prints, index, { arrive, ready: () => setState("cloth"), fail: () => setState("failed") });
    made?.set({ wind, peg, cloth });
    return made;
  });
  const which = prints.map(({ src, width, height }) => `${src} ${width} ${height}`).join();
  const failed = state === "failed";
  React.useEffect(() => {
    if (!yard.current || failed) return;
    line.current = begin(yard.current);
    return () => {
      line.current?.destroy();
      line.current = null;
    };
  }, [which, failed]);
  React.useEffect(() => line.current?.set({ wind, peg, cloth }), [wind, peg, cloth]);
  React.useEffect(() => line.current?.goTo(index), [index]);

  if (!prints.length) return null;
  const { homes, around } = measure(prints);
  const most = Math.max(...prints.map((print) => cut(print).tall));
  const now = prints[Math.min(index, prints.length - 1)];
  return (
    <section aria-label={label} className={cn("w-full text-foreground", className)} {...props}>
      <div className="@container">
        <div
          ref={yard}
          className="relative touch-pan-y overflow-hidden select-none [--night:0] dark:[--night:1]"
          style={{ "--side": `min(${size}px, 62cqw)`, height: `calc(${LINE + 104}px + var(--side) * ${most.toFixed(3)})`, maskImage: "linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent), linear-gradient(#000 calc(100% - 28px), transparent)", maskComposite: "intersect" } as React.CSSProperties}
        >
          {state !== "cloth" && <span aria-hidden className="absolute inset-x-0 h-[3px] rounded-full bg-[#b8a37f]" style={{ top: LINE - 1 }} />}
          <ul>
            {prints.map((print, i) => {
              const { wide } = cut(print);
              const picture = (
                <img src={print.src} alt={print.alt} width={print.width} height={print.height} crossOrigin={failed ? undefined : "anonymous"} loading="lazy" decoding="async" draggable={false} onError={() => setState("failed")} className={cn("size-full object-cover", state === "cloth" ? "opacity-0" : "shadow-lg")} />
              );
              return (
                <li
                  key={print.src}
                  className="absolute -translate-x-1/2"
                  style={{ left: `var(--x, calc(50% + var(--side) * ${wrap(homes[i] - homes[Math.min(index, prints.length - 1)], around).toFixed(4)}))`, top: LINE - 4, width: `calc(var(--side) * ${wide.toFixed(4)})`, aspectRatio: `${print.width} / ${print.height}` }}
                >
                  {print.href ? (
                    <a href={print.href} draggable={false} onFocus={() => go(i)} className="block size-full rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
                      {picture}
                    </a>
                  ) : (
                    picture
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-4 px-4">
        <button type="button" aria-label="Previous print" className={button} onClick={() => go(index - 1)}>
          <ArrowLeftIcon aria-hidden className="size-5" />
        </button>
        <p role="status" className="min-w-0 text-center text-sm text-balance">
          <span className="block text-base font-medium">{now.title ?? now.alt}</span>
          {now.note && <span className="text-muted-foreground">{now.note}</span>}
          <span className="sr-only">{`, ${index + 1} of ${prints.length}`}</span>
        </p>
        <button type="button" aria-label="Next print" className={button} onClick={() => go(index + 1)}>
          <ArrowRightIcon aria-hidden className="size-5" />
        </button>
      </div>
    </section>
  );
}
