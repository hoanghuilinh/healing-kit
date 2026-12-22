"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface LooseInkProps extends React.ComponentProps<"div"> {
  /** One to four hex colors. Where two inks meet they mix the way ink does. */
  colors?: string[];
  /** Seconds between two drops that fall by themselves. 0 for none. */
  drip?: number;
  /** How heavy the ink is. Heavy ink sinks in long threads. */
  weight?: number;
  /** How much the ink curls on its way. */
  curl?: number;
  /** Seconds until the ink is gone. */
  fade?: number;
  /** Width of a stroke, as a share of the height. On a narrow screen it follows the width. */
  brush?: number;
}

const DEFAULT_COLORS = ["#ff5c39", "#2f7de1", "#f7b731", "#12a594"];

// The water is a grid of small arrows. Every pass below reads one picture and paints the next.
const HEAD = "#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform vec2 t;uniform sampler2D a,b;";
const PASSES = {
  splat: `uniform vec2 at;uniform vec4 add;uniform float size,wide;
void main(){vec2 d=(uv-at)*vec2(wide,1.);o=add*exp(-dot(d,d)/size);}`,
  // Carries whatever is in \`a\` along with the water in \`b\`.
  carry: `uniform float dt,keep,wide;
void main(){o=texture(a,uv-dt*texture(b,uv).xy/vec2(wide,1.))*keep;}`,
  spin: `void main(){o=vec4(.5*(texture(a,uv+vec2(t.x,0.)).y-texture(a,uv-vec2(t.x,0.)).y-texture(a,uv+vec2(0.,t.y)).x+texture(a,uv-vec2(0.,t.y)).x));}`,
  // Gives back the small curls that a coarse grid loses, and lets heavy ink sink.
  push: `uniform sampler2D c;uniform float dt,curl,weight;
void main(){float l=abs(texture(b,uv-vec2(t.x,0.)).x),r=abs(texture(b,uv+vec2(t.x,0.)).x),d=abs(texture(b,uv-vec2(0.,t.y)).x),u=abs(texture(b,uv+vec2(0.,t.y)).x);
vec2 f=vec2(u-d,l-r);f=f/(length(f)+1e-4)*curl*texture(b,uv).x;
o=vec4(texture(a,uv).xy+dt*(f-vec2(0.,weight*min(1.5,dot(texture(c,uv),vec4(1.))))),0.,1.);}`,
  // How much water each spot gains. The glass around it lets nothing through.
  gain: `void main(){vec2 m=texture(a,uv).xy;float l=texture(a,uv-vec2(t.x,0.)).x,r=texture(a,uv+vec2(t.x,0.)).x,d=texture(a,uv-vec2(0.,t.y)).y,u=texture(a,uv+vec2(0.,t.y)).y;
if(uv.x<t.x)l=-m.x;if(uv.x>1.-t.x)r=-m.x;if(uv.y<t.y)d=-m.y;if(uv.y>1.-t.y)u=-m.y;o=vec4(.5*(r-l+u-d));}`,
  press: `void main(){o=vec4((texture(a,uv-vec2(t.x,0.)).x+texture(a,uv+vec2(t.x,0.)).x+texture(a,uv-vec2(0.,t.y)).x+texture(a,uv+vec2(0.,t.y)).x-texture(b,uv).x)*.25);}`,
  even: `void main(){o=vec4(texture(a,uv).xy-.5*vec2(texture(b,uv+vec2(t.x,0.)).x-texture(b,uv-vec2(t.x,0.)).x,texture(b,uv+vec2(0.,t.y)).x-texture(b,uv-vec2(0.,t.y)).x),0.,1.);}`,
  // Four inks, one in each channel. On light paper they take light away, on dark paper they give it.
  // Ink never quite touches the glass, so the glass stays just outside the picture.
  show: `uniform vec3 inks[4];uniform float dark;
void main(){vec4 d=texture(a,uv+(1.-2.*uv)*1.4*t);float all=d.x+d.y+d.z+d.w;d*=(1.-exp(-all*1.6))/max(all,1e-4);
vec3 s=d.x*inks[0]+d.y*inks[1]+d.z*inks[2]+d.w*inks[3];o=vec4(dark>.5?s:exp(-s),1.);}`,
};
type Pass = keyof typeof PASSES;
type Values = Record<string, number | number[] | WebGLTexture>;

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255 || 0);

