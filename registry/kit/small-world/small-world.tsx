"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface WorldPlace {
  id: string;
  name: string;
  /** Latitude and longitude, in degrees. */
  at: [number, number];
  /** Time zone, such as "Asia/Ho_Chi_Minh". Puts the local time on the label. */
  zone?: string;
}

export interface SmallWorldProps extends Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  places?: WorldPlace[];
  /** Pairs of place ids with a line between them. */
  routes?: [string, string][];
  /** Id of the place to turn to. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
  /** Degrees it turns each second while nobody touches it. */
  spin?: number;
  /** Degrees between two dots. */
  gap?: number;
  /** Size of a dot, as a share of the gap. */
  dot?: number;
  /** How dark the half is where it is night right now. */
  night?: number;
  /** Color of places and routes. Any CSS color. */
  accent?: string;
  /** The moment to show. Leave it out for right now. */
  when?: Date;
  "aria-label"?: string;
}

const RAD = Math.PI / 180;
/** Radius of the ball, as a share of the box. The rest is room for the routes. */
const SHARE = 0.43;
/** Side of the small picture of light and shadow that is stretched over the ball. */
const SHADE = 64;

/** Re-renders every minute. 0 on the server, so nothing there depends on the clock. */
export function useMinute() {
  return React.useSyncExternalStore(
    (changed) => {
      const timer = setInterval(changed, 1000);
      return () => clearInterval(timer);
    },
    () => Math.floor(Date.now() / 60000) * 60000,
    () => 0,
  );
}

/** A point on a ball of radius 1. Longitude 0 looks at you. */
const toBall = ([lat, lng]: [number, number]) => [Math.cos(lat * RAD) * Math.sin(lng * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lng * RAD)];

/** Where on earth the sun is straight overhead. */
function sunAt(time: number) {
  const day = time / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * day) * RAD;
  const along = (280.459 + 0.98564736 * day + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const lean = 23.439 * RAD;
  const lng = Math.atan2(Math.cos(lean) * Math.sin(along), Math.cos(along)) / RAD - (18.697374558 + 24.06570982441908 * day) * 15;
  return toBall([Math.asin(Math.sin(lean) * Math.sin(along)) / RAD, lng]);
}

/** True when the sun is down at a place. */
export function isDark(at: [number, number], time: number) {
  const [a, b] = [toBall(at), sunAt(time)];
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0;
}

/** Rows of dots that fall on land, as x, y, z. */
function landDots(gap: number) {
  const digits = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const land = new Uint8Array(360 * 180);
  let [at, dry, run, shift] = [0, 0, 0, 0];
  for (const letter of LAND) {
    const digit = digits.indexOf(letter);
    run += (digit & 31) << shift;
    shift += 5;
    if (digit & 32) continue;
    if (dry) land.fill(1, at, at + run);
    at += run;
    dry ^= 1;
    run = shift = 0;
  }
  const dots: number[] = [];
  const rows = Math.round(180 / gap);
  for (let row = 0; row < rows; row++) {
    const lat = 90 - ((row + 0.5) * 180) / rows;
    const many = Math.max(1, Math.round((360 / gap) * Math.cos(lat * RAD)));
    for (let i = 0; i < many; i++) {
      const lng = ((i + (row % 2) / 2) * 360) / many - 180;
      if (land[Math.floor(90 - lat) * 360 + Math.floor(lng + 180)]) dots.push(...toBall([lat, lng]));
    }
  }
  return new Float32Array(dots);
}

