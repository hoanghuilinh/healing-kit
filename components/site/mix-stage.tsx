"use client";

import * as React from "react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { layerViews } from "@/lib/generated/layer-views";
import { layerKinds } from "@/lib/layer-kinds";
import { follows } from "@/lib/motion";

import type { MixLayer, MixScene } from "./preview-stage";
import { useWanderer } from "./shader-demo";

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

/** Every layer, also the ones inside others. */
const all = (layers: MixLayer[]): MixLayer[] => layers.flatMap((layer) => [layer, ...all(layer.kids)]);

/** Draws one row of layers. `over` goes to the top one that shows. */
function drawRow(row: MixLayer[], over?: (props: MixLayer["props"]) => MixLayer["props"]): React.ReactNode {
  const seen: Record<string, number> = {};
  const top = over ? row.findLastIndex(({ props }) => props.visible !== false) : -1;
  return row.map(({ id, props, kids }, i) => {
    const View = views.get(id);
    seen[id] = (seen[id] ?? 0) + 1;
    // A layer goes by its name once another one reads it, and the engine only learns that name when the layer comes in. Whether it has layers inside it is settled then, too.
    // The engine looks at the page to find the order only once, when a layer comes in. Here they change places.
    return View && <View key={`${id} ${seen[id]} ${props.id ?? ""} ${kids.length > 0}`} {...props} {...(i === top && over?.(props))} renderOrder={i}>{kids.length > 0 && drawRow(kids)}</View>;
  });
}

/** A stack of shaders in one frame. Every new `nudge` changes the top layer by less than anyone can see, which has the engine draw once more. */
export function MixStage({ layers, bg, tone, p3, nudge = 0, className }: MixScene & { nudge?: number; className?: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = React.useState<MixLayer[]>([]);
  // The old picture stays until every new layer is here.
  React.useEffect(() => {
    let off = false;
    void Promise.all(all(layers).map(({ id }) => fetchView(id))).then(() => !off && setDrawn(layers));
    return () => {
      off = true;
    };
  }, [layers]);
  const every = all(drawn);
  const empty = every.some(({ id }) => layerKinds[id].pointer);
  useWanderer(box, empty || every.some(({ props }) => follows(props)), empty, every.some(({ id }) => layerKinds[id].press));

  // Never back to a full 1: a layer that is not see-through at all is another program to the engine, and that takes time to build.
  const nudged = nudge > 0 ? ({ opacity = 1 }: MixLayer["props"]) => ({ opacity: (opacity as number) * (nudge % 2 ? 0.99999 : 0.99998) }) : undefined;
  return (
    <div ref={box} className={className}>
      <ShaderStage
        className="size-full"
        style={{ background: bg }}
        warmup={Math.max(600, ...every.map(({ id }) => layerKinds[id].warmup ?? 0))}
        toneMapping={tone as ShaderStageProps["toneMapping"]}
        colorSpace={p3 ? "p3-linear" : undefined}
        layers={drawRow(drawn, nudged)}
      />
    </div>
  );
}
