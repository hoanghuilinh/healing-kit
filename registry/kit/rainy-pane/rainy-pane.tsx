"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface RainyPaneProps extends React.ComponentProps<"div"> {
  /** Hex colors: the sky, the street below, and the lights in between. */
  colors?: string[];
  /** How hard it rains, from 0 to 1. */
  rain?: number;
  /** How fogged the glass is, from 0 to 1. */
  fog?: number;
  /** How fast drops run. 0 stops them. */
  speed?: number;
  /** A pointer wipes the glass, and it fogs over again. */
  wipe?: boolean;
}

const DEFAULT_COLORS = ["#1c2a44", "#0b0f1c", "#ffb35c", "#ff6a55"];
const MARKS = 10;

const FRAGMENT = `
uniform vec3 uSky, uStreet, uWarm, uRed;
uniform float uRain, uFog;
${Array.from({ length: MARKS }, (_, i) => `uniform vec3 uMark${i};`).join("\n")}

vec3 hash3(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}

// The street: lamps and windows out of focus. The clearer the glass, the smaller and sharper they get.
vec3 street(vec2 p, float blur) {
  float wide = uSize.x / uSize.y;
  vec3 c = mix(uStreet, uSky, smoothstep(-.1, 1.1, p.y));
  for (int i = 0; i < 18; i++) {
    vec3 h = fract(float(i) * vec3(.754878, .569840, .381966) + vec3(.31, .12, .57));
    vec2 at = vec2((float(i) + h.x) / 18. * (wide + .2) - .1, .1 + h.y * h.y * .85);
    float r = mix(.03, .085, blur) * (.6 + h.z * .8);
    float d = distance(p, at);
    if (d > r * 5.) continue;
    float disc = smoothstep(r, r * mix(.72, .05, blur), d) + max(0., exp(-d * d / (r * r * 5.)) - .007) * .22;
    vec3 tint = h.x < .3 ? uRed : h.x < .8 ? uWarm : mix(uSky, vec3(1.), .75);
    c += tint * disc * mix(1., .62, blur) * (.5 + h.y * .5) * (.9 + .1 * sin(uTime * (.4 + h.z) + h.y * 40.));
  }
  return c;
}

// Lays a round drop over what is there: xy is how the surface leans, w how deep it is.
void add(inout vec4 sum, vec2 d, float r, float weight) {
  float deep = 1. - dot(d, d) / max(r * r, 1e-6);
  if (deep * weight <= sum.w) return;
  sum.xy = -2. * d / r;
  sum.w = deep * weight;
}

// z: how clean the glass is after a drop went by.
vec4 water(vec2 p) {
  vec4 sum = vec4(0.);
  // Beads that sit still, then dry.
  for (int l = 0; l < 2; l++) {
    float scale = l == 0 ? 26. : 13.;
    vec2 q = p * scale;
    vec2 id = floor(q);
    vec3 h = hash3(id + float(l) * 71.);
    if (h.z > uRain * .75) continue;
    vec2 at = fract(q) - .5 - (h.xy - .5) * .5;
    float life = fract(uTime * .035 + h.x * 9.);
    float r = (.1 + h.y * .2) * smoothstep(0., .08, life) * smoothstep(1., .75, life);
    add(sum, at, r, 1.);
  }
  // Drops that run: they stick, slip, and leave beads behind.
  for (int l = 0; l < 2; l++) {
    float scale = l == 0 ? 5.5 : 9.5;
    vec2 q = p * scale + vec2(float(l) * 3.7, 0.);
    float col = floor(q.x);
    float shift = hash3(vec2(col, float(l) + 5.)).x * 20.;
    q.y += shift;
    float row = floor(q.y / 7.);
    vec3 h = hash3(vec2(col, row + float(l) * 31.));
    if (h.z > uRain) continue;
    float t = fract(uTime * (.045 + h.y * .06) + h.x * 7.);
    float slip = t - sin(t * 25.13) / 25.13 * .85;
    float y = 7. * (1. - slip);
    float ly = q.y - row * 7.;
    float lx = fract(q.x) - .5 - (h.x - .5) * .5;
    lx -= sin(ly * 2.3 + h.y * 20.) * .09;
    float r = (.13 + h.y * .13) * smoothstep(0., .06, t) * smoothstep(1., .93, t);
    vec2 d = vec2(lx, (ly - y) * (ly > y ? .62 : 1.));
    add(sum, d, r, 1.5);
    float above = ly - y;
    float since = smoothstep(4.5, 0., above) * step(0., above) * smoothstep(0., .06, t);
    float path = smoothstep(r * .85, r * .4, abs(lx)) * since;
    sum.z = max(sum.z, path);
    if (path <= 0. || above < r) continue;
    float by = fract(ly * 2.6) - .5;
    float br = r * .42 * since * step(.35, hash3(vec2(floor(ly * 2.6), col + row)).x);
    add(sum, vec2(lx, by / 2.6), br, 1.);
  }
  return sum;
}

float wiped(vec2 p) {
  vec3 marks[${MARKS}] = vec3[${MARKS}](${Array.from({ length: MARKS }, (_, i) => `uMark${i}`).join(", ")});
  float clean = 0.;
  for (int i = 0; i < ${MARKS - 1}; i++) {
    vec3 a = marks[i], b = marks[i + 1];
    if (a.z <= 0. || b.z <= 0.) continue;
    vec2 ab = b.xy - a.xy, ap = p - a.xy;
    float k = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-5), 0., 1.);
    float age = uTime - mix(a.z, b.z, k);
    clean = max(clean, smoothstep(.085, .055, length(ap - ab * k)) * smoothstep(5., 1.5, age));
  }
  return clean;
}

void main() {
  vec2 p = gl_FragCoord.xy / uSize.y;
  vec4 w = water(p);
  float drop = smoothstep(0., .3, w.w);
  float hand = uMark9.z > 0. ? wiped(p) : 0.;
  float clear = max(max(drop, w.z * .85), hand);
  float fogged = uFog * (1. - clear);
  // A drop is a small lens: it shows the street upside down and sharp.
  vec2 bend = w.xy * drop;
  vec2 through = p - bend * .16;
  through.y = abs(through.y);
  vec3 c = street(through, mix(.12, 1., fogged));
  c = mix(c, c * .78 + uSky * .16 + .035, fogged);
  c += pow(clamp(dot(normalize(vec3(-bend, 1.6)), normalize(vec3(-.45, .75, .55))), 0., 1.), 18.) * drop * .55;
  // Light gathers at the bottom of a drop, and the top edge is dark.
  c += drop * (uSky + uWarm * .3) * smoothstep(-.4, 2., bend.y) * .7;
  c *= 1. - drop * smoothstep(-.6, 2., -bend.y) * .6;
  c += (hash3(gl_FragCoord.xy).x - .5) * .016;
  color = vec4(clamp(c, 0., 1.), 1.);
}`;

