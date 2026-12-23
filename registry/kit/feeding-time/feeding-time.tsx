"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface FeedingTimeProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** How many fish live here. */
  fish?: number;
  /** Size of the fish. */
  size?: number;
  /** Hex color of the water. White words are easy to read on anything dark. */
  water?: string;
  /** Lily pads along the edge. */
  pads?: boolean;
  /** Whatever goes on the water. As a function it gets `feed`, so that a button can drop some food as well. */
  children?: React.ReactNode | ((feed: () => void) => React.ReactNode);
}

/** Points along the back of a fish, from the nose to the end of the tail. */
const JOINTS = 20;
const REACH = 1.36;
const RINGS = 8;
const CRUMBS = 40;

/** Skin, markings, ink; how much of the last two; a round mark on the head. The first few are the ones you see most. */
const BREEDS: [string, string, string, number, number, number][] = [
  ["#f7f2e9", "#e4482a", "#23201e", 0.54, 0, 0],
  ["#f0b440", "#f7cf6d", "#23201e", 0.3, 0, 0],
  ["#f7f2e9", "#e4482a", "#23201e", 0.46, 0.34, 0],
  ["#e9632c", "#f6e9d8", "#23201e", 0.24, 0, 0],
  ["#f9f6ef", "#dd3a26", "#23201e", 0, 0, 1],
  ["#2a2623", "#dd4a2a", "#f3ece0", 0.46, 0.36, 0],
  ["#efe9dd", "#d9b36c", "#23201e", 0.36, 0, 0],
];

