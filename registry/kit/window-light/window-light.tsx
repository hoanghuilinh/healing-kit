"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface WindowLightProps extends React.ComponentProps<"div"> {
  /** Hex colors of the wall in shade and of the wall in the light. */
  colors?: string[];
  /** Panes across and down. */
  panes?: "tall" | "wide" | "none";
  /** How many leaves move in front of the window, from 0 to 1. */
  leaves?: number;
  /** How soft the shadow is, from 0 to 1. */
  blur?: number;
  /** Speed of the wind. 0 holds the leaves still. */
  wind?: number;
  /** Lean of the light, from -1 to 1. */
  lean?: number;
}

const DEFAULT_COLORS = ["#cdbfae", "#fff3dc"];
const PANES = { tall: [2, 4], wide: [4, 3], none: [1, 1] };

const FRAGMENT = `
uniform vec3 uShade, uLight;
uniform vec2 uPanes;
uniform float uLeaves, uBlur, uLean;

float hash(float n) { return fract(sin(n * 78.233) * 43758.5453); }
float grain(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }

// A leaf is where two circles overlap. Returns how much light it blocks.
float leaf(vec2 p, vec2 at, float angle, float size, float soft) {
  p -= at;
  float c = cos(angle), s = sin(angle);
  p = mat2(c, -s, s, c) * p / size;
  float d = max(length(p - vec2(0., .62)), length(p + vec2(0., .62))) - 1.;
  return 1. - smoothstep(-soft / size, soft / size, d);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float wide = uSize.x / uSize.y;
  // Stand in the light: slide and tilt the wall until the window is a plain rectangle.
  vec2 p = vec2((uv.x - .5) * wide, uv.y - .5);
  float room = clamp(wide, .6, 1.7);
  vec2 q = vec2(p.x - p.y * uLean * .55 - room * .12, p.y + p.x * uLean * .16);
  q /= vec2(room * .43, .47);

  // The farther the light travels down the wall, the softer the edge.
  float soft = mix(.008, .1, uBlur) * (1.25 - uv.y * .7);

  vec2 edge = smoothstep(vec2(1. + soft), vec2(1. - soft), abs(q));
  vec2 cell = abs(fract((q * .5 + .5) * uPanes) - .5) * 2. / uPanes;
  vec2 bar = smoothstep(vec2(1.) / uPanes - .035 + soft * .5, vec2(1.) / uPanes - .035 - soft * .8, cell);
  bar = mix(vec2(1.), bar, step(1.5, uPanes));
  float lit = edge.x * edge.y * bar.x * bar.y;

  // Two branches reach in from the top corner. Wind runs down each one, so tips move most.
  float shade = 0.;
  for (int b = 0; b < 4; b++) {
    float fb = float(b);
    if (fb >= uLeaves * 4.) break;
    vec2 root = vec2(room * (.62 - fb * .3), .66 + hash(fb) * .06);
    // Most of the wall is out of reach of this branch.
    if (lit < .01 || distance(p, root) > 1.05) continue;
    float way = -2.35 + fb * .16 + sin(uTime * .5 + fb * 1.7) * .035;
    for (int i = 0; i < 11; i++) {
      float along = float(i) / 10.;
      float sway = sin(uTime * (.8 + fb * .13) + along * 2.6 + fb * 2.) * .11 * along + sin(uTime * 2.1 + float(i) * 1.3) * .02;
      float dir = way + sway + along * .45;
      vec2 at = root + vec2(cos(dir), sin(dir)) * along * (.66 + .16 * hash(fb + 4.));
      float side = mod(float(i), 2.) * 2. - 1.;
      float turn = dir + 1.57 + side * (.85 + .3 * hash(fb * 11. + float(i))) + sway * 2.;
      float size = .1 * (1.15 - along * .45) * (.8 + .4 * hash(float(i) + fb * 5.));
      vec2 off = vec2(cos(dir + side * 1.2), sin(dir + side * 1.2)) * size * .8;
      shade = max(shade, leaf(p, at + off, turn, size, soft * (.55 + fb * .3)) * (.94 - fb * .1));
    }
  }
  lit *= 1. - shade;

  // Light falls off across the wall, and what bounces back warms the shade a little.
  float glow = exp(-dot(q * .6, q * .6)) * .3;
  float fall = .86 + .14 * uv.y;
  vec3 wall = mix(uShade * (.93 + .1 * uv.y), uLight, clamp(lit * fall + glow * .5, 0., 1.));
  wall += (grain(gl_FragCoord.xy) - .5) * .018;
  color = vec4(wall, 1.);
}`;

