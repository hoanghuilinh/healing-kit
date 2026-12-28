"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface RareFindProps extends React.ComponentProps<"div"> {
  /** How the foil is cut. */
  foil?: "ice" | "rays" | "rings" | "scales";
  /** Size of the cut. */
  scale?: number;
  /** How much of the foil shows. */
  shine?: number;
  /** How far the card leans, in degrees. */
  lean?: number;
  /** How much the light wanders while nobody holds the card. 0 keeps it still. */
  drift?: number;
  /** Where rays and rings begin, from 0 to 1 across and down. */
  center?: [x: number, y: number];
  /** A CSS mask, such as a gradient or `url(shape.svg)`. The foil is only where it is. */
  mask?: string;
}

const CSS = `@keyframes rare-find-in { from { opacity: 0 } }`;
const FOILS = ["ice", "rays", "rings", "scales"];
const FRAGMENT = `
uniform vec2 uLean, uCenter;
uniform vec3 uHand;
uniform float uFoil, uScale, uShine;

float rand(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p)) + 32768);
  uint h = q.x * 374761393u + q.y * 668265263u;
  h = (h ^ (h >> 13)) * 1274126177u;
  return float(h ^ (h >> 16)) / 4294967295.;
}
float lobe(float x, float at, float left, float right) {
  float t = (x - at) / (x < at ? left : right);
  return exp(-.5 * t * t);
}
// What an eye makes of a single wavelength, in nanometers: a fit to the CIE 1931 observer, on to sRGB.
vec3 hue(float w) {
  vec3 xyz = vec3(
    1.056 * lobe(w, 599.8, 37.9, 31.) + .362 * lobe(w, 442., 16., 26.7) - .065 * lobe(w, 501.1, 20.4, 26.2),
    .821 * lobe(w, 568.8, 46.9, 40.5) + .286 * lobe(w, 530.9, 16.3, 31.1),
    1.217 * lobe(w, 437., 11.8, 36.) + .681 * lobe(w, 459., 26., 13.8));
  return max(mat3(3.2406, -.9689, .0557, -1.5372, 1.8758, -.204, -.4986, .0415, 1.057) * xyz, 0.);
}
mat3 turned(vec2 a) {
  vec2 s = sin(a), c = cos(a);
  return mat3(c.x, 0., -s.x, 0., 1., 0., s.x, 0., c.x) * mat3(1., 0., 0., 0., c.y, s.y, 0., -s.y, c.y);
}
// Foil is a mirror full of grooves. Which way do they lie at p, how far apart are they, and how bright is this spot?
vec4 grooves(vec2 p, vec2 middle) {
  vec2 r = p - middle;
  float pixel = 1. / min(uSize.x, uSize.y);
  if (uFoil < .5) {
    // Crushed ice: every flake has its own way.
    vec2 q = p * 9. / uScale, home = floor(q), mine = home;
    float near = 9., next = 9.;
    for (int i = 0; i < 9; i++) {
      vec2 c = home + vec2(i % 3, i / 3) - 1.;
      float far = length(c + vec2(rand(c), rand(c + 71.)) - q);
      if (far < near) { next = near; near = far; mine = c; }
      else next = min(next, far);
    }
    float a = rand(mine + 13.) * 3.14159;
    // The seam between two flakes catches nothing, which also keeps it smooth.
    return vec4(cos(a), sin(a), .75 + .5 * rand(mine + 29.), smoothstep(0., 27. * pixel / uScale, next - near));
  }
  if (uFoil < 1.5) {
    // Rays, folded like a paper fan.
    float n = floor(18. / uScale + .5) * 2.;
    float turn = atan(r.y, r.x) / 6.28318 * n + n, fold = floor(turn);
    float a = (fold + .5) / n * 6.28318 + 1.5708 + (mod(fold, 2.) - .5);
    return vec4(cos(a), sin(a), .89 + .22 * rand(vec2(mod(fold, n), 7.)),
      clamp((.5 - abs(turn - fold - .5)) / n * 6.28318 * length(r) / pixel, 0., 1.));
  }
  float bands = 16. / uScale, bright = 1.;
  if (uFoil > 2.5) {
    // Scales: row over row of small records, the lowest row on top.
    vec2 q = p * 9. / uScale;
    float row = ceil(q.y * 2. - 2.);
    for (int i = 0; i < 5; i++) {
      float odd = mod(row, 2.);
      r = q - vec2(floor((q.x - odd) * .5 + .5) * 2. + odd, row * .5);
      if (dot(r, r) < 1.) break;
      row++;
    }
    bands = 3.;
    // Each one goes under the next, and catches less light there.
    bright = smoothstep(.1, .75, length(r)) * smoothstep(1., .96, length(r));
  }
  float far = length(r) + 1e-4, band = floor(far * bands);
  return vec4(r / far, .92 + .16 * mix(rand(vec2(band, 3.)), rand(vec2(band + 1., 3.)), smoothstep(.75, 1., far * bands - band)), bright);
}

void main() {
  vec2 box = min(uSize / uSize.yx, 1.);
  vec2 p = (gl_FragCoord.xy / uSize - .5) * box;
  vec4 g = grooves(p, (vec2(uCenter.x, 1. - uCenter.y) - .5) * box);
  mat3 turn = turned(-1.6 * (uLean + vec2(.12, .05) + vec2(.15 * sin(uTime * .47), .1 * sin(uTime * .31))));
  vec3 eye = turn * normalize(vec3(-p, 1.9));
  // Two lamps in the room, and a third that whoever holds the card carries in the other hand.
  vec3 lamps[3] = vec3[3](vec3(-.9, 1.25, 1.5), vec3(1.5, .35, 1.3), mix(vec3(-.35, -1.5, 1.4), vec3(uHand.xy * .5 * box, .5), uHand.z));
  vec3 light = vec3(0.);
  for (int i = 0; i < 3; i++) {
    vec3 h = turn * normalize(lamps[i] - vec3(p, 0.)) + eye;
    // A color comes back where the ways from one groove and the next differ by a whole number of its waves.
    float apart = abs(dot(g.xy, h.xy)) * 1900. * g.z;
    float along = dot(vec2(-g.y, g.x), h.xy);
    float fan = exp(-9. * along * along);
    for (float m = 1.; m < 5.; m++) light += hue(apart / m) * fan * 2. / (m + 1.);
    // And white, where it is just a mirror.
    light += .9 * exp(-70. * dot(h.xy, h.xy));
  }
  light = mix(vec3(dot(light, vec3(.3, .55, .15))), light, .85);
  float most = max(light.r, max(light.g, light.b));
  float much = (1. - exp(-1.4 * most)) * g.w * uShine;
  // Gray changes nothing. Below it, light paper takes on the color. Above it, dark ink does, though much less of it.
  vec3 tint = light / (most + .001) - .42;
  color = vec4(.5 + much * mix(tint * .78, tint * .26 + .1, step(0., tint)), 1.);
}`;