const VERTEX = `#version 300 es
in vec2 aAt, aUv, aSide;
uniform vec2 uBox, uMove;
uniform vec4 uRings[${RINGS}];
uniform float uTime, uBend;
out vec2 uv, side;
void main() {
  vec2 p = aAt + uMove;
  // Whatever lies below a ring on the surface is seen bent.
  for (int i = 0; i < ${RINGS}; i++) {
    float age = uTime - uRings[i].z;
    if (age < 0. || age > 3.) continue;
    vec2 to = p - uRings[i].xy;
    float r = max(length(to), 1.), off = r - age * 84.;
    p += to / r * sin(off * .2) * exp(-off * off * .002 - age * 1.3) * 7. * uBend * uRings[i].w;
  }
  uv = aUv;
  side = aSide;
  gl_Position = vec4(p / uBox * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv, side;
uniform int uKind;
uniform vec3 uSkin, uMark, uInk, uWater;
uniform vec4 uLook;
uniform float uSeed, uDeep, uPx, uFlap, uTime;
out vec4 color;

const vec3 SUN = vec3(-.38, -.5, .78);
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
vec4 over(vec4 below, vec3 c, float a) { return vec4(c, 1) * a + below * (1. - a); }
vec2 turn(vec2 p, float a) { return vec2(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a)); }

/** Half the width of a fish, along its length. */
float wide(float x) {
  return .114 * (x < .3 ? pow(max(0., 1. - pow(1. - max(x, 0.) / .3, 2.4)), .58) : mix(1., .2, smoothstep(0., 1., pow((min(x, 1.) - .3) / .7, .88))));
}
/** A fan with rays: how much of it is here, and how bright. */
vec2 fan(vec2 q, float len, float open, float fork) {
  float r = length(q) / len, a = atan(q.y, q.x) / open, end = abs(a);
  float reach = mix(1. - .16 * a * a, .66 + .34 * smoothstep(0., .7, end) - .12 * smoothstep(.7, 1., end), fork);
  float soft = uPx * 1.6 / len;
  return vec2(smoothstep(soft, -soft, r - reach) * smoothstep(1., .86, end) * (.9 - .5 * r), .8 + .2 * sin(a * (fork > 0. ? 34. : 20.)));
}

vec4 koi(vec2 p) {
  float y = abs(p.y), w = wide(p.x);
  vec3 fins = mix(uSkin, vec3(1), .35);
  vec4 c = vec4(0);
  vec2 tail = fan(p - vec2(.93, 0), .43, .4, 1.);
  c = over(c, fins * tail.y, tail.x * .92);
  vec2 back = fan(turn(vec2(p.x - .52, y - .07), .62 + uFlap * .3), .13, .42, 0.);
  c = over(c, fins * back.y, back.x * .8);
  vec2 front = fan(turn(vec2(p.x - .24, y - .078), .92 + uFlap), .23, .5, 0.);
  c = over(c, fins * front.y, front.x * .88);

  float inside = smoothstep(uPx, -uPx, y - w) * step(-.01, p.x) * step(p.x, 1.02);
  if (inside > 0.) {
    float across = p.y / max(w, .001);
    // The markings: big plates that start behind the nose and stop before the belly and the tail.
    vec2 at = vec2(p.x * 5.2 + uSeed * 17., p.y * 7. + uSeed * 5.);
    float soft = uPx * 6. + .02;
    float plate = noise(at) * .72 + noise(at * 2.3 + 9.) * .28 - smoothstep(.72, 1., abs(across)) * .16 - smoothstep(.09, .02, p.x) - smoothstep(.86, .97, p.x);
    vec3 skin = mix(uSkin, uMark, smoothstep(-soft, soft, plate - 1. + uLook.x));
    float spot = noise(at * vec2(1.7, 1.9) + 31.) * .7 + noise(at * 4.1 + 3.) * .3 - smoothstep(.07, .02, p.x);
    skin = mix(skin, uInk, smoothstep(-soft, soft, spot - 1. + uLook.y));
    skin = mix(skin, uMark, uLook.z * smoothstep(uPx, -uPx, length(p - vec2(.135, 0)) - .052));
    // Scales, a head without any, and light on a round wet back.
    vec2 s = p * 36.;
    s.y += .5 * mod(floor(s.x), 2.);
    vec2 cell = fract(s) - .5;
    skin *= 1. - .1 * smoothstep(.36, .52, length(cell + vec2(.14, 0))) * smoothstep(.2, .27, p.x) * smoothstep(.012, .004, uPx);
    vec3 n = vec3(side * across, sqrt(max(0., 1. - across * across)) + .15);
    n = normalize(n);
    skin *= .56 + .56 * max(0., dot(n, SUN));
    skin += vec3(1, .98, .92) * pow(max(0., dot(n, normalize(SUN + vec3(0, 0, 1)))), 26.) * .24;
    // The fin on its back is a thin dark line from here, with a light edge.
    float ridge = (p.x - .32) / .36;
    float thin = .011 * sin(3.1416 * clamp(ridge, 0., 1.));
    skin = mix(skin, mix(uSkin, uMark, .3) * .72, smoothstep(uPx, -uPx, abs(p.y + .004) - thin) * .75);
    skin = mix(skin, vec3(.07, .06, .06), smoothstep(uPx, -uPx, length(vec2(p.x - .082, y - w + .011)) - .0125));
    c = over(c, skin, inside);
  }
  // Two short whiskers.
  vec2 root = vec2(.035, .055), end = vec2(.05, .105), pa = vec2(p.x, y) - root, ba = end - root;
  float hair = length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.));
  c = over(c, fins, smoothstep(uPx * 1.2, 0., hair - .0015) * .6 * (1. - c.a));
  // The water takes the color out of what is deep.
  return vec4(mix(c.rgb, uWater * c.a, uDeep), c.a);
}

float shape(vec2 p, float blur) {
  float body = smoothstep(blur, -blur, abs(p.y) - wide(p.x)) * smoothstep(-blur, blur, p.x) * smoothstep(1.04 + blur, 1.04 - blur, p.x);
  vec2 q = p - vec2(.93, 0);
  float tail = smoothstep(.44, .3, length(q)) * smoothstep(.5, .3, abs(atan(q.y, q.x))) * .7;
  return max(body, tail);
}

vec4 leaf(vec2 p) {
  float r = length(p), a = atan(p.y, p.x), wave = .95 + .02 * sin(a * 7. + uSeed * 30.) + .012 * sin(a * 17. + uSeed * 9.);
  float cut = abs(p.y) - max(0., p.x) * .13 - max(0., p.x - .6) * .16;
  float inside = smoothstep(uPx, -uPx, r - wave) * smoothstep(-uPx, uPx, cut);
  float vein = abs(fract(a / 6.2832 * 11. + .5) - .5) * r * 6.2832 / 11.;
  vec3 c = mix(uSkin, uMark, smoothstep(.1, 1., r) * .7 + noise(p * 3. + uSeed * 40.) * .3);
  c = mix(c, uMark * 1.25, smoothstep(.022, .004, vein) * smoothstep(.98, .3, r) * .55);
  c = mix(c, uInk, smoothstep(wave - .1, wave, r) * .6);
  // It is a very shallow bowl, so the side away from the sun is the bright one.
  c *= .9 + .3 * dot(p, -SUN.xy);
  return vec4(c, 1) * inside;
}

vec4 lily(vec2 p) {
  vec4 c = vec4(0);
  for (int i = 0; i < 4; i++) {
    float k = float(i), many = 9. - k, size = .97 - k * .21, step_ = 6.2832 / many;
    float a = atan(p.y, p.x) + k * .37 + uSeed;
    float id = floor(a / step_ + .5);
    a -= id * step_;
    vec2 q = length(p) * vec2(cos(a), sin(a)) / size;
    // A petal is where two circles meet.
    float petal = max(length(q - vec2(.52, .36)), length(q - vec2(.52, -.36))) - .6;
    float in_ = smoothstep(uPx * 1.2, -uPx * 1.2, petal * size);
    vec3 tint = mix(vec3(1, .97, .93), uMark, smoothstep(.35, 1.05, q.x) * (.75 - k * .14));
    tint *= .8 + .2 * smoothstep(-.2, -.02, -abs(q.y) * 1.2) + .1 * hash(vec2(id, k));
    tint *= mix(.72, 1., smoothstep(0., -.09, petal));
    c = over(c, tint, in_);
  }
  float heart = length(p);
  return over(c, mix(vec3(.98, .77, .25), vec3(.86, .53, .12), smoothstep(.06, .15, heart + .03 * sin(atan(p.y, p.x) * 16.))), smoothstep(.16, .14, heart));
}

void main() {
  if (uKind == 0) color = vec4(uWater * .12, 1) * shape(uv, .045) * .42;
  else if (uKind == 1) color = koi(uv);
  else if (uKind == 2) color = vec4(uWater * .12, 1) * smoothstep(1., .72, length(uv)) * .34;
  else if (uKind == 3) color = leaf(uv);
  else if (uKind == 4) color = lily(uv);
  else if (uKind == 5) {
    // A crumb of food.
    float r = length(uv);
    color = vec4(mix(vec3(.72, .42, .2), vec3(1, .82, .56), smoothstep(.6, -.4, uv.x + uv.y)), 1) * smoothstep(.62, .5, r) * uDeep;
    color += vec4(0, 0, 0, .3) * smoothstep(1., .5, r) * (1. - color.a) * uDeep;
  } else {
    // A ring: bright where it leans to the sun, dark behind.
    float r = length(uv), off = r - uSeed * 84.;
    float slope = cos(off * .2) * exp(-off * off * .002 - uSeed * 1.35) * smoothstep(0., 16., r);
    float lit = dot(uv / max(r, 1.), normalize(SUN.xy)) * slope;
    color = vec4(1) * max(0., lit) * .42 * uDeep + vec4(0, 0, 0, 1) * max(0., -lit) * .24 * uDeep;
  }
}`;

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

