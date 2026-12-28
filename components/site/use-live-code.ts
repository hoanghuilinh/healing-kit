"use client";

import * as React from "react";

import { changeIn, dialProps, editedIr, editsIn, newRows, pack, partText, realEdits, rulerOf, toggleTry, unpack, writeNumber, type Dial, type Edits, type Live, type LivePart, type Try } from "@/lib/live";
import type { Trouble } from "@/lib/live-trouble";

import { useUndoKeys } from "./keys";
import type { StageOrder, StageReport } from "./preview-stage";
import { patch, useUrl } from "./use-url";

/** Somebody who types gets to finish the word first. */
const TYPING = 250;
/** Changes of one kind that come this close together are one step to undo. */
const PAUSE = 700;
/** Most changes run sooner than this, and need no words. */
const SOON = 450;
/** Longer than this and some places cut a link off. */
const LONGEST = 8000;

const readTrouble = () => import("@/lib/live-trouble").then((file) => file.readTrouble);
type Timer = ReturnType<typeof setTimeout>;
/** Whether the code sits next to the picture. If not, it is further down the page. */
const beside = () => matchMedia("(width >= 64rem)").matches;

/** A place in the code to go to. */
export interface Spot {
  key: string;
  at: [number, number];
  /** Puts the cursor there too. On a phone that brings up the keyboard. */
  focus?: boolean;
  /** Points out what has just changed there. */
  mark?: boolean;
  /** What follows it matters too, so it goes to the upper part of the screen even if it can be seen already. */
  start?: boolean;
  run: number;
}
/** A number somebody has picked up: the picture follows it without waiting for the code. */
export interface Held extends Dial {
  /** What it was when it was picked up. */
  home: string;
  ruler: ReturnType<typeof rulerOf>;
}
interface Asked {
  turn: number;
  edits: Edits;
  dial?: Held;
  /** Only there so that something is on the stage. Nobody asked for it. */
  spare?: boolean;
}
export type LiveCode = ReturnType<typeof useLiveCode>;

