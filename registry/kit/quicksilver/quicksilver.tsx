"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface QuicksilverProps extends React.ComponentProps<"button"> {
  metal?: "silver" | "gold" | "rose" | "ink";
  /** How fast the metal drifts when nobody touches it. 0 holds still. */
  flow?: number;
  /** How far the surface gives under the pointer. */
  give?: number;
}

/** Tint of the metal, and the color that reads best on it. */
const METALS = {
  silver: { tint: "#fafbff", word: "#17171b", base: "linear-gradient(#fff,#d9dade 45%,#8d8f96)" },
  gold: { tint: "#ffd277", word: "#2b1a04", base: "linear-gradient(#ffeebf,#e6bd6a 45%,#94661f)" },
  rose: { tint: "#ffcab9", word: "#2e120d", base: "linear-gradient(#ffe3da,#e9b1a2 45%,#96574a)" },
  ink: { tint: "#f7f7ff", word: "#ffffff", base: "linear-gradient(#5a5a62,#17171b 45%,#050506)" },
};

const EDGE = 12;
const FRAGMENT = `
uniform vec2 uHalf, uLight, uPokeAt, uPoke;
uniform vec3 uHand, uTint;
uniform float uWide, uGive, uInk;

// The outline of a drop that is never quite still, and swells toward the hand.
float shape(vec2 p) {
  float r = min(uHalf.x, uHalf.y);
  vec2 q = p - clamp(p, r - uHalf, uHalf - r);
  float still = sin(p.x * .05 + uTime * .9) * sin(p.y * .08 - uTime * .7 + p.x * .021);
  vec2 h = p - uHand.xy;
  return length(q) - r - still * 1.2 - uHand.z * uGive * 4. * exp(-dot(h, h) / (r * r * 1.3));
}

// A studio around the button: a white lamp above, a dark floor below, and you in the middle.
float studio(float y) {
  float l = .88 + .12 * smoothstep(0., .4, y);
  l = mix(l, .24, smoothstep(.55, .63, y));
  l = mix(l, .78, smoothstep(.72, 1., y));
  l = mix(l, .56, 1. - smoothstep(-.52, -.12, y));
  l = mix(l, .1, 1. - smoothstep(-.74, -.5, y));
  return mix(l, .66, 1. - smoothstep(-1., -.8, y));
}

void main() {
  float per = uSize.x / uWide;
  vec2 p = (gl_FragCoord.xy - uSize * .5) / per;
  float d = shape(p);
  float cover = smoothstep(.6, -.6, d * min(per, 1.5));
  // The shadow has to be gone before the picture ends.
  vec2 rest = uSize * .5 / per - abs(p);
  float shade = .36 * exp(-max(0., shape(p + vec2(0., 4.))) * .34) * smoothstep(0., 7., min(rest.x, rest.y));
  if (cover < .002) { color = vec4(0., 0., 0., shade); return; }

  vec2 e = vec2(.8, 0.);
  vec2 out_ = vec2(shape(p + e) - shape(p - e), shape(p + e.yx) - shape(p - e.yx)) / 1.6;
  float slope = 1. - clamp(-d / (min(uHalf.x, uHalf.y) * .82), 0., 1.);
  vec2 n = out_ * slope * slope * (1.6 - .6 * slope);
  // Slow swells, the dent under the pointer, and the ring a press sends out.
  n += .07 * vec2(sin(p.x * .034 + p.y * .05 + uTime * .8), sin(p.x * .027 - p.y * .06 - uTime * .6));
  vec2 h = p - uHand.xy;
  n += h * .02 * exp(-dot(h, h) / 420.) * uHand.z * uGive;
  vec2 k = p - uPokeAt;
  float ring = length(k) - uPoke.x * 210.;
  n += k / max(length(k), 1.) * sin(ring * .2) * exp(-ring * ring / 260.) * uPoke.y * .4;
  float flat_ = length(n);
  if (flat_ > .995) n *= .995 / flat_;

  float up = 2. * n.y * sqrt(1. - dot(n, n));
  up += uLight.y * .16 + .1 * sin(n.x * 5. + uLight.x * 1.5 + uTime * .3);
  // Each color bends a little differently, so hard edges get a thin rainbow.
  vec3 c = vec3(studio(up - .025), studio(up), studio(up + .025));
  c = uInk > .5 ? (1.03 - c) * .92 : c;
  c *= mix(uTint, vec3(1.), smoothstep(.94, 1., c.g) * .6);
  color = vec4(clamp(c, 0., 1.) * cover, cover + shade * (1. - cover));
}`;