type Koi = {
  /** x and y of every joint, the nose first. */
  spine: Float32Array;
  way: number;
  speed: number;
  beat: number;
  effort: number;
  long: number;
  /** How deep it likes to be, and how deep it is. */
  own: number;
  deep: number;
  seed: number;
  goal: [number, number];
  until: number;
  breed: number;
};
type Crumb = { x: number; y: number; from: number };

/** Numbers that look random and are the same every time. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Everything that lives in the pond. Knows nothing about the page. */
function stock() {
  const roll = dice(20261);
  let box = { width: 0, height: 0 };
  let time = 0;
  let scale = 1;
  let hand: { x: number; y: number } | null = null;
  let words: { left: number; top: number; right: number; bottom: number }[] = [];
  const school: Koi[] = [];
  let crumbs: Crumb[] = [];
  let fed = () => {};
  const rings: [number, number, number, number][] = [];

  const below = (x: number, y: number, more = 0) => words.some((one) => x > one.left - more && x < one.right + more && y > one.top - more && y < one.bottom + more);
  /** Somewhere to swim to, preferably not under the words. */
  const place = (): [number, number] => {
    let at: [number, number] = [0, 0];
    for (let i = 0; i < 8; i++) {
      at = [box.width * (-0.04 + roll() * 1.08), box.height * (-0.04 + roll() * 1.08)];
      if (!below(...at, 40)) break;
    }
    return at;
  };
  const ring = (x: number, y: number, force: number) => {
    rings.push([x, y, time, below(x, y, 20) ? force * 0.4 : force]);
    if (rings.length > RINGS) rings.shift();
  };
  const add = () => {
    const [x, y] = place();
    const way = roll() * 6.28;
    const long = 126 + roll() * 52;
    const spine = new Float32Array(JOINTS * 2);
    for (let i = 0; i < JOINTS; i++) spine.set([x - (Math.cos(way) * i * long * REACH) / (JOINTS - 1), y - (Math.sin(way) * i * long * REACH) / (JOINTS - 1)], i * 2);
    const own = 0.08 + roll() * 0.3;
    school.push({ spine, way, speed: 30, beat: roll() * 9, effort: 0.5, long, own, deep: own, seed: roll(), goal: place(), until: 0, breed: school.length % BREEDS.length });
  };

  const swim = (one: Koi, dt: number) => {
    const { spine } = one;
    const long = one.long * scale;
    let [x, y] = spine;
    let [gx, gy] = one.goal;
    // Food first. The splash reaches the ones far away a little later.
    let near = Infinity;
    let food: Crumb | undefined;
    for (const crumb of crumbs) {
      const far = Math.hypot(crumb.x - x, crumb.y - y);
      if (far < near && time > crumb.from + far / 620 + one.seed * 0.35) [near, food] = [far, crumb];
    }
    const hurry = !!food;
    if (food) [gx, gy] = [food.x, food.y];
    else if (hand && Math.hypot(hand.x - x, hand.y - y) < 340) {
      // Somebody is standing there. They come to see what it has brought.
      const turn = one.seed * 6.28 + time * 0.35;
      [gx, gy] = [hand.x + Math.cos(turn) * long * 0.62, hand.y + Math.sin(turn) * long * 0.62];
    } else if (time > one.until || Math.hypot(gx - x, gy - y) < long * 0.6) {
      one.goal = place();
      one.until = time + 9 + one.seed * 8;
    }

    const far = Math.hypot(gx - x, gy - y);
    let [wx, wy] = [(gx - x) / (far || 1), (gy - y) / (far || 1)];
    // They keep off each other, less so when there is something to eat.
    for (const other of school) {
      if (other === one) continue;
      for (const at of [0, 8]) {
        const [dx, dy] = [x - other.spine[at * 2], y - other.spine[at * 2 + 1]];
        const gap = Math.hypot(dx, dy) || 1;
        const push = Math.max(0, 1 - gap / (long * 0.62)) * (hurry ? 0.5 : 1.7);
        wx += (dx / gap) * push;
        wy += (dy / gap) * push;
      }
    }
    let turn = Math.atan2(wy, wx) - one.way + (hurry ? 0 : Math.sin(time * 0.6 + one.seed * 40) * 0.35);
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const most = (hurry ? 3.8 : 0.9) * dt;
    const swing = Math.min(most, Math.max(-most, turn * (hurry ? 8 : 1.6) * dt));
    one.way += swing;
    // A kick, a glide, a kick. Before a sharp turn it slows down.
    const calm = (30 + one.seed * 16) * (1 + 0.35 * Math.sin(time * 0.7 + one.seed * 30));
    const want = (hurry ? Math.min(230, Math.max(46, far * 2.4)) : calm) * Math.max(0.3, Math.cos(Math.min(1.4, Math.abs(turn) * 0.8))) * Math.sqrt(scale);
    one.speed += (want - one.speed) * (1 - Math.exp(-dt * (hurry ? 4.5 : 1.1)));
    one.beat += dt * (2.4 + one.speed * 0.062);
    one.effort += (Math.min(1.5, 0.5 + one.speed / 130 + Math.min(0.5, Math.abs(turn) * 0.4)) - one.effort) * (1 - Math.exp(-dt * 3));
    // It turns around its shoulders, so the nose swings out to the side.
    x += Math.cos(one.way) * one.speed * dt - Math.sin(one.way) * swing * long * 0.3;
    y += Math.sin(one.way) * one.speed * dt + Math.cos(one.way) * swing * long * 0.3;
    spine[0] = x;
    spine[1] = y;
    // Every joint is towed by the one before. The head is stiff, and the tail bends the most.
    const step = (long * REACH) / (JOINTS - 1);
    let before = one.way + Math.PI;
    for (let i = 1; i < JOINTS; i++) {
      let to = Math.atan2(spine[i * 2 + 1] - spine[i * 2 - 1], spine[i * 2] - spine[i * 2 - 2]) - before;
      to = Math.atan2(Math.sin(to), Math.cos(to));
      const bend = i < 3 ? 0.03 : 0.07 + (0.14 * i) / JOINTS;
      before += Math.min(bend, Math.max(-bend, to));
      spine[i * 2] = spine[i * 2 - 2] + Math.cos(before) * step;
      spine[i * 2 + 1] = spine[i * 2 - 1] + Math.sin(before) * step;
    }
    // Down it goes before it gets to the words, and up again when all of it is past them.
    const wide = 14 + long * 0.11;
    const hidden = [0.32, 0.12].some((soon) => below(x + Math.cos(one.way) * one.speed * soon, y + Math.sin(one.way) * one.speed * soon, wide)) || [0, 4, 8, 12, 16].some((i) => below(spine[i * 2], spine[i * 2 + 1], wide));
    one.deep += ((hidden ? 0.88 : hurry ? 0.02 : one.own) - one.deep) * (1 - Math.exp(-dt * (hidden ? 7 : 2.2)));
    if (food && near < 9 * scale + 3) {
      crumbs = crumbs.filter((crumb) => crumb !== food);
      ring(food.x, food.y, 0.4);
    }
  };

  return {
    school,
    rings,
    below,
    get crumbs() {
      return crumbs;
    },
    get time() {
      return time;
    },
    get box() {
      return box;
    },
    get scale() {
      return scale;
    },
    /** Somebody stands here, or has gone. */
    notice(at: { x: number; y: number } | null) {
      hand = at;
    },
    fit(next: typeof box, size: number, many: number, text: typeof words) {
      const first = !box.width;
      box = next;
      words = text;
      // A phone gets smaller fish.
      scale = size * Math.min(1, 0.62 + next.width / 2400);
      while (school.length > many) school.pop();
      while (school.length < many) add();
      // Before anyone looks they have been swimming for a while.
      if (first) for (let i = 0; i < 420; i++) this.step(1 / 30);
    },
    step(dt: number) {
      time += dt;
      for (const one of school) swim(one, dt);
      crumbs = crumbs.filter((crumb) => time < crumb.from + 12);
    },
    /** A pinch of food. Without a place it lands where there is room. */
    feed(at?: { x: number; y: number }) {
      const [x, y] = at ? [at.x, at.y] : place();
      const spot = at ? [x, y] : [Math.min(box.width - 60, Math.max(60, x)), Math.min(box.height - 60, Math.max(60, y))];
      ring(spot[0], spot[1], 1);
      for (let i = 0; i < 5; i++) {
        const [turn, far] = [roll() * 6.28, Math.sqrt(roll()) * 30 * Math.sqrt(scale)];
        crumbs.push({ x: spot[0] + Math.cos(turn) * far, y: spot[1] + Math.sin(turn) * far, from: time + roll() * 0.15 });
      }
      crumbs = crumbs.slice(-CRUMBS);
      fed();
    },
    /** Tells when somebody has fed them. */
    listen(next: () => void) {
      fed = next;
    },
  };
}

