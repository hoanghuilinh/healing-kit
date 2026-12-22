"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface TallGrassProps extends React.ComponentProps<"div"> {
  /** Hex colors: the top of the sky, the sky at the horizon, the far grass, and the near grass. */
  colors?: string[];
  /** How hard the wind blows. 0 is a still day. */
  wind?: number;
  /** How high the grass stands, from 0 to 1. */
  height?: number;
  /** How many seeds float by, from 0 to 1. */
  seeds?: number;
  /** The grass makes way for the pointer. */
  parts?: boolean;
}

const DEFAULT_COLORS = ["#8fb3c9", "#ffd9a0", "#b98f4e", "#23301f"];

const FRAGMENT = `
uniform vec3 uHigh, uLow, uFar, uNear;
uniform float uWind, uTall, uSeeds;
uniform vec3 uHand;

vec2 hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

void main() {
  vec2 p = gl_FragCoord.xy / uSize.y;
  float wide = uSize.x / uSize.y;
  vec2 sun = vec2(wide * .72, .5);
  float glow = exp(-dot(p - sun, p - sun) * 5.);
  vec3 c = mix(uLow, uHigh, smoothstep(.3, 1.05, p.y + (p.x - sun.x) * .08));
  c += uLow * glow * .35 + smoothstep(.062, .056, distance(p, sun)) * (1. - c) * .75;

  // Rows from right in front of you to the far edge of the field. What is hidden is never drawn.
  vec3 field = vec3(0.);
  float seen = 1.;
  for (int l = 7; l >= 0 && seen > .03; l--) {
    float f = float(l) / 7.;
    float base = mix(.24, -.2, f * f * .4 + f * .6) * mix(.7, 1.15, uTall);
    float tall = mix(.12, .5, f) * mix(.55, 1.25, uTall);
    float t = (p.y - base) / tall;
    if (t > 1.15) continue;
    float up = max(t, 0.);
    // Gusts cross the field, and reach the near rows a little later.
    float gust = sin(p.x * 2.1 - uTime * 1.1 + f * 2.4) * .6 + sin(p.x * 5.3 - uTime * 1.9 + f * 5.) * .25 + .35;
    float lean = gust * uWind * .3;
    float d = p.x - uHand.x;
    if (uHand.z > 0.) lean += d * 1.1 * exp(-d * d / .04) * uHand.z;
    float x = p.x - lean * up * up * tall;
    float many = mix(74., 17., f);
    float mask = 0., tip = 0.;
    for (int k = -1; k <= 1; k++) {
      float id = floor(x * many) + float(k);
      vec2 h = hash2(vec2(id, float(l) * 17. + 3.));
      // Blades under the hand lie down, each by its own measure.
      float s = up / (.55 + .6 * h.y);
      if (uHand.z > 0.) {
        float off = (id + .5) / many - uHand.x;
        s /= 1. - uHand.z * exp(-off * off / .014) * smoothstep(-.1, .12, base + tall - uHand.y + .12) * (.5 + .3 * h.x);
      }
      if (s > 1.) continue;
      float sway = (h.x - .5) * 1.5 + sin(uTime * (1.4 + h.y) + h.x * 30.) * .22 * min(uWind, 1.5);
      float at = (id + .5 + (h.y - .5) * .7 + sway * s * s) / many;
      float body = (1. - s) * (.42 - .12 * h.x) + .02;
      // One blade in five carries an ear of seeds.
      if (h.x > .8) body = max(body * .5, .24 * smoothstep(.22, .0, abs(s - .84)));
      float in1 = smoothstep(body + .09, body - .02, abs(x - at) * many);
      if (in1 > mask) { mask = in1; tip = s; }
    }
    mask = max(mask, smoothstep(.05, -.02, t));
    vec3 grass = mix(uFar, uNear, pow(f, .75));
    grass = mix(grass * mix(1., .55, f), mix(grass, uLow, .55 - f * .3), tip * tip);
    grass += uLow * glow * tip * mix(.4, .22, f);
    field += mix(grass, uLow, (1. - f) * .28) * mask * seen;
    seen *= 1. - mask;
  }
  c = field + c * seen;

  for (int i = 0; i < 9; i++) {
    float n = float(i);
    vec2 h = fract(n * vec2(.754878, .569840) + vec2(.13, .71));
    if (n / 9. >= uSeeds) break;
    vec2 at = vec2(fract(h.x + uTime * (.012 + .02 * h.y) * (.4 + uWind)) * (wide + .2) - .1, .28 + h.y * .5 + sin(uTime * .5 + n * 2.) * .04);
    float r = .0035 + .003 * h.x;
    float d = distance(p, at);
    if (d < r * 6.) c += (vec3(1.) - c) * (smoothstep(r, r * .3, d) * .85 + smoothstep(r * 6., 0., d) * .16);
  }
  color = vec4(c, 1.);
}`;

/** A field at the end of the day. Gusts run through it, and it parts where the pointer goes. */
export function TallGrass({ ref, colors = DEFAULT_COLORS, wind = 1, height = 0.5, seeds = 0.7, parts = true, className, children, ...props }: TallGrassProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const host = React.useRef<HTMLDivElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);
  const [high, low, far, near] = DEFAULT_COLORS.map((color, i) => colors[i] ?? color);
  React.useImperativeHandle(ref, () => root.current!);

  React.useEffect(() => {
    if (!host.current) return;
    shader.current = createShader(host.current, FRAGMENT, 0.8, 30);
    return () => shader.current?.destroy();
  }, []);

  React.useEffect(() => {
    const node = root.current!;
    const hand = [0, 0, 0];
    const goal = [0, 0, 0];
    let frame = 0;
    const apply = () => shader.current?.set({ uHigh: hexToRgb(high), uLow: hexToRgb(low), uFar: hexToRgb(far), uNear: hexToRgb(near), uWind: wind, uTall: height, uSeeds: seeds, uHand: hand });
    apply();
    if (!parts || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The grass follows the hand with a little delay, and takes longer to stand up again.
    const step = () => {
      const by = [0.2, 0.2, goal[2] ? 0.12 : 0.035];
      hand.forEach((value, i) => (hand[i] = value + (goal[i] - value) * by[i]));
      apply();
      frame = hand.some((value, i) => Math.abs(goal[i] - value) > 0.002) ? requestAnimationFrame(step) : 0;
    };
    const go = () => (frame ||= requestAnimationFrame(step));
    const move = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      goal[0] = (event.clientX - box.left) / box.height;
      goal[1] = 1 - (event.clientY - box.top) / box.height;
      if (hand[2] < 0.02) [hand[0], hand[1]] = goal;
      goal[2] = 1;
      go();
    };
    const leave = () => {
      goal[2] = 0;
      go();
    };
    node.addEventListener("pointermove", move, { passive: true });
    node.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
    };
  }, [high, low, far, near, wind, height, seeds, parts]);

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden", className)} {...props}>
      <div ref={host} aria-hidden className="absolute inset-0 -z-10 overflow-hidden" style={{ background: `linear-gradient(${high}, ${low} 62%, ${far} 78%, ${near})` }} />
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
