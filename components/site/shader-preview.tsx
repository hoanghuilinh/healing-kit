"use client";

import * as React from "react";

import type { StageOrder, StageReport } from "./preview-stage";
import { isShader, ShaderDemo } from "./shader-demo";
import { useUrl } from "./use-url";

/** Runs one shader alone in a frame, and takes orders from the page that holds the frame. The address says which one. */
export function ShaderPreview() {
  const [params] = useUrl();
  const id = params.get("id") ?? "";
  const stage = React.useRef<HTMLElement>(null);
  const [look, setLook] = React.useState<Record<string, unknown>>({});
  const [picture, setPicture] = React.useState<string>();
  const [original, setOriginal] = React.useState(false);
  const [run, setRun] = React.useState(0);

  React.useEffect(() => {
    if (!id) return;
    const report = (kit: StageReport["kit"]) => window.parent !== window && window.parent.postMessage({ kit, slug: id }, location.origin);
    const listen = (event: MessageEvent<StageOrder>) => {
      const order = event.data;
      if (event.origin !== location.origin) return;
      if (order?.kit === "props") setLook(order.props);
      if (order?.kit === "picture") setPicture(order.src);
      if (order?.kit === "original") setOriginal(order.show);
      if (order?.kit === "replay") setRun((n) => n + 1);
    };
    window.addEventListener("message", listen);
    report("ready");

    // The page keeps its still picture until there is something to see here, or until it is clear that there will not be.
    const node = stage.current!;
    const look = () => {
      const state = node.querySelector<HTMLElement>("[data-state]")?.dataset.state;
      if (state === "poster") report("still");
      if (state && state !== "waiting") tell();
    };
    const watch = new MutationObserver(look);
    const wait = setTimeout(() => tell(), node.querySelector("form, button") ? 600 : 6000);
    const tell = () => {
      watch.disconnect();
      clearTimeout(wait);
      report("live");
    };
    watch.observe(node, { subtree: true, childList: true, attributeFilter: ["data-state"] });
    look();
    return () => {
      window.removeEventListener("message", listen);
      watch.disconnect();
      clearTimeout(wait);
    };
  }, [id]);

  return (
    <main ref={stage} className="stage">
      <h1 className="sr-only">Preview</h1>
      {isShader(id) && <ShaderDemo key={run} id={id} look={look} picture={picture} original={original} className="h-svh" />}
    </main>
  );
}