/** A globe to turn with your hand. The dark side is where it is night at this moment, and places know what time it is there. */
export function SmallWorld({
  ref,
  places = [],
  routes = [],
  value,
  defaultValue = null,
  onValueChange,
  spin = 5,
  gap = 2.2,
  dot = 0.6,
  night = 0.7,
  accent = "#e8562a",
  when,
  className,
  style,
  "aria-label": label = "Globe",
  ...props
}: SmallWorldProps) {
  const host = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const [own, setOwn] = React.useState(defaultValue);
  const minute = useMinute();
  const time = when?.getTime() ?? minute;
  const picked = value === undefined ? own : value;
  const pick = (id: string | null) => {
    setOwn(id);
    onValueChange?.(id);
  };

  // What the drawing loop reads. It outlives renders, so the globe keeps its place when a prop changes.
  const view = React.useRef({ yaw: 0, pitch: 0, set: false, goal: null as [number, number] | null });
  const wake = React.useRef(() => {});
  const spots = JSON.stringify(places.map((place) => [place.id, ...place.at]));
  const lines = JSON.stringify(routes);

  React.useEffect(() => {
    const node = host.current!;
    const board = canvas.current!;
    const pen = board.getContext("2d")!;
    const shade = document.createElement("canvas");
    shade.width = shade.height = SHADE;
    const shadePen = shade.getContext("2d", { willReadFrequently: true })!;
    const pixels = shadePen.createImageData(SHADE, SHADE);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const eye = view.current;
    const spot = new Map((JSON.parse(spots) as [string, number, number][]).map(([id, lat, lng]) => [id, toBall([lat, lng])]));
    const marks = Array.from(node.querySelectorAll<HTMLElement>("[data-place]"));
    const dots = landDots(gap);
    const shadow = new Float32Array(dots.length / 3);
    const sun = sunAt(time || Date.now());
    const lit = (x: number, y: number, z: number) => Math.min(1, Math.max(0, (x * sun[0] + y * sun[1] + z * sun[2] + 0.1) / 0.28));
    for (let i = 0; i < shadow.length; i++) shadow[i] = night * (1 - lit(dots[i * 3], dots[i * 3 + 1], dots[i * 3 + 2]));

    let [size, sharp, frame, last, clock] = [0, 1, 0, 0, 0];
    let [ink, pale] = [[0, 0, 0], false];
    let [seen, held, rate, breeze] = [true, false, 0, 1];
    let hand: { x: number; y: number; time: number; id: number } | null = null;
    let [vx, vy] = [0, 0];
    if (!eye.set) {
      const start = spot.size ? (JSON.parse(spots) as [string, number, number][])[0] : null;
      Object.assign(eye, { yaw: start ? start[2] + 24 : 20, pitch: 18, set: true });
    }

    const paint = () => {
      const radius = size * SHARE;
      const middle = size / 2;
      const [cy, sy, cp, sp] = [Math.cos(eye.yaw * RAD), Math.sin(eye.yaw * RAD), Math.cos(eye.pitch * RAD), Math.sin(eye.pitch * RAD)];
      const see = ([x, y, z]: number[]) => {
        const back = x * sy + z * cy;
        return [x * cy - z * sy, y * cp - back * sp, y * sp + back * cp];
      };
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
      pen.clearRect(0, 0, size, size);

      // The ball: a small picture of light and shadow, stretched over it.
      const from = see(sun);
      const [day, dark] = pale ? [0.16, 0.16 - night * 0.13] : [0.04, Math.min(0.94, 0.04 + night * 1.25)];
      const half = SHADE / 2;
      for (let row = 0, i = 3; row < SHADE; row++) {
        const y = (half - 0.5 - row) / (half - 1);
        for (let column = 0; column < SHADE; column++, i += 4) {
          const x = (column + 0.5 - half) / (half - 1);
          // Slightly flatter than a real ball, whose edge is too steep for so few pixels.
          const flat = Math.sqrt(x * x + y * y) * 0.95;
          const z = flat < 1 ? Math.sqrt(1 - flat * flat) : 0;
          const near = flat > 1 ? flat : 1;
          const sunny = Math.min(1, Math.max(0, (((x * from[0] + y * from[1]) * 0.95) / near + z * from[2] + 0.16) / 0.4));
          pixels.data[i] = 255 * (dark + (day - dark) * sunny * sunny * (3 - 2 * sunny));
        }
      }
      shadePen.putImageData(pixels, 0, 0);
      pen.save();
      pen.beginPath();
      pen.arc(middle, middle, radius, 0, 7);
      pen.clip();
      const wide = (radius * half) / (half - 1);
      pen.imageSmoothingQuality = "high";
      pen.drawImage(shade, middle - wide, middle - wide, wide * 2, wide * 2);
      // A little stronger toward the rim, so the bright side is still a ball.
      const rim = pen.createRadialGradient(middle, middle, radius * 0.7, middle, middle, radius);
      rim.addColorStop(0, `rgb(${ink.join(" ")} / 0)`);
      rim.addColorStop(0.7, `rgb(${ink.join(" ")} / 0.03)`);
      rim.addColorStop(1, `rgb(${ink.join(" ")} / 0.13)`);
      pen.fillStyle = rim;
      pen.fill();
      pen.restore();

      // Dots share a few strengths, so the land takes a handful of fills. In deep shadow they turn white.
      const levels = Array.from({ length: 12 }, () => new Path2D());
      const grain = radius * gap * RAD * 0.5 * dot;
      for (let i = 0; i < shadow.length; i++) {
        const [x, y, z] = [dots[i * 3], dots[i * 3 + 1], dots[i * 3 + 2]];
        const back = x * sy + z * cy;
        const depth = y * sp + back * cp;
        if (depth < 0.02) continue;
        const px = middle + (x * cy - z * sy) * radius;
        const py = middle - (y * cp - back * sp) * radius;
        const white = !pale && shadow[i] > 0.4;
        const strength = (white ? 0.55 : 1 - shadow[i] * (pale ? 1 : 0.4)) * (0.35 + 0.65 * Math.min(1, depth * 2));
        const path = levels[Math.min(5, Math.floor(strength * 6)) + (white ? 6 : 0)];
        const r = grain * (0.55 + 0.45 * Math.sqrt(depth));
        path.moveTo(px + r, py);
        path.arc(px, py, r, 0, 7);
      }
      levels.forEach((path, i) => {
        pen.fillStyle = i < 6 ? `rgb(${ink.join(" ")})` : "#fff";
        pen.globalAlpha = 0.16 + (i % 6) * 0.155;
        pen.fill(path);
      });

      // Routes leave the ground in the middle of the way.
      pen.strokeStyle = pen.fillStyle = accent;
      pen.lineCap = "round";
      for (const [a, b] of JSON.parse(lines) as [string, string][]) {
        const [from, to] = [spot.get(a), spot.get(b)];
        if (!from || !to) continue;
        const angle = Math.acos(Math.min(1, Math.max(-1, from[0] * to[0] + from[1] * to[1] + from[2] * to[2]))) || 0.001;
        const along = (t: number) => {
          const [p, q] = [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)];
          const high = 1 + Math.sin(t * Math.PI) * Math.min(0.15, angle * 0.14);
          const [x, y, z] = see([(from[0] * p + to[0] * q) * high, (from[1] * p + to[1] * q) * high, (from[2] * p + to[2] * q) * high]);
          return { x: middle + x * radius, y: middle - y * radius, shown: z > 0 || Math.hypot(x, y) > 1 };
        };
        const draw = (start: number, end: number, width: number, strength: number) => {
          pen.beginPath();
          for (let i = 0, on = false; i <= 40; i++) {
            const point = along(start + ((end - start) * i) / 40);
            if (point.shown) pen[on ? "lineTo" : "moveTo"](point.x, point.y);
            on = point.shown;
          }
          pen.globalAlpha = strength;
          pen.lineWidth = width;
          pen.stroke();
        };
        draw(0, 1, 1.5, 0.4);
        if (!calm.matches) {
          const head = ((clock * 0.35) / angle + a.length * 0.37) % 1.6;
          draw(Math.min(1, Math.max(0, head - 0.22)), Math.min(1, head), 2.5, 1);
        }
      }
      pen.globalAlpha = 1;

      for (const mark of marks) {
        const [x, y, z] = see(spot.get(mark.dataset.place!) ?? [0, 0, -1]);
        mark.style.transform = `translate(${(middle + x * radius).toFixed(1)}px, ${(middle - y * radius).toFixed(1)}px)`;
        mark.toggleAttribute("data-far", z < 0.08);
        mark.toggleAttribute("data-flip", x > 0.25);
      }
    };
    const step = (now: number) => {
      // Drifting along on its own is slow enough for every other frame.
      if (!held && !eye.goal && now - last < 24 && Math.abs(vx) + Math.abs(vy) < 20) return void (frame = requestAnimationFrame(step));
      const by = Math.min(1, Math.max(0, now - last) / 1000);
      last = now;
      clock += by;
      const goal = eye.goal;
      if (goal && !held) {
        // Starts gently, then closes in.
        rate = Math.min(5, rate + by * 9);
        const share = 1 - Math.exp(-by * rate);
        const turn = ((((goal[1] - eye.yaw) % 360) + 540) % 360) - 180;
        eye.yaw += turn * share;
        eye.pitch += (goal[0] - eye.pitch) * share;
        if (Math.abs(turn) + Math.abs(goal[0] - eye.pitch) < 0.05) eye.goal = null;
      } else if (!held) {
        const drag = Math.exp(-by * 2.6);
        eye.yaw += vx * by;
        eye.pitch = Math.min(70, Math.max(-70, eye.pitch + vy * by));
        [vx, vy] = [vx * drag, vy * drag];
        breeze = Math.min(1, breeze + by * 0.6);
        if (!node.hasAttribute("data-picked")) eye.yaw -= spin * breeze * breeze * by;
      }
      paint();
      const alive = held || eye.goal || Math.abs(vx) + Math.abs(vy) > 0.4 || (spin && !node.hasAttribute("data-picked")) || lines !== "[]";
      frame = alive ? requestAnimationFrame(step) : 0;
    };
    const run = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!seen || document.hidden || !size) return;
      if (calm.matches) {
        if (eye.goal) [eye.pitch, eye.yaw] = eye.goal;
        eye.goal = null;
        return paint();
      }
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    wake.current = () => {
      rate = vx = vy = 0;
      run();
    };

    const down = (event: PointerEvent) => {
      if (event.button || (event.target as Element).closest("[data-place]")) return;
      hand = { x: event.clientX, y: event.clientY, time: event.timeStamp, id: event.pointerId };
      node.setPointerCapture(event.pointerId);
      held = true;
      node.toggleAttribute("data-held", true);
      eye.goal = null;
      [vx, vy, breeze] = [0, 0, 0];
      run();
    };
    const move = (event: PointerEvent) => {
      if (!hand || event.pointerId !== hand.id) return;
      // One radian of travel for one radius of the hand, so the ground stays under the finger.
      const per = 1 / (size * SHARE) / RAD;
      const [dx, dy] = [-(event.clientX - hand.x) * per, (event.clientY - hand.y) * per];
      const took = Math.max(1, event.timeStamp - hand.time) / 1000;
      eye.yaw += dx;
      eye.pitch = Math.min(70, Math.max(-70, eye.pitch + dy));
      [vx, vy] = [vx * 0.4 + (dx / took) * 0.6, vy * 0.4 + (dy / took) * 0.6];
      hand = { ...hand, x: event.clientX, y: event.clientY, time: event.timeStamp };
      if (calm.matches) paint();
    };
    const up = (event: PointerEvent) => {
      if (!hand || event.pointerId !== hand.id) return;
      if (event.timeStamp - hand.time > 80 || calm.matches) vx = vy = 0;
      [vx, vy] = [Math.min(300, Math.max(-300, vx)), Math.min(200, Math.max(-200, vy))];
      hand = null;
      held = false;
      node.removeAttribute("data-held");
      if (!frame) run();
    };
    const theme = () => {
      // Painted once and read back, because a theme may write its color in any notation.
      shadePen.clearRect(0, 0, 1, 1);
      shadePen.fillStyle = getComputedStyle(node).color;
      shadePen.fillRect(0, 0, 1, 1);
      ink = Array.from(shadePen.getImageData(0, 0, 1, 1).data.slice(0, 3));
      pale = ink[0] * 0.3 + ink[1] * 0.6 + ink[2] * 0.1 > 128;
      for (let i = 0; i < pixels.data.length; i += 4) pixels.data.set(ink, i);
    };

    theme();
    const resize = new ResizeObserver(() => {
      size = node.clientWidth;
      sharp = Math.min(2, window.devicePixelRatio);
      board.width = board.height = size * sharp;
      if (size) paint();
      run();
    });
    resize.observe(node);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      run();
    });
    watch.observe(node);
    const look = new MutationObserver(() => {
      theme();
      if (size) paint();
    });
    look.observe(document.documentElement, { attributeFilter: ["class", "data-theme", "style"] });
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up };
    for (const [name, act] of Object.entries(events)) node.addEventListener(name, act as EventListener);
    calm.addEventListener("change", run);
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      look.disconnect();
      for (const [name, act] of Object.entries(events)) node.removeEventListener(name, act as EventListener);
      calm.removeEventListener("change", run);
      document.removeEventListener("visibilitychange", run);
    };
  }, [spots, lines, spin, gap, dot, night, accent, time]);

  const chosen = places.find((place) => place.id === picked);
  const [lat, lng] = chosen?.at ?? [];
  React.useEffect(() => {
    if (lat === undefined || lng === undefined) return wake.current();
    view.current.goal = [Math.min(60, Math.max(-60, lat * 0.85)), lng];
    wake.current();
  }, [lat, lng]);

  return (
    <div
      ref={host}
      role="group"
      aria-label={label}
      data-picked={picked ? "" : undefined}
      className={cn("relative aspect-square w-full cursor-grab touch-pan-y select-none data-held:cursor-grabbing", className)}
      style={{ "--accent-ink": accent, ...style } as React.CSSProperties}
      {...props}
    >
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      {places.map((place) => {
        const dark = time > 0 && isDark(place.at, time);
        return (
          <button
            key={place.id}
            type="button"
            data-place={place.id}
            aria-pressed={picked === place.id}
            onClick={() => pick(picked === place.id ? null : place.id)}
            onFocus={(event) => {
              if (!event.currentTarget.matches(":focus-visible")) return;
              view.current.goal = [Math.min(60, Math.max(-60, place.at[0] * 0.85)), place.at[1]];
              wake.current();
            }}
            className="group absolute top-0 left-0 z-1 -mt-5.5 -ml-5.5 grid size-11 cursor-pointer place-items-center rounded-full outline-none hover:z-2 focus-visible:z-2 aria-pressed:z-2 data-far:pointer-events-none"
          >
            <span
              className={cn(
                "size-2.5 rounded-full bg-(--accent-ink) ring-2 ring-background transition-[scale,opacity,box-shadow] duration-300 group-hover:scale-130 group-focus-visible:scale-130 group-focus-visible:ring-4 group-focus-visible:ring-ring group-aria-pressed:scale-140 group-data-far:scale-0 group-data-far:opacity-0 motion-reduce:transition-none",
                dark && "shadow-[0_0_12px_5px_color-mix(in_oklab,var(--accent-ink)_55%,transparent)]",
              )}
            />
            <span className="pointer-events-none absolute left-8 flex origin-left scale-92 items-baseline gap-2 rounded-full bg-foreground px-3 py-1.5 text-sm whitespace-nowrap text-background opacity-0 shadow-lg ring-1 ring-background/25 transition-[opacity,scale] duration-200 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 group-aria-pressed:scale-100 group-aria-pressed:opacity-100 group-data-far:opacity-0! group-data-flip:right-8 group-data-flip:left-auto group-data-flip:origin-right motion-reduce:transition-none">
              <span className="font-medium">{place.name}</span>{" "}
              {place.zone && time > 0 && <span className="opacity-75">{new Intl.DateTimeFormat("en-GB", { timeZone: place.zone, hour: "2-digit", minute: "2-digit" }).format(time)}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Land on a grid of one degree, written as lengths of sea and land in turn. Outline from Natural Earth, public domain. */
const LAND =
  "_nCIzJUQXkJaErBBFlCBuGJBRCzBgCDDBBBDCeFnFWIvBeEBKjCH7EFDCCSDzBhBKuCFqEBDCXKHzBiBEDDuCDlEGBCDBFBCDCFBMJwBCBzCEfMkEKFHCFBGVnBtCGaZXI8CCHDWECCYlBsCDcYBB7DJICEDCFCDCDBDVjBrCDNBKmBFENC8CQBDDFBDDPUhBqCENECBBDBwBLGkBlLUJCBVBKPFFDVOdBCtBHlBGB2ClBYEBBNDQDHGDFJOCBbqBPQBKFCGB3CBHCHEjGVPBCDBHCECCBqD_FaDBDYCzD4FVBFEbCrDEE5FJDKFyEBHBBCBpCCEENNLTIZKDLCuESpCECCBJHOKVCaMC9EQoCJCECGEQIwBMD8EBBPoCQGXHvBMEoEDCCKVRC0BQJXDwBNEmEGGBCbJCBKtBRJEBlCOFDB_DFDnBEQtBPKBE6BCJDCGF4DRDoBCBCRrBQP4BEOFFBB0DRGlBCXvBLQ3BDLDCDF1DSHjBBcwBHS1BBBDKEBBH0DTGhBBiBwBDVxBDCDKBBBE5DTFiCBCwBDXuBEDDHmEBBNEoCvBCXuBECGCrENDpCoCzBGCqEBCMCqClCCBzBCEsEBC5C8BDCEE2BsECC7C9BFFyBwECB8C8BJBBByBuEDB9C8BDB6BmBCMD1CEB9C_B8BfDDBLE1CjD4BCC_BNDOFBDJE1CGB9C2B9BEDJDECNLID0CGE6C2B-BMGBBDEKNHEvCJE8C1B-BMKDDKDEFIFsCKB_CyBhCKHCFCCFCCBVDkCBHLC-CyBhCJICGBDDDXEiCCCCDMC_CwBiCJQBEDDWFgCHDLD_CvBjCIOCGCEXEhCBCEDKChDuBmCBGKSCBDB1CFDHFiDtBmCBEMZ0CGEDIiDsBmCRa0CGBEGpDnBnCTY2CJEtDlBnCYFDM2CJCvDCBhBnCaEHEBC4CIBxDBCgBnCjE8DBBSDDGCnC6BCoC8DBBQNClC9BCnC7DDBOODjCvBBODlC-DCBNPCiCwBCOH_BgEBCMQBhCyBCPH9BgECCKzCyBCPCDKzBDBgEBCJyC0BCVJxBDCkEIOBBD-B1BDVJuBFBlEJICIC8B2BCULRFQBDuEJHDJE5B2BDTOOGOhDByBJFEOD2B1BERPMJMDCxEKBFKBEE1B2BDQQLKMDBLBpENoC3BDNSKLNNCrELnC4BEKUJMCBLMCxEJjC5BDJWGSLLCyEJiC6BCGZGSLLC0EHiC7BBEcFSLOB1EDjC9BfFTBCHPB1ECLBBC1B7BHBYFTBDGNBCB0EDHKCBwBiCZESBFELBDB4ECCBDEBKvBhCZDBBRCFBRB5EDBTvB_BbBCBRCXD5EBCTuB_BeCRBWBBD7EUvB8BfCSCOCGC9EYrBKFsBuBBEDNDkFZsBBNBCnBwBCDCLElFa9BlByBCCCKFkFb9BkB0BDBCHHjFd7BkB2BDBBFJJB4Ee8BhB4BEGJDD7EhB5BhB6BEFJJBCBBByEkB2BhB6BFFHCDKCDBtEmB1Bf8BGDHCDKCCFqEqByBd-BEICDBBCDBDBCLnErByBc_BDQBMKHB-DuBvBbhCCNBSIEC_DuBvBbjCDZBEJkEtBwBbjCHYJmEsBwBaqCBBEBCDCNDDClErBxBbvCBEBWDkEqBxBbyHpBzBa6CBBBJBsEnBzBcIBxCGFBtElBzBdHCwCGFDsElBzBdHCsCCCGGDsEkBzBdFEqCMFEtEjBzBcEGqCODFuEhBzBaGFpCYvEf0BZHFpCYwEe1BWJFoCbuEe1BWJFlCftEd3BVIFjCiBQB8Dc4BWHFiCkBrEa7BWIEiClBqEY9BVJDiCnBpEX_BSMBkCnBoEWgCSxCnBoEX_BSxCnBoEWhCQyCoBnEVjCO0CmBnEVkCO0CmBnEUmCM1CmBnEUmCL3CKISoETnCJ4CJLCBOoEOBDpCC-CEQBBOoEQiGOWBxDQlGKYBvDRlGKZBuDQoGCBCcDtDLsHDtDMtHCtDJyGDYCBBuDKxGDXDxDIzGBWExDJpHDzDHqHEyDIrHC0DI-KK_KHhLGjLFJC4KFkLCBCkLBBEmLBp6CBiLDkLCkLExDGnBBBBBICFKCDI5EEvDPW-B0ECBBoDdIpCDBlECCG_CCEeH0C9DBDJ7BBJEBHCDFoBD5CBB6DHBGyBKBkCDkD6CDYDCGxBvCBmD_BCWSDVtB3F9BBDBCBBCCFCBKoBrB3F2BtCrBBB2FyBtCoBhGnBHCrCnBnGoBtCKBSGIoGBCdEJrCEDSILgGyBrCMDGHOhGtB6CXsGsB8CG-GdFBrKVL4iC";
