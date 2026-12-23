"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { CheckIcon, ChevronDownIcon, LanguageIcon, MagnifierIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface Tongue {
  /** As in the lang attribute: "en", "pt-BR". */
  code: string;
  /** Its name in its own words. Left out, the browser knows it. */
  name?: string;
  /** A letter that belongs to it, in place of a flag. */
  letter?: string;
  /** How much of the site is in this language, from 0 to 1. */
  done?: number;
}

export interface MotherTongueProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  languages: Tongue[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (code: string) => void;
  /** Called with the language to show for now, while somebody looks around. In the end that is the chosen one. */
  onTry?: (code: string) => void;
  /** Names the button and the list, in the language of the page. */
  label?: string;
  /** Shows that every name works, not only the English one. */
  placeholder?: string;
  /** Shown when there is no such language. */
  empty?: string;
  /** Says how much of the site is in a language. */
  partly?: (percent: number) => string;
}

/** Letters people know their language by. */
const LETTERS: Record<string, string> = { ar: "ع", cs: "Ř", da: "Ø", de: "ß", el: "Ω", en: "A", es: "Ñ", fa: "پ", fi: "Ä", fr: "Ç", he: "ש", hi: "अ", hu: "Ő", id: "I", it: "È", ja: "あ", ko: "한", nb: "Å", nl: "Ĳ", pl: "Ł", pt: "Ã", ro: "Ț", ru: "Я", sv: "Å", th: "ก", tr: "Ğ", uk: "Ї", vi: "Ư", zh: "文", "zh-CN": "简", "zh-Hans": "简", "zh-Hant": "繁", "zh-HK": "繁", "zh-TW": "繁" };

const base = (code: string) => code.split("-")[0];
const same = (a: string, b: string) => a === b || base(a) === base(b);
const letter = (one: Tongue) => one.letter ?? LETTERS[one.code] ?? LETTERS[base(one.code)] ?? own(one).charAt(0);

const books = new Map<string, Intl.DisplayNames | null>();
/** What a language is called in another one. */
function named(code: string, inside: string) {
  if (!books.has(inside)) {
    try {
      books.set(inside, new Intl.DisplayNames([inside], { type: "language", fallback: "none" }));
    } catch {
      books.set(inside, null);
    }
  }
  try {
    return books.get(inside)?.of(code) ?? "";
  } catch {
    return "";
  }
}

const own = (one: Tongue) => {
  const name = one.name ?? (named(one.code, one.code) || one.code);
  return name.charAt(0).toLocaleUpperCase(one.code) + name.slice(1);
};

/** Without its accents, because not every keyboard has them. */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/ı/g, "i")
    .trim();

const never = () => () => {};
const spoken = () => navigator.languages.join();