/** A card with a layer of real foil: the colors are worked out from the light, the grooves and the way the card leans. */
export function RareFind({ ref, foil = "ice", scale = 1, shine = 1, lean = 12, drift = 1, center, mask, className, children, ...props }: RareFindProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const card = React.useRef<HTMLDivElement>(null);
  const sheet = React.useRef<HTMLDivElement>(null);
  const refresh = React.useRef(() => {});
  const [x, y] = center ?? [0.5, 0.5];
  const read = React.useEffectEvent(() => ({ lean, drift, look: { uFoil: FOILS.indexOf(foil), uScale: scale, uShine: shine, uCenter: [x, y] } }));
  React.useEffect(() => refresh.current(), [foil, scale, shine, lean, drift, x, y]);

  React.useEffect(() => {
    const [node, body, host] = [root.current!, card.current!, sheet.current!];
    const shader = createShader(host, FRAGMENT, undefined, 40);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Two springs: one for each way it can lean, from -1 to 1.
    const goal = [0, 0];
    const at = [0, 0];
    const speed = [0, 0];
    let held = 0;
    let frame = 0;
    let last = 0;

    const show = () => {
      const { lean, drift, look } = read();
      const by = (lean * Math.PI) / 180;
      shader?.set({ ...look, uLean: [at[0] * by, at[1] * by], uHand: [at[0], -at[1], held] }, drift);
      body.style.setProperty("--x", at[0].toFixed(4));
      body.style.setProperty("--y", at[1].toFixed(4));
    };
    const step = (now: number) => {
      const past = Math.min(Math.max(now - last, 0), 250) / 1000;
      last = now;
      const parts = Math.ceil(past * 240);
      for (let i = 0; i < parts; i++)
        for (const way of [0, 1]) {
          speed[way] += ((goal[way] - at[way]) * 120 - speed[way] * 13) * (past / parts);
          at[way] += speed[way] * (past / parts);
        }
      const holding = body.hasAttribute("data-held") ? 1 : 0;
      held += (holding - held) * (1 - Math.exp(-7 * past));
      const busy = Math.abs(holding - held) > 0.01 || [0, 1].some((way) => Math.abs(goal[way] - at[way]) + Math.abs(speed[way]) > 0.003);
      if (!busy) [at[0], at[1], held] = [...goal, holding];
      show();
      frame = busy ? requestAnimationFrame(step) : 0;
    };
    const aim = (x: number, y: number) => {
      goal[0] = Math.max(-1, Math.min(1, x));
      goal[1] = Math.max(-1, Math.min(1, y));
      if (calm.matches || frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    refresh.current = () => {
      if (!frame) show();
    };
    show();

    const move = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      body.toggleAttribute("data-held", true);
      aim(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1);
    };
    const leave = () => {
      body.toggleAttribute("data-held", false);
      aim(0, 0);
    };
    // A phone leans it by being leaned. Where that takes a permission nothing arrives here, and a finger does it.
    let level: [number, number] | undefined;
    const sway = ({ beta, gamma }: DeviceOrientationEvent) => {
      if (beta === null || gamma === null || body.hasAttribute("data-held")) return;
      level ??= [gamma, beta];
      // What it is held like for a while becomes the new level.
      level = [level[0] + (gamma - level[0]) * 0.01, level[1] + (beta - level[1]) * 0.01];
      aim((gamma - level[0]) / 22, (beta - level[1]) / 22);
    };
    const seen = new IntersectionObserver(([entry]) => {
      window.removeEventListener("deviceorientation", sway);
      if (entry.isIntersecting) window.addEventListener("deviceorientation", sway);
    });
    seen.observe(node);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    node.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(frame);
      refresh.current = () => {};
      seen.disconnect();
      window.removeEventListener("deviceorientation", sway);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
      node.removeEventListener("pointercancel", leave);
      shader?.destroy();
    };
  }, []);

  return (
    <div ref={root} className={cn("relative touch-pan-y rounded-2xl select-none", className)} {...props}>
      <style href="rare-find" precedence="component">
        {CSS}
      </style>
      <div
        ref={card}
        className="group/card relative isolate size-full rounded-[inherit] will-change-transform"
        style={{ transform: `perspective(56rem) rotateX(calc(var(--y, 0) * ${-lean}deg)) rotateY(calc(var(--x, 0) * ${lean}deg))` }}
      >
        <span aria-hidden className="absolute inset-3 -z-1 rounded-[inherit] bg-black/45 blur-xl" style={{ translate: "calc(var(--x, 0) * -14px) calc(18px + var(--y, 0) * -10px)" }} />
        <div className="relative isolate size-full overflow-clip rounded-[inherit]">
          {children}
          <div
            ref={sheet}
            aria-hidden
            className="group/sheet pointer-events-none absolute inset-0 mix-blend-hard-light motion-safe:[&>canvas]:animate-[rare-find-in_.8s]"
            style={mask ? { mask: `${mask} center / 100% 100% no-repeat` } : undefined}
          >
            {/* Where there is no WebGL, or not yet, a plain rainbow. */}
            <span className="absolute inset-0 duration-700 group-has-[canvas]/sheet:opacity-0 motion-safe:transition-opacity" style={{ background: `linear-gradient(115deg in oklch longer hue, oklch(0.6 ${shine * 0.045} 0), oklch(0.6 ${shine * 0.045} 0))` }} />
          </div>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-300 group-data-held/card:opacity-100"
            style={{ background: "radial-gradient(circle at calc(50% + var(--x, 0) * 50%) calc(50% + var(--y, 0) * 50%), rgb(255 255 255 / 0.85), transparent 60%)" }}
          />
        </div>
      </div>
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
