"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ContourLinesProps extends React.ComponentProps<"div"> {
  /** How many height lines cross the map. */
  lines?: number;
  /** Line thickness, in pixels. Every fifth line is heavier. */
  weight?: number;
  /** Hill that rises under the pointer. 0 leaves the land alone. */
  lift?: number;
  /** How fast the land shifts. 0 holds a still map. */
  speed?: number;
  /** How strong the lines are, from 0 to 1. */
  strength?: number;
  /** Hex color of the lines. Leave it out and they follow the theme. */
  color?: string;
}

const FRAGMENT = `
uniform float uLines, uWeight, uLift, uStrength;
uniform vec3 uPoint, uInk;

float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float stroke(float f, float width) {
  float d = abs(fract(f - .5) - .5) / max(fwidth(f), 1e-4);
  return 1. - smoothstep(width * .5, width * .5 + 1., d);
}

void main() {
  float unit = min(uSize.x, uSize.y);
  vec2 p = gl_FragCoord.xy / unit * 1.7;
  float t = uTime * .035;
  float land = noise(p + t) * .62 + noise(p * 2.1 - t * 1.3 + 7.) * .27 + noise(p * 4.3 + t + 3.) * .08;
  vec2 away = (gl_FragCoord.xy - uPoint.xy * uSize) / unit;
  land += uLift * uPoint.z * .42 * exp(-dot(away, away) * 11.);
  float f = land * uLines;
  float ink = max(stroke(f, uWeight) * .5, stroke(f / 5., uWeight * 1.7));
  color = vec4(uInk, 1.) * ink * uStrength;
}`;

/** A living height map behind your content. The land rises under the pointer, and the ink follows the theme. */
export function ContourLines({ lines = 22, weight = 1, lift = 0.7, speed = 1, strength = 0.55, color, className, children, ref, ...props }: ContourLinesProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const host = React.useRef<HTMLDivElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);

  React.useEffect(() => {
    if (!host.current) return;
    shader.current = createShader(host.current, FRAGMENT);
    return () => shader.current?.destroy();
  }, []);

  React.useEffect(() => {
    const box = root.current!;
    const density = Math.min(window.devicePixelRatio, 1.5);
    const now = { x: 0.7, y: 0.5, z: 0 };
    const goal = { ...now };
    let frame = 0;
    const draw = () =>
      shader.current?.set({ uLines: lines, uWeight: weight * density, uLift: lift, uStrength: strength, uInk: hexToRgb(color ?? "#000000"), uPoint: [now.x, now.y, now.z] }, speed);
    draw();
    if (!lift || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tick = () => {
      let gap = 0;
      for (const key of ["x", "y", "z"] as const) {
        const step = goal[key] - now[key];
        gap += Math.abs(step);
        now[key] += step * (key === "z" ? 0.06 : 0.1);
      }
      draw();
      frame = gap > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      frame ||= requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      const area = box.getBoundingClientRect();
      goal.x = (event.clientX - area.left) / area.width;
      goal.y = 1 - (event.clientY - area.top) / area.height;
      if (now.z < 0.02) Object.assign(now, { x: goal.x, y: goal.y });
      goal.z = 1;
      wake();
    };
    const leave = () => {
      goal.z = 0;
      wake();
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
    };
  }, [lines, weight, lift, speed, strength, color]);

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden bg-background text-foreground", className)} {...props}>
      <div ref={host} aria-hidden className={cn("absolute inset-0 -z-10", !color && "dark:invert")} />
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
