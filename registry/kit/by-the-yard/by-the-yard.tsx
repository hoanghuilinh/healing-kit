"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ByTheYardProps extends React.ComponentProps<"div"> {
  /** What is printed on the ribbon, over and over. A list gets a dot between its items. */
  words: string | string[];
  /** Big letters for the ribbon to run through, such as a headline. Without them it hangs on its own. */
  children?: React.ReactNode;
  /** The ribbon, its other side, and the words on it. */
  colors?: [string, string, string];
  /** Width of the ribbon, in pixels. Small letters and narrow screens get a narrower one. */
  size?: number;
  /** How many pixels it runs in a second. Below zero it runs the other way. */
  speed?: number;
  /** How loosely it hangs. 0 is pulled tight, 1 makes loops. */
  slack?: number;
}

/** How far the ribbon turns where it goes through, in radians: pulled tight, left alone, and piled up in front of a hand. */
const [TIGHT, LOOSE, PILED] = [0.3, 1.85, 2.05];
/** Points between two crossings, and how far along the turn each one is. */
const POINTS = 34;
const EASE = Array.from({ length: POINTS * 2 + 2 }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / POINTS / 2));
/** Numbers for each corner: where it is, which way it faces, and how the band lies there. */
const STRIDE = 10;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** Always the same surprise for the same number, from 0 to 1. */
const chance = (i: number) => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;

const VERTEX = `#version 300 es
in vec3 aAt, aTurn;
in vec4 aBand;
uniform vec3 uYard;
uniform vec4 uFall;
out vec3 vAt, vTurn;
void main() {
  vec2 p = aAt.xy + aBand.xy * aBand.w * (uFall.z > 0. ? uFall.z : 1.);
  // A shadow is the same ribbon, flat on what is behind it. The higher the ribbon, the further down it falls.
  if (uFall.z > 0.) p += vec2(.3, 1.) * (uFall.x + uFall.y * aAt.z);
  gl_Position = vec4(p.x / uYard.x * 2. - 1., 1. - (p.y - uYard.z) / uYard.y * 2., uFall.z > 0. ? 0. : -aAt.z / 4000., 1.);
  vAt = vec3(aBand.z, aBand.w * .5 + .5, aAt.z);
  vTurn = aTurn;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vAt, vTurn;
uniform sampler2D uWords;
uniform vec3 uFront, uBack, uInk;
uniform vec4 uFall;
uniform float uSide, uRun, uLong, uEnd, uNotch, uDeep;
out vec4 color;
void main() {
  bool shadow = uFall.z > 0.;
  // The layer behind the letters goes on for two pixels more, so that no gap shows between the two.
  if (uSide > 0. ? vAt.z < 0. : uSide < 0. && !shadow && vAt.z > 2.) discard;
  float along = vAt.x - uRun, rim = min(vAt.y, 1. - vAt.y);
  // The end is cut like the tail of a swallow.
  if (uEnd != 0. && along * uEnd < rim * uNotch) discard;
  if (shadow) {
    float a = smoothstep(0., .45, rim) * smoothstep(0., .55, abs(vTurn.z)) * clamp(1. - uFall.w * (vAt.z / uDeep + 1.) * .5, 0., 1.);
    color = vec4(0., 0., 0., a * .22);
    return;
  }
  vec3 n = normalize(vTurn);
  bool front = n.z > 0.;
  if (!front) n = -n;
  vec3 c = front ? mix(uFront, uInk, texture(uWords, vec2(along / uLong, vAt.y)).a) : uBack;
  // A woven edge.
  c *= mix(.88, 1., smoothstep(.012, .022, abs(rim - .06)));
  vec3 sun = normalize(vec3(-.45, -.62, .66));
  float light = (.5 + .62 * max(0., dot(n, sun))) * mix(.74, 1., smoothstep(-uDeep, uDeep * .4, vAt.z));
  float shine = pow(max(0., reflect(-sun, n).z), 14.);
  // Silk gets deeper in the shade, not grayer.
  c = pow(c, vec3(1. + 1.5 * max(0., 1. - light))) * mix(.72, 1., min(1., light)) * max(1., light) + shine * .2 * (.4 + c);
  color = vec4(c, 1.);
}`;

