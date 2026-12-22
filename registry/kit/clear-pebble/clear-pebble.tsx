"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface ClearPebbleProps extends React.ComponentProps<"div"> {
  /** How far the rim pulls what is behind it, in pixels. */
  bend?: number;
  /** Width of the rounded rim, in pixels. */
  rim?: number;
  /** Blur behind the glass, in pixels. */
  frost?: number;
  /** Splits the light into colors at the rim, from 0 to 1. */
  prism?: number;
  /** How much color sits in the glass, from 0 to 1. More makes text easier to read. */
  tint?: number;
}

/** Red and green say how far to look sideways and up for every pixel. Flat in the middle, steep at the rim. */
function lens(width: number, height: number, radius: number, rim: number) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const pen = canvas.getContext("2d")!;
  const image = pen.createImageData(width, height);
  const r = Math.min(radius, width / 2, height / 2);
  const [halfX, halfY] = [width / 2 - r, height / 2 - r];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [px, py] = [x + 0.5 - width / 2, y + 0.5 - height / 2];
      const [qx, qy] = [Math.abs(px) - halfX, Math.abs(py) - halfY];
      const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inside = r - out - Math.min(Math.max(qx, qy), 0);
      const slope = Math.max(0, 1 - inside / rim);
      const pull = 1 - Math.sqrt(1 - Math.min(1, slope) ** 2);
      // Straight in from the nearest edge, or toward the center of a corner.
      const [nx, ny] = out ? [(Math.max(qx, 0) / out) * Math.sign(px), (Math.max(qy, 0) / out) * Math.sign(py)] : qx > qy ? [Math.sign(px), 0] : [0, Math.sign(py)];
      image.data.set([128 - nx * pull * 127, 128 - ny * pull * 127, 128, 255], (y * width + x) * 4);
    }
  }
  pen.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** Only Chromium bends a backdrop. Everyone else gets clear frosted glass with the same light on it. */
const bends = () => /Chrom(e|ium)\//.test(navigator.userAgent) && CSS.supports("backdrop-filter", "url(#a)");

/** A piece of clear glass for anything that floats over a picture. What is behind it bends at the rim. */
export function ClearPebble({ ref, bend = 34, rim = 20, frost = 2, prism = 0.35, tint = 0.35, className, style, children, ...props }: ClearPebbleProps) {
  const host = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => host.current!);
  const id = `pebble${React.useId().replace(/\W/g, "")}`;
  const [glass, setGlass] = React.useState<{ map: string; width: number; height: number } | null>(null);

  React.useEffect(() => {
    const node = host.current!;
    if (!bends()) return;
    const measure = () => {
      const [width, height] = [Math.round(node.offsetWidth), Math.round(node.offsetHeight)];
      if (!width || !height) return;
      setGlass({ map: lens(width, height, parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0, rim), width, height });
    };
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    return () => resize.disconnect();
  }, [rim]);

  // The last step evens out what is behind, so words stay readable over black and over snow.
  const soft = `blur(${frost * 3}px) saturate(1.5) var(--even)`;
  const behind = glass && bend > 0 ? `${frost ? `blur(${frost}px) ` : ""}url(#${id}) saturate(1.5) var(--even)` : soft;
  const size = glass && { x: 0, y: 0, width: glass.width, height: glass.height };
  return (
    <div ref={host} className={cn("relative rounded-full [--even:contrast(0.7)_brightness(1.3)] dark:[--even:brightness(0.5)]", className)} style={{ "--tint": `${tint * 100}%`, ...style } as React.CSSProperties} {...props}>
      {glass && size && (
        <svg aria-hidden className="pointer-events-none absolute size-0">
          <filter id={id} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB" {...size}>
            <feImage href={glass.map} preserveAspectRatio="none" result="map" {...size} />
            {["1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0", "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0", "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0"].map((only, i) => (
              <React.Fragment key={only}>
                <feDisplacementMap in="SourceGraphic" in2="map" scale={bend * 2 * (1 + (i - 1) * prism * 0.35)} xChannelSelector="R" yChannelSelector="G" />
                <feColorMatrix values={only} result={`c${i}`} />
              </React.Fragment>
            ))}
            <feBlend in="c0" in2="c1" mode="screen" result="rg" />
            <feBlend in="rg" in2="c2" mode="screen" />
          </filter>
        </svg>
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[color-mix(in_oklab,white_var(--tint),transparent)] shadow-[0_10px_30px_-8px_rgb(0_0_0/0.35)] dark:bg-[color-mix(in_oklab,black_var(--tint),transparent)] [@media(prefers-reduced-transparency:reduce)]:bg-background!"
        style={{ backdropFilter: behind, WebkitBackdropFilter: soft }}
      />
      {/* Light on the edge: bright where it comes in, a thinner answer on the far side. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] p-px [background:linear-gradient(140deg,rgb(255_255_255/0.95),rgb(255_255_255/0.12)_32%,rgb(255_255_255/0.06)_62%,rgb(255_255_255/0.7))] [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)] dark:opacity-60"
      />
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_2px_2px_6px_-2px_rgb(255_255_255/0.75),inset_-3px_-3px_8px_-3px_rgb(255_255_255/0.4)] dark:opacity-40" />
      <div className="relative">{children}</div>
    </div>
  );
}
