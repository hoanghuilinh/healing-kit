"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface WeatherHour {
  /** On a 24 hour clock, such as "16:00". */
  time: string;
  /** In Celsius. */
  temp: number;
  /** How much of the sky is covered, from 0 to 1. */
  clouds: number;
  /** How hard it rains, from 0 to 1. Below zero it is snow. */
  rain?: number;
}

export interface LookOutsideProps extends Omit<React.ComponentProps<"section">, "children"> {
  place: string;
  /** One for every hour, up to 25 of them. The first one is now. */
  hours: WeatherHour[];
  /** On a 24 hour clock, such as "07:12". */
  sunrise: string;
  sunset: string;
  /** How to show the degrees. The data stays in Celsius. */
  units?: "C" | "F";
  locale?: string;
  /** Your own words about the day. Left out, it makes a sentence from the hours. */
  summary?: string;
  /** How fast the clouds go by. 0 holds everything still. */
  wind?: number;
  /** Height of the picture, in pixels. */
  tall?: number;
}

const clock = (time: string) => {
  const [hour, minute = 0] = time.split(":").map(Number);
  return hour + minute / 60;
};
const wet = (hour: WeatherHour) => (hour.rain ?? 0) > 0.05;
/** Pixels of sky before the first hour and after the last one. */
const PAD = 30;

