"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface LongExposureProps extends React.ComponentProps<"div"> {
  /** Three hex colors: the sky overhead, the glow at the horizon, and the starlight. */
  colors?: string[];
  /** How long the shutter has been open, as degrees of turning sky. 0 leaves round stars. */
  exposure?: number;
  /** How fast the sky turns on its own. 0 keeps it still. */
  speed?: number;
  /** How many stars there are. */
  stars?: number;
  /** Where the sky turns around: across from the left and up from the bottom, 0 to 1. */
  pole?: [number, number];
  /** Pressing anywhere leaves the shutter open for as long as you hold. */
  hold?: boolean;
}

const DEFAULT_COLORS = ["#0a1433", "#3f5f8c", "#ffedd2"];
const DEFAULT_POLE: [number, number] = [0.68, 0.6];

const FRAGMENT = `
uniform vec3 uColors[3];
uniform vec2 uPole;
uniform float uLong, uTurn, uSpin, uStars;
const float TAU = 6.2831853;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// One tree per column, as a height over the ground.
float trees(float x, float wide, float tall, float seed) {
  float i = floor(x / wide);
  float h = hash(vec2(i, seed));
  if (h < .25) return 0.;
  float off = abs(fract(x / wide) - .5 + (hash(vec2(i, seed + 3.)) - .5) * .3) * 2.;
  float top = tall * (.45 + .7 * h);
  // Branches: the edge steps in and out on the way up.
  float side = 1. - off * (1.5 + .5 * h);
  return top * pow(max(0., side), .8) * (1. + .1 * sin(side * 30.));
}
void main() {
  float dot1 = 1. / uSize.y;
  vec2 uv = gl_FragCoord.xy / uSize;
  float x = uv.x * uSize.x * dot1;
  vec2 p = (gl_FragCoord.xy - uPole * uSize) * dot1;
  float r = length(p), a = -9.;

  vec3 c = mix(uColors[1], uColors[0], smoothstep(.02, .78, uv.y));
  // A pale band of dust, further than any star you can count.
  vec2 band = mat2(.8, .6, -.6, .8) * p;
  float glow = 1. - pow(band.y * 1.9 + .12, 2.);
  if (glow > 0.) c += mix(uColors[1], uColors[2], .3) * .16 * glow * glow * noise(band * vec2(4., 9.) + 5.);

  // The ground covers the lowest part, so there are no stars to draw behind it.
  float haze = smoothstep(.1, .5, uv.y);
  for (int l = 0; l < 3 && uv.y > .08; l++) {
    // Circles stay at least nine pixels apart, so a small sky is not a crowded one.
    float n = min(34. + float(l) * 27., uSize.y / 9.);
    float ring = floor(r * n);
    float mid = (ring + .25 + .5 * hash(vec2(ring, float(l) + 50.))) / n;
    // Most spots are between two circles. Nothing to work out there.
    if (abs(r - mid) > 2.7 * dot1) continue;
    if (a < -8.) a = atan(p.y, p.x);
    for (int j = 0; j < 3; j++) {
      vec2 id = vec2(ring + float(l) * 131., float(j));
      if (hash(id + 11.) > uStars) continue;
      float bright = pow(hash(id + 7.), 4.);
      float len = uLong * (.8 + .35 * hash(id + 23.));
      // How far behind the star this spot is, along its circle.
      float back = mod(hash(id) * TAU + uTurn + uTime * uSpin - a, TAU);
      float gap = back < len ? 0. : min(back - len, TAU - back) * r;
      float wide = (.45 + 1.15 * bright) * dot1;
      float off = length(vec2(gap, r - mid));
      if (off > wide + dot1) continue;
      float line = smoothstep(wide + dot1, max(0., wide - dot1 * .5), off);
      float fade = len > 0. ? 1. - .8 * min(back / len, 1.) : 1.;
      vec3 tint = mix(uColors[2], mix(vec3(.72, .84, 1.), vec3(1., .8, .62), step(.75, hash(id + 31.))), .55 * hash(id + 41.));
      c += tint * line * fade * (.2 + .9 * bright) * mix(haze, 1., .25);
    }
  }

  // The ground: a far hill, and a near one with trees and a hut where somebody is still up.
  if (uv.y < .3) {
    vec3 dark = uColors[0] * .42;
    float far = .1 + .05 * noise(vec2(x * 2.1, 9.)) + trees(x, .012, .018, 4.);
    c = mix(c, mix(uColors[1], uColors[0], .55) * .55, smoothstep(dot1, -dot1, uv.y - far));
    float ground = .045 + .035 * noise(vec2(x * 1.7 + 4., 3.));
    float near = ground + trees(x, .058, .11, 1.) * smoothstep(.1, .16, abs(x - .36));
    c = mix(c, dark, smoothstep(dot1, -dot1, uv.y - near));
    vec2 hut = vec2(x - .36, uv.y - .058);
    float roof = max(hut.y - .034 - (.034 - abs(hut.x)) * .8, max(abs(hut.x) - .036, .03 - hut.y));
    float wall = max(abs(hut.x) - .027, max(hut.y - .036, -.04 - hut.y));
    c = mix(c, dark * .8, smoothstep(dot1, -dot1, min(roof, wall)));
    vec2 pane = abs(hut - vec2(.006, .018)) - vec2(.0065, .0075);
    vec3 lamp = mix(uColors[2], vec3(1., .72, .36), .6);
    c += lamp * .34 * exp(-length(hut - vec2(.006, .012)) * 26.);
    c = mix(c, lamp, smoothstep(dot1, -dot1, max(pane.x, pane.y)));
  }
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 160., 1.);
}`;

