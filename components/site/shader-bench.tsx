"use client";

import * as React from "react";
import { EyeIcon, LayersPlusIcon } from "@healing-icons/react";
import Link from "next/link";

import { tuneSource, tuneTag, written, type Control, type Point, type Shape, type Spots, type Tag, type TagPiece } from "@/lib/controls";
import { literal } from "@/lib/jsx.mjs";
import { toMixer, type MixStart } from "@/lib/mix-link";
import { pictureSrc, SAMPLES } from "@/lib/pictures";
import type { ShaderEntry } from "@/lib/shader-groups";
import { shapeOf, SVG_SHAPES } from "@/lib/shapes";

import { CopyBar, CopyCode, Heading, Needs } from "./bench";
import { CodeTabs, CodeView } from "./code-view";
import { InstallLine } from "./install-line";
import type { OwnFile } from "./knobs";
import { shaderPicture } from "./load";
import { useDrop, useOwnPicture } from "./own-files";
import { Pictures } from "./pictures";
import { Stage, tool } from "./stage";
import { Tune, useTuning } from "./tune";
import { useTaken } from "./use-url";

export interface ShaderBenchData {
  entry: ShaderEntry & { slug: string; description: string; groupTitle: string };
  facts: string;
  /** The picture it works on, when it works on one. */
  src?: string;
  /** Whether it goes from one picture to another. */
  turns: boolean;
  /** What to do with it, when it answers to somebody. */
  hint?: string;
  controls: Control[];
  code: string;
  codeHtml: string;
  spots: Spots;
  tag: Tag;
  usage: string;
  usageHtml: string;
  usageTag: Tag;
  parts: { slug: string; title: string }[];
  /** The same scene as a stack for the Mixer, if this shader can be a layer. */
  mix?: MixStart;
}

const nameOf = (src: string) => /([\w-]+)\.webp$/.exec(src)?.[1] ?? "";