const FRAGMENT = `
uniform vec3 uHours[25];
uniform vec2 uSun, uDay;
uniform float uAt, uPad, uFreeze;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float puffs(vec2 p) {
  float sum = 0., much = .5;
  for (int i = 0; i < 5; i++) { sum += noise(p) * much; p = p * 2.03 + 11.7; much *= .5; }
  return sum;
}
float cloudy(vec2 p) { return puffs(p + puffs(p * 1.3 + 3.) * .35); }

// Warmth, clouds and rain at any point in the day, on a smooth line through the hours.
vec3 weather(float x) {
  float at = clamp(x, 0., 1.) * uDay.y;
  int last = int(uDay.y), i = min(int(at), last - 1);
  float f = at - float(i);
  vec3 a = uHours[max(i - 1, 0)], b = uHours[i], c = uHours[i + 1], d = uHours[min(i + 2, last)];
  return b + .5 * f * (c - a + f * (2. * a - 5. * b + 4. * c - d + f * (3. * (b - c) + d - a)));
}
// How high the sun is, from -1 in the middle of the night to 1 in the middle of the day.
float height(float hour) {
  float h = mod(hour - uSun.x, 24.), day = mod(uSun.y - uSun.x, 24.);
  return h < day ? sin(3.1416 * h / day) : -sin(3.1416 * (h - day) / (24. - day));
}
float hill(float warm) { return .1 + .3 * warm; }

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float wide = uSize.x / uSize.y, px = 1. / uSize.y;
  float x = (uv.x - uPad) / (1. - 2. * uPad);
  float hour = uDay.x + x * uDay.y, sun = height(hour);
  // Clouds and rain have ragged sides, so the air is read a little to the left or to the right.
  vec3 now = weather(x), air = weather(x + (puffs(uv * vec2(wide, 1.) * 3.4 + 5.) - .5) * .16);
  float ridge = hill(now.x), up = clamp((uv.y - ridge) / (1. - ridge), 0., 1.);

  // Day, night, and a dome of warm light over the hours when the sun comes and goes.
  float night = smoothstep(.36, -.42, sun - up * .1);
  vec3 c = mix(mix(vec3(.80, .90, .94), vec3(.32, .60, .86), pow(up, .65)), mix(vec3(.17, .23, .44), vec3(.045, .075, .19), pow(up, .55)), night);
  vec2 since = mod(hour - uSun + 12., 24.) - 12.;
  vec2 warmth = exp(-since * since * (.16 + up * .3));
  float glow = max(warmth.x, warmth.y);
  vec3 dawn = mix(mix(vec3(1., .69, .42), vec3(.93, .56, .55), smoothstep(0., .38, up)), vec3(.50, .42, .68), smoothstep(.25, .95, up));
  c = mix(c, dawn, glow * (1. - up * .62) * .95);

  vec2 grid = uv * vec2(wide, 1.) * 34.;
  float star = hash(floor(grid));
  vec2 from = fract(grid) - .5 - (vec2(hash(floor(grid) + 3.), hash(floor(grid) + 7.)) - .5) * .7;
  c += step(.9, star) * smoothstep(.09, 0., length(from)) * night * (.55 + .45 * sin(uTime * (1. + star * 2.) + star * 90.)) * smoothstep(.05, .4, up);

  // The sun by day and the moon by night, over the hour you look at.
  float high = height(uDay.x + uAt * uDay.y), moon = smoothstep(.02, -.02, high);
  vec2 ball = vec2(uPad + uAt * (1. - 2. * uPad), mix(.3, .82, abs(high)));
  vec2 to = (uv - ball) * vec2(wide, 1.);
  float far = length(to);
  vec3 shine = mix(mix(vec3(1., .56, .3), vec3(1., .95, .8), smoothstep(0., .45, high)), vec3(.93, .94, 1.), moon);
  c += shine * exp(-far * mix(7., 13., moon)) * mix(.42, .3, moon);
  float bite = smoothstep(.046, .05, length(to - vec2(.024, .014)));
  c = mix(c, mix(shine, vec3(1., .96, .86), smoothstep(.056, .034, far) * (1. - moon)), smoothstep(.052, .052 - px * 2., far) * mix(1., bite, moon));

  // As many clouds as that hour has.
  vec2 p = vec2(uv.x * wide * 2.6 - uTime * .02, uv.y * 4.6);
  float thick = cloudy(p), deck = smoothstep(0., .26, uv.y - ridge - .2 + air.y * .1);
  float edge = .76 - air.y * .54;
  float cloud = smoothstep(edge, edge + .13, thick * (.55 + .45 * deck)) * deck;
  float lit = clamp(.5 + (thick - cloudy(p + vec2(.1, .34))) * 2.6, 0., 1.);
  vec3 white = mix(vec3(.60, .66, .75), vec3(1.), lit);
  white = mix(white, mix(vec3(.50, .42, .60), vec3(1., .80, .68), lit), glow * .85);
  white = mix(white, mix(vec3(.10, .13, .25), vec3(.27, .32, .48), lit), night * (1. - glow * .7));
  white = mix(white, white * vec3(.62, .68, .82), smoothstep(.05, .8, air.z));
  c = mix(c, white, cloud * .95);

  // Rain falls fast and straight. Snow takes its time.
  float falls = smoothstep(.02, .9, air.z);
  bool cold = now.x < uFreeze;
  c = mix(c, mix(vec3(.62, .69, .77), vec3(.14, .18, .31), night), falls * .4 * smoothstep(.75, .3, uv.y));
  for (int i = 0; i < 3; i++) {
    float n = float(i), many = 46. + n * 26.;
    vec2 q = uv * vec2(wide, 1.);
    q.x += cold ? sin(q.y * 9. + uTime * .8 + n * 2.) * .012 : q.y * .1;
    float column = floor(q.x * many), own = hash(vec2(column, n));
    float rows = cold ? 13. - n * 3. : 3.2;
    float fall = q.y * rows + uTime * (cold ? .6 + own * .4 : 3. + own) + hash(vec2(column, n + 9.)) * 20.;
    float drop = step(1. - falls * .75, hash(vec2(column, floor(fall) + n * 17.)));
    float across = abs(fract(q.x * many) - .5), along = fract(fall);
    float shape = cold ? smoothstep(.0085, .003, length(vec2(across / many, (along - .5) / rows))) : smoothstep(.13, 0., across) * smoothstep(0., .1, along) * smoothstep(.42, .2, along);
    c = mix(c, mix(vec3(.86, .92, .98), vec3(.55, .65, .85), night), drop * shape * (cold ? .85 : .5) * smoothstep(.95, .55, uv.y));
  }

  // The hills are the warmth of the day. Where it freezes, they are white.
  if (uv.y < ridge + px) {
    float down = (ridge - uv.y) / ridge;
    vec3 grass = mix(vec3(.30, .47, .33), vec3(.13, .25, .22), smoothstep(0., .9, down));
    grass = mix(grass, grass * vec3(1.35, .85, .6), glow * .55);
    grass = mix(grass, grass * vec3(.25, .33, .55), night * .85) * (1. - .28 * falls);
    grass = mix(grass, mix(vec3(.9, .94, .98), vec3(.35, .42, .6), night), smoothstep(uFreeze + .03, uFreeze - .03, now.x + (puffs(uv * vec2(wide, 1.) * 14.) - .5) * .16) * smoothstep(.5, .2, down));
    grass += (noise(uv * vec2(wide, 1.) * vec2(90., 260.)) - .5) * .035 + mix(vec3(.16, .15, .09), vec3(.02), night) * smoothstep(px * 5., 0., ridge - uv.y);
    c = mix(c, grass, smoothstep(ridge + px, ridge - px, uv.y));
  }
  // A mark on the ground, and a thread down to the time.
  vec2 mark = (uv - vec2(ball.x, hill(weather(uAt).x))) * vec2(wide, 1.);
  c = mix(c, vec3(1), smoothstep(px * 1.2, 0., abs(mark.x)) * step(mark.y, 0.) * .5);
  c = mix(c, vec3(1), smoothstep(.0185, .0185 - px * 1.5, length(mark)));
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 200., 1.);
}`;

