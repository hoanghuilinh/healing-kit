"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface CardDetails {
  /** Digits only. */
  number: string;
  name: string;
  /** Two digits each. */
  month: string;
  year: string;
  code: string;
  /** Such as Visa. Empty while it could still be anything. */
  brand: string;
}

export interface CardOnFileProps extends Omit<React.ComponentProps<"fieldset">, "children"> {
  /** Runs with every change. `complete` turns true once every part checks out. Hand the card to your payment provider, not to your own server: the fields have no name on purpose. */
  onCardChange?: (card: CardDetails, complete: boolean) => void;
  /** Slides the card into its pocket, with just enough showing to know which one it is. */
  saved?: boolean;
  /** Runs when someone wants the card back out. */
  onEdit?: () => void;
  /** A card you already know from an earlier visit, to show in the pocket. */
  known?: { brand: string; last: string; until: string; name?: string };
  /** Words in the corner of the card, such as your name or the name of a bank. */
  issuer?: string;
  /** Background of the card: a color, a gradient or a picture. */
  face?: string;
  /** Color of what is printed on it. */
  ink?: string;
}

type Part = "number" | "name" | "expiry" | "code";

// How each network starts its numbers, and how it groups them on the card.
const networks: [brand: string, starts: RegExp, groups: number[], least: number][] = [
  ["Amex", /^3[47]/, [4, 6, 5], 15],
  ["Diners Club", /^3(0[0-5]|[68])/, [4, 6, 4], 14],
  ["JCB", /^35/, [4, 4, 4, 4], 16],
  ["UnionPay", /^62/, [4, 4, 4, 4, 3], 16],
  ["Discover", /^6(011|4[4-9]|5)/, [4, 4, 4, 4], 16],
  ["Mastercard", /^(5[1-5]|2(22[1-9]|2[3-9]|[3-6]|7[01]|720))/, [4, 4, 4, 4], 16],
  ["Visa", /^4/, [4, 4, 4, 4], 16],
];
const network = (number: string) => networks.find(([, starts]) => starts.test(number)) ?? (["", /^/, [4, 4, 4, 4], 16] as (typeof networks)[number]);
const digits = (text: string) => text.normalize("NFKC").replace(/\D/g, "");

/** Every second digit counts double. A wrong digit, or two that swapped places, breaks the sum. */
const adds = (number: string) => [...number].reverse().reduce((sum, one, i) => sum + (i % 2 ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][+one] : +one), 0) % 10 === 0;

