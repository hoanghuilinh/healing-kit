"use client";

import * as React from "react";
import { CheckIcon, EyeIcon, EyeSlashIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface StrongWordProps extends Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "type"> {
  label?: string;
  value?: string;
  defaultValue?: string;
  /** Gets the password, and whether it reached the goal. */
  onValueChange?: (value: string, strong: boolean) => void;
  /** Strength it has to reach, in bits. 50 holds for years, 65 for longer than anyone will try. */
  goal?: number;
  /** Things people know about this person, such as their name and email. Using them adds almost nothing. */
  known?: string[];
  /** Offers to write a password. */
  suggest?: boolean;
}

const COMMON = ["password", "passwort", "matkhau", "letmein", "welcome", "iloveyou", "sunshine", "princess", "football", "baseball", "superman", "batman", "dragon", "monkey", "master", "shadow", "michael", "jordan", "summer", "winter", "spring", "autumn", "flower", "cookie", "secret", "computer", "internet", "freedom", "whatever", "starwars", "admin", "login", "hello", "love", "test", "user", "pass"];
const RUNS = ["abcdefghijklmnopqrstuvwxyz", "01234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm", "azertyuiop"];
const PLAIN: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };

/** How much each character adds, in bits, and the one thing most worth changing. */
function weigh(word: string, known: string[]) {
  const low = word.toLowerCase();
  const plain = low.replace(/[013457@$!]/g, (sign) => PLAIN[sign]);
  const bits: number[] = Array.from(low, (sign, i) => (/[a-z]/.test(sign) ? (word[i] === sign ? 4.2 : 4.8) : /\d/.test(sign) ? 3.3 : 5.2));
  let advice = "";
  const cut = (from: number, length: number, total: number, why: string) => {
    for (let i = from; i < from + length; i++) bits[i] = Math.min(bits[i], total / length);
    advice ||= why;
  };
  for (const name of known.flatMap((one) => one.toLowerCase().split(/[^\p{L}\p{N}]+/u)).filter((one) => one.length > 2)) {
    for (let at = low.indexOf(name); at >= 0; at = low.indexOf(name, at + 1)) cut(at, name.length, 2, `"${word.slice(at, at + name.length)}" is yours, so it is tried first.`);
  }
  for (const one of COMMON) {
    for (let at = plain.indexOf(one); at >= 0; at = plain.indexOf(one, at + 1)) cut(at, one.length, 5, `"${word.slice(at, at + one.length)}" is one of the first words anyone tries.`);
  }
  for (let i = 0; i < low.length; i++) {
    let size = 1;
    while (low[i + size] === low[i]) size++;
    if (size > 2) cut(i + 1, size - 1, 1, `The same "${word[i]}" again adds almost nothing.`);
    for (const run of RUNS) {
      for (const line of [run, Array.from(run).reverse().join("")]) {
        const at = line.indexOf(low[i]);
        let long = 1;
        while (at >= 0 && at + long < line.length && low[i + long] === line[at + long]) long++;
        if (long > 2) cut(i, long, 4, `"${word.slice(i, i + long)}" runs in order, so it adds very little.`);
      }
    }
    if (/^(19|20)\d\d/.test(low.slice(i))) cut(i, 4, 5, `Years like ${low.slice(i, i + 4)} are quick to guess.`);
    const part = low.slice(i, i + 3);
    if (part.length === 3 && low.indexOf(part) < i) cut(i, 3, 2, "Repeating a piece does not make it stronger.");
  }
  return { bits, total: bits.reduce((sum, one) => sum + one, 0), advice };
}

/** Time to guess it, at ten billion tries a second. Empty when nobody will live to see it. */
function wait(bits: number) {
  let left = 2 ** bits / 2e10;
  if (left < 1) return "right away";
  for (const [name, size] of [["second", 60], ["minute", 60], ["hour", 24], ["day", 365], ["year", 1000]] as const) {
    if (left < size) return `in ${Math.round(left) || 1} ${name}${Math.round(left) > 1 ? "s" : ""}`;
    left /= size;
  }
  return left < 1000 ? `in ${Math.round(left) || 1} thousand years` : "";
}