/** The shader code of one starter as somebody is changing it. Every change goes to the frame, and the answer says whether it runs. */
export function useLiveCode(live: Live, code: string) {
  const [params] = useUrl();
  const [edits, setEdits] = React.useState<Edits>({});
  const [past, setPast] = React.useState<Edits[]>([]);
  const [undone, setUndone] = React.useState<Edits[]>([]);
  /** The changed code, while the original has its place. */
  const [mine, setMine] = React.useState<Edits>();
  const [packed, setPacked] = React.useState("");
  const [order, setOrder] = React.useState<StageOrder>();
  const [pulled, setPulled] = React.useState<Record<string, number>>({});
  const [state, setState] = React.useState<"fine" | "trying" | "broken">("fine");
  const [trouble, setTrouble] = React.useState<Trouble>();
  const [held, setHeld] = React.useState<Held>();
  const [spot, setSpot] = React.useState<Spot>();
  /** Whether the frame still owes an answer. */
  const [busy, setBusy] = React.useState(false);
  /** Whether the last version that worked is a changed one. If not, it is the original that shows. */
  const [ran, setRan] = React.useState(false);
  /** Whether somebody has just pressed a line that is only there to read. */
  const [strayed, setStrayed] = React.useState(false);

  const turns = React.useRef(0);
  const saves = React.useRef(0);
  const asked = React.useRef<Asked>(undefined);
  /** Whether the number in hand cannot be a setting. Then every step of it is a change of the code. */
  const stiff = React.useRef(false);
  /** Whether anything from here has been on the stage. */
  const stood = React.useRef(false);
  /** Whether the frame has anything to show yet, and the good news that came before it had. */
  const lit = React.useRef(false);
  const early = React.useRef<StageReport>(undefined);
  const last = React.useRef({ what: "", at: 0 });
  const sending = React.useRef<Timer>(undefined);
  const waiting = React.useRef<Timer>(undefined);
  const saving = React.useRef<Timer>(undefined);
  const telling = React.useRef<Timer>(undefined);

  const textOf = (part: LivePart, from = edits) => from[part.key] ?? partText(code, part);
  const partOf = (key: string) => live.parts.find((part) => part.key === key)!;

  const send = (next: Edits, wait: number, more: Partial<Asked> = {}) => {
    clearTimeout(sending.current);
    if (!more.spare) setBusy(true);
    sending.current = setTimeout(() => {
      const turn = ++turns.current;
      asked.current = { turn, edits: next, ...more };
      setOrder({ kit: "code", turn, ir: editedIr(live, code, next, more.dial) });
      clearTimeout(waiting.current);
      if (!more.spare) waiting.current = setTimeout(() => setState("trying"), SOON);
    }, wait);
  };
  const save = (next: Edits) => {
    const run = ++saves.current;
    clearTimeout(saving.current);
    void (Object.keys(next).length ? pack(next) : Promise.resolve("")).then((text) => {
      if (run !== saves.current) return;
      setPacked(text);
      saving.current = setTimeout(() => patch({ code: text.length > LONGEST ? null : text || null }), 400);
    });
  };
  const look = (key: string, at: [number, number], how: Pick<Spot, "focus" | "mark" | "start"> = {}) => setSpot((was) => ({ key, at, ...how, run: (was?.run ?? 0) + 1 }));
  /** Where something has just changed. Going there must not take somebody away from the button they pressed. */
  const show = (key: string, before: string, after: string, focus?: boolean) => {
    if (focus || beside()) look(key, changeIn(before, after), { focus, mark: !focus });
  };

  /** `what` names the change, so that more of the same joins it. No `wait` means that the picture already follows. */
  const change = (next: Edits, { what = "", pause = PAUSE, wait }: { what?: string; pause?: number; wait?: number }) => {
    const real = realEdits(code, live.parts, next);
    const now = performance.now();
    if (!what || what !== last.current.what || now - last.current.at > pause) setPast((list) => [...list, edits].slice(-200));
    last.current = { what, at: now };
    setUndone([]);
    setMine(undefined);
    setEdits(real);
    save(real);
    if (wait === undefined) setRan(Object.keys(real).length > 0);
    else send(real, wait);
  };
  const step = (from: Edits[], setFrom: typeof setPast, to: Edits[], setTo: typeof setPast, focus?: boolean) => {
    const next = from.at(-1);
    if (!next) return;
    setFrom(from.slice(0, -1));
    setTo([...to, edits]);
    last.current.what = "";
    setMine(undefined);
    setHeld(undefined);
    setEdits(next);
    save(next);
    send(next, 0);
    const part = live.parts.find((part) => textOf(part) !== textOf(part, next));
    if (part) show(part.key, textOf(part), textOf(part, next), focus);
  };
  const undo = (focus?: boolean) => step(past, setPast, undone, setUndone, focus);
  const redo = (focus?: boolean) => step(undone, setUndone, past, setPast, focus);
  const editing = params.has("edit");
  // The settings next to the code are no part of it.
  const elsewhere = () => document.activeElement?.closest("[aria-label=Settings]");
  useUndoKeys({ undo: () => elsewhere() || undo(), redo: () => elsewhere() || redo() }, editing);

  /** Picks up a number, and moves it if that is what it was picked up for. */
  const hold = (key: string, at: number, word: string) => {
    const dial: Held = { key, at, word, home: word, ruler: rulerOf(word) };
    stiff.current = false;
    last.current.what = "";
    setHeld(dial);
    setPulled(dialProps(dial));
    send(edits, 0, { dial });
    return dial;
  };
  const pull = (value: number, dial = held) => {
    if (!dial) return;
    const word = value === dial.ruler.value ? dial.home : writeNumber(dial.home, value, dial.ruler.step);
    const text = textOf(partOf(dial.key));
    const next = { ...dial, word };
    setHeld(next);
    setPulled(dialProps(next));
    change({ ...edits, [dial.key]: text.slice(0, dial.at) + word + text.slice(dial.at + dial.word.length) }, { what: `pull ${dial.key} ${dial.at}`, pause: Infinity, wait: stiff.current ? 60 : undefined });
  };
  const letGo = () => {
    if (!held) return;
    last.current.what = "";
    setHeld(undefined);
    send(edits, 0);
  };

  const hear = (report: StageReport): void => {
    if (report.kit === "live") {
      lit.current = true;
      if (early.current) hear(early.current);
      return;
    }
    const ask = asked.current;
    if (report.kit !== "code" || report.turn !== ask?.turn) return;
    // The words wait for the picture.
    if (!report.said && !lit.current) return void (early.current = report);
    clearTimeout(waiting.current);
    if (!report.said) {
      if (ask.spare) return;
      setBusy(false);
      stood.current = true;
      setTrouble(undefined);
      // A number in hand has moved on since this was sent, and the picture with it.
      setRan(Object.keys(ask.dial ? edits : ask.edits).length > 0);
      return setState("fine");
    }
    if (ask.dial) {
      stiff.current = true;
      return send(edits, 0);
    }
    const said = report.said;
    void readTrouble().then((read) => {
      if (asked.current?.edits !== ask.edits) return;
      setBusy(false);
      setTrouble(read(said, live, code, ask.edits));
      setState("broken");
    });
    // A link to code that never ran: the original has to do until it is mended.
    if (!stood.current) send({}, 0, { spare: true, edits: ask.edits });
    stood.current = true;
  };

  const start = React.useEffectEvent((found: Edits, open: boolean) => {
    const part = live.parts.find(({ key }) => key in found) ?? live.parts[0];
    if (open && beside()) look(part.key, changeIn(partText(code, part), found[part.key] ?? ""), { start: true });
    if (!Object.keys(found).length) return;
    setEdits(found);
    save(found);
    send(found, 0);
  });
  React.useEffect(() => {
    const asked = new URLSearchParams(location.search);
    void unpack(asked.get("code") ?? "", code, live.parts).then((found) => start(found, asked.has("edit")));
    const [timers, run] = [[sending, waiting, saving, telling], saves];
    return () => {
      timers.forEach((timer) => clearTimeout(timer.current));
      run.current++;
    };
  }, [code, live]);

  /** Where each run of changed lines begins. */
  const changes = React.useMemo(
    () =>
      live.parts
        .filter(({ key }) => key in edits)
        .flatMap((part) => {
          const found = newRows(partText(code, part).split("\n"), edits[part.key].split("\n"));
          return [...found].filter((row) => !found.has(row - 1)).map((row) => ({ key: part.key, row }));
        }),
    [live, code, edits],
  );

  return {
    parts: live.parts,
    tries: live.tries,
    code,
    editing,
    /** Whether the code is anything other than the original now, and the way back and forth between the two. */
    edited: Object.keys(edits).length > 0,
    mine: Boolean(mine),
    swap: () => {
      if (!mine && !Object.keys(edits).length) return;
      setHeld(undefined);
      change(mine ?? {}, { wait: 0 });
      if (!mine) setMine(edits);
    },
    state,
    busy,
    trouble,
    ran,
    hear,
    orders: (order ? [order, { kit: "dial", props: pulled }] : []) as StageOrder[],
    /** The changed parts, for the file that is copied. */
    spans: editsIn(live.parts, edits),
    edits,
    changes,
    textOf,
    spot,
    look,
    undo: past.length ? undo : null,
    redo: undone.length ? redo : null,
    write: (key: string, text: string, what: string, caret?: [number, number]) => {
      setHeld(undefined);
      change({ ...edits, [key]: text }, { what: what && `${what} ${key}`, wait: TYPING });
      if (caret) look(key, caret, { focus: true });
    },
    /** On, off, or not to be had because somebody has changed that line. */
    tried: (one: Try) => {
      const text = textOf(partOf(one.part));
      return text.includes(one.to) ? "on" : toggleTry(one, live.tries, text) === null ? "gone" : "off";
    },
    /** Makes the repair that comes with the trouble, unless that line has moved on since. */
    mend: (focus?: boolean) => {
      const { part = "", mend } = trouble ?? {};
      if (state !== "broken" || !mend) return;
      const before = textOf(partOf(part));
      const rows = before.split("\n");
      if (rows[mend.line] !== mend.was) return;
      const after = rows.with(mend.line, mend.row).join("\n");
      setHeld(undefined);
      change({ ...edits, [part]: after }, { wait: 0 });
      // The cursor goes behind the word that was mended, not into it.
      const [, last] = changeIn(before, after);
      const end = last + /^\w*/.exec(after.slice(last))![0].length;
      if (focus) look(part, [end, end], { focus, mark: true });
      else show(part, before, after);
    },
    toggle: (one: Try) => {
      const before = textOf(partOf(one.part));
      const next = toggleTry(one, live.tries, before);
      if (next === null) return;
      setHeld(undefined);
      change({ ...edits, [one.part]: next }, { wait: 0 });
      show(one.part, before, next);
    },
    strayed,
    stray: () => {
      letGo();
      setStrayed(true);
      clearTimeout(telling.current);
      telling.current = setTimeout(() => setStrayed(false), 4000);
    },
    held,
    hold,
    pull,
    letGo,
    /** Moves the number at a place by a few steps. */
    nudge: (key: string, at: number, word: string, steps: number) => {
      const dial = held?.key === key && held.at === at ? held : hold(key, at, word);
      pull(Math.max(0, Number.parseFloat(dial.word) + steps * dial.ruler.step), dial);
    },
    /** Whether all of it fits in an address, and that address, without the way in to the code. */
    fits: packed.length <= LONGEST,
    link: () => {
      const url = new URL(location.href);
      url.searchParams.delete("edit");
      if (packed) url.searchParams.set("code", packed);
      else url.searchParams.delete("code");
      return url.href;
    },
    open: () => {
      patch({ edit: "1", tab: null });
      void readTrouble();
      if (beside()) look(live.parts[0].key, [0, 0], { focus: matchMedia("(pointer: fine)").matches, start: true });
    },
    close: () => {
      letGo();
      setSpot(undefined);
      patch({ edit: null });
    },
  };
}
