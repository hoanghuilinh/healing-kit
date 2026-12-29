"use client";

import * as React from "react";
import { AlertWarningIcon, DiceIcon, DownloadIcon, DuplicateIcon, EditSquareIcon, LinkIcon, PlusIcon, RedoIcon, ShuffleIcon, TrashIcon, UndoIcon } from "@healing-icons/react";
import Link from "next/link";

import type { Control, Shape } from "@/lib/controls";
import { remeasured } from "@/lib/layer-box";
import { LAID, layerKinds, layerValues } from "@/lib/layer-kinds";
import { describeMix, drawn, filesOf, flat, layerProps, mixCode, mixFrom, mixUsage, MOST, nameMix, readMix, type Shown } from "@/lib/mix";
import { writeMix, type Layer, type Mix } from "@/lib/mix-link";
import { mixImage, MIXES, SURPRISES } from "@/lib/mixes";
import { carry, deepOf, floorOf, hold, holdersOf, isGroup, kidsOf, lift } from "@/lib/nest";
import { paint } from "@/lib/paint";
import { FRAME } from "@/lib/pixels";
import { shapeOf, typeFor } from "@/lib/shapes";
import { arrange, controlsOf, lineOf, readOnly, retie, without } from "@/lib/ties";
import { TONES } from "@/lib/tones";
import { cn } from "@/lib/utils";

import { AskCamera, usesCamera, withoutCamera } from "./ask-camera";
import { CopyBar, CopyCode } from "./bench";
import { CodeTabs, CodeView } from "./code-view";
import { CopyButton } from "./copy-button";
import { InstallLine } from "./install-line";
import { field } from "./knob-parts";
import { Knob } from "./knobs";
import { LayerBox } from "./layer-box";
import { LayerList } from "./layer-list";
import { LayerPicker } from "./layer-picker";
import { shaderPicture } from "./load";
import { real, useDrop, useOwnFiles } from "./own-files";
import type { MixLayer, StageReport } from "./preview-stage";
import { Stage, tool, type Post } from "./stage";
import { Trouble } from "./trouble";
import { Fold, Tune, tuningOf } from "./tune";
import { useMix } from "./use-mix";

const presets = new Map(MIXES.map(({ id, mix }) => [writeMix(readMix(new URLSearchParams(mix))).toString(), id]));
const BACKGROUND: Control = { prop: "bg", label: "Background", type: "color", default: "transparent" };
const TONE: Control = { prop: "tone", label: "Tone mapping", type: "select", options: Object.keys(TONES), labels: Object.values(TONES), default: "linear", note: "What becomes of light that is brighter than the screen can show." };
const WIDE: Control = { prop: "p3", label: "Display P3", type: "switch", default: false, note: "Reaches the richer colors of a newer screen. A hex color comes out a little softer." };
const small = "grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-35 lg:size-9";

