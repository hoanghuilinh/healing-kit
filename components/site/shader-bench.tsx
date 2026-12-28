"use client";

import * as React from "react";
import { CircleWarningIcon, EditSquareIcon, EyeIcon, LayersPlusIcon, PenWritingIcon, RedoIcon, UndoIcon } from "@healing-icons/react";
import dynamic from "next/dynamic";
import Link from "next/link";

import { spotsOf, tuneSource, tuneTag, written, type Control, type Shape, type Spots, type Tag, type TagPiece } from "@/lib/controls";
import { literal } from "@/lib/jsx.mjs";
import type { Live } from "@/lib/live";
import { toMixer, type MixStart } from "@/lib/mix-link";
import { FRAME } from "@/lib/pixels";
import { pictureSrc, SAMPLES, VIDEOS, videoSrc } from "@/lib/pictures";
import type { ShaderEntry } from "@/lib/shader-groups";
import { shapeOf, typeFor } from "@/lib/shapes";
import { cn } from "@/lib/utils";

import { CopyBar, CopyCode, Heading, Needs } from "./bench";
import { CodeTabs, CodeView } from "./code-view";
import { InstallLine } from "./install-line";
import type { LiveBar, LiveHead, Tries } from "./live-bar";
import { shaderPicture } from "./load";
import { real, useDrop, useOwnFiles } from "./own-files";
import { Pictures } from "./pictures";
import { Stage, tool } from "./stage";
import { Trouble } from "./trouble";
import { Tune, useTuning } from "./tune";
import type { LiveCode } from "./use-live-code";
import { useTaken } from "./use-url";

export interface ShaderBenchData {
  entry: ShaderEntry & { slug: string; description: string; groupTitle: string };
  facts: string;
  /** The picture it works on, when it works on one. */
  src?: string;
  /** Whether it goes from one picture to another. */
  turns: boolean;
  /** The video it plays, by the name of the sample. */
  film?: string;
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
  /** What it takes to run changed code, for a shader that has all of it in its file. */
  live?: Live;
}

const nameOf = (src: string) => /([\w-]+)\.webp$/.exec(src)?.[1] ?? "";

/** What a starter has on top: its code can be changed right here, and the picture follows. */
export interface Editor {
  live: LiveCode;
  Bar: typeof LiveBar;
  Head: typeof LiveHead;
  Tries: typeof Tries;
}
/** The bench of a starter. It comes in a file of its own, so the pages of all other shaders do without it. */
export const StarterBench = dynamic(() => import("./starter-bench"));
const LayerBox = dynamic(() => import("./layer-box").then((file) => file.LayerBox));