const shape = (part: Part, raw: string, before: string) => {
  if (part === "name") return raw;
  let all = digits(raw);
  if (part === "code") return all.slice(0, 4);
  if (part === "number") {
    const groups = network(all)[2];
    let at = 0;
    return groups.map((size) => all.slice(at, (at += size))).filter(Boolean).join(" ");
  }
  // A browser may fill in 04/2029 or 2029-04.
  if (all.length === 6) all = all.startsWith("20") ? all.slice(4) + all.slice(2, 4) : all.slice(0, 2) + all.slice(4);
  // Nobody has to type the zero of 04.
  if (/^[2-9]/.test(all) || +all.slice(0, 2) > 12 || /^1\s*\//.test(raw)) all = `0${all}`;
  all = all.slice(0, 4);
  return all.length > 2 || (all.length === 2 && raw.length > before.length) ? `${all.slice(0, 2)} / ${all.slice(2)}` : all;
};

const check = (part: Part, value: string, number: string) => {
  const all = digits(value);
  const [brand, , , least] = network(digits(number));
  if (part === "name") return value.trim() ? "" : "Write the name as it is on the card.";
  if (part === "number") return all.length < least ? "This number is too short." : brand !== "UnionPay" && !adds(all) ? "One digit is off in this number." : "";
  if (part === "code") return all.length < (brand === "Amex" ? 4 : 3) ? (brand === "Amex" ? "Four digits, on the front." : "Three digits, on the back.") : "";
  if (all.length < 4 || !+all.slice(0, 2)) return "Two digits for the month, two for the year.";
  const today = new Date();
  return 2000 + +all.slice(2) + +all.slice(0, 2) / 12 < today.getFullYear() + (today.getMonth() + 1) / 12 - 0.001 ? "This card has run out." : "";
};

const order: Part[] = ["number", "name", "expiry", "code"];
const box =
  "w-full min-w-0 rounded-lg bg-transparent outline-none transition-[background-color,box-shadow] placeholder:text-current/80 hover:bg-current/8 focus:bg-current/14 focus:shadow-[0_0_0_2px_currentColor] aria-invalid:bg-white aria-invalid:text-red-700";

/** A payment form in the shape of the card itself. You type where the digits are, and it turns over when it is time for the code. */
export function CardOnFile({ ref, onCardChange, saved = false, onEdit, known, issuer = "", face = "radial-gradient(circle at 88% 118%, #1d6b66 0 46%, transparent 46.3%), #0f3d3e", ink = "#ffffff", className, ...props }: CardOnFileProps) {
  const root = React.useRef<HTMLFieldSetElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const body = React.useRef<HTMLDivElement>(null);
  const edit = React.useRef<HTMLButtonElement>(null);
  const [card, setCard] = React.useState<Record<Part, string>>({ number: "", name: "", expiry: "", code: "" });
  const [wrong, setWrong] = React.useState<{ part: Part; text: string } | null>(null);
  const [turned, setTurned] = React.useState(false);
  const id = React.useId();

  const number = digits(card.number);
  const [brand, , groups] = network(number);
  const front = brand === "Amex";
  const back = turned && !saved;
  const kept = number ? { brand: brand || "Card", last: number.slice(-4), until: card.expiry, name: card.name } : known;

  React.useEffect(() => {
    // Saved with the Enter key: the field is out of reach now, so the focus moves on with the card.
    if (saved && root.current?.contains(document.activeElement)) edit.current?.focus({ preventScroll: true });
  }, [saved]);

  const go = (part: Part) => root.current?.querySelector<HTMLInputElement>(`[data-part=${part}]`)?.focus();
  const turn = (to: boolean) => {
    if (to === turned) return;
    setTurned(to);
    // It backs away a little as it turns, so its near edge never leaves the frame.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    body.current?.animate([{ scale: 1, easing: "ease-out" }, { scale: 0.87, offset: 0.37, easing: "ease-in-out" }, { scale: 1 }], { duration: 640 });
  };

  const write = (event: React.SyntheticEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const part = input.dataset.part as Part;
    // A keyboard that is still putting the characters together gets to finish first.
    if (part !== "name" && (event.nativeEvent as InputEvent).isComposing) return setCard({ ...card, [part]: input.value });
    const caret = input.selectionStart ?? input.value.length;
    const end = caret >= input.value.length;
    const text = shape(part, input.value, card[part]);
    // Spaces come and go, the caret stays behind the same digit.
    let at = end ? text.length : part === "name" ? caret : 0;
    if (!end && part !== "name") for (let left = digits(input.value.slice(0, caret)).length; left > 0 && at < text.length; at++) if (/\d/.test(text[at])) left--;
    const next = { ...card, [part]: text };
    flushSync(() => {
      setCard(next);
      if (wrong?.part === part) setWrong(null);
    });
    input.setSelectionRange(at, at);

    const all = digits(next.number);
    const [name, , sizes] = network(all);
    onCardChange?.(
      { number: all, name: next.name.trim(), month: next.expiry.slice(0, 2), year: next.expiry.slice(5), code: next.code.slice(0, name === "Amex" ? 4 : 3), brand: name },
      order.every((one) => !check(one, next[one], next.number)),
    );
    // On to the next part once this one is full, but only for someone typing at its end.
    const full = part === "number" ? all.length === sizes.reduce((a, b) => a + b, 0) : part === "expiry" && text.length === 7;
    const to = order[order.indexOf(part) + 1];
    if (full && end && text.length > card[part].length && !check(part, text, next.number) && !next[to]) go(to);
  };
  const press = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const part = input.dataset.part as Part;
    const at = input.selectionStart ?? 0;
    if (at !== input.selectionEnd || (event.key !== "Backspace" && event.key !== "Delete")) return;
    if (event.key === "Backspace" && !input.value) {
      const before = order[order.indexOf(part) - 1];
      if (before) event.preventDefault();
      return before && go(before);
    }
    if (part === "name") return;
    // Step over the gap, so the key always takes a digit with it.
    let to = at;
    if (event.key === "Backspace") while (to > 1 && /\D/.test(input.value[to - 1])) to--;
    else while (to < input.value.length && /\D/.test(input.value[to])) to++;
    if (to !== at) input.setSelectionRange(to, to);
  };
  const enter = (event: React.FocusEvent<HTMLInputElement>) => turn(event.currentTarget.dataset.part === "code" && !front);
  const leave = (event: React.FocusEvent<HTMLInputElement>) => {
    const part = event.currentTarget.dataset.part as Part;
    if (part === "code") turn(false);
    const text = card[part] && check(part, card[part], card.number);
    if (text) setWrong({ part, text });
  };
  const on = { onChange: write, onCompositionEnd: write, onKeyDown: press, onFocus: enter, onBlur: leave };
  const field = (part: Part) => ({
    id: `${id}-${part}`,
    "data-part": part,
    value: part === "code" ? card.code.slice(0, front ? 4 : 3) : card[part],
    "aria-invalid": wrong?.part === part || undefined,
    "aria-describedby": wrong?.part === part ? `${id}-note` : undefined,
  });

  const code = (
    <input
      {...on}
      {...field("code")}
      inputMode="numeric"
      autoComplete="cc-csc"
      placeholder={front ? "1234" : "123"}
      className={front ? cn(box, "h-8 px-2 text-right tabular-nums") : "h-full w-18 rounded-lg bg-white px-3 text-center text-lg font-medium tracking-widest text-neutral-950 tabular-nums outline-none placeholder:text-neutral-500 focus:shadow-[0_0_0_3px_#f59e0b] aria-invalid:text-red-700"}
    />
  );
  const label = "block px-2 pb-0.5 text-xs opacity-80";
  const side = "absolute inset-0 overflow-clip rounded-[inherit] backface-hidden [-webkit-backface-visibility:hidden]";

  return (
    <fieldset ref={root} className={cn("@container w-full max-w-100 min-w-0", className)} {...props}>
      <legend className="sr-only">Card details</legend>
      <div className="relative aspect-[1.586] w-full overflow-clip rounded-3xl perspective-[1800px]">
        <div ref={body} inert={saved} className="absolute inset-0 rounded-[inherit] transform-3d">
          <div
            className={cn("absolute inset-0 rounded-[inherit] transition-transform duration-640 ease-[cubic-bezier(0.45,0,0.2,1)] transform-3d motion-reduce:transition-none", saved && "translate-y-[3%] scale-[.93] delay-150")}
            style={{ transform: back ? "rotateY(180deg)" : undefined, color: ink }}
          >
            <div className={cn(side, "flex flex-col justify-between p-[5cqw]")} style={{ background: face, backgroundSize: "cover" }}>
              <div className="flex items-center gap-3 px-2">
                <span aria-hidden className="h-7 w-9.5 rounded-md bg-linear-to-br from-amber-100 via-amber-300 to-amber-500" />
                <span className="truncate text-sm font-medium">{issuer}</span>
                <span key={saved ? "saved" : brand} className="ml-auto shrink-0 text-lg font-semibold tracking-tight italic transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
                  {saved ? `•••• ${kept?.last ?? ""}` : brand}
                </span>
              </div>
              <div>
                <label htmlFor={`${id}-number`} className={label}>
                  Card number
                </label>
                <input {...on} {...field("number")} inputMode="numeric" autoComplete="cc-number" placeholder={groups.slice(0, 4).map((size) => "0".repeat(size)).join(" ")} className={cn(box, "h-11 px-2 text-[clamp(1.25rem,6.5cqw,1.625rem)] tracking-wide tabular-nums")} />
              </div>
              <div className="flex items-end gap-1">
                <div className="min-w-0 flex-1">
                  <label htmlFor={`${id}-name`} className={label}>
                    Name
                  </label>
                  <input {...on} {...field("name")} autoComplete="cc-name" spellCheck={false} placeholder="As printed" className={cn(box, "h-8 px-2")} />
                </div>
                <div className="w-20">
                  <label htmlFor={`${id}-expiry`} className={label}>
                    Expires
                  </label>
                  <input {...on} {...field("expiry")} inputMode="numeric" autoComplete="cc-exp" placeholder="MM / YY" className={cn(box, "h-8 px-2 tabular-nums")} />
                </div>
                <div className="w-14 text-right">
                  {front ? (
                    <>
                      <label htmlFor={`${id}-code`} className={label}>
                        Code
                      </label>
                      {code}
                    </>
                  ) : (
                    // Tab goes to the real field on the back. This is how a pointer gets there.
                    <span aria-hidden onPointerDown={(event) => (event.preventDefault(), go("code"))} className="block cursor-pointer rounded-lg hover:bg-current/8">
                      <span className={label}>Code</span>
                      <span className="flex h-8 items-center justify-end gap-1 px-2">
                        {[0, 1, 2].map((i) => (
                          <span key={i} className={cn("size-2 rounded-full bg-current transition-opacity", card.code.length <= i && "opacity-40")} />
                        ))}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className={cn(side, "rotate-y-180")} style={{ background: face, backgroundSize: "cover" }}>
              <span aria-hidden className="absolute inset-x-0 top-[11%] h-[21%] bg-neutral-950" />
              {!front && (
                <div className="absolute inset-x-[6cqw] top-[43%]">
                  <label htmlFor={`${id}-code`} className="block text-right text-sm">
                    Security code
                  </label>
                  <div className="mt-1.5 flex h-12 justify-end rounded-xl bg-[repeating-linear-gradient(-45deg,#e7e5e4_0_5px,#f5f5f4_5px_10px)] p-1.5">{code}</div>
                  <p className="mt-2.5 text-sm opacity-90">The last three digits by the signature.</p>
                </div>
              )}
            </div>
          </div>
        </div>
        <div
          inert={!saved}
          className={cn("absolute inset-x-0 bottom-0 flex h-[66%] flex-col justify-end drop-shadow-[0_-1px_3px_rgb(0_0_0/.2)] transition-transform duration-600 ease-[cubic-bezier(0.3,1.15,0.4,1)] motion-reduce:transition-none", saved ? "delay-250" : "translate-y-[120%]")}
        >
          <div className="flex h-full items-end gap-4 bg-secondary p-5 text-secondary-foreground [mask:radial-gradient(4.5rem_2.1rem_at_50%_0,#0000_98%,#000)]">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckIcon size={18} className="shrink-0" /> {kept ? `${kept.brand} ending in ${kept.last}` : "Card on file"}
              </p>
              {kept && <p className="mt-0.5 truncate text-sm opacity-80">{[kept.name, kept.until && `until ${kept.until}`].filter(Boolean).join(", ")}</p>}
            </div>
            <button
              ref={edit}
              type="button"
              onClick={() => {
                // The card has to be out of the pocket before anyone can type on it.
                flushSync(() => onEdit?.());
                go("number");
              }}
              className="h-11 shrink-0 rounded-full bg-background px-5 text-sm font-medium text-foreground outline-offset-2 outline-ring focus-visible:outline-3"
            >
              Change
            </button>
          </div>
        </div>
      </div>
      <p id={`${id}-note`} role="status" className="mt-2.5 min-h-5 px-2 text-sm text-destructive">
        {wrong && !saved ? wrong.text : ""}
      </p>
    </fieldset>
  );
}
