"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface StillWaterProps extends React.ComponentProps<"div"> {
  /** Three hex colors: the sky far away, the sky overhead, and the light. */
  colors?: string[];
  /** Drops of rain in ten seconds. 0 leaves the water to you. */
  rain?: number;
  /** How restless the surface is on its own. */
  breeze?: number;
  /** Where the light stands, from 0 on the left to 1 on the right. */
  light?: number;
}

const DEFAULT_COLORS = ["#e9a184", "#23425f", "#ffe9c4"];
const DROPS = 10;

const FRAGMENT = `
uniform vec3 uColors[3];
uniform vec3 uDrops[${DROPS}];
uniform float uBreeze, uLight;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
const float SHORE = .8;
// Lays the picture flat, so what is closer to the shore is further away.
vec2 floorAt(vec2 uv) {
  float far = 1. / (SHORE + .13 - uv.y);
  return vec2((uv.x - .5) * uSize.x / uSize.y * far, far) * 1.5;
}
// Everything above the shore. "up" is the height over the horizon.
vec3 scene(float x, float up) {
  float wide = uSize.x / uSize.y;
  vec3 c = mix(uColors[0], uColors[1], smoothstep(.0, .66, up));
  float cloud = noise(vec2(x * wide * 1.7 + uTime * .01, up * 9.)) * .6 + noise(vec2(x * wide * 4. + uTime * .016, up * 21.)) * .4;
  c = mix(c, mix(uColors[0], uColors[2], .35), smoothstep(.5, .85, cloud) * .55 * smoothstep(.7, .1, up));
  float d = length(vec2((x - uLight) * wide, up - .1));
  c += uColors[2] * .3 * exp(-d * 5.);
  c = mix(c, uColors[2], smoothstep(.042, .039, d));
  // Two rows of hills on the other side.
  float back = .035 + .05 * noise(vec2(x * wide * 2.2 + 3., 1.)) + .012 * noise(vec2(x * wide * 9., 4.));
  float front = .012 + .03 * noise(vec2(x * wide * 3.4 + 20., 7.)) + .008 * noise(vec2(x * wide * 40., 9.));
  c = mix(c, mix(uColors[0], uColors[1], .55), smoothstep(.0015, -.0015, up - back));
  return mix(c, uColors[1] * .62, smoothstep(.0015, -.0015, up - front));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float t = uTime;
  if (uv.y > SHORE) {
    color = vec4(scene(uv.x, uv.y - SHORE), 1.);
    return;
  }
  vec2 p = floorAt(uv);
  float down = SHORE - uv.y;
  vec2 slope = vec2(0);
  // Waves of many sizes, each turned a little from the last.
  vec2 dir = vec2(.42, .91);
  float size = 5.;
  float tall = .07;
  vec2 drift = vec2(noise(p * .8), noise(p * .8 + 37.)) * 5.;
  for (int i = 0; i < 6; i++) {
    slope += dir * cos(dot(p, dir) * size + dot(drift, dir) + t * (.6 + float(i) * .3)) * tall;
    dir = mat2(.75, .66, -.66, .75) * dir;
    size *= 1.62;
    tall *= .92;
  }
  slope *= uBreeze;
  float crest = 0.;
  for (int i = 0; i < ${DROPS}; i++) {
    float age = t - uDrops[i].z;
    if (uDrops[i].z < -50. || age < 0. || age > 7.) continue;
    vec2 to = p - floorAt(uDrops[i].xy);
    float r = length(to);
    float front = age * .42;
    float wide = .08 + age * .06;
    float ring = exp(-pow((r - front + wide * .6) / wide, 2.)) * exp(-age * .5);
    float wave = cos((r - front) * 34.) * ring;
    slope += to / max(r, .02) * wave;
    crest += wave * ring;
  }
  // The mirror. Close to you it shows the sky overhead, and a small slope moves the picture a lot.
  float up = abs(down + slope.y * (.09 + down * .4));
  float x = uv.x + slope.x * (.01 + down * .1);
  vec3 c = scene(x, up);
  c *= mix(vec3(1.), uColors[1] + .45, .1);
  c = mix(c, uColors[1] * .8, .36 * down);
  c += uColors[2] * max(crest, 0.) * .2;
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 128., 1.);
}`;

/** Quiet water at the end of the day. Touch it, or move across it, and the rings run through the reflection. */
export function StillWater({ ref, colors = DEFAULT_COLORS, rain = 3, breeze = 0.6, light = 0.68, className, style, children, onPointerDown, onPointerMove, ...props }: StillWaterProps) {
  const host = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const stage = React.useRef<HTMLDivElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);
  const drops = React.useRef<number[]>(Array(DROPS * 3).fill(-99));
  const trail = React.useRef({ x: 0, y: 0 });
  const clock = React.useRef([0, 0]);

  const look = () => ({ "uColors[0]": colors.slice(0, 3).flatMap(hexToRgb), "uDrops[0]": drops.current, uBreeze: breeze, uLight: light });
  const paint = React.useEffectEvent(() => shader.current?.set(look()));
  const add = (at?: readonly [number, number]) => {
    if (!at || !shader.current) return;
    const [now, real] = [shader.current.now(), performance.now()];
    // Water that is held still has a clock that stands still. A drop would only leave a dent in it.
    if (now === clock.current[0] && real - clock.current[1] > 100) return;
    clock.current = [now, real];
    drops.current = [...drops.current.slice(3), ...at, now];
    shader.current.set(look());
  };
  const drop = React.useEffectEvent(add);

  React.useEffect(() => {
    shader.current = createShader(stage.current!, FRAGMENT, 0.75);
    paint();
    return () => {
      shader.current?.destroy();
      shader.current = null;
    };
  }, []);
  React.useEffect(() => paint(), [colors, breeze, light]);

  React.useEffect(() => {
    if (!rain) return;
    let clock: ReturnType<typeof setTimeout>;
    let seen = false;
    const fall = () => {
      clock = setTimeout(
        () => {
          if (seen && !document.hidden) drop([0.05 + Math.random() * 0.9, 0.08 + Math.random() * 0.62]);
          fall();
        },
        (10000 / rain) * (0.4 + Math.random() * 1.2),
      );
    };
    const watch = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
    watch.observe(host.current!);
    fall();
    return () => {
      clearTimeout(clock);
      watch.disconnect();
    };
  }, [rain]);

  const touch = (event: React.PointerEvent, far: number) => {
    const box = host.current!.getBoundingClientRect();
    if (Math.hypot(event.clientX - trail.current.x, event.clientY - trail.current.y) < far) return;
    trail.current = { x: event.clientX, y: event.clientY };
    // Above the shore there is no water.
    const y = 1 - (event.clientY - box.top) / box.height;
    return y < 0.79 ? ([(event.clientX - box.left) / box.width, y] as const) : undefined;
  };
  return (
    <div
      ref={host}
      className={cn("relative isolate overflow-hidden", className)}
      style={{ background: `linear-gradient(${colors[1]} -60%, ${colors[0]} 20%, ${colors[1]} 90%)`, ...style }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        add(touch(event, 0));
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (event.pointerType === "mouse") add(touch(event, 90));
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
