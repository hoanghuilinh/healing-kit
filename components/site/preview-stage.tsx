"use client";

import * as React from "react";

import { demos } from "@/lib/generated/demos";

export type StageOrder =
  | { kit: "props"; props: Record<string, unknown> }
  | { kit: "theme"; dark: boolean }
  | { kit: "replay" }
  /** For shaders: another picture to work on, and the picture without the shader. */
  | { kit: "picture"; src: string }
  | { kit: "original"; show: boolean }
  /** For the starters: their shader as somebody has changed it, and where the number is that somebody holds. */
  | { kit: "code"; turn: number; ir: unknown }
  | { kit: "dial"; props: Record<string, number> }
  /** For the mixer: every layer that shows, the lowest one first, the color of the frame, and how the light of it all is shown. */
  | ({ kit: "mix" } & MixScene)
  /** Where the pointer is over the frame, from 0 to 1 each way, while the page keeps the real one to itself. */
  | { kit: "point"; x: number; y: number; press?: boolean }
  /** Asks for what is on screen now as a file. With a width it is a tiny one. */
  | { kit: "shot"; run: number; width?: number };
/** One layer of a mix, with everything its shader needs to know. */
export interface MixLayer {
  id: string;
  props: Record<string, unknown>;
  /** The layers inside it, the lowest one first. */
  kids: MixLayer[];
}
export interface MixScene {
  layers: MixLayer[];
  bg: string;
  tone?: string;
  p3?: boolean;
}
/** `live` and `still` come from shaders, which take a moment to start or cannot run here. */
export type StageReport =
  | { kit: "ready" | "open" | "live" | "still"; slug: string }
  | { kit: "shot"; slug: string; file: Blob | null; small: boolean }
  /** The changed shader runs, or it does not, and this is what the compiler said. */
  | { kit: "code"; slug: string; turn: number; said?: string[] };

const FOCUSABLE = "a[href],button,input,select,textarea,[tabindex]";

// A demo that opens by itself moves focus into itself. Inside a frame that would take the keyboard away
// from the page around it, so nothing here may take focus until someone comes in on purpose.
if (typeof window !== "undefined" && window.parent !== window) {
  const real = HTMLElement.prototype.focus;
  const signs = ["pointerdown", "keydown", "focus"] as const;
  const welcome = () => {
    HTMLElement.prototype.focus = real;
    signs.forEach((sign) => window.removeEventListener(sign, welcome, true));
  };
  HTMLElement.prototype.focus = () => {};
  signs.forEach((sign) => window.addEventListener(sign, welcome, true));
}

/** Runs one demo alone in a frame, and takes orders from the page that holds the frame. */
export function PreviewStage({ slug, page }: { slug: string; page: boolean }) {
  // A sample page brings its own main and h1.
  const Stage = page ? "div" : "main";
  const Demo = demos[slug as keyof typeof demos] as React.ComponentType<Record<string, unknown>>;
  const [props, setProps] = React.useState<Record<string, unknown>>({});
  const [run, setRun] = React.useState(0);
  const stage = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    const report = (kit: StageReport["kit"]) => window.parent !== window && window.parent.postMessage({ kit, slug }, location.origin);
    const listen = (event: MessageEvent<StageOrder>) => {
      if (event.origin !== location.origin) return;
      if (event.data?.kit === "props") setProps(event.data.props);
      if (event.data?.kit === "theme") document.documentElement.classList.toggle("dark", event.data.dark);
      if (event.data?.kit === "replay") setRun((n) => n + 1);
    };
    window.addEventListener("message", listen);
    report("ready");
    if (!new URLSearchParams(location.search).has("tile")) return () => window.removeEventListener("message", listen);

    // As a tile on the wall: a click opens the component page, the keyboard passes it by, long demos pan on their own.
    const node = stage.current!;
    node.dataset.tile = "";
    const open = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      report("open");
    };
    const skip = () => document.querySelectorAll<HTMLElement>(FOCUSABLE).forEach((el) => el.tabIndex !== -1 && (el.tabIndex = -1));
    const watch = new MutationObserver(skip);
    watch.observe(document.body, { childList: true, subtree: true, attributeFilter: ["tabindex"] });
    skip();
    window.addEventListener("click", open, true);
    let frame = 0;
    let last = 0;
    let at = 0;
    const pan = (now: number) => {
      const room = document.documentElement.scrollHeight - innerHeight;
      if (last && room > 40) {
        at = Math.min(room, at + Math.min(now - last, 50) * 0.16);
        window.scrollTo({ top: at, behavior: "instant" });
      }
      last = now;
      frame = requestAnimationFrame(pan);
    };
    const wait = setTimeout(() => {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) frame = requestAnimationFrame(pan);
    }, 900);
    return () => {
      window.removeEventListener("message", listen);
      window.removeEventListener("click", open, true);
      watch.disconnect();
      clearTimeout(wait);
      cancelAnimationFrame(frame);
    };
  }, [slug]);

  return (
    <Stage ref={stage as React.Ref<never>} className="stage">
      {!page && <h1 className="sr-only">Preview</h1>}
      <Demo key={run} {...props} />
    </Stage>
  );
}
