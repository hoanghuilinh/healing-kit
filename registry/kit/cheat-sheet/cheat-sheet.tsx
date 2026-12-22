"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, CommandIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Shortcut {
  label: string;
  /** Such as "Mod+K", "Shift+Mod+Z", or "G I" for one key after the other. Mod is Command on a Mac and Ctrl elsewhere. */
  keys: string;
}

export interface CheatSheetProps extends React.ComponentProps<"button"> {
  groups: { title: string; items: Shortcut[] }[];
  heading?: string;
  /** Opens it from anywhere on the page, except while someone is typing. */
  hotkey?: string;
  /** Draw a keyboard above the list. Narrow screens only get the list. */
  board?: boolean;
}

/** An American keyboard: what each key says, and what it says with Shift. The browser may know the one that is really there. */
const LEGENDS: Record<string, string> = { Minus: "-_", Equal: "=+", BracketLeft: "[{", BracketRight: "]}", Backslash: "\\|", Semicolon: ";:", Quote: "'\"", Comma: ",<", Period: ".>", Slash: "/?" };
[..."!@#$%^&*()"].forEach((sign, i) => (LEGENDS[`Digit${(i + 1) % 10}`] = `${(i + 1) % 10}${sign}`));
const letters = (row: string) => [...row].map((letter) => `Key${letter}`).join(" ");
const rows = (mac: boolean) =>
  [
    `Escape Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace:2`,
    `Tab:1.5 ${letters("QWERTYUIOP")} BracketLeft BracketRight Backslash:1.5`,
    `CapsLock:1.75 ${letters("ASDFGHJKL")} Semicolon Quote Enter:2.25`,
    `ShiftLeft:2.25 ${letters("ZXCVBNM")} Comma Period Slash ShiftRight:2.75`,
    `${mac ? "ControlLeft:1.25 AltLeft:1.25 MetaLeft:1.5 Space:5.5 MetaRight:1.5 AltRight" : "ControlLeft:1.5 MetaLeft:1.25 AltLeft:1.25 Space:5.5 AltRight:1.25 ControlRight:1.25"} ArrowLeft ArrowUp/ArrowDown ArrowRight`,
  ].map((row) => row.split(" ").map((key) => ({ codes: key.split(":")[0].split("/"), wide: Number(key.split(":")[1] ?? 1) })));

const arrows: Record<string, React.ReactNode> = {
  ArrowUp: <ArrowUpIcon size={13} title="Up" />,
  ArrowDown: <ArrowDownIcon size={13} title="Down" />,
  ArrowLeft: <ArrowLeftIcon size={13} title="Left" />,
  ArrowRight: <ArrowRightIcon size={13} title="Right" />,
};
const named = (key: string, mac: boolean): React.ReactNode =>
  arrows[key] ??
  ({ Mod: mac ? <CommandIcon size={13} title="Command" /> : "Ctrl", Meta: mac ? <CommandIcon size={13} title="Command" /> : "Win", Control: "Ctrl", Alt: mac ? "Option" : "Alt", Enter: mac ? "Return" : "Enter", Backspace: mac ? "Delete" : "Backspace", Escape: "Esc", CapsLock: "Caps", Space: "Space" }[key] ?? key);

