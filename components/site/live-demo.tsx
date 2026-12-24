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

/** When a graphics card last turned something down. The engine hears that at once too, but only speaks up once it has the words. */
const refusals = new WeakMap<GPUDevice, { at: number }>();
function refusalsOf(device: GPUDevice) {
  const known = refusals.get(device);
  if (known) return known;
  // What it said before this is not known, so the first version has to wait for the words either way.
  const last = { at: performance.now() };
  const note = () => void (last.at = performance.now());
  const pop = device.popErrorScope.bind(device);
  device.popErrorScope = () => {
    const answer = pop();
    answer.then((error) => error && note(), note);
    return answer;
  };
  device.addEventListener("uncapturederror", note);
  refusals.set(device, last);
  return last;
}
/** The first picture comes before the graphics card has said what it thinks of the code. This waits until it is done talking. */
async function heardOut(since: number, canvas?: HTMLCanvasElement | null) {
  const context = canvas?.getContext("webgpu") as (GPUCanvasContext & { getConfiguration?: () => { device: GPUDevice } | null }) | null | undefined;
  const device = context?.getConfiguration?.()?.device;
  const refused = device && refusalsOf(device);
  for (let i = 0; i < 2; i++) {
    await new Promise(requestAnimationFrame);
    await device?.queue.onSubmittedWorkDone();
  }
  if (!refused || refused.at >= since) await pause(WORDS);
}
/** For so long after a version was given up, there can still be complaints about it on the way. */
const ECHO = 1000;

interface Made extends Partial<Draft> {
  turn: number;
  code: string;
  error?: string;
}
const codeOf = (node: unknown): string => (node && typeof node === "object" ? ("$wgsl" in node ? String(node.$wgsl) : Object.values(node).map(codeOf).join("\n")) : "");
/** Builds the shader from its description. Nothing in the description is run, the only code in it is for the graphics card. */
function make({ turn, ir }: CodeOrder): Made {
  const { definition, ...rest } = ir as ComponentIR;
  const code = codeOf(ir);
  try {
    // Under a name of its own, so that a complaint says which version it is about.
    const name = `${rest.name}_${turn}`;
    return { turn, code, shader: evaluateComponentIR({ ...rest, name, definition: { ...definition, name } }) as unknown as Draft["shader"] };
  } catch (error) {
    return { turn, code, error: error instanceof Error ? error.message : String(error) };
  }
}
/** Whether a complaint is about this version. The engine names it, the browser quotes a line of it, and some messages do neither. */
function isAbout(message: string, { turn, code }: Made) {
  const name = /\[shaders\] \w+_(\d+):/.exec(message);
  if (name) return Number(name[1]) === turn;
  const quote = / error: .*\n(?:.*\n)*?([ \t]+[^\s].*)\n/.exec(message);
  if (!quote) return undefined;
  const rows = new Set(code.split("\n").map((row) => row.trim()));
  return message.split("\n").some((row) => row.trim().length > 3 && rows.has(row.trim()));
}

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
  const muddled = React.useRef(false);
  const wait = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const failed = React.useRef(-ECHO);
  const began = React.useRef(0);

  const later = (ms: number, act: () => void) => {
    clearTimeout(wait.current);
    wait.current = setTimeout(act, ms);
  };
  const begin = React.useEffectEvent(() => {
    said.current = [];
    muddled.current = false;
    began.current = performance.now();
    if (made.error) onReport({ kit: "code", turn: made.turn, said: [made.error] });
  });
  const complain = React.useEffectEvent((message: string) => {
    const guilty = trial ?? (before.current && running);
    if (!guilty) return;
    const about = isAbout(message, guilty);
    if (about === false) return;
    if (about === undefined && again !== guilty.turn && performance.now() - failed.current < ECHO) {
      muddled.current = true;
      later(ECHO, () => setAgain(guilty.turn));
      return;
    }
    said.current.push(message);
    if (said.current.length > 1) return;
    later(HEAR_OUT, () => {
      const last = before.current;
      const words = said.current;
      said.current = [];
      failed.current = performance.now();
      setRunning((now) => (now?.turn === guilty.turn ? last : now));
      setJudged(guilty.turn);
      onReport({ kit: "code", turn: guilty.turn, said: words });
    });
  });
  const accept = React.useEffectEvent((turn: number) => {
    if (trial?.turn !== turn || said.current.length) return;
    if (muddled.current) return setAgain(turn);
    before.current = running;
    setRunning(trial);
    onReport({ kit: "code", turn });
    // It stays in its corner for a moment longer: the stage takes over what was compiled there.
    setTimeout(() => setJudged(turn), 100);
    later(2000, () => (before.current = undefined));
  });

  React.useEffect(() => {
    begin();
    return () => clearTimeout(wait.current);
  }, [made, again]);
  React.useEffect(() => {
    let here = true;
    if (first) heardOut(began.current, first.canvas).then(() => here && accept(first.turn));
    return () => void (here = false);
  }, [first]);
  React.useEffect(() => onAuthorError(complain), []);
  // The engine keeps a list of every shader it has met.
  React.useEffect(() => () => unregisterShader(`${(order.ir as ComponentIR).name}_${order.turn}`), [order]);

  return (
    <Rehearsal value={{ running: running as Draft, trial: trial as Draft, take: Number(again === trial?.turn), onReady: (turn, canvas) => setFirst({ turn, canvas }) }}>
      <ShaderDemo key={run} {...props} view={liveViews[props.id as keyof typeof liveViews] as React.ComponentType<Record<string, unknown>>} />
    </Rehearsal>
  );
}
