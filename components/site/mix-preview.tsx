"use client";

import * as React from "react";

import { drawn as visible, layerProps, readMix, type Shown } from "@/lib/mix";

import { AskCamera, usesCamera, withoutCamera } from "./ask-camera";
import type { MixLayer, MixScene } from "./preview-stage";
import { useOrders } from "./shader-preview";
import { pointAt } from "./stand-in";
import { useGpu } from "./use-gpu";
import { useUrl } from "./use-url";

// Everything that draws comes in once it is known that it can.
const MixStage = React.lazy(() => import("./mix-stage").then(({ MixStage }) => ({ default: MixStage })));

/** A copy of what is on screen, as a file. What the engine draws lasts until the end of the frame, so it is taken right after the engine has had its turn. */
async function shoot(stage: HTMLElement, bg: string, wake: () => void, width?: number) {
  let frames = 0;
  for (const end = performance.now() + 5000; performance.now() < end; ) {
    await new Promise((done) => setTimeout(() => requestAnimationFrame(done)));
    // A mix in which nothing moves is drawn once, and then the engine rests.
    if (++frames % 6 === 0) wake();
    const canvas = stage.querySelector("canvas");
    if (!canvas?.width) continue;
    const size = width ? [width, Math.round((width * canvas.height) / canvas.width)] : [canvas.width, canvas.height];
    const copy = new OffscreenCanvas(size[0], size[1]);
    const pen = copy.getContext("2d", { willReadFrequently: true })!;
    pen.imageSmoothingQuality = "high";
    pen.drawImage(canvas, 0, 0, size[0], size[1]);
    if (!pen.getImageData(0, 0, size[0], size[1]).data.some((n) => n)) continue;
    pen.globalCompositeOperation = "destination-over";
    pen.fillStyle = bg;
    pen.fillRect(0, 0, size[0], size[1]);
    return copy.convertToBlob(width ? { type: "image/webp", quality: 0.6 } : { type: "image/png" });
  }
  return null;
}

const dressed = (layer: Shown): MixLayer => ({ id: layer.id, props: layerProps(layer), kids: layer.kids.map(dressed) });

/** Runs a mix alone in a frame. The page that holds the frame says what is in it. Opened by itself, it reads the address. */
export function MixPreview() {
  const [params] = useUrl();
  const stage = React.useRef<HTMLElement>(null);
  const gpu = useGpu();
  const [told, setTold] = React.useState<MixScene>();
  const [camera, allowCamera] = React.useState(false);
  const [run, setRun] = React.useState(0);
  const [nudge, setNudge] = React.useState(0);
  const asked = React.useMemo((): MixScene => {
    const { layers, ...scene } = readMix(params);
    return { ...scene, layers: visible(layers).map(dressed) };
  }, [params]);
  // The page around the frame asks for the camera itself, and says nothing of that layer until it may have it.
  const asks = !told && !camera && usesCamera(asked.layers);
  const scene = React.useMemo(() => (asks ? { ...asked, layers: withoutCamera(asked.layers) } : asked), [asks, asked]);
  const mix = told ?? scene;

  useOrders(stage, "mix", (order, report) => {
    if (order.kit === "mix") setTold(order);
    if (order.kit === "replay") setRun((n) => n + 1);
    if (order.kit === "point") pointAt(order);
    if (order.kit === "shot") {
      const small = Boolean(order.width);
      // Held still, nothing is being drawn. The small one can wait for another time, for the large one it runs again.
      if (stage.current!.querySelector("[data-state=held]")) {
        if (small) return;
        setRun((n) => n + 1);
      }
      void shoot(stage.current!, mix.bg, () => setNudge((n) => n + 1), order.width).then((file) => report({ kit: "shot", file, small }));
    }
  });

  return (
    <main ref={stage} className="stage">
      <h1 className="sr-only">Preview</h1>
      {gpu && (
        <React.Suspense fallback={null}>
          <MixStage key={run} {...mix} nudge={nudge} className="h-svh" />
        </React.Suspense>
      )}
      {gpu && asks && <AskCamera onYes={() => allowCamera(true)} />}
      {gpu === false && <div data-state="poster" className="h-svh" style={{ background: mix.bg }} />}
    </main>
  );
}