/** A night sky as a camera sees it. Hold anywhere to keep the shutter open, and the stars draw circles. */
export function LongExposure({ ref, colors = DEFAULT_COLORS, exposure = 26, speed = 1, stars = 0.6, pole = DEFAULT_POLE, hold = true, className, style, children, onPointerDown, ...props }: LongExposureProps) {
  const host = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const stage = React.useRef<HTMLDivElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);
  // What holding has added: how far the sky was pushed on, and how much longer the trails are.
  const more = React.useRef({ turn: 0, long: 0, down: false, frame: 0 });

  const paint = React.useEffectEvent(() =>
    shader.current?.set({
      "uColors[0]": colors.slice(0, 3).flatMap(hexToRgb),
      uPole: pole,
      uStars: stars,
      uLong: Math.min(6.1, (exposure * Math.PI) / 180 + more.current.long),
      uTurn: more.current.turn,
      uSpin: 0.012 * speed,
    }),
  );

  React.useEffect(() => {
    const extra = more.current;
    shader.current = createShader(stage.current!, FRAGMENT, 1, 30);
    paint();
    return () => {
      cancelAnimationFrame(extra.frame);
      extra.frame = 0;
      shader.current?.destroy();
      shader.current = null;
    };
  }, []);
  const [x, y] = pole;
  React.useEffect(() => paint(), [colors, exposure, speed, stars, x, y]);

  const open = () => {
    const extra = more.current;
    extra.down = true;
    if (extra.frame) return;
    let last = performance.now();
    const step = (now: number) => {
      const by = Math.min(1000, now - last) / 1000;
      last = now;
      // While it is open the front of each trail runs on and the back stays. After that the back catches up.
      if (extra.down) {
        extra.turn += by * 0.55;
        extra.long += by * 0.55;
      } else extra.long *= Math.exp(-by * 1.4);
      extra.frame = extra.down || extra.long > 0.002 ? requestAnimationFrame(step) : 0;
      if (!extra.frame) extra.long = 0;
      paint();
    };
    extra.frame = requestAnimationFrame(step);
  };

  return (
    <div
      ref={host}
      className={cn("relative isolate overflow-hidden", hold && "[-webkit-touch-callout:none] select-none", className)}
      style={{ background: `linear-gradient(${colors[0]} 20%, ${colors[1]})`, ...style }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        const off = !hold || event.button !== 0 || (event.target as Element).closest("a, button, input, textarea, select");
        if (off || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        open();
        const close = () => {
          more.current.down = false;
          window.removeEventListener("pointerup", close);
          window.removeEventListener("pointercancel", close);
        };
        window.addEventListener("pointerup", close);
        window.addEventListener("pointercancel", close);
      }}
      {...props}
    >
      <div ref={stage} aria-hidden className="absolute inset-0 -z-10" />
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
