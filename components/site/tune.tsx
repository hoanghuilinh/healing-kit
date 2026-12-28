"use client";

import * as React from "react";
import { AnimationObjIcon, ChevronDownIcon, ColorPalette2Icon, PlusIcon, RulerIcon, UndoIcon } from "@healing-icons/react";

import { mix, recolor } from "@/lib/colors";
import { encode, inPlay, isSmooth, parse, same, type Control, type Shape, type Values } from "@/lib/controls";
import { FRAME, type Frame } from "@/lib/pixels";
import { canRun } from "@/lib/shapes";
import { cn } from "@/lib/utils";

import { Knob, type KnobProps } from "./knobs";
import { useSteps } from "./use-steps";
import { useUrl } from "./use-url";

/** `what` names the step this belongs to, where steps can be undone. */
type Patch = (changes: Record<string, string | null>, what?: string) => void;
export type Tuning = ReturnType<typeof tuningOf>;
export const readValues = (controls: Control[], read: (prop: string) => string | null): Values => Object.fromEntries(controls.map((c) => [c.prop, parse(c, read(c.prop))]));
/** What is set, what has changed, and how to change more. Where it is kept is up to `patch`. `whole` adds what has to change along with it. */
export function tuningOf(controls: Control[], values: Values, patch: Patch, whole: (change: Values, values: Values) => Values = (change) => change) {
  const shown = inPlay(controls, values);
  return {
    values,
    shown,
    changed: shown.filter((c) => !same(c, values[c.prop])),
    set: (change: Values, what?: string) => {
      const next = whole(change, values);
      patch(Object.fromEntries(controls.filter((c) => c.prop in next).map((c) => [c.prop, same(c, next[c.prop]) ? null : encode(c, next[c.prop])])), what);
    },
    reset: () => patch(Object.fromEntries(controls.map((c) => [c.prop, null]))),
  };
}

/** The settings of one piece, kept in the address of the page, and the way back to how they were. */
export function useTuning(controls: Control[]) {
  const [params, patch] = useUrl();
  const values = React.useMemo(() => readValues(controls, (prop) => params.get(prop)), [controls, params]);
  const kept = (all: URLSearchParams) => controls.map(({ prop }) => [prop, all.get(prop)] as const);
  const now = new URLSearchParams(kept(params).filter((one): one is [string, string] => one[1] !== null)).toString();
  // While code is being changed next to them, the undo keys belong to the code until somebody is at the settings.
  const { mark, undo, redo } = useSteps(now, (text) => patch(Object.fromEntries(kept(new URLSearchParams(text)))), { ours: () => !params.has("edit") || Boolean(document.activeElement?.closest("[aria-label=Settings]")) });
  const change: Patch = (changes, what = Object.keys(changes).join(" ")) => {
    mark(what);
    patch(changes);
  };
  return { params, patch, undo, redo, ...tuningOf(controls, values, change) };
}

// Groups people reach for first, and the ones that are rarely needed.
const ORDER = ["Layer", "Layer position", "Group", "Video", "Shape", "Text", "Transition", "Colors", "Color", "Inks", "", "Stroke", "Interaction", "Animation", "Position"];
/** Where a layer is comes before what it looks like, but most people leave it where it is. */
const SHUT = "Layer position";
const rank = (group = "") => (ORDER.includes(group) ? ORDER.indexOf(group) : ORDER.indexOf(""));
const button = "flex h-11 items-center gap-1.5 rounded-full px-2 text-label hover:text-foreground";

/** A few settings under one heading, which opens and shuts. */
export function Fold({ name, open, changed, children, ...props }: { name: string; open?: boolean; /** How many of them are set. */ changed: number } & Omit<React.ComponentProps<"div">, "className">) {
  return (
    <details open={open} className="group">
      <summary className="flex h-11 cursor-pointer list-none items-center gap-2 text-label font-medium [&::-webkit-details-marker]:hidden">
        <span className="mr-auto">{name}</span>
        {changed > 0 && <span className="font-normal text-muted-foreground group-open:hidden">{changed} changed</span>}
        <ChevronDownIcon size={15} className="text-muted-foreground transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <div className="space-y-1 pt-1 pb-3" {...props}>{children}</div>
    </details>
  );
}