/** With a pointer that hovers, the handles come along with it. A finger would find them in its way, so there they have to be asked for. */
const HOVERS = "(hover: hover)";
const watchHover = (notify: () => void) => {
  const query = window.matchMedia(HOVERS);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

const second = "flex h-11 items-center justify-center gap-2 rounded-full border border-input px-4 text-label font-medium hover:bg-secondary";

/** Everything you do with one shader: watch it on any picture, tune it, take it. */
export function ShaderBench({ data, editor, children }: { data: ShaderBenchData; editor?: Editor; children: React.ReactNode }) {
  const { entry, controls, src } = data;
  const live = editor?.live;
  const tuning = useTuning(controls);
  const { params, patch, values, shown, changed, set, undo } = tuning;
  const [taken, take] = useTaken();
  const own = useOwnFiles();
  const [held, hold] = React.useState<string | null>(null);
  const [runs, setRuns] = React.useState(false);
  const hovers = React.useSyncExternalStore(watchHover, () => window.matchMedia(HOVERS).matches, () => true);
  const [asked, setAsked] = React.useState<boolean>();
  const gripped = asked ?? hovers;
  const grip = React.useRef<HTMLButtonElement>(null);
  const [frame, setFrame] = React.useState(FRAME);
  const [bare, setBare] = React.useState(false);
  const [still, setStill] = React.useState(false);

  /** What it works on: a picture, or a video of its own. */
  const on = src ? "picture" : data.film ? "video" : null;
  const [first, samples] = on === "video" ? [data.film!, VIDEOS] : [nameOf(src ?? ""), SAMPLES];
  const chosen = params.get("picture") ?? "";
  const mine = on && own.on[on] ? own.files[on] : undefined;
  const sample = Object.hasOwn(samples, chosen) ? chosen : first;
  const shape = controls.find((c): c is Extract<Control, { type: "shape" | "form" }> => c.type === "shape");
  const takes = (["logo", "model", "picture", "video"] as const).filter((what) => what === on || (shape && (what === "logo" || (what === "model" && shape.models !== false))));
  const dropping = useDrop(takes.length > 0, async (file, kind) => {
    // Without a shape to take its form, a logo is a picture like any other.
    const what = kind === "logo" && !shape ? "picture" : kind;
    if (!takes.includes(what)) return own.refuse(entry.title, what, takes);
    // A logo dropped on glass becomes glass, as solid as the shape it takes the place of.
    if ((await own.bring(what, file)) && shape && (what === "logo" || what === "model")) set({ [shape.prop]: shapeOf(shape.default, typeFor(what, values[shape.prop] as Shape)) });
  });

  const props = {
    ...(on === "video" && (mine || sample !== first) && { src: mine?.url ?? videoSrc(sample), poster: mine ? "" : pictureSrc(sample) }),
    ...Object.fromEntries(changed.map((c) => [c.prop, real(own.files, c, values[c.prop])])),
  };
  // What goes into the code. Dragging the progress of a transition is only for looking.
  const tuned = Object.fromEntries(changed.filter((c) => !c.preview).map((c) => [c.prop, written(c, values[c.prop])]));
  const any = Object.keys(tuned).length > 0;
  const inTag = Object.fromEntries(Object.entries(tuned).filter(([prop]) => !(prop in data.spots)));
  const tag: TagPiece[] | undefined = Object.keys(inTag).length ? tuneTag(data.code, data.tag, inTag) : undefined;
  const inUse = any ? tuneTag(data.usage, data.usageTag, tuned) : undefined;
  const source = () => tuneSource(data.code, data.spots, tuned, data.tag, live?.spans);
  const got = () => take(entry.slug);
  // An offset is how far something goes, and has no place of its own to drag.
  const points = spotsOf(shown, values).filter(({ key }) => key !== "offset").length;
  // Everything set here goes along into the Mixer, the picture too.
  const mixer = data.mix && toMixer(data.mix, { ...Object.fromEntries(changed.filter((c) => !c.preview).map((c) => [c.prop, params.get(c.prop)!])), ...(on === "video" && { url: mine ? "own" : sample }) }, on === "picture" ? (mine ? "own" : sample) : undefined);

  const hint = data.hint ?? (points > 0 && gripped && !still && `Drag the ${points > 1 ? "rings" : "ring"} on the picture.`);

  const open = live?.editing ?? false;
  const yours = live?.edited ?? false;
  const copying = { text: source, tuned: any, label: yours ? "Copy your version" : undefined, onCopy: got };
  /** The ways in to the code. Only one of them can be seen, the other is for a phone. */
  const doors = React.useRef<HTMLElement[]>([]);
  const door = (node: HTMLButtonElement | null) => void (doors.current = [...doors.current, node].filter((one) => one?.isConnected) as HTMLElement[]);
  const toTop = (then?: () => void) =>
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      then?.();
    });
  const enter = () => {
    live!.open();
    toTop();
  };
  const leave = () => {
    live!.close();
    toTop(() => doors.current.find((one) => one.offsetParent)?.focus({ preventScroll: true }));
  };

  return (
    <>
      <div className={cn(open && "flex flex-col lg:grid lg:h-[calc(100svh-8rem)] lg:min-h-144 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-4")}>
        {editor && open && (
          <editor.Bar live={editor.live} title={entry.title}>
            <div className="flex gap-2 max-lg:hidden">
              <CopyCode {...copying} className="h-11 w-auto px-5 text-[0.8125rem]" />
              <button type="button" onClick={leave} className={second}>Done</button>
            </div>
          </editor.Bar>
        )}
        <div className={open ? "max-lg:contents lg:flex lg:min-h-0 lg:flex-col" : "flex flex-col gap-x-14 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem]"}>
          <Stage
            stays
            low={open}
            title={entry.title}
            src={`/preview/shader?id=${entry.id}`}
            still={<img {...shaderPicture(entry.id)} sizes="(min-width: 1024px) 60vw, 100vw" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />}
            until="live"
            onReport={(report) => {
              if (report.kit === "still") setStill(true);
              if (report.kit === "live") setRuns(true);
              live?.hear(report);
            }}
            orders={[{ kit: "props", props }, ...(src ? [{ kit: "picture" as const, src: mine?.url ?? pictureSrc(sample) }, { kit: "original" as const, show: bare }] : []), ...(live?.orders ?? [])]}
            width={params.get("w") ?? ""}
            onWidth={(w) => patch({ w })}
            onSize={setFrame}
            shielded={dropping}
            stuck={still && "This browser has no WebGPU, so here is a still picture. The code still follows your settings."}
            over={
              <>
                <Trouble />
                {dropping && <p className="absolute inset-0 grid place-items-center bg-background/85 px-8 text-center text-lead font-medium">{!shape ? "Drop it to see it like this" : `Drop an SVG ${takes.includes("model") ? "or a .glb model " : ""}to use its shape${on ? ", or a picture to work on" : ""}`}</p>}
              </>
            }
            grip={
              !dropping && !open && ((runs && !still && gripped && points > 0) || held) && (
                <LayerBox id={entry.id} title={entry.title} tuning={tuning} asked={Number(params.get("w")) || 0} on={runs && !still && gripped} held={held} onUndo={() => undo?.()} onClose={() => grip.current?.focus({ preventScroll: true })} />
              )
            }
            left={
              on ? (
                <Pictures what={on} first={first} value={mine ? "own" : sample} onPick={(name) => (own.show(on, name === "own"), name !== "own" && patch({ picture: name === first ? null : name }))} className="max-lg:-ml-1 lg:px-2" />
              ) : (
                hint && <p className="px-3 text-label text-muted-foreground max-lg:hidden">{hint}</p>
              )
            }
            tools={
              <>
                {points > 0 && (
                  <button ref={grip} type="button" aria-pressed={gripped} title="Drag it on the picture" aria-label="Drag it on the picture" onClick={() => setAsked(!gripped)} className={tool}>
                    <EditSquareIcon size={19} />
                  </button>
                )}
                {src && !data.turns && (
                  <button type="button" aria-pressed={bare} title="Show the picture without the shader" aria-label="Show the picture without the shader" onClick={() => setBare(!bare)} className={tool}>
                    <EyeIcon size={19} />
                  </button>
                )}
              </>
            }
          />

          <aside className={open ? "max-lg:contents lg:-mx-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-3 lg:pb-3" : "relative flex flex-col max-lg:mt-4"}>
            {editor && open ? (
              <editor.Tries live={editor.live} />
            ) : (
              <>
                <Heading {...entry} taken={taken.has(entry.slug)} from={{ href: `/shaders?group=${entry.group}`, text: entry.groupTitle }} facts={data.facts} />
                <div className="mt-6 max-lg:hidden"><CopyCode {...copying} /></div>
                {live && (
                  <div className="mt-2 flex gap-2 *:flex-1 max-lg:hidden">
                    <button ref={door} type="button" onClick={enter} className={second}>
                      <PenWritingIcon size={18} />
                      Edit the code
                    </button>
                    {(yours || live.mine) && (
                      <button type="button" onClick={live.swap} className={second}>
                        {yours ? <UndoIcon size={17} /> : <RedoIcon size={17} />}
                        {yours ? "Original" : "Your version"}
                      </button>
                    )}
                  </div>
                )}
                {live?.state === "broken" && (
                  <p role="status" className="mt-3 flex gap-2.5 text-label text-pretty">
                    <CircleWarningIcon size={18} className="shrink-0 text-destructive" />
                    Your version does not run yet, so the picture shows {live.ran ? "the last one that did" : "the original"}. Edit the code to see where it stops.
                  </p>
                )}
                {/* On a phone the settings come first: the frame above them is still in sight. */}
                <div className="max-lg:order-last max-lg:mt-6">
                  <div className="mt-3"><InstallLine slug={entry.slug} onCopy={got} /></div>
                  {yours && <p className="mt-2 text-label text-pretty text-muted-foreground">The command brings the original. To take your version, copy the code.</p>}
                  <Needs slug={entry.slug} packages={["shaders@5"]} parts={data.parts} />
                  {mixer && (
                    <Link href={mixer} className="mt-1 -ml-1 flex min-h-11 w-fit items-center gap-2 text-label font-medium underline-offset-4 hover:underline">
                      <LayersPlusIcon size={18} />
                      {yours ? "Stack the original in the Mixer" : "Stack it with others in the Mixer"}
                    </Link>
                  )}
                </div>
              </>
            )}
            <Tune moves controls={controls} tuning={tuning} undo={undo} frame={frame} onHold={hold} className={cn(open && "max-lg:hidden")} />
          </aside>
        </div>

        <CodeTabs
          open={open}
          tuned={yours ? "changes" : any && "settings"}
          code={<CodeView html={data.codeHtml} values={Object.fromEntries(Object.keys(data.spots).filter((prop) => prop in tuned).map((prop) => [prop, literal(tuned[prop])]))} tag={tag} file={`components/ui/${entry.slug}.tsx`} copy={source} onCopy={got} live={live} onEdit={enter} head={editor && open && <editor.Head live={editor.live} still={still} />} />}
          usage={<CodeView html={data.usageHtml} tag={inUse} file="On your page" copy={() => tuneSource(data.usage, {}, tuned, data.usageTag)} />}
          props={children}
        />
      </div>
      <CopyBar>
        <div className="flex gap-2">
          <CopyCode {...copying} />
          {live && <button ref={door} type="button" onClick={open ? leave : enter} className={cn(second, "h-12 shrink-0 px-6 text-body")}>{open ? "Done" : "Edit"}</button>}
        </div>
      </CopyBar>
    </>
  );
}