/** The next 24 hours as one landscape: the hills are the temperature, and the sky is the weather. Move along it, and the sun comes with you. */
export function LookOutside({ place, hours, sunrise, sunset, units = "C", locale = "en", summary, wind = 1, tall = 240, className, ...props }: LookOutsideProps) {
  const view = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);
  const seen = React.useRef(0);
  const [picked, setPicked] = React.useState(0);
  const [over, setOver] = React.useState<number>();
  const [byHand, setByHand] = React.useState(false);

  const day = hours.slice(0, 25);
  const last = day.length - 1;
  const at = Math.min(over ?? picked, last);
  const shown = Math.round(at);
  const start = clock(day[0].time);
  const temps = day.map((hour) => hour.temp);
  const middle = (Math.max(...temps) + Math.min(...temps)) / 2;
  const range = Math.max(4, Math.max(...temps) - Math.min(...temps));
  const warm = (temp: number) => (temp - middle) / range + 0.5;
  // Whole degrees would make steps. The hills take the hours before and after into account.
  const land = temps.map((temp, i) => warm((temps[Math.max(0, i - 1)] + 2 * temp + temps[Math.min(last, i + 1)]) / 4));

  const paint = React.useEffectEvent((box: HTMLElement) => {
    const pad = PAD / Math.max(1, box.clientWidth);
    box.style.setProperty("--at", String(pad + (seen.current / last) * (1 - 2 * pad)));
    shader.current?.set({ uHours: day.flatMap((hour, i) => [land[i], hour.clouds, hour.rain ?? 0]), uSun: [clock(sunrise), clock(sunset)], uDay: [start, last], uAt: seen.current / last, uPad: pad, uFreeze: warm(0) }, wind);
  });
  React.useEffect(() => {
    const box = view.current!;
    shader.current = createShader(frame.current!, FRAGMENT);
    const fit = new ResizeObserver(() => paint(box));
    fit.observe(box);
    return () => {
      fit.disconnect();
      shader.current?.destroy();
      shader.current = null;
    };
  }, []);
  // The sun takes a moment to get to the hour you point at.
  React.useEffect(() => {
    const box = view.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let before = performance.now();
    let next = 0;
    const step = (now: number) => {
      const rest = at - seen.current;
      seen.current = still || Math.abs(rest) < 0.004 ? at : at - rest * Math.exp(-(now - before) / 80);
      before = now;
      paint(box);
      next = seen.current === at ? 0 : requestAnimationFrame(step);
    };
    next = requestAnimationFrame(step);
    return () => cancelAnimationFrame(next);
  }, [at, hours, sunrise, sunset, wind]);

  const degrees = (temp: number) => `${Math.round(units === "F" ? temp * 1.8 + 32 : temp) || 0}`.replace("-", "\u2212");
  const say = (time: number, how: Intl.DateTimeFormatOptions = { hour: "numeric" }) => new Intl.DateTimeFormat(locale, { ...how, timeZone: "UTC" }).format(Math.round(time * 60) * 60000).replace(/\s/g, "\u00a0");
  const light = (time: number) => (time - clock(sunrise) + 48) % 24 < (clock(sunset) - clock(sunrise) + 24) % 24;
  const words = ({ temp, clouds, rain = 0 }: WeatherHour, i: number) => {
    if (rain > 0.05) return temp <= 0 ? (rain > 0.5 ? "Heavy snow" : "Light snow") : rain > 0.6 ? "Heavy rain" : rain > 0.25 ? "Rain" : "Light rain";
    return clouds > 0.85 ? "Overcast" : clouds > 0.5 ? "Cloudy" : clouds > 0.2 ? "A few clouds" : light(start + i) ? "Sunny" : "Clear";
  };

  const tell = () => {
    const first = day.findIndex(wet);
    if (first < 0) return `Dry all day.\nThe warmest hour is ${say(start + temps.indexOf(Math.max(...temps)))}.`;
    const snow = day[first].temp <= 0;
    const dry = day.findLastIndex(wet) + 1;
    const often = day.slice(first, dry).every(wet) ? "" : " on and off";
    const when = [first > 0 && `from ${say(start + first)}`, dry <= last && `${first > 0 ? "to" : "until"} ${say(start + dry)}`].filter(Boolean).join(" ") || "all day";
    return `${snow ? "Snow" : "Rain"}${often} ${when}.\n${snow ? "Wear the good boots." : "Take an umbrella."}`;
  };

  const now = day[shown];
  /** 0 when the sun comes up around that hour, 1 when it goes down, and -1 at any other time. */
  const near = (i: number) => [sunrise, sunset].findIndex((time) => Math.abs(((clock(time) - start - i + 36) % 24) - 12) <= 0.5);
  const sun = near(shown) >= 0 && `${["Sunrise", "Sunset"][near(shown)]} ${say(clock([sunrise, sunset][near(shown)]), { hour: "numeric", minute: "2-digit" })}`;

  const point = (event: React.PointerEvent) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(last, ((event.clientX - left - PAD) / (width - 2 * PAD)) * last));
  };
  const spots = day.map((hour, i) => `calc(${PAD}px + ${(i / last).toFixed(4)} * (100% - ${2 * PAD}px))`);

  return (
    <section aria-label={`The weather in ${place}`} className={cn("@container rounded-3xl bg-card p-2 text-card-foreground shadow-sm ring-1 ring-foreground/10", className)} {...props}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-4 pt-3 pb-5">
        <div>
          <p className="text-sm font-medium">{place}</p>
          <div className="mt-2 flex items-end gap-4">
            <p className="text-6xl leading-none font-medium tracking-tight" style={{ minWidth: `${Math.max(...temps.map((temp) => degrees(temp).length)) + 0.4}ch` }}>
              {degrees(now.temp)}°
            </p>
            <p className="text-sm">
              <span className="block font-medium">{words(now, shown)}</span>
              <span className="block text-muted-foreground">{sun || `High ${degrees(Math.max(...temps))}°, low ${degrees(Math.min(...temps))}°`}</span>
            </p>
          </div>
        </div>
        <p className="text-sm text-balance text-muted-foreground @xl:max-w-64 @xl:text-right @xl:whitespace-pre-line">{summary ?? tell()}</p>
      </div>

      <div ref={view} className="relative">
        <div
          className={cn("relative isolate cursor-ew-resize touch-pan-y overflow-hidden rounded-2xl select-none", !byHand && "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/80")}
          style={{ height: tall }}
          onPointerDown={(event) => {
            event.preventDefault();
            setByHand(true);
            input.current?.focus({ preventScroll: true });
            event.currentTarget.setPointerCapture(event.pointerId);
            setOver(point(event));
            setPicked(Math.round(point(event)));
          }}
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse" && !event.buttons) return;
            setOver(point(event));
            if (event.buttons) setPicked(Math.round(point(event)));
          }}
          onPointerUp={(event) => event.pointerType !== "mouse" && setOver(undefined)}
          onPointerCancel={() => setOver(undefined)}
          onPointerLeave={() => setOver(undefined)}
        >
          {/* The same day without the weather, until the picture is here. */}
          <div ref={frame} aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(#fff0, #ffd9a855), linear-gradient(90deg, ${day.map((_, i) => `${near(i) < 0 ? (light(start + i) ? "#7db6e8" : "#18214a") : "#c79aa4"} ${spots[i]}`).join(", ")})` }}>
            <div className="absolute inset-0 bg-[#274a3b]" style={{ clipPath: `polygon(0 100%, 0 ${90 - 30 * land[0]}%, ${land.map((high, i) => `${spots[i]} ${90 - 30 * high}%`).join(", ")}, 100% ${90 - 30 * land[last]}%, 100% 100%)` }} />
          </div>
          <input
            ref={input}
            type="range"
            aria-label="Hour of the day"
            aria-valuetext={`${shown ? say(start + shown) : "Now"}, ${degrees(now.temp)} degrees, ${words(now, shown).toLowerCase()}`}
            min={0}
            max={last}
            value={Math.min(picked, last)}
            onChange={(event) => setPicked(Number(event.target.value))}
            onKeyDown={() => setByHand(false)}
            className="pointer-events-none absolute inset-0 size-full opacity-0"
          />
        </div>
        <div className="relative h-10 text-xs text-muted-foreground tabular-nums">
          {day.map(
            (hour, i) =>
              i % 4 === 0 && (
                <span key={i} className={cn("absolute top-3 -translate-x-1/2 whitespace-nowrap transition-opacity motion-reduce:transition-none", i % 8 && "@max-md:hidden", Math.abs(i - at) < 2.2 && "opacity-0")} style={{ left: spots[i] }}>
                  {i ? (
                    say(start + i)
                  ) : (
                    <button type="button" tabIndex={-1} disabled={!shown} className="-m-2 p-2 hover:text-foreground" onClick={() => setPicked(0)}>
                      Now
                    </button>
                  )}
                </span>
              ),
          )}
          <span aria-hidden className="absolute top-2 -translate-x-1/2 rounded-full bg-foreground px-2 py-1 font-medium whitespace-nowrap text-background" style={{ left: "calc(var(--at, 0) * 100%)" }}>
            {shown ? say(start + shown) : "Now"}
          </span>
        </div>
      </div>
    </section>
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