/** Shaders stacked like the layers of a design tool: put some on top of each other, tune each one, take the code. */
export function Mixer({ children }: { children: React.ReactNode }) {
  const { params, patch, mix, put, undo, redo } = useMix();
  const stack = mix.layers;
  const called = nameMix(params.get("name") ?? "");
  /** The open layer. Until somebody picks one it is the lowest, and a new one goes on top of them all. */
  const [picked, pick] = React.useState(-1);
  const [picking, setPicking] = React.useState<"add" | "swap" | null>(null);
  const [trial, setTrial] = React.useState<string | null>(null);
  const [held, setHeld] = React.useState<string | null>(null);
  const [frame, setFrame] = React.useState(FRAME);
  const [placing, setPlacing] = React.useState(false);
  /** Whether the open layer can be moved right on the picture. Until somebody says so themselves, picking one with a mouse is enough. */
  const [gripped, grip] = React.useState<{ on: boolean; said?: boolean }>({ on: false });
  /** The layer that has been taken hold of. */
  const [lifted, setLifted] = React.useState(-1);
  const [still, setStill] = React.useState(false);
  /** Whether somebody has said that the camera may go on. A link alone does not turn it on. */
  const [camera, allowCamera] = React.useState(false);
  const [poster, setPoster] = React.useState<string>();
  const [shot, ask] = React.useState<{ run: number; width?: number }>({ run: 0 });
  /** The picture somebody asked for is on its way, or never came. */
  const [picture, setPicture] = React.useState<"coming" | "failed">();
  const deck = React.useRef<string[]>([]);
  const own = useOwnFiles();
  const panel = React.useRef<HTMLElement>(null);
  const post = React.useRef<Post>(null);

  const at = Math.min(Math.max(picked, 0), stack.length - 1);
  const layer = stack.at(at) as Layer | undefined;
  const kind = layer && layerKinds[layer.id];
  const controls = layer ? controlsOf(stack, at) : [];
  const full = stack.length >= MOST;
  const tuning =
    layer &&
    kind &&
    tuningOf(controls, { ...layerValues(layer), holds: kidsOf(stack, at).length }, ({ holds, ...changes }, what = `${at} ${Object.keys(changes)}`) => {
      if (holds) return put({ layers: arrange(hold(stack, at, Number(holds)), undefined, stack) }, what);
      if (!Object.keys(changes).length) return;
      const set = Object.fromEntries(Object.entries({ ...layer.set, ...changes }).filter((entry): entry is [string, string] => entry[1] !== null));
      // A layer that fills the frame has no outside. What it has is light and dark.
      const by = changes.mask && stack[Number(changes.mask) - 1];
      if (by && !set.maskType && layerKinds[by.id].fills) set.maskType = "luminance";
      put({ layers: arrange(stack.with(at, { ...layer, set }), undefined, stack) }, what);
    }, (change, values) => (typeof change.room === "string" ? { ...change, ...remeasured(values, change.room, frame) } : change));
  /** Every layer by its number, to say which one goes where. */
  const order: (number | Layer)[] = [...stack.keys()];

  /** Where a new layer goes: into the group that is open, or right over the open layer and into whatever that one is in. Until one is open it goes on top of them all. */
  const spot = layer && isGroup(layer) ? { to: at, deep: deepOf(stack, at) + 1 } : picked < 0 ? { to: stack.length, deep: 0 } : { to: at + 1, deep: deepOf(stack, at) };
  const over = (one: Layer): Layer[] => {
    const next = arrange(stack, order.toSpliced(spot.to, 0, { ...one, ...(spot.deep && { deep: spot.deep }) }));
    // A new group takes in what it lies on.
    return isGroup(one) && spot.to ? arrange(hold(next, spot.to, 1), undefined, next) : next;
  };
  /** The mix with a shader added, or put in the place of the open layer. `add` says which layer it is now. */
  const withKind = (id: string): Mix => {
    if (!layer) return mixFrom(id);
    if (picking === "swap") {
      const { off, deep } = layer;
      // What was inside comes out when the new one cannot hold anything.
      return { ...mix, layers: arrange(stack.with(at, { id, set: keep(layer), ...(off && readOnly(stack).has(at) && { off }), ...(deep && { deep }) }), undefined, stack) };
    }
    const layers = over({ id, set: {} });
    // One that goes by another layer does nothing until it knows by which.
    const reads = layerKinds[id].controls.find(({ type }) => type === "layer");
    const first = reads && controlsOf(layers, spot.to).find(({ prop }) => prop === reads.prop);
    if (first?.type !== "select" || first.options.length < 2) return { ...mix, layers };
    return { ...mix, layers: arrange(layers.with(spot.to, { ...layers[spot.to], set: { [first.prop]: String(first.options[1]) } }), undefined, layers) };
  };
  const shown = trial ? withKind(trial) : mix;
  const text = writeMix(shown).toString();

  /** Opens a layer. With a mouse at hand it can be dragged at once. On a touch screen that takes the picture away from the page that scrolls, so there it has to be asked for. */
  const choose = (next: number) => {
    pick(next);
    if (!gripped.said && matchMedia("(hover: hover)").matches) grip({ on: true });
  };
  const letGo = () => {
    grip({ on: false, said: true });
    panel.current?.querySelector<HTMLElement>("[data-grip]")?.focus({ preventScroll: true });
  };
  const open = (next: number, focus?: boolean) => {
    choose(next);
    if (focus) requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("[data-row][aria-current]")?.focus({ preventScroll: true }));
  };
  /** On a phone the shaders to pick from are a long page of their own. It starts right under the frame, and so do the layers after it. */
  const settle = () => requestAnimationFrame(() => matchMedia("(width < 64rem)").matches && panel.current?.scrollIntoView());
  const openPicker = (what: "add" | "swap") => {
    setPicking(what);
    settle();
  };
  const closePicker = () => {
    if (picking) settle();
    setPicking(null);
    setTrial(null);
  };
  const add = (id: string) => {
    const next = withKind(id);
    if (layerKinds[id].camera) allowCamera(true);
    put(next);
    closePicker();
    open(!layer ? next.layers.length - 1 : picking === "swap" ? at : spot.to, true);
  };
  const remove = (i: number) => {
    put({ layers: without(stack, i) });
    open(Math.max(0, i > at ? at : at - 1), stack.length > 1);
  };
  /** Another one of the open layer, with all that is in it, right on top of it. */
  const duplicate = () => {
    const { block } = lift(stack, at);
    // The copies read each other where the first ones did, and go on reading the same others.
    const copies = block.map((i) => retie(structuredClone(stack[i]), (by) => (block.includes(by) || by > at ? by + block.length : by)));
    put({ layers: arrange(stack, order.toSpliced(at + 1, 0, ...copies)) });
    choose(at + block.length);
  };
  const load = (next: string) => {
    // Another mix, so not the name of the last one.
    patch({ name: null });
    put(readMix(new URLSearchParams(next)));
    closePicker();
    pick(-1);
    if (!gripped.said) grip({ on: false });
  };

  /** Every one comes by once before any comes back. */
  const surprise = () => {
    if (!deck.current.length) deck.current = [...SURPRISES];
    load(draw(deck.current));
  };

  const dressed = (layer: Shown): MixLayer => {
    const values = layerValues(layer);
    const props = layerProps(layer);
    for (const control of layerKinds[layer.id].controls) if (["picture", "video", "shape"].includes(control.type) && control.prop in props) props[control.prop] = real(own.files, control, values[control.prop]);
    // A layer right in its own place is drawn in a simpler way, and the engine halts for a moment to change between the two. This one is never quite there, so it can be dragged past that place.
    if (layer.at === lifted && !props.boundingBox) props.transform = { offsetX: 1e-6, ...(props.transform as object | undefined) };
    return { id: layer.id, props, kids: layer.kids.map(dressed) };
  };
  const visible = drawn(shown.layers);
  const wanted = visible.map(dressed);
  const asks = !camera && usesCamera(wanted);
  const layers = asks ? withoutCamera(wanted) : wanted;

  /** Adds a file that was dropped, under the first effect, so that every effect works on it. */
  const place = (one: Layer) => {
    const first = kidsOf(stack, stack.length).find((i) => layerKinds[stack[i].id].needs);
    const to = first === undefined ? stack.length : floorOf(stack, first);
    put({ layers: arrange(stack, order.toSpliced(to, 0, one)) });
    choose(to);
  };
  const dropping = useDrop(true, async (file, kind) => {
    const shape = tuning?.shown.find((c): c is Extract<Control, { type: "shape" | "form" }> => c.type === "shape");
    // Without a shape to take its form, a logo is a picture like any other.
    const what = kind === "logo" && !shape ? "picture" : kind;
    if (!(await own.bring(what, file))) return;
    if (tuning && shape && (what === "logo" || (what === "model" && shape.models !== false))) return tuning.set({ [shape.prop]: shapeOf(shape.default, typeFor(what, tuning.values[shape.prop] as Shape)) });
    const frame = tuning?.shown.find((c) => c.type === what);
    if (tuning && frame) return tuning.set({ [frame.prop]: "own" });
    if (!full) place(what === "model" ? { id: "chrome", set: { shape: "mesh3D" } } : { id: what === "video" ? "video-texture" : "image-texture", set: { url: "own" } });
  });

  // A tiny picture of the mix goes into the code, for the moment before the shader runs.
  React.useEffect(() => {
    const later = setTimeout(() => ask(({ run }) => ({ run: run + 1, width: 24 })), 1600);
    return () => clearTimeout(later);
  }, [text]);
  const onReport = (report: StageReport) => {
    if (report.kit === "still") setStill(true);
    if (report.kit !== "shot") return;
    if (!report.small) setPicture(report.file ? undefined : "failed");
    if (!report.file) return;
    if (report.small) {
      const reader = new FileReader();
      reader.onload = () => setPoster(String(reader.result));
      reader.readAsDataURL(report.file);
      return;
    }
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(report.file), download: `${called.file}.png` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  /** In a row or a column, that is what says where a layer goes. */
  const lined = layer && [at, ...holdersOf(stack, at)].some((i) => lineOf(stack, i) >= 0 && stack[i].set.loose !== "true");
  const seen = kind && tuning && !picking && !dropping && !still && !asks && !lined && flat(visible).some((one) => one.at === at);
  const preset = presets.get(text);
  const pieces = mixCode(mix, poster, called);
  const usage = mixUsage(called);
  const files = filesOf(stack);
  const code = () => pieces.map((piece) => piece.text).join("");

  return (
    <>
      <div className="gap-x-14 lg:flex lg:items-end">
        <div className="shrink-0 lg:w-80 xl:w-96">{children}</div>
        <section aria-labelledby="start" className="relative min-w-0 max-lg:mt-5 lg:ml-auto xl:flex-1">
          <h2 id="start" className="text-label text-muted-foreground">Start from</h2>
          <ul className="-mb-2 flex gap-2.5 overflow-x-auto pt-2 pb-2 [scrollbar-width:none] max-lg:-mx-5 max-lg:px-5 max-lg:md:-mx-10 max-lg:md:px-10 lg:-mx-1.5 lg:px-1.5">
            {MIXES.map(({ id, title, mix }) => (
              <li key={id} className="w-20 shrink-0 xl:w-auto xl:min-w-0 xl:flex-1">
                <button type="button" aria-pressed={preset === id} onClick={() => load(mix)} className="group block w-full text-left text-label">
                  <img {...shaderPicture(mixImage(id))} sizes="80px" alt="" width={80} height={60} loading="lazy" className={cn("aspect-4/3 w-full rounded-[3px] bg-secondary object-cover outline-offset-2 outline-foreground group-hover:outline-2", preset === id && "outline-2")} />
                  <span className="mt-2 block truncate text-muted-foreground group-hover:text-foreground group-aria-pressed:text-foreground">{title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-6 flex flex-col gap-x-14 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Stage
          stays
          title="Shader Mixer"
          src="/preview/mix?mix="
          alone={`/preview/mix?${text}`}
          still={preset && <img {...shaderPicture(mixImage(preset))} sizes="(min-width: 1024px) 60vw, 100vw" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />}
          until="live"
          onReport={onReport}
          orders={[{ kit: "mix", layers, bg: shown.bg, tone: shown.tone, p3: shown.p3 }, ...(shot.run ? [{ kit: "shot" as const, ...shot }] : [])]}
          width={params.get("w") ?? ""}
          onWidth={(w) => patch({ w })}
          onSize={setFrame}
          shielded={dropping}
          stuck={still && "This browser has no WebGPU, so the mix cannot run here. The code still follows your layers."}
          over={
            <>
              {!wanted.length && !dropping && <p className="absolute inset-0 grid place-items-center bg-card px-8 text-center text-body text-muted-foreground">{!stack.length ? "An empty frame. Add a layer, or start from one of the mixes above." : stack.every(({ off }) => off) ? "Every layer is hidden." : stack.some((one) => isGroup(one)) ? "A group needs layers inside it." : "An effect needs a layer below it to work on."}</p>}
              {asks && !still && <AskCamera onYes={() => allowCamera(true)} />}
              <Trouble />
              {dropping && <p className="absolute inset-0 grid place-items-center bg-background/85 text-lead font-medium">Drop it into the mix</p>}
            </>
          }
          post={post}
          grip={
            seen && (gripped.on || held || placing) && (
              <LayerBox
                key={`${layer.id} ${at}`}
                id={layer.id}
                title={kind.title}
                tuning={tuning}
                fits={kind.fits}
                inside={holdersOf(stack, at).map((i) => ({ values: layerValues(stack[i]), group: isGroup(stack[i]) }))}
                asked={Number(params.get("w")) || 0}
                on={gripped.on}
                held={held ?? (placing ? "place" : null)}
                send={(message) => post.current?.(message)}
                onLift={() => setLifted(at)}
                onUndo={() => undo?.()}
                onClose={letGo}
              />
            )
          }
          tools={
            <>
              <button
                type="button"
                title={picture === "failed" ? "The picture did not come out. Try again." : "Save as PNG"}
                aria-label="Save as PNG"
                aria-busy={picture === "coming"}
                disabled={!layers.length}
                onClick={() => {
                  if (picture === "coming") return;
                  setPicture("coming");
                  ask({ run: shot.run + 1 });
                }}
                className={cn(tool, "disabled:opacity-35 motion-safe:aria-busy:animate-pulse")}
              >
                {picture === "failed" ? <AlertWarningIcon size={19} /> : <DownloadIcon size={19} />}
                <span role="status" className="sr-only">
                  {picture === "failed" && "The picture did not come out. Try again."}
                </span>
              </button>
              <CopyButton iconOnly icon={LinkIcon} size={19} text={() => `${location.origin}/shaders/mix?${writeMix(mix)}${params.get("name") ? `&${new URLSearchParams({ name: params.get("name")! })}` : ""}`} label="Copy link to this mix" title="Copy link to this mix" done="Link copied" className={tool} />
            </>
          }
          left={
            <button type="button" onClick={surprise} className="flex h-11 items-center gap-2 rounded-full px-3 text-label hover:bg-secondary max-lg:-ml-3">
              <DiceIcon size={19} />
              Surprise me
            </button>
          }
        />

        <aside ref={panel} className="relative max-lg:mt-8 max-lg:scroll-mt-[calc(max(36svh,11rem)+0.75rem)]">
          {picking ? (
            <LayerPicker title={picking === "swap" ? `Swap ${kind?.title} for` : "Add a layer"} onTry={setTrial} onPick={add} onClose={() => (closePicker(), open(at, true))} />
          ) : (
            <>
              <div className="flex h-11 items-center">
                <h2 className="mr-auto text-body font-medium">Layers</h2>
                <button type="button" aria-label="Undo" title="Undo" disabled={!undo} onClick={() => undo?.()} className={small}><UndoIcon size={17} /></button>
                <button type="button" aria-label="Redo" title="Redo" disabled={!redo} onClick={() => redo?.()} className={small}><RedoIcon size={17} /></button>
                <button type="button" disabled={full} title={full ? `${MOST} layers is the most` : undefined} onClick={() => openPicker("add")} className="ml-2 flex h-11 items-center gap-1.5 rounded-full bg-secondary pr-4 pl-3 text-label font-medium hover:bg-input disabled:opacity-50 lg:h-9">
                  <PlusIcon size={16} />
                  Add layer
                </button>
              </div>
              {stack.length > 0 && (
                <LayerList
                  stack={stack}
                  at={at}
                  onPick={choose}
                  onMove={(from, to, deep) => {
                    const next = carry(stack, from, to, deep);
                    put({ layers: arrange(next.stack, next.order, stack) });
                    pick(next.order.indexOf(from));
                  }}
                  onHide={(i) => put({ layers: stack.with(i, { ...stack[i], off: !stack[i].off || undefined }) })}
                  onRemove={remove}
                />
              )}
              <div className="pr-2 pl-3">
                <Knob control={BACKGROUND} value={mix.bg} onChange={(value) => put({ bg: String(value) }, "bg")} />
                <Fold name="Light and color" changed={Number(Boolean(mix.tone)) + Number(Boolean(mix.p3))}>
                  <Knob control={TONE} value={mix.tone ?? "linear"} onChange={(value) => put({ tone: value === "linear" ? undefined : String(value) })} />
                  <Knob control={WIDE} value={Boolean(mix.p3)} onChange={(value) => put({ p3: Boolean(value) || undefined })} />
                </Fold>
              </div>
              {layer && kind && tuning && (
                <div className="mt-4 border-t pt-3">
                  <div className="flex min-h-11 items-center">
                    <div className="mr-auto min-w-0">
                      <h2 className="truncate text-body font-medium"><Link href={`/shaders/${layer.id}`} title="Open its own page" className="rounded-sm underline-offset-4 hover:underline">{kind.title}</Link></h2>
                      <p className="truncate text-label text-muted-foreground first-letter:uppercase">{kind.kind}</p>
                    </div>
                    <button type="button" aria-pressed={gripped.on} aria-label={`Place ${kind.title} on the picture`} title={lined ? "The row it stands in says where it goes" : "Move it on the picture"} disabled={!seen} onClick={(event) => {
                      grip({ on: !gripped.on, said: true });
                      // Pressed with a key: the arrow keys can move it right away.
                      if (!gripped.on && !event.detail) requestAnimationFrame(() => document.querySelector<HTMLElement>("[role=application]")?.focus({ preventScroll: true }));
                    }} data-grip className={cn(small, "aria-pressed:bg-secondary aria-pressed:text-foreground")}><EditSquareIcon size={17} /></button>
                    <button type="button" aria-label={`Swap ${kind.title} for another shader`} title="Swap for another shader" onClick={() => openPicker("swap")} className={small}><ShuffleIcon size={17} /></button>
                    <button type="button" aria-label={`Duplicate ${kind.title}`} title="Duplicate" disabled={stack.length + lift(stack, at).block.length > MOST} onClick={duplicate} className={small}><DuplicateIcon size={17} /></button>
                    <button type="button" aria-label={`Remove ${kind.title}`} title="Remove" onClick={() => remove(at)} className={cn(small, "lg:-mr-2")}><TrashIcon size={17} /></button>
                  </div>
                  <Tune
                    moves
                    key={`${layer.id} ${at}`}
                    controls={controls}
                    tuning={tuning}
                    frame={frame}
                    onHold={setHeld}
                    onPlacing={setPlacing}
                    className="mt-2 border-t-0 pt-0"
                  />
                </div>
              )}
            </>
          )}
        </aside>
      </div>

      <section aria-labelledby="take" className="mt-16 lg:mt-24">
        <h2 id="take" className="text-title font-medium">Take it with you</h2>
        <div className="mt-6 grid gap-x-14 gap-y-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <ol className="space-y-8 text-body">
            <li>
              <h3 className="font-medium">1. Add {files.length > 1 ? "what it needs" : "the frame it runs in"}</h3>
              <p className="mt-1 mb-3 text-label text-muted-foreground"><Link href="/components/shader-stage" className="text-foreground underline underline-offset-4">Shader Stage</Link> starts the engine when it is about to be seen, holds still for people who want less motion, and stays put without WebGPU.{files.length > 1 && ` ${files.length > 2 ? "The other files hold" : "The other file holds"} shader code that is yours to change.`}</p>
              <InstallLine slug={files} />
            </li>
            <li>
              <h3 className="font-medium">2. Name it, and paste it</h3>
              <label className="mt-2 block">
                <span className="sr-only">Name of your mix</span>
                <input value={params.get("name") ?? ""} placeholder="Shader Mix" maxLength={40} autoComplete="off" spellCheck={false} onChange={(event) => patch({ name: event.target.value || null })} className={cn(field, "w-full px-3")} />
              </label>
              <p className="mt-2 text-label text-muted-foreground"><span className="break-words text-foreground">{`<${called.name}>`}</span>, one file with {describeMix(stack) || "no layers yet"}. Give each mix its own name, and a project can hold as many as you like.</p>
              <div className="mt-3 max-lg:hidden"><CopyCode text={code} tuned={false} onCopy={() => {}} /></div>
            </li>
          </ol>
          <div className="min-w-0 *:mt-0">
            <CodeTabs tuned={false} code={<CodeView html={paint(pieces)} file={`components/ui/${called.file}.tsx`} copy={code} />} usage={<CodeView html={paint([{ text: usage }])} file="On your page" copy={() => usage} />} />
          </div>
        </div>
      </section>
      <CopyBar><CopyCode text={code} tuned={false} onCopy={() => {}} /></CopyBar>
    </>
  );
}

/** Takes any one out of a list. */
const draw = (from: string[]) => from.splice(Math.floor(Math.random() * from.length), 1)[0];
/** What a layer keeps when another shader takes its place: where it is, and how it lies on the others. */
const keep = ({ set }: Layer) => Object.fromEntries(Object.entries(set).filter(([prop]) => LAID.includes(prop)));