interface TuneProps extends Pick<KnobProps, "onHold" | "moves"> {
  controls: Control[];
  tuning: Tuning;
  /** How large the frame is that the shader fills. */
  frame?: Frame;
  /** Says when somebody is at the settings for where the layer lies. */
  onPlacing?: (on: boolean) => void;
  /** Takes back the last change. A reset takes everything at once, so right after one there has to be a way back. */
  undo?: (() => void) | null;
  className?: string;
}

export function Tune({ controls, tuning, frame = FRAME, onPlacing, undo, className, moves, ...rest }: TuneProps) {
  const { values, shown, changed, set, reset } = tuning;
  const ground = { ...frame, origin: values.origin };
  const [turn, setTurn] = React.useState(0);
  const palette = recolor(shown, turn);
  if (!controls.length) return null;

  const sorted = [...controls].sort((a, b) => rank(a.group) - rank(b.group));
  const names = [...new Set(sorted.map((c) => c.group ?? ""))];
  const canMove = (c: Control) => (["range", "point", "lights"].includes(c.type) && !c.still && !c.preview) || Boolean(c.sources?.length) || (["shape", "form"].includes(c.type) && canRun(values[c.prop] as Shape));
  // A short panel goes without headings, so each setting has to say its full name.
  const flat = names.length < 2 || (controls.length < 9 && !names.includes(SHUT));
  const knob = (control: Control, _: number, list: Control[]) =>
    !shown.includes(control) ? null : control.type === "stops" && !values[control.prop] ? (
      <button key={control.prop} type="button" onClick={() => set({ [control.prop]: [0, 0.5, 1].map((position) => ({ color: mix(String(values.colorA), String(values.colorB), position), position })) })} className="-ml-2 flex h-11 items-center gap-2 rounded-full px-2 text-label hover:text-foreground">
        <PlusIcon size={15} />
        Blend more than two colors
      </button>
    ) : (
      <Knob key={control.prop} control={!flat && control.within ? { ...control, label: control.within } : control} value={values[control.prop]} onChange={(value) => set({ [control.prop]: value })} moves={(moves && list.some(canMove)) || undefined} ground={ground} smooth={isSmooth(control, values)} {...rest} />
    );
  const [canStart, canMeasure] = [moves && shown.some(canMove), shown.some((c) => c.px)];
  const first = sorted.filter((c) => !c.group?.startsWith("Layer")).slice(0, 7);
  const sections = names.map((name) => ({ name, list: sorted.filter((c) => (c.group ?? "") === name) }));

  return (
    <section aria-label="Settings" className={cn("mt-6 border-t pt-4", className)}>
      <div className="flex h-9 items-center">
        <h2 className="mr-auto text-body font-medium">Tune it</h2>
        {(changed.length > 0 || undo) && (
          <button type="button" onClick={changed.length > 0 ? reset : undo!} className={button}>
            <UndoIcon size={15} />
            {changed.length > 0 ? "Reset" : "Undo"}
          </button>
        )}
        {palette && (
          <button
            type="button"
            onClick={() => {
              // Every palette is a step of its own, also when they go by quickly.
              set(palette, "");
              setTurn(turn + 1);
            }}
            className={cn(button, "-mr-2")}
          >
            <ColorPalette2Icon size={15} />
            New colors
          </button>
        )}
      </div>
      {(canStart || canMeasure) && (
        <p className="mb-2 text-pretty text-label text-muted-foreground">
          Press {canStart && <><AnimationObjIcon size={13} className="mx-0.5 inline -translate-y-px" /> to set a number in motion</>}{canStart && canMeasure && ", "}{canMeasure && <><RulerIcon size={13} className="mx-0.5 inline -translate-y-px" /> to measure it in pixels</>}.
        </p>
      )}
      {flat ? (
        <div className="mt-2 space-y-1">{sorted.map(knob)}</div>
      ) : (
        <div className="mt-2 divide-y">
          {sections.map(
            ({ name, list }) =>
              list.some((c) => shown.includes(c)) && (
                <Fold
                  key={name}
                  name={name}
                  open={name === "Layer" || first.includes(list[0])}
                  changed={changed.filter((c) => list.includes(c)).length}
                  {...(name === SHUT && onPlacing && { onPointerEnter: () => onPlacing(true), onPointerLeave: () => onPlacing(false), onFocus: () => onPlacing(true), onBlur: () => onPlacing(false) })}
                >
                  {list.map(knob)}
                </Fold>
              ),
          )}
        </div>
      )}
    </section>
  );
}