/** Leaves, from the right and the top or the bottom edge: x, y, radius, turn. Below zero counts from the bottom. */
const LEAVES = [
  [64, 44, 66, 2.3],
  [172, 4, 48, 1.1],
  [-8, 150, 52, 3.4],
  [18, -22, 44, 4.2],
  [104, -4, 60, 5.4],
  [196, -20, 26, 0.6],
];
const FLOWER = [128, 74, 29, 0.4];

/** Puts the pond on a canvas. Returns nothing without WebGL2. */
function paint(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  ["aAt", "aUv", "aSide"].forEach((name, i) => gl.bindAttribLocation(program, i, name));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 2, gl.FLOAT, false, 24, i * 8);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name)!;
  };

  const ribbon = new Float32Array((JOINTS + 1) * 12);
  /** A strip along the back of a fish, wide enough for its fins. The shader paints the fish on it. */
  const strip = (one: Koi, long: number) => {
    const { spine } = one;
    const at = (i: number) => {
      const j = Math.min(JOINTS - 1, Math.max(0, i));
      const [a, b] = [Math.max(0, j - 1), Math.min(JOINTS - 1, j + 1)];
      const [dx, dy] = [spine[b * 2] - spine[a * 2], spine[b * 2 + 1] - spine[a * 2 + 1]];
      const size = Math.hypot(dx, dy) || 1;
      const along = j / (JOINTS - 1);
      // The swimming itself is a wave that grows on its way to the tail.
      const sway = Math.sin(one.beat - along * 5.4) * long * (0.012 + 0.085 * along * along) * one.effort;
      return [spine[j * 2] - (dy / size) * sway, spine[j * 2 + 1] + (dx / size) * sway];
    };
    for (let i = -1; i < JOINTS; i++) {
      const [a, b, c] = [at(i - 1), at(i), at(i + 1)];
      const [dx, dy] = [c[0] - a[0], c[1] - a[1]];
      const size = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [-dy / size, dx / size];
      // One more point before the nose, so that it is not cut off.
      const ahead = i < 0 ? long * 0.03 : 0;
      const [x, y] = [b[0] - (dx / size) * ahead, b[1] - (dy / size) * ahead];
      const along = i < 0 ? -0.03 : (i / (JOINTS - 1)) * REACH;
      // Wide at the front fins, narrow at the tail, where it bends the most.
      const half = 0.33 - 0.13 * Math.min(1, Math.max(0, (along - 0.4) / 0.35));
      const [wx, wy] = [nx * half * long, ny * half * long];
      ribbon.set([x + wx, y + wy, along, half, nx, ny, x - wx, y - wy, along, -half, nx, ny], (i + 1) * 12);
    }
    gl.bufferData(gl.ARRAY_BUFFER, ribbon, gl.DYNAMIC_DRAW);
  };
  const square = new Float32Array(24);
  const plate = (x: number, y: number, half: number, unit = 1, turn = 0) => {
    const [c, s] = [Math.cos(turn) * half, Math.sin(turn) * half];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v], i) => square.set([x + u * c - v * s, y + u * s + v * c, u * unit, v * unit, 0, 0], i * 6));
    gl.bufferData(gl.ARRAY_BUFFER, square, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const card = gl.getExtension("WEBGL_debug_renderer_info");
  const colors = BREEDS.map(([skin, mark, ink, ...look]) => [rgb(skin), rgb(mark), rgb(ink), look] as const);

  return {
    draw(pond: ReturnType<typeof stock>, water: string, pads: boolean) {
      const { box, time, scale, school, rings, crumbs } = pond;
      const density = canvas.width / box.width;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(at("uBox"), box.width, box.height);
      gl.uniform1f(at("uTime"), time);
      gl.uniform4fv(at("uRings"), Array.from({ length: RINGS }, (_, i) => rings[i] ?? [0, 0, -99, 0]).flat());
      gl.uniform3fv(at("uWater"), rgb(water));
      const kind = (one: number, bend = 0, x = 0, y = 0) => {
        gl.uniform1i(at("uKind"), one);
        gl.uniform1f(at("uBend"), bend);
        gl.uniform2f(at("uMove"), x, y);
      };

      // On the ground: the shadows, further off the higher something swims.
      for (const one of school) {
        strip(one, one.long * scale);
        const high = (1.1 - one.deep) * 24 * scale;
        kind(0, 1, high * 0.55, high);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (JOINTS + 1) * 2);
      }
      const small = Math.min(1, 0.45 + box.width / 1500);
      const leaves = pads
        ? LEAVES.map(([x, y, r, turn], i) => {
            const drift = Math.sin(time * 0.22 + i * 2);
            return { x: box.width - x * small + drift * 3, y: (y < 0 ? box.height + y * small : y * small) + Math.cos(time * 0.17 + i) * 3, r: r * small, turn: turn + drift * 0.03, i };
          })
        : [];
      kind(2, 1);
      for (const { x, y, r } of leaves) plate(x + 16 * small, y + 28 * small, r * 1.12);

      for (const one of school.toSorted((a, b) => b.deep - a.deep)) {
        const [skin, mark, ink, look] = colors[one.breed];
        const long = one.long * scale;
        strip(one, long);
        kind(1, 1);
        gl.uniform3fv(at("uSkin"), skin);
        gl.uniform3fv(at("uMark"), mark);
        gl.uniform3fv(at("uInk"), ink);
        gl.uniform4f(at("uLook"), look[0], look[1], look[2], 0);
        gl.uniform1f(at("uSeed"), one.seed);
        gl.uniform1f(at("uDeep"), 0.05 + one.deep * 0.9);
        gl.uniform1f(at("uPx"), 0.75 / (long * density));
        gl.uniform1f(at("uFlap"), Math.sin(one.beat * 0.45) * 0.16 - Math.min(0.42, one.speed / 420));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (JOINTS + 1) * 2);
      }

      kind(5);
      for (const crumb of crumbs) {
        if (time < crumb.from) continue;
        // It lands from above, floats, and goes down in the end if nobody wants it. Below the words it is faint.
        const age = time - crumb.from;
        gl.uniform1f(at("uDeep"), Math.min(1, age * 8, (12 - age) / 3) * (pond.below(crumb.x, crumb.y, 6) ? 0.4 : 1));
        plate(crumb.x, crumb.y, (4.6 + Math.max(0, 0.2 - age) * 22) * Math.sqrt(scale));
      }
      kind(6);
      for (const [x, y, from, force] of rings) {
        const age = time - from;
        if (age > 3) continue;
        gl.uniform1f(at("uSeed"), age);
        gl.uniform1f(at("uDeep"), Math.min(1, age * 5) * force);
        const reach = age * 84 + 60;
        plate(x, y, reach, reach);
      }
      gl.uniform3f(at("uSkin"), 0.23, 0.42, 0.21);
      gl.uniform3f(at("uMark"), 0.42, 0.6, 0.3);
      gl.uniform3f(at("uInk"), 0.55, 0.62, 0.36);
      for (const { x, y, r, turn, i } of leaves) {
        kind(3);
        gl.uniform1f(at("uSeed"), i * 0.37);
        gl.uniform1f(at("uPx"), 0.75 / (r * density));
        plate(x, y, r * 1.02, 1.02, turn);
      }
      if (pads) {
        const [x, y, r, turn] = FLOWER;
        kind(2);
        plate(box.width - (x - 5) * small, (y + 7) * small, r * small * 1.1);
        kind(4);
        gl.uniform3f(at("uMark"), 0.93, 0.45, 0.5);
        gl.uniform1f(at("uSeed"), 0.3);
        gl.uniform1f(at("uPx"), 0.75 / (r * small * density));
        plate(box.width - x * small, y * small, r * small, 1, turn + Math.sin(time * 0.2) * 0.04);
      }
    },
    /** Whether there is no graphics card, and the processor has to paint every pixel. */
    byHand: !!card && /swiftshader|llvmpipe|basic render/i.test(gl.getParameter(card.UNMASKED_RENDERER_WEBGL) as string),
    end: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

