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
uniform float uCount, uScale, uDepth;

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
  color = vec4(clamp(c, 0., 1.), 1.);
}`;

// Fine film grain. It also hides the steps between close colors.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' stitchTiles='stitch'/%3E%3CfeColorMatrix values='3 0 0 0 -1 3 0 0 0 -1 3 0 0 0 -1 0 0 0 0 1'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E")`;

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
    shader.current = createShader(host.current, FRAGMENT, 0.5);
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
      },
      speed,
    );
  }, [palette, speed, scale, depth]);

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
      <div aria-hidden className="absolute inset-0 -z-10 mix-blend-overlay" style={{ backgroundImage: GRAIN, opacity: Math.min(1, grain * 2.5) }} />
      {children}
    </div>
  );
}

/* shader helper */
type Uniforms = Record<string, number | number[]>;

/**
 * Draws one fragment shader inside a host element. Pauses off screen and in hidden tabs,
 * draws a single frame under reduced motion, and returns null without WebGL2.
 * The first pictures are made off stage, so the page never waits for the graphics card. They also
 * tell how fast the device is: one too slow to keep up holds a still picture, and the page stays smooth.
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
  let stale = false;
  let slow = false;
  let soft = 1;
  let retry = true;
  let gaps: number[] | null = [];
  let wait: ReturnType<typeof setTimeout> | undefined;

  /** Waits for the graphics card, one frame at a time. The page carries on in the meantime. */
  const until = (done: () => boolean) =>
    new Promise<void>((resolve) => {
      const look = () => {
        if (gl.isContextLost()) return;
        if (done()) resolve();
        else frame = requestAnimationFrame(look);
      };
      frame = requestAnimationFrame(look);
    });
  /** Draws off stage, and tells how many milliseconds went by until it was done. */
  const rehearse = async (pixel: boolean, many = 1) => {
    const asked = performance.now();
    fit(pixel);
    for (let i = 1; i < many; i++) draw();
    const answer = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
    gl.flush();
    await until(() => gl.getSyncParameter(answer, gl.SYNC_STATUS) === gl.SIGNALED);
    return performance.now() - asked;
  };
  const start = async () => {
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    await until(() => !parallel || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR));
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    // One pixel gets the shader ready, and one more tells how long an answer takes on this device at all.
    await rehearse(true);
    const least = still.matches ? 0 : await rehearse(true);
    const first = await rehearse(false);
    // Under reduced motion that one picture is all there is, so there is no speed to find out about.
    if (!still.matches) {
      // A picture that takes much longer is asked for again, because a busy page looks the same as a slow device.
      // One that comes right away is asked for four times over, to tell three milliseconds from ten.
      const many = first - least > 25 ? 1 : 4;
      const each = ((await rehearse(false, many)) - least) / many;
      slow = many === 1 && each > 25;
      // A device that only just keeps up gets half the pixels.
      if (each > 6 && !slow) soft = 0.7;
    }
    ready = true;
    host.append(canvas);
    if (stale || soft < 1) fit();
    sync();
  };

  // Asking where a uniform lives makes the page wait for the graphics card, so each is asked once.
  const places = new Map<string, WebGLUniformLocation | null>();
  const place = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name)!;
  };

  const draw = () => {
    stale = false;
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
    // Watch the first dozen frames as well: if most of them come two beats late, it stops here.
    if (gaps) {
      slow = gaps.push(now - last) > 6 && gaps.filter((gap) => gap > 1000 / fps + 33).length > 6;
      if (slow || gaps.length === 12) gaps = null;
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
    } else if (stale) fit();
  };

  const fit = (pixel = false) => {
    const per = (density ?? Math.min(window.devicePixelRatio, 1.5)) * soft;
    canvas.width = pixel ? 1 : Math.max(1, Math.ceil(host.clientWidth * per));
    canvas.height = pixel ? 1 : Math.max(1, Math.ceil(host.clientHeight * per));
    canvas.style.width = `${canvas.width / per}px`;
    canvas.style.height = `${canvas.height / per}px`;
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  };
  const resize = new ResizeObserver(() => {
    stale = true;
    if (ready) fit();
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    // A busy page can make it look slow. It gets one more try the next time it comes into view.
    if (!visible && slow && retry) [slow, retry, gaps] = [false, false, []];
    sync();
  });
  start();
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
      stale = true;
      if (nextDensity !== density) {
        density = nextDensity;
        if (ready) fit();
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
