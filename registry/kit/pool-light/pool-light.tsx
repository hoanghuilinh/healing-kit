"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface PoolLightProps extends React.ComponentProps<"div"> {
  /** Three hex colors: the water, the light, and the ring. The words on it turn dark or white to suit the water. */
  colors?: string[];
  /** Width of one tile in pixels. The waves and the ring follow it. */
  tile?: number;
  /** How restless the water is. */
  waves?: number;
  /** How bright the net of light on the floor is. */
  shine?: number;
  /** Where the ring floats, from the left and from the top, each from 0 to 1. Leave it out with `null`. */
  ring?: [number, number] | null;
  /** Where the dark line runs along the floor, from 0 on the left to 1 on the right. 0 for none. A narrow screen has no room for it. */
  lane?: number;
}

const DEFAULT_COLORS = ["#62ced7", "#fffcee", "#ef4f37"];
const DEFAULT_RING: [number, number] = [0.74, 0.34];
const DROPS = 8;
/** How quickly the ring comes home after a push, in steps per second. */
const PULL = 0.8;

const FRAGMENT = `
uniform vec3 uColors[3];
uniform vec3 uDrops[${DROPS}];
uniform vec3 uRing, uPush;
uniform vec2 uBox, uShove;
uniform float uTile, uWaves, uShine, uLane, uDay;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }

// The surface is a sum of waves, each turned and a little shorter than the last.
#define WAVES vec2 dir = vec2(.8, .6); float size = 1.5, tall = .052 * uWaves; for (int i = 0; i < 10; i++, dir = mat2(-.62, .785, -.785, -.62) * dir, size *= 1.22, tall *= .72)
#define AT (dot(p, dir) * size + uTime * (.4 + sqrt(size) * .42) + float(i) * 2.4)
// Rings run out from every drop. "near" is how much of the wave is here, "at" where we are in it.
#define RINGS for (int i = 0; i < ${DROPS}; i++) { float age = uTime - uDrops[i].z; vec2 to = p - uDrops[i].xy; float r = max(length(to), .04), at = r - age * .95; if (uDrops[i].z < -50. || age > 3.2 || abs(at) > .8) continue; to /= r; float near = .011 * exp(-at * at * 9. - age * 1.3) * smoothstep(0., .25, r);

/** How steep the water is. */
vec2 lean(vec2 p) {
  vec2 slope = vec2(0);
  WAVES slope += dir * cos(AT) * size * tall;
  RINGS slope -= to * sin(at * 11.) * 11. * near; }
  return slope;
}
/** How the steepness changes: along x, along y, and across. Water that curves is a lens. */
vec3 bend(vec2 p) {
  vec3 sum = vec3(0);
  WAVES sum -= vec3(dir * dir, dir.x * dir.y) * sin(AT) * size * size * tall;
  RINGS sum -= vec3(to * to, to.x * to.y) * cos(at * 11.) * 121. * near; }
  return sum;
}
const float WIDE = .74, TUBE = .26, DEEP = 2.;
float ring(vec2 p, float soft) { return smoothstep(TUBE + soft, TUBE - soft, abs(length(p) - WIDE)); }

void main() {
  float unit = uTile * 4.5 * uSize.x / uBox.x, px = 1. / unit;
  vec2 p = gl_FragCoord.xy * px, all = uSize * px;
  vec2 slope = lean(p);

  // The floor, seen through the surface: tiles, no two of them the same.
  vec2 q = p - slope * .3;
  vec2 cell = q * 4.5, id = floor(cell), off = abs(cell - id - .5);
  vec3 tiles = uColors[0] * (.95 + .13 * hash(id));
  float left = floor(all.x * uLane * 4.5) - 1.;
  float lane = step(.001, uLane) * smoothstep(-px, px, (cell.x - left) / 4.5) * smoothstep(px, -px, (cell.x - left - 3.) / 4.5);
  tiles = mix(tiles, uColors[0] * vec3(.2, .34, .46), lane * .9);
  tiles = mix(tiles, tiles * .74 + mix(uColors[0], vec3(1), .5) * .27, smoothstep(.44 - px * 4.5, .47 + px * 4.5, max(off.x, off.y)));

  // Follow the light back up to where it came through the surface.
  // Where the water squeezes it together, the floor is bright. Red bends a little less than blue.
  // After dark the light is softer, so white words stay easy to read on it.
  vec2 from = q - lean(q - slope * DEEP) * DEEP;
  vec3 b = bend(from), light;
  for (int i = 0; i < 3; i++) {
    float d = DEEP * (.95 + float(i) * .05);
    light[i] = 1. / (abs((1. + d * b.x) * (1. + d * b.y) - d * d * b.z * b.z) + mix(.34, .1, uDay));
  }

  // The ring rides on the water, and takes the light away from what is below.
  float t = uTime - uPush.z;
  vec2 pushed = (uPush.xy + (uShove + ${PULL.toFixed(2)} * uPush.xy) * t) * exp(-${PULL.toFixed(2)} * t);
  vec2 here = uRing.xy * all + vec2(sin(uTime * .31) * .12, cos(uTime * .24) * .09) + pushed;
  vec2 r = (p - here) / max(uRing.z, .01);
  float soft = px / max(uRing.z, .01);
  float shade = uRing.z > 0. ? ring((from + vec2(-.42, .5) * (.4 + .6 * uRing.z) - here) / uRing.z, .06) : 0.;
  light *= 1. - shade;
  vec3 c = tiles * (.92 - shade * .26) + uColors[1] * (light - .55) * uShine * mix(.13, .17, uDay);

  // The sun on the surface itself, only where a wave leans that way.
  vec3 sun = normalize(vec3(-.42, .5, 1.5));
  c += uColors[1] * pow(max(0., dot(normalize(vec3(-slope, 1.)), sun)), 90.) * .12 * uDay;

  float body = uRing.z > 0. ? ring(r, soft) : 0.;
  if (body > 0.) {
    float far = length(r), across = (far - WIDE) / TUBE;
    float part = sin((atan(r.y, r.x) + uTime * .05 + .3 + (pushed.x - pushed.y) * .7) * 4.);
    vec3 n = normalize(vec3(r / far * across, sqrt(max(0., 1. - across * across)) + .001)), l = normalize(vec3(-.5, .6, .75));
    vec3 skin = mix(vec3(.98, .97, .94), uColors[2], smoothstep(-soft * 4., soft * 4., part * far));
    skin *= .62 + .46 * max(0., dot(n, l));
    skin += pow(max(0., dot(n, normalize(l + vec3(0, 0, 1)))), 40.) * .5;
    skin = mix(skin, uColors[0] * .9, smoothstep(.55, 1., abs(across)) * .45);
    skin *= mix(vec3(.55, .62, .72), vec3(1), uDay);
    c = mix(c, skin, body);
  }
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 160., 1.);
}`;