/** Four short made-up words and digits. Easy to read out, long to guess. */
function invent() {
  const [hard, soft] = ["bcdfghjkmnprstvz", "aeiou"];
  const roll = crypto.getRandomValues(new Uint32Array(16));
  const pick = (from: string, at: number) => from[roll[at] % from.length];
  return [0, 4, 8, 12].map((at) => pick(hard, at) + pick(soft, at + 1) + pick(hard, at + 2) + (2 + (roll[at + 3] % 8))).join("-");
}

/** A new password, with a post under each character for how much it adds. Lazy ones stay flat, and it says why. */
export function StrongWord({ label = "New password", value, defaultValue = "", onValueChange, goal = 50, known = [], suggest = true, className, id: given, disabled, onKeyUp, ...props }: StrongWordProps) {
  const made = React.useId();
  const id = given ?? made;
  const [inner, setInner] = React.useState(defaultValue);
  const word = value ?? inner;
  const [shown, setShown] = React.useState(false);
  const [caps, setCaps] = React.useState(false);
  const { bits, total, advice } = weigh(word, known);
  const strong = total >= goal;

  const set = (next: string) => {
    setInner(next);
    onValueChange?.(next, weigh(next, known).total >= goal);
  };

  const line = caps
    ? "Caps Lock is on."
    : !word
      ? "Three or four odd words work well. Spaces are fine."
      : strong
        ? wait(total)
          ? `Someone would guess it ${wait(total)}. Good.`
          : "Nobody is going to guess this one."
        : `Someone could guess it ${wait(total)}. ${advice || (word.length < 5 ? "Keep going." : "A few more letters would help the most.")}`;

  // Reading every keystroke out loud is noise. It waits until you stop.
  const [said, setSaid] = React.useState("");
  React.useEffect(() => {
    const clock = setTimeout(() => setSaid(word || caps ? line : ""), 900);
    return () => clearTimeout(clock);
  }, [line, word, caps]);

  const posts = Math.max(16, bits.length);
  return (
    <div className={cn("w-full max-w-sm", className)}>
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {suggest && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              let next = invent();
              while (weigh(next, known).advice) next = invent();
              set(next);
              setShown(true);
            }}
            className="-mr-3 h-11 rounded-full px-3 text-sm font-medium underline underline-offset-4 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Write one for me
          </button>
        )}
      </div>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          value={word}
          onChange={(event) => set(event.target.value)}
          onKeyUp={(event) => {
            onKeyUp?.(event);
            setCaps(event.getModifierState("CapsLock"));
          }}
          aria-describedby={`${id}line`}
          className={cn("h-12 w-full rounded-xl border border-input bg-background pr-13 pl-4 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60", shown && "font-mono")}
          {...props}
        />
        <button
          type="button"
          aria-pressed={shown}
          aria-label="Show password"
          onClick={() => setShown(!shown)}
          className="absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-xl text-foreground/75 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {shown ? <EyeSlashIcon size={20} /> : <EyeIcon size={20} />}
        </button>
      </div>

      <div aria-hidden className="mt-3 flex h-8 items-end gap-1 px-1">
        {Array.from({ length: posts }, (_, i) => (
          <span
            key={i}
            className={cn("max-w-3 min-w-0.5 flex-1 origin-bottom rounded-full transition-[height,background-color] duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] motion-reduce:transition-none", i >= bits.length ? "bg-foreground/12" : strong ? "bg-primary" : "bg-foreground/45")}
            style={{ height: i < bits.length ? `${Math.max(14, (bits[i] / 5.2) * 100)}%` : 4 }}
          />
        ))}
        <span className={cn("ml-auto grid size-6 shrink-0 place-items-center self-center rounded-full bg-primary text-primary-foreground transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.3,1.7,0.5,1)] motion-reduce:transition-none", !strong && "scale-50 opacity-0")}>
          <CheckIcon size={16} />
        </span>
      </div>
      <p id={`${id}line`} className="mt-2.5 min-h-10 text-sm leading-5 text-pretty text-muted-foreground">
        {line}
      </p>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
