"use client";

import * as React from "react";
import { onAuthorError } from "shaders/core";
import { unregisterShader } from "shaders/std";
import { evaluateComponentIR, type ComponentIR } from "shaders/std/document";

import { liveViews } from "@/lib/generated/live-views";

import { Rehearsal, type Draft } from "./live";
import type { StageOrder, StageReport } from "./preview-stage";
import { ShaderDemo, type ShaderDemoProps } from "./shader-demo";

export type CodeOrder = Extract<StageOrder, { kit: "code" }>;
export type CodeReport = Omit<Extract<StageReport, { kit: "code" }>, "slug">;

const pause = (ms: number) => new Promise((go) => setTimeout(go, ms));
/** A compiler complains in several messages, and the one that names the line is not the first. */
const HEAR_OUT = 120;
/** The engine takes up to 600 ms to put into words what the graphics card did not like. */
const WORDS = 650;

/** What a graphics card has against a piece of code. */
interface Fault {
  /** When the piece was made. */
  at: number;
  /** The engine names most pieces after the shader they come from. */
  label: string;
  text: string;
}
const pieces: { at: number; label: string; tried: Promise<void> }[] = [];
const listeners = new Set<(fault: Fault) => void>();
/** What it said last about code, in its own words. */
const faults: string[] = [];
/** When it last turned down anything that is not code. */
let refused = -Infinity;

/** On a slow machine the first picture is there long before the engine has said a word about the code in it. So this asks the graphics card itself. */
function ask(card: GPUDevice) {
  const [create, pop] = [card.createShaderModule, card.popErrorScope];
  card.createShaderModule = function (this: GPUDevice, piece) {
    const made = create.call(this, piece);
    const [at, label] = [performance.now(), piece.label ?? ""];
    const tried = made.getCompilationInfo().then(
      ({ messages }) => {
        const found = messages.find(({ type }) => type === "error");
        if (!found) return;
        faults.push(found.message);
        if (faults.length > 40) faults.shift();
        const rows = piece.code.split("\n");
        // A bracket by itself does not say where it is. The line above it does.
        let row = found.lineNum - 1;
        while (row > 0 && !/\w/.test(rows[row] ?? "")) row--;
        listeners.forEach((tell) => tell({ at, label, text: `error: ${found.message}\n${rows[row] ?? ""}\n ^` }));
      },
      () => {},
    );
    pieces.push({ at, label, tried });
    if (pieces.length > 400) pieces.shift();
    return made;
  };
  card.popErrorScope = function (this: GPUDevice) {
    const answer = pop.call(this);
    answer.then(
      (error) => error && !/parsing WGSL|\[Invalid /.test(error.message) && (refused = performance.now()),
      () => {},
    );
    return answer;
  };
}
if (typeof GPUDevice !== "undefined") ask(GPUDevice.prototype);

/** When something was turned down, the engine tries its code once more, by itself and the way it was typed. */
const CHECK = "compile check";
/** Waits until the graphics card has been through the pieces that were made since then. */
const tried = (since: number, label = "") => Promise.all(pieces.map((piece) => piece.at >= since && piece.label.endsWith(label) && piece.tried));
/** Waits until it has been through all there is to a version. */
async function triedAll(since: number, canvas?: HTMLCanvasElement | null) {
  const context = canvas?.getContext("webgpu") as (GPUCanvasContext & { getConfiguration?: () => { device: GPUDevice } | null }) | null | undefined;
  const queue = context?.getConfiguration?.()?.device.queue;
  for (let i = 0; i < 2; i++) {
    await new Promise(requestAnimationFrame);
    await queue?.onSubmittedWorkDone();
  }
  await tried(since);
  if (refused >= since) await pause(WORDS);
}
/** For so long after a version was given up, there can still be complaints about it on the way. */
const ECHO = 1000;
/** For so long after a version got the stage, it can still lose it again. */
const LATE = 5000;

interface Made extends Partial<Draft> {
  turn: number;
  /** Nothing of it can be older than this. */
  at: number;
  error?: string;
}
/** Builds the shader from its description. Nothing in the description is run, the only code in it is for the graphics card. */
function make({ turn, ir }: CodeOrder): Made {
  const { definition, ...rest } = ir as ComponentIR;
  const at = performance.now();
  try {
    // Under a name of its own, so that a complaint says which version it is about.
    const name = `${rest.name}_${turn}`;
    return { turn, at, shader: evaluateComponentIR({ ...rest, name, definition: { ...definition, name } }) as unknown as Draft["shader"] };
  } catch (error) {
    return { turn, at, error: error instanceof Error ? error.message : String(error) };
  }
}
/** Which version it is, where something has the name of one at its start. */
const nameIn = (text: string) => /(?:^|\] )\w+_(\d+):/.exec(text)?.[1];

