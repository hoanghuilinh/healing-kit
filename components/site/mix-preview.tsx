"use client";

import * as React from "react";

import { ShaderStage } from "@/components/ui/shader-stage";
import { layerViews } from "@/lib/generated/layer-views";
import { layerKinds, layerProps, readMix } from "@/lib/mix";

import type { MixLayer } from "./preview-stage";
import { useWanderer } from "./shader-demo";
import { useOrders } from "./shader-preview";
import { useUrl } from "./use-url";

type View = React.ComponentType<Record<string, unknown>>;
const views = new Map<string, View>();
/** Each shader is fetched once, the first time a mix has it. One that does not arrive is left out. */
const fetchView = async (id: string) => {
  if (views.has(id)) return;
  try {
    views.set(id, (await (layerViews as unknown as Record<string, () => Promise<View>>)[id]()) as View);
  } catch (error) {
    console.error(`The layer ${id} could not be loaded`, error);
  }
};

/** A stack of shaders in one frame. */
export function MixStage({ layers, bg, className }: { layers: MixLayer[]; bg?: string; className?: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = React.useState<MixLayer[]>([]);
  // The old picture stays until every new layer is here.
  React.useEffect(() => {
    let off = false;
    void Promise.all(layers.map(({ id }) => fetchView(id))).then(() => !off && setDrawn(layers));
    return () => {
      off = true;
    };
  }, [layers]);
  useWanderer(box, drawn.some(({ id }) => layerKinds[id].pointer));

  const seen: Record<string, number> = {};
  return (
    <div ref={box} className={className}>
      <ShaderStage
        className="size-full"
        style={{ background: bg }}
        warmup={Math.max(600, ...drawn.map(({ id }) => layerKinds[id].warmup ?? 0))}
        layers={drawn.map(({ id, props }, i) => {
          const View = views.get(id);
          seen[id] = (seen[id] ?? 0) + 1;
          // The engine looks at the page to find the order only once, when a layer comes in. Here they change places.
          return View && <View key={`${id} ${seen[id]}`} {...props} renderOrder={i} />;
        })}
      />
    </div>
  );
}

/** A copy of what is on screen, as a file. What the engine draws lasts until the end of the frame, so it is taken right after the engine has had its turn. */
async function shoot(stage: HTMLElement, bg: string, width?: number) {
  for (const end = performance.now() + 5000; performance.now() < end; ) {
    await new Promise((done) => setTimeout(() => requestAnimationFrame(done)));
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

/** Runs a mix alone in a frame. The page that holds the frame says what is in it. Opened by itself, it reads the address. */
export function MixPreview() {
  const [params] = useUrl();
  const stage = React.useRef<HTMLElement>(null);
  const [told, setTold] = React.useState<{ layers: MixLayer[]; bg: string }>();
  const [run, setRun] = React.useState(0);
  const asked = React.useMemo(() => {
    const { layers, bg } = readMix(params);
    return { bg, layers: layers.filter(({ off }) => !off).map((layer) => ({ id: layer.id, props: layerProps(layer) })) };
  }, [params]);
  const mix = told ?? asked;

  useOrders(stage, "mix", (order, report) => {
    if (order.kit === "mix") setTold(order);
    if (order.kit === "replay") setRun((n) => n + 1);
    if (order.kit === "shot") {
      const small = Boolean(order.width);
      // Held still, nothing is being drawn. The small one can wait for another time, for the large one it runs again.
      if (stage.current!.querySelector("[data-state=held]")) {
        if (small) return;
        setRun((n) => n + 1);
      }
      void shoot(stage.current!, mix.bg, order.width).then((file) => report({ kit: "shot", file, small }));
    }
  });

  return (
    <main ref={stage} className="stage">
      <h1 className="sr-only">Preview</h1>
      <MixStage key={run} {...mix} className="h-svh" />
    </main>
  );
}