const rgb = (colors: string[]) => {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  return colors.map((color) => {
    pen.fillStyle = color;
    pen.fillRect(0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((value) => value / 255);
  });
};

/** One picture of the ribbon: what is behind the letters (-1), what is in front of them (1), or all of it (0). */
function layer(side: number) {
  const board = document.createElement("canvas");
  const gl = board.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  board.setAttribute("aria-hidden", "true");
  board.style.cssText = "position:absolute;left:0;pointer-events:none";
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const card = gl.getExtension("WEBGL_debug_renderer_info");

  const places = new Map<string, WebGLUniformLocation | null>();
  const tell = (name: string, ...value: number[]) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    const place = places.get(name)!;
    if (value.length === 1) gl.uniform1f(place, value[0]);
    else if (value.length === 3) gl.uniform3fv(place, value);
    else gl.uniform4fv(place, value);
  };
  return {
    board,
    side,
    tell,
    most: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    /** Drawn by the processor, as on a remote desktop. That keeps the whole page busy. */
    byHand: !!card && /swiftshader|llvmpipe|basic render/i.test(gl.getParameter(card.UNMASKED_RENDERER_WEBGL) as string),
    /** Asking for anything before it is linked makes the page wait for the graphics card. */
    linked: () => gl.isContextLost() || !parallel || (gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) as boolean),
    start() {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      for (const [name, many, from] of [["aAt", 3, 0], ["aTurn", 3, 12], ["aBand", 4, 24]] as const) {
        const place = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, many, gl.FLOAT, false, STRIDE * 4, from);
      }
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      tell("uSide", side);
    },
    /** Tells whether the graphics card is done with everything it got so far. */
    fence() {
      const answer = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
      gl.flush();
      return () => gl.isContextLost() || gl.getSyncParameter(answer, gl.SYNC_STATUS) === gl.SIGNALED;
    },
    print(words: HTMLCanvasElement) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    draw(data: Float32Array, corners: number, fall: number[]) {
      gl.viewport(0, 0, board.width, board.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW, 0, corners * STRIDE);
      // Where two shadows meet it gets no darker than the darker one.
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      tell("uFall", ...fall);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, corners);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      tell("uFall", 0, 0, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, corners);
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      board.remove();
    },
  };
}

interface Order {
  words: string;
  colors: string[];
  size: number;
  speed: number;
  slack: number;
}

/** Where the letters of the line in the middle are, from left to right. */
function read(letters: HTMLElement, box: DOMRect) {
  const walker = document.createTreeWalker(letters, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const all: { left: number; right: number; middle: number; tall: number; from: Element }[] = [];
  for (let node = walker.nextNode() as Text | null; node && all.length < 400; node = walker.nextNode() as Text | null)
    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const { left, right, top, height, width } = range.getBoundingClientRect();
      if (width && node.data[i].trim()) all.push({ left: left - box.left, right: right - box.left, middle: top - box.top + height / 2, tall: height, from: node.parentElement! });
    }
  if (!all.length) return null;
  const far = (one: (typeof all)[number]) => Math.abs(one.middle - box.height / 2) - one.tall * 2;
  const best = all.reduce((a, b) => (far(b) < far(a) ? b : a));
  const line = all.filter((one) => Math.abs(one.middle - best.middle) < best.tall * 0.3).toSorted((a, b) => a.left - b.left);
  const style = getComputedStyle(best.from);
  const font = parseFloat(style.fontSize);
  // Tighter letters sit further to the left in the room they have.
  const nudge = -(parseFloat(style.letterSpacing) || 0) / 2;
  const gaps = line.map((one, i) => (i ? (line[i - 1].right + one.left) / 2 + nudge : one.left - font * 0.01));
  gaps.push(line.at(-1)!.right + nudge * 2 + font * 0.01);
  return { gaps, font, middle: best.middle };
}

/** A device that cannot keep up gets ribbons that only move when you do. Once one of them knows, all of them do. */
let slow = false;

