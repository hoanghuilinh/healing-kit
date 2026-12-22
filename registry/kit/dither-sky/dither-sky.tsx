"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface DitherSkyProps extends React.ComponentProps<"div"> {
  /** Two to five hex colors, from the top of the sky down to the light. */
  colors?: string[];
  /** Size of a dot, in pixels. */
  pixel?: number;
  /** How much cloud there is, from 0 to 1. */
  cover?: number;
  /** Speed of the wind. 0 holds a still sky. */
  speed?: number;
  /** Where the sun sits, from 0 at the left to 1 at the right. */
  sun?: number;
}

const DEFAULT_COLORS = ["#1b1b3a", "#5b3f8c", "#e0607e", "#ffb26b", "#fff1c9"];

const FRAGMENT = `
uniform vec3 uColors[5];
uniform float uCount, uCover, uSun;

float hash(vec2 p) {
  p = fract(p * vec2(233.34, 851.73));
  p += dot(p, p + 23.45);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float cloud(vec2 p) {
  float sum = 0., size = .5;
  for (int i = 0; i < 5; i++) {
    sum += noise(p) * size;
    p = p * 2.03 + 11.;
    size *= .5;
  }
  return sum;
}

// 8 by 8 ordered threshold, built one bit at a time.
float threshold(ivec2 p) {
  int v = 0;
  for (int i = 0; i < 3; i++) {
    int x = (p.x >> i) & 1, y = (p.y >> i) & 1;
    v = v * 4 + 2 * (x ^ y) + y;
  }
  return (float(v) + .5) / 64.;
}

void main() {
  // One drawn pixel is one dot. The browser scales it up.
  vec2 uv = gl_FragCoord.xy / uSize;
  float wide = uSize.x / uSize.y;
  vec2 p = vec2(uv.x * wide, uv.y);
  float t = uTime * .03;

  vec2 toSun = p - vec2(uSun * wide, .3);
  float glow = exp(-dot(toSun, toSun) * 5.);
  float tone = pow(1. - uv.y, 1.5) * .62 + glow * .34 - .04;
  tone = max(tone, smoothstep(.115, .11, length(toSun)));

  // Clouds flatten toward the horizon and catch the light on the side of the sun.
  vec2 q = vec2(p.x * 1.5 + t, uv.y * 4.2);
  float edge = 1.02 - uCover * .8;
  float mass = smoothstep(edge - .2, edge + .16, cloud(q) + .34 * (1. - abs(uv.y - .34) * 2.2));
  vec2 lean = normalize(toSun + 1e-4) * vec2(1., 2.4) * .1;
  float lit = clamp((cloud(q) - cloud(q - lean)) * 3.6 + .42 + glow * .3, 0., 1.);
  tone = mix(tone, lit * .85, mass * .9);

  float step = clamp(tone, 0., .999) * (uCount - 1.);
  int index = int(min(floor(step + threshold(ivec2(gl_FragCoord.xy))), uCount - 1.));
  color = vec4(uColors[index], 1.);
}`;

/** A drifting sky printed in a handful of flat colors, dot by dot. */
export function DitherSky({ colors = DEFAULT_COLORS, pixel = 3, cover = 0.55, speed = 1, sun = 0.72, className, children, ...props }: DitherSkyProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);
  const palette = colors.slice(0, 5).join(",");

  React.useEffect(() => {
    if (!host.current) return;
    shader.current = createShader(host.current, FRAGMENT);
    return () => shader.current?.destroy();
  }, []);

  React.useEffect(() => {
    const list = palette.split(",");
    shader.current?.set(
      {
        uColors: Array.from({ length: 5 }, (_, i) => hexToRgb(list[i] ?? list[0])).flat(),
        uCount: list.length,
        uCover: cover,
        uSun: sun,
      },
      speed,
      1 / Math.max(1, pixel),
    );
  }, [palette, pixel, cover, speed, sun]);

  return (
    <div className={cn("relative isolate overflow-hidden", className)} {...props}>
      <div ref={host} aria-hidden className="absolute inset-0 -z-10 overflow-hidden [&>canvas]:[image-rendering:pixelated]" style={{ background: `linear-gradient(${colors.join(", ")})` }} />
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