/** Rain on a window at night, with the street out of focus behind it. Wipe the glass with the pointer. */
export function RainyPane({ ref, colors = DEFAULT_COLORS, rain = 0.6, fog = 0.85, speed = 1, wipe = true, className, children, ...props }: RainyPaneProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const host = React.useRef<HTMLDivElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);
  const [sky, street, warm, red] = colors;

  React.useEffect(() => {
    if (!host.current) return;
    shader.current = createShader(host.current, FRAGMENT, 0.6, 30);
    return () => shader.current?.destroy();
  }, []);

  React.useEffect(() => {
    const node = root.current!;
    const marks = Array.from({ length: MARKS }, () => [0, 0, 0]);
    const apply = () =>
      shader.current?.set(
        { uSky: hexToRgb(sky), uStreet: hexToRgb(street), uWarm: hexToRgb(warm), uRed: hexToRgb(red), uRain: rain, uFog: fog, ...Object.fromEntries(marks.map((mark, i) => [`uMark${i}`, mark])) },
        speed,
      );
    apply();
    if (!wipe) return;
    let last: [number, number] | null = null;
    const move = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      const at: [number, number] = [(event.clientX - box.left) / box.height, 1 - (event.clientY - box.top) / box.height];
      if (last && Math.hypot(at[0] - last[0], at[1] - last[1]) < 0.045) return;
      // The first touch only sets the cloth down.
      const time = last ? (shader.current?.now() ?? 0) + 0.01 : 0;
      last = at;
      marks.shift();
      marks.push([...at, time]);
      apply();
    };
    const lift = () => (last = null);
    node.addEventListener("pointermove", move, { passive: true });
    node.addEventListener("pointerleave", lift);
    return () => {
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", lift);
    };
  }, [sky, street, warm, red, rain, fog, speed, wipe]);

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden text-white", className)} {...props}>
      <div ref={host} aria-hidden className="absolute inset-0 -z-10 overflow-hidden" style={{ background: `linear-gradient(${sky}, ${street})` }} />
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