/** Sun through a window, falling on the wall behind your words. Leaves move in the wind outside. */
export function WindowLight({ colors = DEFAULT_COLORS, panes = "tall", leaves = 0.75, blur = 0.35, wind = 1, lean = 0.5, className, style, children, ...props }: WindowLightProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);
  const [shade, light] = colors;
  // Words take dark ink on a bright wall and white on a dark one. Set `style.color` to choose your own.
  const [r, g, b] = hexToRgb(shade);
  const ink = r * 0.3 + g * 0.59 + b * 0.11 > 0.4 ? "#2b211a" : "#ffffff";

  React.useEffect(() => {
    if (!host.current) return;
    shader.current = createShader(host.current, FRAGMENT, 0.4);
    return () => shader.current?.destroy();
  }, []);

  React.useEffect(() => {
    shader.current?.set({ uShade: hexToRgb(shade), uLight: hexToRgb(light), uPanes: PANES[panes], uLeaves: leaves, uBlur: blur, uLean: lean }, wind);
  }, [shade, light, panes, leaves, blur, wind, lean]);

  return (
    <div className={cn("relative isolate overflow-hidden", className)} style={{ color: ink, ...style }} {...props}>
      <div ref={host} aria-hidden className="absolute inset-0 -z-10 overflow-hidden" style={{ background: `linear-gradient(200deg, ${light}, ${shade} 70%)` }} />
      {children}
    </div>
  );
}

/* shader helper */
type Uniforms = Record<string, number | number[]>;

/**
 * Draws one fragment shader inside a host element. Pauses off screen and in hidden tabs,
 * draws a single frame under reduced motion, and returns null without WebGL2.
 * On a device too slow to keep up it holds a still picture, so the page stays smooth.
 * `density` is how many pixels it draws per CSS pixel. By default it follows the screen, up to 1.5.
 * `fps` caps the pictures per second. Something that moves slowly looks the same at 30, for half the work.
 */
function createShader(host: HTMLElement, fragment: string, density?: number, fps = 60) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;top:0;left:0";
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"],
    [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;uniform vec2 uSize;uniform float uTime;out vec4 color;\n${fragment}`],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let uniforms: Uniforms = {};
  let speed = 1;
  let time = 0;
  let last = 0;
  let frame = 0;
  let ready = false;
  let visible = true;
  let slow = false;
  let gaps: number[] | null = [];
  let wait: ReturnType<typeof setTimeout> | undefined;

  // Compiling can take a while. The page carries on, and the first picture comes when it is done.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const start = () => {
    if (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      frame = requestAnimationFrame(start);
      return;
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    ready = true;
    host.append(canvas);
    fit();
    sync();
  };

  // Asking where a uniform lives makes the page wait for the graphics card, so each is asked once.
  const places = new Map<string, WebGLUniformLocation | null>();
  const place = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name)!;
  };

  const draw = () => {
    if (!ready) return;
    gl.uniform1f(place("uTime"), time);
    gl.uniform2f(place("uSize"), canvas.width, canvas.height);
    for (const [name, value] of Object.entries(uniforms)) {
      const at = place(name);
      if (typeof value === "number") gl.uniform1f(at, value);
      else if (value.length === 2) gl.uniform2fv(at, value);
      else gl.uniform3fv(at, value);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (now: number) => {
    if (fps < 60 && now - last < 1000 / fps - 5) {
      frame = requestAnimationFrame(tick);
      return;
    }
    // Judge the first dozen frames once: most of them under 20 a second, and it stops here.
    if (gaps && gaps.push(now - last) === 12) {
      slow = gaps.filter((gap) => gap > 50).length > 6;
      gaps = null;
      if (slow) return void (frame = 0);
    }
    time += Math.min(now - last, 64) * 0.001 * speed;
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    if (!ready) return;
    cancelAnimationFrame(frame);
    frame = 0;
    if (visible && !document.hidden && !still.matches && !slow && speed > 0) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else draw();
  };

  const fit = () => {
    if (!ready) return;
    const per = density ?? Math.min(window.devicePixelRatio, 1.5);
    canvas.width = Math.max(1, Math.ceil(host.clientWidth * per));
    canvas.height = Math.max(1, Math.ceil(host.clientHeight * per));
    canvas.style.width = `${canvas.width / per}px`;
    canvas.style.height = `${canvas.height / per}px`;
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  };
  const resize = new ResizeObserver(fit);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  frame = requestAnimationFrame(start);
  resize.observe(host);
  seen.observe(host);
  still.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);

  return {
    /** The shader's own clock, in seconds. */
    now: () => time,
    set(next: Uniforms, nextSpeed = 1, nextDensity = density) {
      const wasStill = speed <= 0;
      uniforms = next;
      speed = nextSpeed;
      if (nextDensity !== density) {
        density = nextDensity;
        fit();
      }
      if (wasStill !== speed <= 0) sync();
      else if (frame) return; // The next picture has it.
      else if (!slow) draw();
      else
        wait ??= setTimeout(() => {
          wait = undefined;
          draw();
        }, 120);
    },
    destroy() {
      clearTimeout(wait);
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      still.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}

function hexToRgb(hex: string) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.replace(/./g, "$&$&") : value;
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16) / 255);
}