/** A pond with koi in it. They come for food, and dive where they pass below your words. */
export function FeedingTime({ ref, fish = 7, size = 1, water = "#1c4a42", pads = true, children, className, style, onClick, onPointerMove, onPointerLeave, ...props }: FeedingTimeProps) {
  const host = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const [life] = React.useState(stock);
  const refresh = React.useRef<() => void>(null);

  /** Fits the pond to its box, and finds out where the words are. */
  const fit = React.useEffectEvent((node: HTMLElement) => {
    const box = node.getBoundingClientRect();
    const range = document.createRange();
    // Line by line, so that they stay bright right next to a short one.
    const words = Array.from(node.querySelectorAll("h1,h2,h3,h4,p,li,label,a,button,input"))
      .flatMap((one) => {
        range.selectNodeContents(one);
        return one.matches("a,button,input") ? [one.getBoundingClientRect()] : Array.from(range.getClientRects());
      })
      .map((one) => ({ left: one.left - box.left, right: one.right - box.left, top: one.top - box.top, bottom: one.bottom - box.top }));
    life.fit({ width: node.clientWidth, height: node.clientHeight }, size, fish, words);
  });
  const show = React.useEffectEvent((brush: NonNullable<ReturnType<typeof paint>>) => brush.draw(life, water, pads));

  React.useEffect(() => {
    const node = host.current;
    if (!node) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    canvas.setAttribute("aria-hidden", "true");
    const brush = paint(canvas);
    if (!brush) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let seen = true;
    let sharp = 2;
    let slow = brush.byHand;
    let again = true;
    let gaps: number[] = [];
    const draw = () => {
      if (life.box.width) show(brush);
    };
    const tick = (now: number) => {
      const gap = now - last;
      last = now;
      // If most of the frames come late, it gets by on fewer pixels. If that does not help, it holds still.
      if (gaps.push(gap) === 30) {
        if (gaps.filter((one) => one > 45).length > 20) {
          slow = Math.min(sharp, devicePixelRatio) <= 1;
          sharp = 1;
          frame = 0;
          resize();
        }
        gaps = [];
        if (slow) return;
      }
      life.step(Math.min(0.05, gap / 1000));
      draw();
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      gaps = [];
      if (seen && !document.hidden && !still.matches && !slow) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else draw();
    };
    const resize = () => {
      if (!node.clientWidth) return;
      // A very large screen gets a little less, because all of it has to be put together sixty times a second.
      const density = Math.min(sharp, devicePixelRatio, Math.sqrt(6e6 / (node.clientWidth * node.clientHeight)));
      canvas.width = Math.round(node.clientWidth * density);
      canvas.height = Math.round(node.clientHeight * density);
      fit(node);
      if (!canvas.isConnected) node.prepend(canvas);
      if (!frame) draw();
    };
    refresh.current = resize;
    // When nothing moves, the food still does its work: the next picture is the one where they are eating.
    life.listen(() => {
      if (frame) return;
      const now = life.time;
      for (let i = 0; i < 300 && life.crumbs.filter((crumb) => crumb.from >= now).length > 2; i++) life.step(1 / 30);
      draw();
    });
    const box = new ResizeObserver(resize);
    box.observe(node);
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      // A busy page looks the same as a slow device. It gets one more try the next time it comes into view.
      if (!seen && again && sharp < 2) {
        [sharp, slow, again] = [2, brush.byHand, false];
        resize();
      }
      sync();
    });
    view.observe(node);
    still.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      box.disconnect();
      view.disconnect();
      still.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      refresh.current = null;
      canvas.remove();
      brush.end();
    };
  }, [life]);
  React.useEffect(() => refresh.current?.(), [fish, size, water, pads, children]);

  const place = (event: React.MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  return (
    <div
      ref={host}
      onClick={(event) => {
        onClick?.(event);
        if (!(event.target as Element).closest("a,button,input,textarea,select,label")) life.feed(place(event));
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (event.pointerType === "mouse") life.notice(place(event));
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        life.notice(null);
      }}
      className={cn("relative isolate overflow-hidden bg-(--water) bg-[radial-gradient(120%_100%_at_20%_-10%,color-mix(in_oklab,var(--water),white_16%),transparent_60%),radial-gradient(90%_90%_at_80%_110%,color-mix(in_oklab,var(--water),black_52%),transparent_75%)] text-white", className)}
      style={{ "--water": water, ...style } as React.CSSProperties}
      {...props}
    >
      <div className="relative z-10">{typeof children === "function" ? children(() => life.feed()) : children}</div>
    </div>
  );
}
