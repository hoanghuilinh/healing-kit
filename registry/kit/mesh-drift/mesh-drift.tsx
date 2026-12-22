"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface MeshDriftProps extends React.ComponentProps<"div"> {
  /** Two to five hex colors. The first one is the ground the others flow over. */
  colors?: string[];
  /** How fast the colors travel. 0 holds a still frame. */
  speed?: number;
  /** Size of the color fields. Higher is broader and calmer. */
  scale?: number;
  /** Strength of the light on the folds. 0 is a flat gradient. */
  depth?: number;
  /** Film grain, which also hides banding on large screens. */
  grain?: number;
}

const DEFAULT_COLORS = ["#0f2a2e", "#e8663d", "#f3c9a5", "#2f6f73", "#f7ead9"];

const FRAGMENT = `
uniform vec3 uColors[5];
uniform float uCount, uScale, uDepth, uGrain;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 fold(vec2 p, float t) {
  for (float i = 1.; i < 4.; i++) {
    p.x += .42 / i * sin(i * 1.7 * p.y + t * .9 + i * 1.3);
    p.y += .38 / i * cos(i * 1.5 * p.x - t * .7 + i * 2.1);
  }
  return p;
}

float height(vec2 p) { return .5 + .5 * sin(p.x * 1.6 + p.y * 1.1); }

void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * uSize) / min(uSize.x, uSize.y);
  float t = uTime * .22 + 4.;
  vec2 q = uv * 2.4 / uScale;
  vec2 p = fold(q, t);

  // Lay the colors down one sheet at a time, in linear light, so they overlap instead of turning to mud.
  vec3 c = pow(uColors[0], vec3(2.2));
  for (float i = 1.; i < 5.; i++) {
    if (i >= uCount) break;
    float sheet = sin(p.x * (1.1 + i * .17) + i * 2.3 + t * .21 * i) * cos(p.y * (1.3 - i * .11) - i * 1.9 - t * .17 * i);
    c = mix(c, pow(uColors[int(i)], vec3(2.2)), smoothstep(-.15 + i * .06, .6 + i * .04, sheet));
  }
  c = pow(c, vec3(1. / 2.2));

  float e = .012;
  float h = height(p);
  vec2 slope = vec2(height(fold(q + vec2(e, 0.), t)) - h, height(fold(q + vec2(0., e), t)) - h) / e;
  vec3 normal = normalize(vec3(-slope * .55, 1.));
  float light = dot(normal, normalize(vec3(-.5, .65, .75)));
  c *= mix(1., .62 + .56 * light, uDepth);
  c += pow(max(light, 0.), 18.) * .16 * uDepth;
  c += (hash(gl_FragCoord.xy + fract(uTime)) - .5) * uGrain;
  color = vec4(clamp(c, 0., 1.), 1.);
}`;

/** A slow, lit field of color that sits behind your content. */
export function MeshDrift({
  colors = DEFAULT_COLORS,
  speed = 1,
  scale = 1.4,
  depth = 0.7,
  grain = 0.06,
  className,
  style,
  children,
  ...props
}: MeshDriftProps) {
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
        uScale: scale,
        uDepth: depth,
        uGrain: grain,
      },
      speed,
    );
  }, [palette, speed, scale, depth, grain]);

  const [ground, a = ground, b = a, c = b] = colors;

  return (
    <div className={cn("relative isolate overflow-hidden", className)} style={style} {...props}>
      <div
        ref={host}
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(60% 80% at 20% 20%, ${a}, transparent), radial-gradient(60% 80% at 85% 30%, ${b}, transparent), radial-gradient(70% 70% at 60% 100%, ${c}, transparent), ${ground}`,
        }}
      />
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