/** A starter that draws the code on the page around this frame, as soon as that code works. */
export function LiveDemo({ order, run, onReport, ...props }: ShaderDemoProps & { order: CodeOrder; run: number; onReport: (report: CodeReport) => void }) {
  const made = React.useMemo(() => make(order), [order]);
  const [running, setRunning] = React.useState<Made>();
  const [judged, setJudged] = React.useState(0);
  const trial = made.shader && made.turn !== judged ? made : undefined;
  const [first, setFirst] = React.useState<{ turn: number; canvas?: HTMLCanvasElement | null }>();
  /** Which version is on its second try, because the first was drowned out by complaints about the one before it. */
  const [again, setAgain] = React.useState(0);
  /** What was on the stage before, in case the new one turns out to be broken after all. */
  const before = React.useRef<Made>(undefined);
  const said = React.useRef<string[]>([]);
  /** What the graphics card has against the version in question. */
  const against = React.useRef<string>(undefined);
  const muddled = React.useRef(false);
  const wait = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  const later = (ms: number, act: () => void) => {
    clearTimeout(wait.current);
    wait.current = setTimeout(act, ms);
  };
  const begin = React.useEffectEvent(() => {
    said.current = [];
    against.current = undefined;
    muddled.current = false;
    if (made.error) onReport({ kit: "code", turn: made.turn, said: [made.error] });
  });
  /** Which version a complaint can be about at all. */
  const suspect = () => trial ?? (before.current && running);
  const complain = React.useEffectEvent((message: string) => {
    const guilty = suspect();
    const name = nameIn(message);
    if (!guilty || (name && Number(name) !== guilty.turn)) return;
    if (!name) {
      // About code the card speaks for itself. And when it has turned some down, the rest only follows from that.
      if (against.current || faults.some((fault) => message.includes(fault))) return;
      // This can be about the version before.
      if (again !== guilty.turn) {
        muddled.current = true;
        return later(ECHO, () => setAgain(guilty.turn));
      }
    }
    said.current.push(message);
    if (said.current.length > 1) return;
    later(HEAR_OUT, () => {
      const last = before.current;
      const words = said.current;
      said.current = [];
      setRunning((now) => (now?.turn === guilty.turn ? last : now));
      setJudged(guilty.turn);
      onReport({ kit: "code", turn: guilty.turn, said: words });
    });
  });
  const turnDown = React.useEffectEvent(({ at, label, text }: Fault) => {
    const guilty = suspect();
    const name = nameIn(label);
    if (!guilty || at < guilty.at || (name && Number(name) !== guilty.turn)) return;
    against.current ??= text;
    if (label.endsWith(CHECK)) complain(`[shaders] ${label}\n${text}`);
    else if (!said.current.length)
      later(HEAR_OUT, async () => {
        await tried(guilty.at, CHECK);
        // Nothing came of trying it by itself, so these words have to do.
        if (!said.current.length) complain(`[shaders] It_${guilty.turn}:\n${against.current}`);
      });
  });
  const accept = React.useEffectEvent((turn: number) => {
    if (trial?.turn !== turn || said.current.length || against.current) return;
    if (muddled.current) return setAgain(turn);
    before.current = running;
    setRunning(trial);
    onReport({ kit: "code", turn });
    // It stays in its corner for a moment longer: the stage takes over what was compiled there.
    setTimeout(() => setJudged(turn), 100);
    later(LATE, () => (before.current = undefined));
  });

  React.useEffect(() => {
    begin();
    return () => clearTimeout(wait.current);
  }, [made, again]);
  React.useEffect(() => {
    let here = true;
    if (first) void triedAll(made.at, first.canvas).then(() => here && accept(first.turn));
    return () => void (here = false);
  }, [first, made]);
  React.useEffect(() => {
    const deaf = onAuthorError(complain);
    listeners.add(turnDown);
    return () => {
      deaf();
      listeners.delete(turnDown);
    };
  }, []);
  // The engine keeps a list of every shader it has met.
  React.useEffect(() => () => unregisterShader(`${(order.ir as ComponentIR).name}_${order.turn}`), [order]);

  return (
    <Rehearsal value={{ running: running as Draft, trial: trial as Draft, take: Number(again === trial?.turn), onReady: (turn, canvas) => setFirst({ turn, canvas }) }}>
      <ShaderDemo key={run} {...props} view={liveViews[props.id as keyof typeof liveViews] as React.ComponentType<Record<string, unknown>>} />
    </Rehearsal>
  );
}