/** A button made of liquid metal. It mirrors the room, dents under your pointer, and ripples when you press it. */
export function Quicksilver({ ref, metal = "silver", flow = 1, give = 1, type = "button", className, style, children, ...props }: QuicksilverProps) {
  const button = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(ref, () => button.current!);
  const pool = React.useRef<HTMLSpanElement>(null);
  const settings = React.useRef({ metal, flow, give });
  const refresh = React.useRef(() => {});
  React.useEffect(() => {
    settings.current = { metal, flow, give };
    refresh.current();
  });

  React.useEffect(() => {
    const [node, host] = [button.current!, pool.current!];
    const shader = createShader(host, FRAGMENT, undefined, 40);
    if (!shader) return;
    host.dataset.live = "";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hand = { x: 0, y: 0, z: 0, over: false, tx: 0, ty: 0 };
    let [frame, last, poked] = [0, 0, -1e6];
    const poke = { x: 0, y: 0 };
    let light = [0, 0];

    const send = () => {
      const now = settings.current;
      const past = (last - poked) / 1000;
      shader.set(
        {
          uHalf: [node.offsetWidth / 2, node.offsetHeight / 2],
          uWide: host.clientWidth,
          uHand: [hand.x, hand.y, hand.z],
          uPokeAt: [poke.x, poke.y],
          uPoke: [past, past < 1.2 ? Math.max(0, 1 - past / 1.2) ** 2 : 0],
          uLight: light,
          uTint: hexToRgb(METALS[now.metal].tint),
          uInk: now.metal === "ink" ? 1 : 0,
          uGive: now.give,
        },
        now.flow,
      );
    };
    const step = (now: number) => {
      const by = Math.min(1, Math.max(0, now - last) / 1000);
      last = now;
      const near = 1 - Math.exp(-by * 14);
      hand.x += (hand.tx - hand.x) * near;
      hand.y += (hand.ty - hand.y) * near;
      hand.z += (+hand.over - hand.z) * (1 - Math.exp(-by * (hand.over ? 10 : 5)));
      send();
      const busy = hand.over || hand.z > 0.004 || now - poked < 1200;
      frame = busy ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (calm.matches) return send();
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    refresh.current = () => (frame ? undefined : send());

    const spot = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      return [event.clientX - box.left - box.width / 2, box.top + box.height / 2 - event.clientY];
    };
    const move = (event: PointerEvent) => {
      [hand.tx, hand.ty] = spot(event);
      if (!hand.over && hand.z < 0.05) [hand.x, hand.y] = [hand.tx, hand.ty];
      hand.over = true;
      wake();
    };
    const leave = () => (hand.over = false);
    const press = (event: PointerEvent) => {
      [poke.x, poke.y] = spot(event);
      poked = performance.now();
      move(event);
    };
    const key = (event: MouseEvent) => {
      // The keyboard presses it in the middle.
      if (event.detail) return;
      [poke.x, poke.y, poked] = [0, 0, performance.now()];
      wake();
    };
    // The lamp stays where it is while the page moves under it.
    const shift = () => {
      const box = node.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      light = [((box.left + box.width / 2) / window.innerWidth) * 2 - 1, 1 - ((box.top + box.height / 2) / window.innerHeight) * 2];
      refresh.current();
    };
    const resize = new ResizeObserver(shift);
    resize.observe(node);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    node.addEventListener("pointercancel", leave);
    node.addEventListener("pointerdown", press);
    node.addEventListener("click", key);
    window.addEventListener("scroll", shift, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      refresh.current = () => {};
      resize.disconnect();
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
      node.removeEventListener("pointercancel", leave);
      node.removeEventListener("pointerdown", press);
      node.removeEventListener("click", key);
      window.removeEventListener("scroll", shift);
      delete host.dataset.live;
      shader.destroy();
    };
  }, []);

  return (
    <button
      ref={button}
      type={type}
      className={cn(
        "relative isolate inline-flex h-14 items-center justify-center gap-2 rounded-full px-8 text-base font-semibold tracking-tight whitespace-nowrap outline-offset-4 outline-ring transition-[scale] duration-200 select-none focus-visible:outline-3 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none [&_svg]:shrink-0",
        className,
      )}
      style={{ color: METALS[metal].word, ...style }}
      {...props}
    >
      <span ref={pool} aria-hidden className="group/pool pointer-events-none absolute -z-1" style={{ inset: -EDGE }}>
        {/* Plain metal, until the living one is ready or where there is no WebGL. */}
        <span className="absolute rounded-full shadow-md group-has-[canvas]/pool:hidden" style={{ inset: EDGE, background: METALS[metal].base }} />
      </span>
      {children}
    </button>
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