/** Everything you do with one shader: watch it on any picture, tune it, take it. */
export function ShaderBench({ data, children }: { data: ShaderBenchData; children: React.ReactNode }) {
  const { entry, controls, src } = data;
  const tuning = useTuning(controls);
  const { params, patch, values, changed, set } = tuning;
  const [taken, take] = useTaken();
  const own = useOwnPicture();
  const [logo, setLogo] = React.useState<OwnFile>();
  const [held, hold] = React.useState<string | null>(null);
  const [bare, setBare] = React.useState(false);
  const [still, setStill] = React.useState(false);

  const asked = params.get("picture") ?? "";
  const sample = asked in SAMPLES ? pictureSrc(asked) : src;
  const picture = own.on && own.picture ? own.picture.url : sample;
  const shape = controls.find((c): c is Extract<Control, { type: "shape" | "form" }> => c.type === "shape");
  const kind = shape && (values[shape.prop] as Shape).type;
  /** A logo dropped on glass becomes glass, as solid as the shape it takes the place of. */
  const pour = (file: File) => {
    setLogo({ name: file.name, url: URL.createObjectURL(file) });
    if (shape && !SVG_SHAPES.includes(kind!)) set({ [shape.prop]: shapeOf(shape.default, kind!.endsWith("SDF") ? "svg" : "svgExtrude3D") });
  };
  const dropping = useDrop(Boolean(src || shape), (file) => {
    if (shape && file.type === "image/svg+xml") pour(file);
    else if (src) own.bring(file);
  });

  const props = Object.fromEntries(
    changed.map((c) => {
      const value = values[c.prop];
      return [c.prop, logo && c === shape && SVG_SHAPES.includes((value as Shape).type) ? { ...(value as Shape), svgUrl: logo.url } : value];
    }),
  );
  // What goes into the code. Dragging the progress of a transition is only for looking.
  const tuned = Object.fromEntries(changed.filter((c) => !c.preview).map((c) => [c.prop, written(c, values[c.prop])]));
  const any = Object.keys(tuned).length > 0;
  const inTag = Object.fromEntries(Object.entries(tuned).filter(([prop]) => !(prop in data.spots)));
  const tag: TagPiece[] | undefined = Object.keys(inTag).length ? tuneTag(data.code, data.tag, inTag) : undefined;
  const inUse = any ? tuneTag(data.usage, data.usageTag, tuned) : undefined;
  const source = () => tuneSource(data.code, data.spots, tuned, data.tag);
  const got = () => take(entry.slug);
  const shown = held && (values[held] as Point | null);
  // Everything set here goes along into the Mixer, the picture too.
  const mixer = data.mix && toMixer(data.mix, Object.fromEntries(changed.filter((c) => !c.preview).map((c) => [c.prop, params.get(c.prop)!])), src && (own.on && own.picture ? "own" : nameOf(sample!)));

  return (
    <>
      <div className="flex flex-col gap-x-14 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Stage
          stays
          title={entry.title}
          src={`/preview/shader?id=${entry.id}`}
          still={<img {...shaderPicture(entry.id)} sizes="(min-width: 1024px) 60vw, 100vw" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />}
          until="live"
          onReport={({ kit }) => kit === "still" && setStill(true)}
          orders={[{ kit: "props", props }, ...(src ? [{ kit: "picture" as const, src: picture! }, { kit: "original" as const, show: bare }] : [])]}
          width={params.get("w") ?? ""}
          onWidth={(w) => patch({ w })}
          shielded={dropping}
          stuck={still}
          over={
            <>
              {shown && <span aria-hidden className="pointer-events-none absolute size-7 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.4),inset_0_0_0_1px_rgb(0_0_0/0.4)]" style={{ left: `${shown.x * 100}%`, top: `${shown.y * 100}%` }} />}
              {still && !dropping && <p role="status" className="absolute inset-x-3 bottom-3 mx-auto w-fit rounded-full bg-popover px-4 py-2 text-center text-label text-popover-foreground shadow-work">This browser has no WebGPU, so here is a still picture. The code still follows your settings.</p>}
              {dropping && <p className="absolute inset-0 grid place-items-center bg-background/85 text-lead font-medium">{src ? "Drop it to see it like this" : "Drop an SVG to use its shape"}</p>}
            </>
          }
          left={
            src ? (
              <Pictures first={nameOf(src)} value={own.on && own.picture ? "own" : nameOf(sample!)} onPick={(name) => (own.show(name === "own"), name !== "own" && patch({ picture: name === nameOf(src) ? null : name }))} className="max-lg:-ml-1 lg:px-2" />
            ) : (
              data.hint && <p className="px-3 text-label text-muted-foreground max-lg:hidden">{data.hint}</p>
            )
          }
          tools={
            src &&
            !data.turns && (
              <button type="button" aria-pressed={bare} title="Show the picture without the shader" aria-label="Show the picture without the shader" onClick={() => setBare(!bare)} className={tool}>
                <EyeIcon size={19} />
              </button>
            )
          }
        />

        <aside className="relative flex flex-col max-lg:mt-4">
          <Heading {...entry} taken={taken.has(entry.slug)} from={{ href: `/shaders?group=${entry.group}`, text: entry.groupTitle }} facts={data.facts} />
          <div className="mt-6 max-lg:hidden"><CopyCode text={source} tuned={any} onCopy={got} /></div>
          {/* On a phone the settings come first: the frame above them is still in sight. */}
          <div className="max-lg:order-last max-lg:mt-6">
            <div className="mt-3"><InstallLine slug={entry.slug} onCopy={got} /></div>
            <Needs slug={entry.slug} packages={["shaders@5"]} parts={data.parts} />
            {mixer && (
              <Link href={mixer} className="mt-1 -ml-1 flex min-h-11 w-fit items-center gap-2 text-label font-medium underline-offset-4 hover:underline">
                <LayersPlusIcon size={18} />
                Stack it with others in the Mixer
              </Link>
            )}
          </div>
          <Tune controls={controls} tuning={tuning} onHold={hold} logo={logo} onLogo={setLogo} />
        </aside>
      </div>

      <CodeTabs
        tuned={any}
        code={<CodeView html={data.codeHtml} values={Object.fromEntries(Object.keys(data.spots).filter((prop) => prop in tuned).map((prop) => [prop, literal(tuned[prop])]))} tag={tag} file={`components/ui/${entry.slug}.tsx`} copy={source} onCopy={got} />}
        usage={<CodeView html={data.usageHtml} tag={inUse} file="On your page" copy={() => tuneSource(data.usage, {}, tuned, data.usageTag)} />}
        props={children}
      />
      <CopyBar><CopyCode text={source} tuned={any} onCopy={got} /></CopyBar>
    </>
  );
}