function tank(host: HTMLElement, canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
  const program = (fragment: string) => {
    const made = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, "#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, HEAD + fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
    }
    gl.bindAttribLocation(made, 0, "p");
    gl.linkProgram(made);
    return { made, places: new Map<string, WebGLUniformLocation | null>() };
  };
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const programs = Object.fromEntries(Object.entries(PASSES).map(([name, source]) => [name, program(source)])) as Record<Pass, ReturnType<typeof program>>;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE);

  const sheet = (width: number, height: number, inside: number, format: number) => {
    const picture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, picture);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.texImage2D(gl.TEXTURE_2D, 0, inside, width, height, 0, format, gl.HALF_FLOAT, null);
    const frame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { picture, frame, width, height };
  };
  type Sheet = ReturnType<typeof sheet>;
  const pair = (...size: Parameters<typeof sheet>) => [sheet(...size), sheet(...size)] as [Sheet, Sheet];
  let [flow, ink, force]: [Sheet, Sheet][] = [];
  let [spin, gain]: Sheet[] = [];
  let [width, height, wide, rounds] = [0, 0, 1, 12];
  let answer: WebGLSync | null = null;

  const run = (name: Pass, to: Sheet | null, values: Values) => {
    const { made, places } = programs[name];
    gl.useProgram(made);
    let unit = 0;
    for (const [key, value] of Object.entries(values)) {
      if (!places.has(key)) places.set(key, gl.getUniformLocation(made, key));
      const place = places.get(key)!;
      if (typeof value === "number") gl.uniform1f(place, value);
      else if (!Array.isArray(value)) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value);
        gl.uniform1i(place, unit++);
      } else if (value.length === 2) gl.uniform2fv(place, value);
      else if (value.length === 4) gl.uniform4fv(place, value);
      else gl.uniform3fv(place, value);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
    gl.viewport(0, 0, to?.width ?? canvas.width, to?.height ?? canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /** Adds a soft spot to a sheet, and touches nothing but the square around it. */
  const spot = (to: Sheet, x: number, y: number, size: number, add: number[]) => {
    const [across, down] = [((size * 3) / wide) * to.width, size * 3 * to.height];
    gl.enable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(Math.floor(x * to.width - across), Math.floor(y * to.height - down), Math.ceil(across * 2), Math.ceil(down * 2));
    run("splat", to, { at: [x, y], size: size * size, wide, add });
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
  };
  /** Paints into the spare sheet of a pair, then swaps the two. */
  const swap = (name: Pass, on: [Sheet, Sheet], values: Values) => {
    run(name, on[1], { a: on[0].picture, ...values });
    on.reverse();
  };

  return {
    ready: () => !parallel || gl.isContextLost() || Object.values(programs).every(({ made }) => gl.getProgramParameter(made, parallel.COMPLETION_STATUS_KHR)),
    /** Asks the graphics card to say when it is done with everything so far. */
    ask() {
      answer = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    },
    done: () => !answer || gl.getSyncParameter(answer, gl.SYNC_STATUS) !== gl.UNSIGNALED,
    /** A host in a closed tab has no size. The glass it had is good enough. */
    fits: () => !host.clientWidth || !host.clientHeight || (host.clientWidth === width && host.clientHeight === height),
    /** Makes a glass of the right size, and pours what was in the old one into it. */
    fit(coarse: boolean) {
      [width, height] = [host.clientWidth, host.clientHeight];
      const old = [flow, ink, force].flatMap((one) => one ?? []).concat(spin ?? [], gain ?? []);
      const [water, color] = [flow?.[0], ink?.[0]];
      wide = width / height;
      rounds = coarse ? 7 : 12;
      // The water can be coarse as long as the ink in it is fine.
      const grid = (across: number) => [Math.max(2, Math.round(across * Math.sqrt(wide))), Math.max(2, Math.round(across / Math.sqrt(wide)))] as const;
      const cells = grid(coarse ? 90 : 150);
      flow = pair(...cells, gl.RG16F, gl.RG);
      force = pair(...cells, gl.R16F, gl.RED);
      [spin, gain] = [sheet(...cells, gl.R16F, gl.RED), sheet(...cells, gl.R16F, gl.RED)];
      ink = pair(...grid(Math.min(coarse ? 300 : 620, Math.sqrt(width * height) * Math.min(1.5, window.devicePixelRatio))), gl.RGBA16F, gl.RGBA);
      [canvas.width, canvas.height] = [ink[0].width, ink[0].height];
      if (water) run("carry", flow[0], { a: water.picture, b: water.picture, dt: 0, wide, keep: 1 });
      if (color && water) run("carry", ink[0], { a: color.picture, b: water.picture, dt: 0, wide, keep: 1 });
      for (const one of old) {
        gl.deleteTexture(one.picture);
        gl.deleteFramebuffer(one.frame);
      }
    },
    /** One touch of the brush. \`x\` and \`y\` run from 0 to 1, up is up. The push is in heights per second. */
    touch(x: number, y: number, push: [number, number], size: number, color: number, much: number) {
      spot(flow[0], x, y, size, [...push, 0, 0]);
      if (much) spot(ink[0], x, y, size, [0, 1, 2, 3].map((one) => (one === color ? much : 0)));
    },
    step(dt: number, { curl, weight, fade }: { curl: number; weight: number; fade: number }) {
      const t = [1 / flow[0].width, 1 / flow[0].height];
      run("spin", spin, { t, a: flow[0].picture });
      swap("push", flow, { t, b: spin.picture, c: ink[0].picture, dt, curl, weight });
      run("gain", gain, { t, a: flow[0].picture });
      for (let i = 0; i < rounds; i++) swap("press", force, { t, b: gain.picture });
      swap("even", flow, { t, b: force[0].picture });
      swap("carry", flow, { b: flow[0].picture, dt, wide, keep: Math.exp(-dt * 0.5) });
      swap("carry", ink, { b: flow[0].picture, dt, wide, keep: Math.exp((-dt * 3) / fade) });
    },
    show(inks: number[][], dark: boolean) {
      run("show", null, { t: [1 / flow[0].width, 1 / flow[0].height], a: ink[0].picture, dark: +dark, ...Object.fromEntries([0, 1, 2, 3].map((i) => [`inks[${i}]`, inks[i % inks.length]])) });
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

/** Ink in clear water. Drops fall, sink and curl by themselves, and your pointer is the brush that stirs them. */
export function LooseInk({ ref, colors = DEFAULT_COLORS, drip = 2.4, weight = 1, curl = 1, fade = 14, brush = 0.07, className, children, ...props }: LooseInkProps) {
  const host = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const settings = React.useRef({ colors, drip, weight, curl, fade, brush });
  const wake = React.useRef(() => {});
  React.useEffect(() => {
    settings.current = { colors, drip, weight, curl, fade, brush };
    wake.current();
  });

  React.useEffect(() => {
    const node = host.current!;
    const board = document.createElement("canvas");
    const water = tank(node, board);
    if (!water) return;
    board.ariaHidden = "true";
    board.style.cssText = "position:absolute;inset:0;z-index:-1;width:100%;height:100%;pointer-events:none";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let [frame, last, seen, dark, slow, ready] = [0, 0, true, false, false, false];
    let [clock, next, drops, alive] = [0, 0, 0, 0];
    let gaps: number[] | null = [];
    let falling: { x: number; y: number; lean: number; size: number; color: number; left: number }[] = [];
    let strokes: { x: number; y: number; dx: number; dy: number }[] = [];
    let hand: { x: number; y: number } | null = null;
    let [brushColor, lifted, unit] = [0, 0, 1];
    board.addEventListener("webglcontextlost", () => {
      cancelAnimationFrame(frame);
      ready = false;
      board.remove();
    });

    const show = () => {
      const inks = settings.current.colors.slice(0, 4).map((hex) => {
        const ink = channels(hex);
        // On white, an ink swallows light. On black it gives some, but never so much that white words get lost on it.
        const bright = [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => sum + weight * ink[i] ** 2.2, 0);
        return ink.map((part) => (dark ? part * Math.min(1, 0.2 / bright) ** 0.45 : -Math.log(part + 0.02)));
      });
      if (inks.length) water.show(inks, dark);
    };
    /** How long the water moves on after the last touch. */
    const stir = () => (alive = clock + settings.current.fade * (slow ? 0.25 : 1.4));
    const drop = () => {
      const count = Math.min(4, settings.current.colors.length);
      // Golden steps spread the drops, so no two fall on the same spot.
      falling.push({ x: 0.08 + ((drops * 0.618 + 0.66) % 1) * 0.84, y: 1.02, lean: Math.sin(drops * 2.4) * 0.5, size: 0.024 + ((drops * 0.73) % 1) * 0.024, color: drops % count, left: 0.75 });
      drops++;
      stir();
    };
    const live = (dt: number) => {
      const now = settings.current;
      clock += dt;
      if (now.drip > 0 && ready && !slow && clock >= next) {
        drop();
        next = clock + now.drip;
      }
      for (const one of falling) {
        one.left -= dt;
        one.y -= dt * 0.24 * unit;
        water.touch(one.x + Math.sin(one.left * 11) * 0.006, one.y, [one.lean * dt * 6 * unit, -dt * 11 * unit], one.size * unit, one.color, dt * 9);
      }
      falling = falling.filter((one) => one.left > 0);
      for (const { x, y, dx, dy } of strokes) {
        const speed = Math.min(1, Math.hypot(dx, dy) * 14);
        water.touch(x, y, [dx * 9, dy * 9], now.brush * unit, brushColor % Math.min(4, now.colors.length), 0.1 + speed * 0.35);
      }
      strokes = [];
      water.step(dt, { curl: now.curl * 9, weight: now.weight * 0.55 * unit, fade: now.fade });
    };

    const tick = (now: number) => {
      const gap = Math.max(0, now - last);
      last = now;
      // Watch the first dozen frames as well: most of them under 20 a second, and it only moves while someone stirs.
      if (gaps && !slow) {
        slow = gaps.push(gap) > 6 && gaps.filter((one) => one > 50).length > 6;
        if (slow || gaps.length === 12) gaps = null;
        if (slow) {
          water.fit(true);
          stir();
        }
      }
      const steps = Math.min(slow ? 1 : 3, Math.max(1, Math.round(gap / 20)));
      for (let i = 0; i < steps; i++) live(Math.min(0.022, gap / 1000 / steps));
      show();
      frame = clock < alive || (settings.current.drip > 0 && !slow) ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      if (!ready) return;
      cancelAnimationFrame(frame);
      frame = 0;
      if (!seen || document.hidden) return;
      if (calm.matches) return show();
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const fill = () => {
      water.fit(slow);
      unit = Math.min(1, (node.clientWidth / node.clientHeight) * 0.8);
    };
    // The first drops fall off stage, a few steps at a time, so the page never waits for them. One round without
    // any steps tells how long an answer takes here, the others tell how long the water takes. A slow device
    // gets a coarser glass, and a picture that holds still until someone stirs it.
    const pour = (asked: number, times: number[]) => {
      const later = (done: () => boolean, next: () => void) => {
        frame = requestAnimationFrame(() => (done() ? next() : later(done, next)));
      };
      if (times.length === 4 && Math.min(times[2], times[3]) - times[1] > 28) {
        slow = true;
        fill();
      }
      if (clock < (slow || calm.matches ? 2.2 : 0.8)) {
        for (let i = 0; i < 4 && times.length !== 1; i++) live(0.022);
        water.ask();
        return later(water.done, () => pour(performance.now(), [...times, performance.now() - asked]));
      }
      if (!water.fits()) fill();
      [ready, next, alive] = [true, clock + 0.4, slow ? clock : alive];
      show();
      node.append(board);
      if (!slow && !calm.matches) board.animate({ opacity: [0, 1] }, 400);
      run();
    };
    const start = () => {
      if (!water.ready()) return void (frame = requestAnimationFrame(start));
      fill();
      for (let i = 0; i < 3; i++) {
        drop();
        falling.at(-1)!.y -= i * 0.12 * unit;
      }
      pour(performance.now(), []);
    };
    wake.current = () => (frame ? undefined : run());

    const resize = new ResizeObserver(() => {
      if (water.fits()) return;
      if (ready) {
        fill();
        show();
      } else if (!frame) start();
    });
    const theme = new MutationObserver(() => {
      read();
      if (ready) show();
    });
    /** Light or dark paper? The canvas asks the background it lies on. */
    const read = () => {
      const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      probe.fillStyle = getComputedStyle(node).backgroundColor;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
      dark = r * 0.3 + g * 0.6 + b * 0.1 < 110;
      board.style.mixBlendMode = dark ? "screen" : "multiply";
    };
    read();
    resize.observe(node);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      run();
    });
    watch.observe(node);
    theme.observe(document.documentElement, { attributeFilter: ["class", "data-theme", "style"] });
    document.addEventListener("visibilitychange", run);
    calm.addEventListener("change", run);

    const move = (event: PointerEvent) => {
      if (calm.matches) return;
      const box = node.getBoundingClientRect();
      const [x, y] = [(event.clientX - box.left) / box.width, 1 - (event.clientY - box.top) / box.height];
      if (hand) {
        // Fast hands skip pixels. Fill in the stroke between the two points.
        const [dx, dy] = [(x - hand.x) * (box.width / box.height), y - hand.y];
        const many = Math.min(8, Math.ceil(Math.hypot(dx, dy) / (settings.current.brush * unit * 0.5)));
        for (let i = 1; i <= many; i++) strokes.push({ x: hand.x + ((x - hand.x) * i) / many, y: hand.y + ((y - hand.y) * i) / many, dx: dx / many, dy: dy / many });
        // A new stroke takes the next ink.
        if (event.timeStamp - lifted > 700) brushColor++;
        lifted = event.timeStamp;
        stir();
        if (!frame) run();
      }
      hand = { x, y };
    };
    const leave = () => (hand = null);
    const tap = (event: PointerEvent) => {
      if (calm.matches) return;
      const box = node.getBoundingClientRect();
      falling.push({ x: (event.clientX - box.left) / box.width, y: 1 - (event.clientY - box.top) / box.height, lean: 0, size: settings.current.brush * 0.6, color: ++brushColor % Math.min(4, settings.current.colors.length), left: 0.35 });
      stir();
      if (!frame) run();
    };
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    node.addEventListener("pointercancel", leave);
    node.addEventListener("pointerdown", tap);
    return () => {
      cancelAnimationFrame(frame);
      wake.current = () => {};
      resize.disconnect();
      watch.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", run);
      calm.removeEventListener("change", run);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
      node.removeEventListener("pointercancel", leave);
      node.removeEventListener("pointerdown", tap);
      water.destroy();
      board.remove();
    };
  }, []);

  return (
    <div ref={host} className={cn("relative isolate overflow-hidden bg-background", className)} {...props}>
      {children}
    </div>
  );
}
