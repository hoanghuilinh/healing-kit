"use client";

import * as React from "react";

import { ShaderStage } from "@/components/ui/shader-stage";
import { layerViews } from "@/lib/generated/layer-views";
import { layerKinds } from "@/lib/layer-kinds";
import { follows } from "@/lib/motion";

import type { MixLayer } from "./preview-stage";
import { kindsOf, useWanderer } from "./shader-demo";

type View = React.ComponentType<Record<string, unknown>>;
const views = new Map<string, View>();
/** Each shader is fetched once, the first time a mix has it. One that does not arrive is left out. */
const fetchView = async (id: string) => {
  if (views.has(id)) return;
  try {
    views.set(id, (await (layerViews as unknown as Record<string, () => Promise<{ default: View }>>)[id]()).default);
  } catch (error) {
    console.error(`The layer ${id} could not be loaded`, error);
  }
};

/** A stack of shaders in one frame. Every new `nudge` changes the top layer by less than anyone can see, which has the engine draw once more. */
export function MixStage({ layers, bg, nudge = 0, className }: { layers: MixLayer[]; bg?: string; nudge?: number; className?: string }) {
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
  const empty = drawn.some(({ id }) => layerKinds[id].pointer);
  useWanderer(box, empty || drawn.some(({ props }) => follows(props)), empty, drawn.some(({ id }) => layerKinds[id].press));

  const seen: Record<string, number> = {};
  const top = drawn.findLastIndex(({ props }) => props.visible !== false);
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
          // Never back to a full 1: a layer that is not see-through at all is another program to the engine, and that takes time to build.
          const over = nudge > 0 && i === top && { opacity: ((props.opacity as number | undefined) ?? 1) * (nudge % 2 ? 0.99999 : 0.99998) };
          // A layer goes by its name once another one is masked by it, and the engine only learns that name when the layer comes in.
          return View && <View key={`${id} ${seen[id]} ${props.id ?? ""}`} {...props} {...kindsOf(props)} {...over} renderOrder={i} />;
        })}
      />
    </div>
  );
}
