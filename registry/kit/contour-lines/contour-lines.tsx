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
export function ContourLines({ lines = 22, weight = 1, lift = 0.7, speed = 1, strength = 0.55, color, className, children, ...props }: ContourLinesProps) {
  const root = React.useRef<HTMLDivElement>(null);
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
 */
function createShader(host: HTMLElement, fragment: string, maxDpr = 1.5) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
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
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let uniforms: Uniforms = {};
  let speed = 1;
  let time = 0;
  let last = 0;
  let frame = 0;
  let visible = true;

  const draw = () => {
    gl.uniform1f(gl.getUniformLocation(program, "uTime"), time);
    gl.uniform2f(gl.getUniformLocation(program, "uSize"), canvas.width, canvas.height);
    for (const [name, value] of Object.entries(uniforms)) {
      const at = gl.getUniformLocation(program, name);
      if (typeof value === "number") gl.uniform1f(at, value);
      else if (value.length === 2) gl.uniform2fv(at, value);
      else gl.uniform3fv(at, value);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (now: number) => {
    time += Math.min(now - last, 64) * 0.001 * speed;
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !still.matches && speed > 0) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else draw();
  };

  const resize = new ResizeObserver(() => {
    const dpr = Math.min(window.devicePixelRatio, maxDpr);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  host.append(canvas);
  resize.observe(canvas);
  seen.observe(canvas);
  still.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);

  return {
    set(next: Uniforms, nextSpeed = 1) {
      const wasStill = speed <= 0;
      uniforms = next;
      speed = nextSpeed;
      if (wasStill !== speed <= 0) sync();
      else draw();
    },
    destroy() {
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
