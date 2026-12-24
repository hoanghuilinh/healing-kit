"use client";

import * as React from "react";
import dynamic from "next/dynamic";

import { cn } from "@/lib/utils";

import type { CodeOrder, CodeReport } from "./live-demo";
import { shaderPicture } from "./load";
import type { StageOrder, StageReport } from "./preview-stage";
import { isShader, ShaderDemo } from "./shader-demo";
import { useGpu } from "./use-gpu";
import { useUrl } from "./use-url";

type Report = StageReport extends infer One ? (One extends StageReport ? Omit<One, "slug"> : never) : never;

/** Takes orders from the page that holds the frame, and tells it how the shader is doing. */
export function useOrders(stage: React.RefObject<HTMLElement | null>, slug: string, onOrder: (order: StageOrder, report: (what: Report) => void) => void) {
  const take = React.useEffectEvent(onOrder);
  React.useEffect(() => {
    if (!slug) return;
    const report = (what: Report) => window.parent !== window && window.parent.postMessage({ ...what, slug }, location.origin);
    const listen = (event: MessageEvent<StageOrder>) => {
      if (event.origin === location.origin && event.data?.kit) take(event.data, report);
    };
    window.addEventListener("message", listen);
    report({ kit: "ready" });

    // The page keeps its still picture until there is something to see here. On a slow connection that takes a while, and without the engine it stays for good.
    const node = stage.current!;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const look = () => {
      const state = node.querySelector<HTMLElement>("[data-state]")?.dataset.state;
      if (state === "poster") report({ kit: "still" });
      if (state && state !== "waiting") tell();
      // The one that draws real HTML has no state to go by, and can be seen as soon as it is here.
      if (!state && !wait && node.querySelector("form")) wait = setTimeout(tell, 600);
    };
    const watch = new MutationObserver(look);
    const tell = () => {
      watch.disconnect();
      clearTimeout(wait);
      report({ kit: "live" });
    };
    watch.observe(node, { subtree: true, childList: true, attributeFilter: ["data-state"] });
    look();
    return () => {
      window.removeEventListener("message", listen);
      watch.disconnect();
      clearTimeout(wait);
    };
  }, [stage, slug]);
}

const LiveDemo = dynamic(() => import("./live-demo").then((file) => file.LiveDemo));
const SEEN = "[data-state=live], [data-state=held]";

/** Runs one shader alone in a frame. The address says which one. */
export function ShaderPreview() {
  const [params] = useUrl();
  const id = params.get("id") ?? "";
  const stage = React.useRef<HTMLElement>(null);
  const gpu = useGpu();
  const [look, setLook] = React.useState<Record<string, unknown>>({});
  const [picture, setPicture] = React.useState<string>();
  const [original, setOriginal] = React.useState(false);
  const [run, setRun] = React.useState(0);
  // A shader somebody has changed takes over from the one in the kit once it can be seen.
  const [code, setCode] = React.useState<CodeOrder>();
  const [dial, setDial] = React.useState<Record<string, number>>({});
  const [kit, setKit] = React.useState<"waiting" | "seen" | "gone">("waiting");
  const tell = React.useRef<(report: CodeReport) => void>(() => {});
  const ours = React.useRef<HTMLDivElement>(null);
  const theirs = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const look = () => {
      // Two frames later it has been drawn, and nobody sees it come in.
      if (theirs.current?.querySelector(SEEN)) requestAnimationFrame(() => requestAnimationFrame(() => setKit("gone")));
      else if (ours.current?.querySelector(SEEN)) setKit((was) => (was === "waiting" ? "seen" : was));
    };
    const watch = new MutationObserver(look);
    watch.observe(stage.current!, { subtree: true, childList: true, attributeFilter: ["data-state"] });
    return () => watch.disconnect();
  }, []);

  useOrders(stage, id, (order, report) => {
    if (order.kit === "props") setLook(order.props);
    if (order.kit === "picture") setPicture(order.src);
    if (order.kit === "original") setOriginal(order.show);
    if (order.kit === "replay") setRun((n) => n + 1);
    if (order.kit === "dial") setDial(order.props);
    if (order.kit === "code") {
      tell.current = report;
      setCode(order);
    }
  });
  const both = { id, picture, original, className: "h-svh" };

  return (
    <main ref={stage} className="stage relative">
      <h1 className="sr-only">Preview</h1>
      {isShader(id) && gpu && kit !== "gone" && (kit === "seen" || !code) && <div ref={ours}><ShaderDemo key={run} look={look} {...both} /></div>}
      {isShader(id) && gpu && code && (
        <div ref={theirs} className={cn(kit === "seen" && "absolute inset-0 opacity-0 **:transition-none!")}>
          <LiveDemo run={run} look={{ ...look, ...dial }} order={code} onReport={(report) => tell.current(report)} {...both} />
        </div>
      )}
      {isShader(id) && gpu === false && <img data-state="poster" {...shaderPicture(id)} sizes="100vw" alt="" className="h-svh w-full object-cover" />}
    </main>
  );
}