/** A ribbon that runs through letters, or hangs on its own. Returns null without WebGL2. */
function unroll(root: HTMLElement, letters: HTMLElement | null) {
  const layers = (letters ? [-1, 1] : [0]).map(layer).filter((one) => one !== null);
  if (layers.length < (letters ? 2 : 1)) {
    layers.forEach((one) => one.destroy());
    return null;
  }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let order: Order = { words: "", colors: [], size: 0, speed: 0, slack: 1 };
  let [wide, band, middle, tilt, deep, long, top] = [0, 0, 0, 0, 1, 1, 0];
  /** Where it goes through, how far it turns there, how fast that changes, and how far it would turn if left alone. */
  let [knots, bends, rates, rest]: number[][] = [[], [], [], []];
  /** 0 when the first stretch is in front of the letters, 1 when it is behind them. */
  let first = 0;
  let data = new Float32Array(0);
  /** The middle of the ribbon at every point, on the screen. */
  let spine = new Float32Array(0);
  let points = 0;
  /** The words are pinned to this spot of the ribbon: which stretch it is on, and how far along. */
  let pin = { i: 0, u: 0, at: 0 };
  let [run, pace, time, last, frame] = [0, 0, 0, 0, 0];
  /** The end of the ribbon while it comes in, as a share of the way. 1 is through. */
  let arrived = 0;
  let [lift, rise, spot] = [0, 0, 0];
  let [ready, visible, over, gone] = [false, false, false, false];
  let grip: { id: number; x: number; y: number; high: number; speed: number; when: number; moved: boolean } | null = null;
  let [trying, stale, retry, awake] = [false, false, true, 0];
  let gaps: number[] | null = [];

  const measure = () => {
    const box = root.getBoundingClientRect();
    wide = root.clientWidth;
    const tall = root.clientHeight;
    if (!wide || !tall) return false;
    const text = letters && read(letters, box);
    const was = band;
    band = text ? Math.min(order.size, text.font * 0.25) : Math.min(order.size, wide * 0.15, tall * 0.32);
    middle = text ? text.middle : tall / 2;
    const [from, to] = text ? [text.gaps[0], text.gaps.at(-1)!] : [wide / 2, wide / 2];
    const stretch = text ? Math.max(text.font * 0.62, (to - from) / 5) : band * 3.1;
    const next = [from];
    // Through the gap between two letters that comes closest to an even step.
    for (let left = text?.gaps ?? []; ; ) {
      left = left.filter((gap) => gap > next.at(-1)! + stretch * 0.5);
      if (!left.length) break;
      const aim = next.at(-1)! + stretch;
      next.push(left.reduce((a, b) => (Math.abs(b - aim) < Math.abs(a - aim) ? b : a)));
    }
    const inside = next.length - 1;
    const loose = TIGHT + (LOOSE - TIGHT) * order.slack;
    rest = next.map(() => loose);
    // Next to the letters it takes longer and calmer turns, no two of them the same.
    const add = (side: -1 | 1) => {
      const more = chance(rest.length * side + 7);
      const [far, turn] = [stretch * (1 + 0.9 * more), loose * (1 - 0.32 * more)];
      if (side < 0) {
        next.unshift(next[0] - far);
        rest.unshift(turn);
      } else {
        next.push(next.at(-1)! + far);
        rest.push(turn);
      }
    };
    let before = 0;
    for (; next[0] > -stretch * 1.3; before++) add(-1);
    while (next.at(-1)! < wide + stretch * 1.3) add(1);
    // The side that hides less of the letters comes first.
    const covers = [0, 0];
    for (let i = 0; i < inside; i++) covers[i % 2] += next[before + i + 1] - next[before + i];
    first = (before + (covers[0] <= covers[1] + 1 ? 0 : 1)) % 2;

    if (next.length !== knots.length) {
      bends = arrived < 1 && !calm() ? next.map(() => TIGHT) : [...rest];
      rates = next.map(() => 0);
      pin = { i: next.findIndex((x) => x > wide / 2) - 1, u: 0, at: 0 };
    }
    knots = next;
    data = new Float32Array(((knots.length - 1) * POINTS + 1) * 2 * STRIDE);
    spine = new Float32Array((knots.length - 1) * POINTS * 2 + 2);

    // Seen a little from above, but never so much that the loops leave the letters.
    const now = bends;
    bends = rest;
    [tilt, deep] = [0, 1];
    shape();
    for (let i = 2; i < data.length; i += STRIDE) deep = Math.max(deep, Math.abs(data[i]));
    tilt = Math.asin(Math.min(text ? 0.34 : 0.42, (text ? text.font * 0.24 : Math.max(0, tall / 2 - band * 1.55)) / deep));
    bends = now;

    const high = deep * Math.sin(tilt) * 1.4 + band * 1.7;
    top = Math.max(0, Math.floor(middle - high));
    const room = Math.min(tall, Math.ceil(middle + high + deep * 0.2)) - top;
    const per = Math.min(window.devicePixelRatio, 2, Math.sqrt(2.6e6 / (wide * room)));
    for (const { board, tell } of layers) {
      [board.width, board.height] = [Math.round(wide * per), Math.round(room * per)];
      Object.assign(board.style, { top: `${top}px`, width: `${wide}px`, height: `${room}px` });
      tell("uYard", wide, room, top);
      tell("uDeep", deep);
      tell("uNotch", band * 0.9);
    }
    if (Math.abs(was - band) > 0.5) print();
    return true;
  };

  /** Prints the words once. The ribbon repeats them. */
  const print = () => {
    const { fontWeight, fontFamily, fontSize, letterSpacing, textTransform } = getComputedStyle(root);
    const words = document.createElement("canvas");
    const pen = words.getContext("2d")!;
    const set = (size: number) => {
      pen.font = `${fontWeight} ${size}px ${fontFamily}`;
      pen.letterSpacing = `${((parseFloat(letterSpacing) || 0) / parseFloat(fontSize)) * size}px`;
    };
    const line = `${textTransform === "uppercase" ? order.words.toUpperCase() : order.words}   \u2022   `;
    set(band * 0.56);
    long = pen.measureText(line).width;
    const per = Math.min(2, layers[0].most / long);
    [words.width, words.height] = [Math.ceil(long * per), Math.ceil(band * per)];
    set(band * 0.56 * per);
    pen.fillText(line, 0, words.height / 2 + pen.measureText("H").actualBoundingBoxAscent / 2);
    for (const one of layers) {
      one.print(words);
      one.tell("uLong", long);
    }
  };

  /** Works out where the ribbon is. Every stretch starts and ends at a crossing, however far it turns there. */
  const shape = () => {
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
    let along = 0;
    points = 0;
    for (let i = 0; i < knots.length - 1; i++) {
      const way = (i + first) % 2 ? -1 : 1;
      const from = bends[i] * way;
      const turn = -bends[i + 1] * way - from;
      let [across, away] = [0, 0];
      for (let k = 0; k < POINTS; k++) {
        const f = from + turn * EASE[k * 2 + 1];
        across += Math.cos(f);
        away += Math.sin(f);
      }
      const step = (knots[i + 1] - knots[i]) / across;
      if (i === pin.i) pin.at = along + pin.u * step * POINTS;
      let [x, z] = [knots[i], 0];
      for (let k = 0; k < POINTS + (i === knots.length - 2 ? 1 : 0); k++) {
        const f = from + turn * EASE[k * 2];
        const roll = 0.18 * Math.sin((along + k * step) / band / 1.4 - time * 0.5);
        const near = (x - spot) / band / 2.4;
        const y = middle + z * sin + band * (0.24 * Math.sin(x / band / 2.1 + time * 0.5) + 0.14 * Math.sin(x / band / 1.1 - time * 0.42 + 1)) + lift * Math.exp(-near * near);
        const [sf, cf, sr, cr] = [Math.sin(f), Math.cos(f), Math.sin(roll), Math.cos(roll)];
        spine[points * 2] = x;
        spine[points * 2 + 1] = y;
        for (let edge = -1; edge < 2; edge += 2) {
          const at = (points * 2 + (edge + 1) / 2) * STRIDE;
          data[at] = x;
          data[at + 1] = y;
          data[at + 2] = z;
          data[at + 3] = -cr * sf;
          data[at + 4] = -sr;
          data[at + 5] = cr * cf;
          data[at + 6] = (-sr * sf * band) / 2;
          data[at + 7] = ((cr * cos + sr * cf * sin) * band) / 2;
          data[at + 8] = along + k * step;
          data[at + 9] = edge;
        }
        points++;
        const g = from + turn * EASE[k * 2 + 1];
        x += Math.cos(g) * step;
        z += (Math.sin(g) - away / POINTS) * step;
      }
      along += step * POINTS;
    }
  };

  /** While it comes in, the words follow the end. */
  const lead = () => {
    const back = order.speed < 0;
    const t = arrived * arrived * (3 - 2 * arrived);
    const x = back ? -band + (wide + band * 3) * t : wide + band - (wide + band * 3) * t;
    let i = 1;
    while (i < points - 1 && spine[i * 2] < x) i++;
    const [a, b] = [spine[i * 2 - 2], spine[i * 2]];
    const [from, to] = [data[(i - 1) * 2 * STRIDE + 8], data[i * 2 * STRIDE + 8]];
    run = from + ((to - from) * clamp(x - a, 0, b - a)) / Math.max(0.01, b - a) - pin.at;
  };

  const draw = () => {
    shape();
    if (arrived < 1) lead();
    else run -= Math.floor(run / long) * long;
    for (const one of layers) {
      one.tell("uRun", pin.at + run);
      one.tell("uEnd", arrived < 1 ? (order.speed < 0 ? -1 : 1) : 0);
      // On the wall behind the letters, on the letters themselves, or on whatever is behind a ribbon on its own.
      one.draw(data, points * 2, one.side < 0 ? [deep * 0.3, 0.22, 1.3, 1.55] : one.side ? [0, 0.11, 1.3, 0] : [band * 0.24, 0.1, 1.3, 0.5]);
    }
  };

  const calm = () => still.matches;
  /** All the way in, with every loop where it wants to be. */
  const settle = () => {
    [arrived, bends, rates, lift] = [1, [...rest], rest.map(() => 0), 0];
  };
  const move = (late: number) => {
    time += late;
    const back = order.speed < 0 ? 1 : -1;
    if (arrived < 1) {
      arrived = Math.min(1, arrived + late / (0.9 + wide / 1600));
      // It keeps the speed that it came in with, and loses it on the way.
      if (arrived === 1) pace = back * 500;
    }
    if (grip) {
      pace = 0;
      grip.speed *= Math.exp(-late * 9);
    } else pace += ((over ? 0 : -order.speed) - pace) * (1 - Math.exp(-late * (over ? 5 : 2)));
    if (arrived === 1) run += pace * late;

    const tug = grip ? clamp(grip.speed / 450, -1, 1) : 0;
    const hurry = Math.min(0.7, Math.abs(pace) / 3000);
    const [steps, h] = [Math.ceil(late / 0.008), late / Math.ceil(late / 0.008)];
    for (let i = 0; i < bends.length; i++) {
      // Pull at it and it runs tight on one side of your hand, and piles up on the other.
      const pull = tug * Math.tanh((knots[i] - spot) / band / 1.5);
      let want = rest[i] + 0.05 * Math.sin(time * 0.7 + i * 1.7) - hurry * (rest[i] - TIGHT);
      want += pull < 0 ? pull * (want - TIGHT) : pull * Math.max(0, PILED - want);
      if (arrived < 1) want = TIGHT;
      // Whatever is near your hand feels it first.
      const firm = grip ? 140 / (1 + Math.abs(knots[i] - spot) / 500) : 70;
      for (let k = 0; k < steps; k++) {
        rates[i] += ((want - bends[i]) * firm - rates[i] * (grip ? 15 : 10)) * h;
        bends[i] += rates[i] * h;
      }
      bends[i] = clamp(bends[i], 0.1, PILED + 0.05);
    }
    for (let k = 0; k < steps; k++) {
      rise += (((grip?.high ?? 0) - lift) * 190 - rise * 12) * h;
      lift += rise * h;
    }
  };

  const tick = (now: number) => {
    const late = now - last;
    last = now;
    // It watches the first pictures: when most of them come too late, it stops here.
    if (gaps) {
      slow ||= gaps.push(late) > 4 && gaps.filter((gap) => gap > 45).length > 3;
      if (slow || gaps.length > 11) gaps = null;
    }
    if (slow && arrived < 1) settle();
    // Late or not, it is where it should be by now.
    move(Math.min(late / 1000, 0.25));
    draw();
    frame = going() ? requestAnimationFrame(tick) : 0;
  };
  const going = () => ready && visible && !document.hidden && !gone && !calm() && (!slow || !!grip || performance.now() < awake);
  const go = () => {
    if (frame || !going()) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  /** Somebody touched it, so it moves for a while, however slow the device is. */
  const wake = () => {
    awake = performance.now() + 1500;
    go();
  };
  /** One picture, for when nothing moves. */
  const refresh = () => {
    if (!ready || gone) return;
    if (calm() || (slow && arrived < 1)) settle();
    if (!frame) draw();
    go();
  };

  /** The spot of the ribbon under the pointer, if there is one. */
  const touch = (event: PointerEvent) => {
    const box = root.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    let [best, near] = [-1, band * 0.62];
    for (let i = 0; i < points; i++) {
      const far = Math.hypot(spine[i * 2] - x, spine[i * 2 + 1] - y);
      if (far < near) [best, near] = [i, far];
    }
    return best < 0 ? null : { i: Math.min(knots.length - 2, Math.floor(best / POINTS)), at: best, x };
  };
  const down = (event: PointerEvent) => {
    const found = event.button || grip || arrived < 1 ? null : touch(event);
    if (!found) return;
    // From now on the words are pinned to where the hand is.
    const now = pin.at + run;
    pin = { i: found.i, u: found.at / POINTS - found.i, at: 0 };
    shape();
    run = now - pin.at;
    spot = found.x;
    grip = { id: event.pointerId, x: event.clientX, y: event.clientY, high: 0, speed: 0, when: event.timeStamp, moved: false };
    wake();
  };
  const drag = (event: PointerEvent) => {
    if (event.pointerId !== grip?.id) {
      if (event.pointerType !== "mouse") return;
      over = !!touch(event);
      root.style.cursor = over ? "grab" : "";
      return go();
    }
    const by = event.clientX - grip.x;
    if (!grip.moved && Math.hypot(by, event.clientY - grip.y) < 4) return;
    if (!grip.moved) {
      grip.moved = true;
      root.setPointerCapture(event.pointerId);
      root.style.cursor = "grabbing";
    }
    const late = Math.max(1, event.timeStamp - grip.when) / 1000;
    run += by;
    grip.speed += (by / late - grip.speed) * (1 - Math.exp(-late * 30));
    grip.high = clamp((event.clientY - grip.y) * 0.6, -band, band);
    [grip.x, grip.when] = [event.clientX, event.timeStamp];
    if (calm()) draw();
    wake();
  };
  const drop = (event: PointerEvent) => {
    if (event.pointerId !== grip?.id) return;
    if (grip.moved && event.timeStamp - grip.when < 90) pace = clamp(grip.speed, -2600, 2600);
    grip = null;
    over &&= event.pointerType === "mouse";
    root.style.cursor = over ? "grab" : "";
    wake();
  };
  const leave = () => {
    over = false;
    root.style.cursor = "";
  };
  const focus = (event: Event) => {
    over = event.type === "focusin";
  };
  const select = (event: Event) => {
    if (grip) event.preventDefault();
  };
  const events: [string, (event: never) => void][] = [["pointerdown", down], ["pointermove", drag], ["pointerup", drop], ["pointercancel", drop], ["pointerleave", leave], ["focusin", focus], ["focusout", focus], ["selectstart", select]];
  events.forEach(([name, act]) => root.addEventListener(name, act as EventListener));

  /** Waits for the graphics card, one frame at a time. The page carries on in the meantime. */
  const until = (done: () => boolean) =>
    new Promise<void>((resolve) => {
      const look = () => void (gone || (done() ? resolve() : requestAnimationFrame(look)));
      look();
    });
  /** The first pictures are made off stage. They also tell how fast the device is. */
  const rehearse = async () => {
    trying = true;
    slow ||= layers[0].byHand;
    // The very first one takes longer on any device. After that it asks for four at once, to tell three milliseconds
    // from twelve, and asks again if they were late, because a busy page looks the same as a slow device.
    for (let i = 0, each = Infinity; i < 4 && each > 12; i++) {
      const many = i ? 4 : 1;
      const asked = performance.now();
      for (let k = 0; k < many; k++) draw();
      const answers = layers.map((one) => one.fence());
      await until(() => answers.every((done) => done()));
      if (calm() || slow) break;
      if (i) each = (performance.now() - asked) / many;
      slow = i === 3 && each > 12;
    }
    if (letters) {
      letters.before(layers[0].board);
      letters.after(layers[1].board);
    } else root.append(layers[0].board);
    ready = true;
    // Somebody changed something in the meantime.
    if (stale) again();
    else refresh();
  };
  const resize = new ResizeObserver(() => {
    if (!measure()) return;
    if (ready) refresh();
    else if (!trying) void rehearse();
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    // A busy page can make it look slow. It gets one more try the next time it comes into view.
    if (!visible && slow && retry && !layers[0].byHand) [slow, retry, gaps] = [false, false, []];
    go();
  });
  still.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", go);
  const load = async () => {
    const style = getComputedStyle(root);
    await document.fonts.load(`${style.fontWeight} 40px ${style.fontFamily}`, order.words).catch(() => null);
    await document.fonts.ready;
    await until(() => layers.every((one) => one.linked()));
    if (gone) return;
    layers.forEach((one) => one.start());
    dye();
    resize.observe(root);
    if (letters) resize.observe(letters);
    seen.observe(root);
  };
  const again = () => {
    dye();
    if (!measure()) return;
    print();
    refresh();
  };
  const dye = () => {
    const inks = rgb(order.colors);
    layers.forEach(({ tell }) => ["uFront", "uBack", "uInk"].forEach((name, i) => tell(name, ...inks[i])));
  };
  return {
    set(next: Order) {
      const was = order;
      order = next;
      if (!was.words) return void load();
      if (!ready) return void (stale = true);
      if (next.colors.join() !== was.colors.join()) dye();
      if (measure()) {
        if (next.words !== was.words) print();
        refresh();
      }
    },
    destroy() {
      gone = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      events.forEach(([name, act]) => root.removeEventListener(name, act as EventListener));
      still.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", go);
      layers.forEach((one) => one.destroy());
    },
  };
}

/** A printed ribbon that threads itself through a headline. */
export function ByTheYard({ words, children, colors = ["#2f6b4f", "#f1c6d0", "#fdf6ec"], size = 64, speed = 40, slack = 1, className, ref, ...props }: ByTheYardProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const letters = React.useRef<HTMLDivElement>(null);
  const ribbon = React.useRef<ReturnType<typeof unroll>>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const line = typeof words === "string" ? words : words.join("   \u2022   ");
  const through = children != null;

  const tell = React.useEffectEvent(() => ribbon.current?.set({ words: line, colors, size, speed, slack }));
  React.useEffect(() => {
    const node = root.current!;
    const words = letters.current;
    // The headline can be read without it, so it waits until the page has a moment.
    const idle = typeof requestIdleCallback === "function";
    const start = () => {
      ribbon.current = unroll(node, words);
      node.toggleAttribute("data-flat", !ribbon.current);
      tell();
    };
    const wait = idle ? requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 50);
    return () => {
      if (idle) cancelIdleCallback(wait);
      else clearTimeout(wait);
      ribbon.current?.destroy();
      ribbon.current = null;
    };
  }, [through]);
  React.useEffect(() => tell());

  return (
    <div ref={root} className={cn("group/yard relative touch-pan-y overflow-clip font-semibold", !through && "h-72", className)} {...props}>
      {/* Without WebGL it is a plain band. */}
      <span aria-hidden className="absolute inset-x-0 top-1/2 hidden -translate-y-1/2 overflow-clip whitespace-pre group-data-flat/yard:block" style={{ background: colors[0], color: colors[2], fontSize: size * 0.5, lineHeight: 1.8 }}>
        {`${line}   \u2022   `.repeat(8)}
      </span>
      {through && (
        <div ref={letters} className="relative">
          {children}
        </div>
      )}
      <span className="sr-only">{typeof words === "string" ? words : words.join(". ")}</span>
    </div>
  );
}