/** Both systems have their own way to line them up: Ctrl Shift K here, Shift Command K there. */
const sorted = (keys: string[], mac: boolean) => {
  const order = mac ? ["Control", "Alt", "Shift", "Meta", "Mod"] : ["Mod", "Control", "Meta", "Alt", "Shift"];
  return keys.toSorted((a, b) => (order.indexOf(a) + 1 || 9) - (order.indexOf(b) + 1 || 9));
};
const side = (code: string) => code.replace(/(Shift|Control|Alt|Meta)(Left|Right)/, "$1");
const never = () => () => {};
const onMac = () => /mac|iphone|ipad/i.test(navigator.platform);
const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Every shortcut on one sheet. Look one up by its name, or by pressing it and seeing what it does. */
export function CheatSheet({ groups, heading = "Keyboard shortcuts", hotkey = "?", board = true, children, className, ...props }: CheatSheetProps) {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  /** The keys someone is asking about. */
  const [asked, setAsked] = React.useState<string[]>([]);
  const [held, setHeld] = React.useState<string[]>([]);
  const [row, setRow] = React.useState("");
  const [layout, setLayout] = React.useState<Record<string, string>>({});
  const guess = React.useSyncExternalStore(never, onMac, () => false);
  const [picked, setPicked] = React.useState<boolean>();
  const mac = picked ?? guess;
  const id = React.useId();
  const field = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== hotkey || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || typing(event.target)) return;
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [hotkey]);

  React.useEffect(() => {
    if (!open) return;
    let here = true;
    const { keyboard } = navigator as Navigator & { keyboard?: { getLayoutMap?: () => Promise<Iterable<[string, string]>> } };
    keyboard?.getLayoutMap?.().then(
      (map) => here && setLayout(Object.fromEntries(map)),
      () => {},
    );
    return () => void (here = false);
  }, [open]);

  const legend = (code: string): [string, string?] => {
    const [plain, shifted] = LEGENDS[code] ?? (code.startsWith("Key") ? code.slice(3) : "");
    const real = layout[code]?.toUpperCase();
    return real && real !== plain ? [real] : [plain, shifted];
  };
  const everyRow = rows(mac);
  const signs = everyRow.flat().flatMap(({ codes }) => codes.filter((code) => /^(Key|Digit)/.test(code) || code in LEGENDS));
  /** Which keys on the board a shortcut needs. */
  const needs = (keys: string) =>
    keys.split(/[ +]/).flatMap((key) => {
      if (key === "Mod") return [mac ? "Meta" : "Control"];
      const plain = signs.find((code) => legend(code)[0] === key.toUpperCase());
      if (plain) return [plain];
      const shifted = signs.find((code) => legend(code)[1] === key);
      return shifted ? ["Shift", shifted] : [key];
    });

  const query = text.trim().toLowerCase();
  const shown = groups
    .map((group) => ({
      ...group,
      items: group.items.filter(({ label, keys }) => {
        if (asked.length) return asked.every((code) => needs(keys).includes(code));
        return !query || label.toLowerCase().includes(query) || keys.toLowerCase().split(/[ +]/).includes(query);
      }),
    }))
    .filter((group) => group.items.length);
  const found = shown.flatMap((group) => group.items);
  const all = groups.flatMap((group) => group.items);
  const used = new Set(all.flatMap((item) => needs(item.keys)));
  const about = all.find((item) => item.keys === row) ?? (found.length === 1 ? found[0] : undefined);
  const lit = new Set([...held, ...asked, ...(about ? needs(about.keys) : [])]);

  const reset = () => {
    setText("");
    setAsked([]);
  };
  const down = (event: React.KeyboardEvent) => {
    const code = side(event.code);
    const main = !/^(Shift|Control|Alt|Meta)$/.test(code);
    const mods = [event.metaKey && "Meta", event.ctrlKey && "Control", event.altKey && "Alt", event.shiftKey && "Shift"].filter((one) => one !== false);
    setHeld(main ? [...mods, code] : mods);
    if (event.key === "Backspace" && asked.length) reset();
    // Plain letters are for the search field. A key with a modifier is a question.
    if (!main || !(event.metaKey || event.ctrlKey || event.altKey)) return;
    // Pasting and selecting in the field still work.
    if (text && /^Key[ACVXZ]$/.test(code)) return;
    event.preventDefault();
    // It is only a question, so the page behind does not get to answer it.
    event.stopPropagation();
    setText("");
    setAsked([...mods, code]);
  };
  const up = (event: React.KeyboardEvent) => {
    const code = side(event.code);
    // A Mac does not tell when a letter comes up while Command is down.
    setHeld(code === "Meta" ? [] : held.filter((one) => one !== code));
  };

  const caps = (keys: string) =>
    keys.split(" ").map((chord, i) => (
      <React.Fragment key={i}>
        {i > 0 && <span className="px-0.5 text-xs text-muted-foreground">then</span>}
        {sorted(chord.split("+"), mac).map((key) => (
          <kbd key={key} className="grid h-6 min-w-6 place-items-center rounded-md bg-muted px-1.5 font-sans text-xs font-medium">
            {named(key, mac)}
          </kbd>
        ))}
      </React.Fragment>
    ));

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next, details) => {
        // Escape takes back the question first, and closes after that.
        if (!next && details.reason === "escape-key" && (text || asked.length)) {
          details.cancel();
          return reset();
        }
        setOpen(next);
        setHeld([]);
        setRow("");
        if (next) reset();
      }}
    >
      <Dialog.Trigger className={cn("inline-flex h-10 items-center gap-2.5 rounded-full border bg-background pr-2 pl-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50", className)} {...props}>
        {children ?? (
          <>
            Shortcuts
            <kbd className="grid size-6 place-items-center rounded-full bg-muted font-sans text-xs">{hotkey}</kbd>
          </>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          initialFocus={field}
          onKeyDown={down}
          onKeyUp={up}
          onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setHeld([])}
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100svh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-4xl -translate-1/2 flex-col overflow-hidden rounded-3xl border bg-popover text-popover-foreground shadow-2xl outline-none transition-[opacity,scale] duration-250 ease-[cubic-bezier(0.2,0.9,0.3,1)] data-ending-style:scale-97 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none"
        >
          <div className="flex items-center gap-3 px-5 pt-4 pb-3 sm:px-6">
            <Dialog.Title className="mr-auto text-lg font-semibold tracking-tight">{heading}</Dialog.Title>
            <fieldset className="flex rounded-full bg-muted p-0.5 text-sm max-sm:hidden">
              <legend className="sr-only">Show the keys of</legend>
              {["Mac", "Windows"].map((name, i) => (
                <label key={name} className="cursor-pointer rounded-full px-3 py-1 text-secondary-foreground/75 has-checked:bg-background has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-ring">
                  <input type="radio" name={id} checked={mac === !i} onChange={() => setPicked(!i)} className="sr-only" />
                  {name}
                </label>
              ))}
            </fieldset>
            <Dialog.Close aria-label="Close" className="-mr-1.5 grid size-9 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <XmarkIcon size={18} />
            </Dialog.Close>
          </div>
          {board && (
            // The list says all of this in words, so this is only for the eyes and the mouse.
            <div aria-hidden className="@container hidden px-5.5 pb-3 select-none md:block">
              {everyRow.map((keys, y) => (
                <div key={y} className="flex h-[min(5.4cqw,7svh)]">
                  {keys.map(({ codes, wide }) => (
                    <div key={codes[0]} className="flex min-w-0 flex-col" style={{ flex: `${wide} 1 0` }}>
                      {codes.map((code) => {
                        const key = side(code);
                        const [plain, shifted] = legend(code);
                        const on = lit.has(key);
                        return (
                          <div key={code} className={cn("min-h-0 flex-1 p-0.5", used.has(key) && "cursor-pointer")} onClick={() => used.has(key) && (setText(""), setAsked(asked.includes(key) ? asked.filter((one) => one !== key) : [...asked, key]))}>
                            <div
                              className={cn(
                                "flex size-full items-center justify-center gap-1 rounded-[0.5rem] text-xs font-medium transition-[background-color,color,translate,box-shadow] duration-100 motion-reduce:transition-none",
                                on
                                  ? "translate-y-0.5 bg-primary text-primary-foreground"
                                  : used.has(key)
                                    ? "bg-secondary text-foreground shadow-[0_2px_0_color-mix(in_oklab,var(--foreground)_18%,var(--popover))] hover:bg-accent"
                                    : "text-muted-foreground/60 inset-ring-1 inset-ring-border",
                              )}
                            >
                              {plain ? (
                                <>
                                  {plain}
                                  {shifted && <span className="opacity-60">{shifted}</span>}
                                </>
                              ) : (
                                named(key, mac)
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
          <div className="mx-5 flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30 sm:mx-6">
            {sorted(asked, mac).map((code) => (
              <kbd key={code} className="grid h-6 min-w-6 shrink-0 place-items-center rounded-md bg-primary px-1.5 font-sans text-xs font-medium text-primary-foreground">
                {legend(code)[0] || named(code, mac)}
              </kbd>
            ))}
            <input
              ref={field}
              value={text}
              onChange={(event) => {
                setAsked([]);
                setText(event.target.value);
              }}
              aria-label="Find a shortcut"
              placeholder={asked.length ? "" : "Type a word, or press the keys"}
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
            />
            {(text || asked.length > 0) && (
              <button type="button" onClick={() => (reset(), field.current!.focus())} className="rounded-md px-1.5 py-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                Clear
              </button>
            )}
          </div>
          <div tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-5 outline-none sm:px-6 md:h-70 md:flex-none">
            <div className="gap-x-10 sm:columns-2 md:columns-3">
              {shown.map((group) => (
                <section key={group.title} aria-label={group.title} className="mb-5 break-inside-avoid">
                  <p className="pb-1 text-sm text-muted-foreground">{group.title}</p>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item.label} onPointerEnter={() => setRow(item.keys)} onPointerLeave={() => setRow("")} className="-mx-2 flex min-h-9 items-center gap-3 rounded-lg px-2 text-sm hover:bg-accent">
                        <span className="mr-auto">{item.label}</span>
                        <span className="flex shrink-0 items-center gap-1">{caps(item.keys)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            {!found.length && <p className="py-10 text-center text-muted-foreground">{asked.length ? "Those keys do nothing here. They are free." : `Nothing here is called “${text.trim()}”.`}</p>}
          </div>
          <span role="status" className="sr-only">
            {(text || asked.length > 0) && (found.length === 1 ? found[0].label : `${found.length} shortcuts`)}
          </span>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