/** How bright a color looks, from 0 to 1. */
const bright = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map((part) => part ** 2.2);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
};

/** A pushed ring comes home like a spring that never swings past. Where it is after a while, and how fast it still goes. */
const settle = (from: number, speed: number, after: number) => {
  const go = speed + PULL * from;
  const fade = Math.exp(-PULL * after);
  const at = (from + go * after) * fade;
  return [at, go * fade - PULL * at];
};

/** Sunlight on the floor of a swimming pool. The net of light is worked out from the waves, so every touch bends it. */
export function PoolLight({ ref, colors = DEFAULT_COLORS, tile = 34, waves = 1, shine = 1, ring = DEFAULT_RING, lane = 0.88, className, style, children, onPointerDown, onPointerMove, ...props }: PoolLightProps) {
  const host = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const stage = React.useRef<HTMLDivElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);
  const water = React.useRef({ drops: Array<number>(DROPS * 3).fill(-99), push: [0, 0, 0], shove: [0, 0], x: 0, y: 0, last: 0, clock: 0 });
  const day = bright(colors[0]) > 0.24;

  /** How big the ring is, in units of four and a half tiles. It leaves room on a narrow screen. */
  const size = (box: HTMLElement) => (ring ? Math.min(1, box.clientWidth / (tile * 4.5) / 6, box.clientHeight / (tile * 4.5) / 3.4) : 0);
  const paint = React.useEffectEvent((box: HTMLElement) => {
    if (!box.clientWidth) return;
    const { drops, push, shove } = water.current;
    shader.current?.set({
      "uColors[0]": colors.slice(0, 3).flatMap(hexToRgb),
      "uDrops[0]": drops,
      uBox: [box.clientWidth, box.clientHeight],
      uRing: [ring?.[0] ?? 0, 1 - (ring?.[1] ?? 0), size(box)],
      uPush: push,
      uShove: shove,
      uTile: tile,
      uWaves: waves,
      uShine: shine,
      uLane: box.clientWidth < 640 ? 0 : lane,
      uDay: +day,
    });
  });

  React.useEffect(() => {
    const box = stage.current!;
    shader.current = createShader(box, FRAGMENT, 1);
    // The tiles keep their size, whatever the size of the page.
    const fit = new ResizeObserver(() => paint(box));
    fit.observe(box);
    return () => {
      fit.disconnect();
      shader.current?.destroy();
      shader.current = null;
    };
  }, []);
  React.useEffect(() => paint(stage.current!), [colors, tile, waves, shine, ring, lane]);

  /** A hand in the water: rings run out from it, and the ring moves out of its way. */
  const touch = (event: React.PointerEvent, tap: boolean) => {
    const box = stage.current!;
    const now = shader.current?.now() ?? 0;
    const at = water.current;
    // Water that is held still has a clock that stands still. A hand would leave dents in it.
    const held = now === at.clock && event.timeStamp - at.last > 100;
    const quick = event.timeStamp - at.last < 200;
    if (held) return;
    const frame = box.getBoundingClientRect();
    const unit = tile * 4.5;
    const [x, y] = [(event.clientX - frame.left) / unit, (frame.bottom - event.clientY) / unit];
    const [dx, dy] = [x - at.x, y - at.y];
    if (!tap && Math.hypot(dx, dy) < 0.35) return;
    [at.x, at.y, at.last, at.clock] = [x, y, event.timeStamp, now];
    at.drops = [...at.drops.slice(3), x, y, now];
    if (ring) {
      const [offX, goX] = settle(at.push[0], at.shove[0], now - at.push[2]);
      const [offY, goY] = settle(at.push[1], at.shove[1], now - at.push[2]);
      const [toX, toY] = [ring[0] * (frame.width / unit) + offX - x, (1 - ring[1]) * (frame.height / unit) + offY - y];
      const far = Math.hypot(toX, toY);
      if (far < size(box) * 1.25) {
        const [kickX, kickY] = tap ? [toX / Math.max(0.3, far), toY / Math.max(0.3, far)] : quick ? [dx, dy] : [0, 0];
        const most = 1.6 * size(box);
        at.push = [offX, offY, now];
        at.shove = [goX + kickX * 0.9, goY + kickY * 0.9].map((speed) => Math.max(-most, Math.min(most, speed)));
      }
    }
    paint(box);
  };

  return (
    <div
      ref={host}
      className={cn("relative isolate overflow-hidden", className)}
      style={{ color: day ? "#04262e" : "#fff", ...style }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        touch(event, true);
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        touch(event, false);
      }}
      {...props}
    >
      {/* Tiles without the light, until the light is here. */}
      <div
        ref={stage}
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{ backgroundColor: colors[0], backgroundImage: "linear-gradient(#fff3 2px, transparent 2px), linear-gradient(90deg, #fff3 2px, transparent 2px)", backgroundSize: `${tile}px ${tile}px` }}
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