/** A language switcher for people who cannot read the page yet. */
export function MotherTongue({ languages, value, defaultValue, onValueChange, onTry, label = "Language", placeholder = "Japanese, japonais, 日本語", empty = "Not here yet", partly = (percent) => `${percent}% done`, className, ...props }: MotherTongueProps) {
  const id = React.useId();
  const popup = React.useRef<HTMLDivElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const [mine, setMine] = React.useState(defaultValue ?? languages[0]?.code);
  const [before, setBefore] = React.useState<string>();
  const [open, setOpen] = React.useState(false);
  const [dir, setDir] = React.useState<string>();
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(-1);
  const wanted = React.useSyncExternalStore(never, spoken, () => "")
    .split(",")
    .filter(Boolean);

  const code = value ?? mine;
  const now = languages.find((one) => one.code === code) ?? languages[0];
  // Beside the button: the language they came from, or the first one of theirs that the site speaks.
  const first = wanted.map((want) => languages.find((one) => one.code === want) ?? languages.find((one) => same(one.code, want))).find(Boolean);
  const other = languages.find((one) => one.code === before) ?? first;

  const words = plain(open ? query : "");
  const list = languages.flatMap((one) => {
    const name = named(one.code, code);
    if (!words) return [{ one, name }];
    // The name in every language of the site, and in those of the visitor.
    const names = [own(one), name, ...["en", ...wanted, ...languages.map((other) => other.code)].map((inside) => named(one.code, inside)), one.code];
    const hit = names.find((text) => plain(text).startsWith(words) || plain(text).includes(` ${words}`));
    return hit === undefined ? [] : [{ one, name: hit === own(one) || hit === one.code ? name : hit }];
  });
  const at = active < 0 ? (words ? 0 : list.findIndex(({ one }) => one === now)) : Math.min(active, list.length - 1);

  // The page tries on whatever is lit up, but not everything the pointer passes on its way.
  const trying = (open && list[at]?.one.code) || code;
  const told = React.useRef(code);
  const tell = React.useEffectEvent(() => {
    if (told.current === trying) return;
    told.current = trying;
    onTry?.(trying);
  });
  React.useEffect(() => {
    const rest = setTimeout(tell, 80);
    return () => clearTimeout(rest);
  }, [trying]);

  const go = (next: string) => {
    if (next !== code) setBefore(code);
    setMine(next);
    setOpen(false);
    onValueChange?.(next);
  };
  const keys = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    const way = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, number[]>)[event.key];
    if (event.key === "Enter" && list[at]) {
      event.preventDefault();
      return go(list[at].one.code);
    }
    // In the middle of a word, left and right belong to the word.
    if (!way || (way[0] && query)) return;
    event.preventDefault();
    // By where things are, so that it is right for any number of columns, and from right to left as well.
    const boxes = Array.from(popup.current?.querySelectorAll("[role=option]") ?? [], (one) => one.getBoundingClientRect());
    const here = boxes[at];
    if (!here) return;
    const far = boxes.map((box) => {
      const [x, y] = [box.x - here.x, box.y - here.y];
      const along = x * way[0] + y * way[1];
      return along > 4 ? along + Math.abs(x * way[1] + y * way[0]) * 9 : Infinity;
    });
    const next = far.indexOf(Math.min(...far));
    if (far[next] === Infinity) return;
    setActive(next);
    popup.current?.querySelectorAll("[role=option]")[next]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className={cn("flex items-center text-sm font-medium", className)} {...props}>
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setQuery("");
          setActive(-1);
          // The list hangs outside the page, where it would not know which way the page reads.
          if (button.current) setDir(getComputedStyle(button.current).direction);
        }}
      >
        <Popover.Trigger ref={button} className="flex h-11 items-center gap-2 rounded-full px-3 outline-none hover:bg-foreground/6 focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-foreground/6">
          <LanguageIcon title={label} className="size-5" />
          <span lang={now.code} suppressHydrationWarning>
            {own(now)}
          </span>
          <ChevronDownIcon aria-hidden className="-ml-0.5 size-4 opacity-60" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner align="end" sideOffset={6} collisionPadding={12} className="z-50">
            <Popover.Popup
              ref={popup}
              lang={code}
              dir={dir}
              className="flex max-h-[min(30rem,var(--available-height))] w-160 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) flex-col rounded-3xl border bg-popover text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none"
            >
              <Popover.Title className="sr-only">{label}</Popover.Title>
              <label className="flex h-13 shrink-0 items-center gap-3 border-b border-border px-4">
                <MagnifierIcon aria-hidden className="size-5 text-muted-foreground" />
                <input
                  role="combobox"
                  aria-label={label}
                  aria-expanded
                  aria-controls={`${id}-list`}
                  aria-activedescendant={list[at] && `${id}-${list[at].one.code}`}
                  aria-autocomplete="list"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(-1);
                  }}
                  onKeyDown={keys}
                  placeholder={placeholder}
                  className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                />
              </label>
              <ul id={`${id}-list`} role="listbox" aria-label={label} onPointerLeave={() => setActive(-1)} className="grid min-h-0 grid-cols-1 gap-1 overflow-y-auto overscroll-contain p-2 sm:grid-cols-3">
                {list.map(({ one, name }, i) => (
                  <li
                    key={one.code}
                    id={`${id}-${one.code}`}
                    role="option"
                    aria-selected={i === at}
                    aria-current={one === now || undefined}
                    onPointerMove={(event) => event.pointerType === "mouse" && i !== at && setActive(i)}
                    onClick={() => go(one.code)}
                    className="group flex cursor-pointer items-center gap-3 rounded-[1.25rem] p-2 text-start aria-selected:bg-muted"
                  >
                    <span aria-hidden lang={one.code} className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-lg font-semibold group-aria-selected:bg-foreground group-aria-selected:text-background">
                      {letter(one)}
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="flex items-center gap-1.5">
                        <span lang={one.code} dir="auto" className="truncate text-base font-medium">
                          {own(one)}
                        </span>
                        {one === now && <CheckIcon aria-hidden className="size-4 shrink-0" />}
                      </span>
                      <span className="block truncate text-[0.8125rem] font-normal text-foreground/70">
                        {name !== own(one) && name}
                        {one.done !== undefined && one.done < 1 && (
                          <>
                            {name !== own(one) && ", "}
                            <bdi>{partly(Math.round(one.done * 100))}</bdi>
                          </>
                        )}
                      </span>
                    </span>
                  </li>
                ))}
                {!list.length && (
                  <li role="option" aria-selected={false} aria-disabled className="p-4 text-muted-foreground sm:col-span-3">
                    {empty}
                  </li>
                )}
              </ul>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      {other && other !== now && (
        <>
          <span aria-hidden className="mx-1 h-4 w-px bg-foreground/20" />
          <button type="button" lang={other.code} suppressHydrationWarning onClick={() => go(other.code)} className="h-11 rounded-full px-3 outline-none hover:bg-foreground/6 focus-visible:ring-3 focus-visible:ring-ring/50">
            {own(other)}
          </button>
        </>
      )}
    </div>
  );
}
