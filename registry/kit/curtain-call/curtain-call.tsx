"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface CurtainCallProps extends React.ComponentProps<"div"> {
  /** Three hex colors, from the hem up: the bright edge, the cloth, and where it fades out. */
  colors?: string[];
  /** How many folds hang next to each other. */
  folds?: number;
  /** How far up the light reaches, as a share of the height. */
  tall?: number;
  /** How fast it sways. 0 holds it still. */
  speed?: number;
  /** The curtain opens where the pointer is. */
  opens?: boolean;
}

const DEFAULT_COLORS = ["#5df0b0", "#1fa6a0", "#5b62d6"];

const FRAGMENT = `
uniform vec3 uColors[3];
uniform vec2 uPart;
uniform float uFolds, uTall;

float hash(float n) { return fract(sin(n * 91.17) * 43758.5); }
float noise(float x) {
  float i = floor(x), f = fract(x);
  return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f));
}
// Where a thread of the cloth ends up on screen. Folded far enough, threads pass each other, and that is what makes it look like cloth.
float hang(float s, float t, float l) {
  float x = s + 1.15 / uFolds * sin(s * uFolds + t * 5. + l * 2.4) + .5 / uFolds * sin(s * uFolds * 2.3 - t * 7.3 + l) + .16 / uFolds * sin(s * uFolds * 5.3 + t * 11.);
  float d = x - uPart.x;
  return x + d * uPart.y * exp(-d * d * 18.) * 2.6;
}
void main() {
  float wide = uSize.x / uSize.y;
  vec2 p = gl_FragCoord.xy / uSize.y;
  vec3 sum = vec3(0.);
  float lit = 0.;
  for (int l = 0; l < 2; l++) {
    float far = float(l), t = uTime * (.055 - .02 * far) + far * 9.;
    float each = (wide + .8) / 60., s = -.4;
    float before = hang(s, t, far);
    for (int i = 0; i < 60; i++) {
      s += each;
      float x = hang(s, t, far);
      float reach = max(abs(x - before), .007);
      float off = (p.x - (x + before) * .5) / reach;
      before = x;
      if (abs(off) > 2.2) continue;
      // The hem swings with the folds: what comes toward you hangs lower.
      float hem = .33 + .12 * far + .1 * sin(s * 1.9 + t * 3. + far) - .035 * cos(s * uFolds + t * 5. + far * 2.4);
      float h = (p.y - hem) / (uTall * (.75 + .5 * noise(s * 2.6 + t * 2. + far * 7.)));
      if (h < -.05 || h > 1.6) continue;
      float thread = .62 + .76 * noise(s * 46. + t * 12.);
      // The light gathers where the cloth turns, and once more along the hem.
      float glow = pow(each / reach, .72) * exp(-off * off * 1.3) * smoothstep(-.03, .02, h) * (exp(-h * h * 3.2) + .8 * exp(-h * h * 400.)) * thread * (1. - .5 * far);
      vec3 tint = mix(mix(uColors[0], uColors[1], smoothstep(0., .3, h)), uColors[2], smoothstep(.22, .95, h));
      sum += tint * glow;
      lit += glow;
    }
  }
  float a = 1. - exp(-lit * .55);
  a += (hash(gl_FragCoord.x * .731 + gl_FragCoord.y * 1.317) - .5) / 200.;
  a = clamp(a, 0., 1.);
  color = vec4(sum / max(lit, .001) * a, a);
}`;

/** Northern lights, hanging in folds like a curtain. They sway on their own, and open where the pointer goes. */
export function CurtainCall({ ref, colors = DEFAULT_COLORS, folds = 7, tall = 0.62, speed = 1, opens = true, className, children, ...props }: CurtainCallProps) {
  const host = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const stage = React.useRef<HTMLDivElement>(null);
  const shader = React.useRef<ReturnType<typeof createShader>>(null);
  const gap = React.useRef({ x: 0.5, wide: 0, to: 0.5, open: 0, frame: 0 });

  const paint = React.useEffectEvent(() => {
    const { x, wide } = gap.current;
    shader.current?.set({ "uColors[0]": colors.slice(0, 3).flatMap(hexToRgb), uFolds: folds, uTall: tall, uPart: [x, wide] }, speed);
  });
  React.useEffect(() => {
    shader.current = createShader(stage.current!, FRAGMENT, 0.5, 30);
    paint();
    return () => {
      shader.current?.destroy();
      shader.current = null;
    };
  }, []);
  React.useEffect(() => paint(), [colors, folds, tall, speed]);

  React.useEffect(() => {
    const node = host.current!;
    const now = gap.current;
    if (!opens) return;
    let last = 0;
    const step = (time: number) => {
      const by = Math.min(64, time - last) / 1000;
      last = time;
      now.x += (now.to - now.x) * (1 - Math.exp(-by * 5));
      now.wide += (now.open - now.wide) * (1 - Math.exp(-by * 3));
      const rest = Math.abs(now.to - now.x) < 0.001 && Math.abs(now.open - now.wide) < 0.002;
      now.frame = rest ? 0 : requestAnimationFrame(step);
      paint();
    };
    const go = () => {
      if (now.frame || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      last = performance.now();
      now.frame = requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      now.to = (event.clientX - box.left) / box.height;
      // It opens where the pointer comes in, not where it was last time.
      if (now.wide < 0.02) now.x = now.to;
      now.open = 1;
      go();
    };
    const leave = () => {
      now.open = 0;
      go();
    };
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerdown", move);
    node.addEventListener("pointerleave", leave);
    node.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(now.frame);
      Object.assign(now, { frame: 0, open: 0, wide: 0 });
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerdown", move);
      node.removeEventListener("pointerleave", leave);
      node.removeEventListener("pointercancel", leave);
    };
  }, [opens]);

  return (
    <div ref={host} className={cn("relative isolate overflow-hidden", className)} {...props}>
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
