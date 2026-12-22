"use client";

import * as React from "react";
import { XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface TagInputProps extends Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size" | "max"> {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (tags: string[]) => void;
  /** Offered while typing. People can still add their own. */
  suggestions?: string[];
  /** Most tags allowed. */
  max?: number;
  /** Accept only what is in the suggestions. */
  strict?: boolean;
}

/** Field for several short values. Paste a list, reuse suggestions, and never add the same one twice. */
export function TagInput({
  value,
  defaultValue = [],
  onValueChange,
  suggestions = [],
  max = 8,
  strict = false,
  placeholder = "Add a tag",
  className,
  disabled,
  id,
  "aria-label": label = "Tags",
  ref,
  ...props
}: TagInputProps) {
  const [inner, setInner] = React.useState(defaultValue);
  const tags = value ?? inner;
  const [text, setText] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [at, setAt] = React.useState(-1);
  const [armed, setArmed] = React.useState(false);
  const [note, setNote] = React.useState("");
  const base = React.useId();
  const box = React.useRef<HTMLDivElement>(null);
  const field = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => field.current!);
  const full = tags.length >= max;

  const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
  const query = text.trim().toLocaleLowerCase();
  const found = suggestions.filter((s) => !tags.some((t) => same(t, s)) && s.toLocaleLowerCase().includes(query)).slice(0, 6);
  const listed = open && !full && found.length > 0;

  const set = (next: string[]) => {
    setInner(next);
    onValueChange?.(next);
  };
  const add = (raw: string[]) => {
    const next = [...tags];
    let double = "";
    for (const part of raw.map((r) => r.trim().replace(/\s+/g, " ")).filter(Boolean)) {
      const known = suggestions.find((s) => same(s, part));
      const twin = next.find((t) => same(t, part));
      if (twin) double = twin;
      else if (next.length < max && (known || !strict)) next.push(known ?? part);
    }
    if (double) {
      // Point at the one that is already there, in place of an error message.
      const chip = box.current?.querySelector(`[data-tag="${CSS.escape(double)}"]`);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) chip?.animate({ scale: [1, 1.12, 0.98, 1] }, { duration: 320, easing: "ease-out" });
      setNote(`${double} is already added`);
    }
    if (next.length > tags.length) {
      setNote(`Added ${next.slice(tags.length).join(", ")}`);
      set(next);
    }
    setText("");
    setAt(-1);
    setArmed(false);
  };
  const remove = (tag: string) => {
    set(tags.filter((t) => t !== tag));
    setNote(`Removed ${tag}`);
    setArmed(false);
    field.current?.focus();
  };

  return (
    <div className={cn("relative w-full", className)} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && (setOpen(false), setArmed(false))}>
      <div
        ref={box}
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest("button, input")) return;
          event.preventDefault();
          field.current?.focus();
        }}
        className={cn(
          "flex min-h-12 cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-input bg-background p-1.5 text-base transition-shadow",
          "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        {tags.map((tag, i) => (
          <span
            key={tag}
            data-tag={tag}
            className={cn(
              "flex h-9 max-w-full items-center rounded-lg bg-secondary pl-3 text-sm font-medium text-secondary-foreground transition-[background-color,color,opacity,scale] duration-200 motion-reduce:transition-none starting:scale-90 starting:opacity-0",
              armed && i === tags.length - 1 && "bg-primary text-primary-foreground",
            )}
          >
            <span className="truncate">{tag}</span>
            <button type="button" disabled={disabled} aria-label={`Remove ${tag}`} onClick={() => remove(tag)} className="grid size-9 shrink-0 place-items-center rounded-lg opacity-60 outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50">
              <XmarkIcon size={14} />
            </button>
          </span>
        ))}
        <input
          ref={field}
          id={id}
          role="combobox"
          aria-label={label}
          aria-expanded={listed}
          aria-controls={`${base}list`}
          aria-autocomplete="list"
          aria-activedescendant={listed && at >= 0 ? `${base}${at}` : undefined}
          autoComplete="off"
          disabled={disabled}
          readOnly={full}
          value={text}
          placeholder={full ? "" : placeholder}
          onChange={(event) => {
            const next = event.target.value;
            setArmed(false);
            setAt(-1);
            setOpen(true);
            if (/[,;\n]/.test(next)) add(next.split(/[,;\n]/));
            else setText(next);
          }}
          onPaste={(event) => {
            const list = event.clipboardData.getData("text").split(/[,;\n\t]/);
            if (list.length < 2) return;
            event.preventDefault();
            add(list);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Backspace" && !text && tags.length) {
              if (armed) remove(tags[tags.length - 1]);
              else {
                setArmed(true);
                setNote(`Press Backspace again to remove ${tags[tags.length - 1]}`);
              }
            } else if (event.key === "Enter" && (text.trim() || at >= 0)) {
              event.preventDefault();
              add([listed && at >= 0 ? found[at] : text]);
            } else if (event.key === "Escape" && open) {
              event.stopPropagation();
              setOpen(false);
              setArmed(false);
            } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && found.length) {
              event.preventDefault();
              setOpen(true);
              setAt((n) => (n + (event.key === "ArrowDown" ? 1 : n < 0 ? 0 : -1) + found.length) % found.length);
            }
          }}
          className="h-9 min-w-24 flex-1 bg-transparent px-2 outline-none placeholder:text-muted-foreground"
          {...props}
        />
      </div>
      <ul
        id={`${base}list`}
        role="listbox"
        aria-label={`${label}, suggestions`}
        hidden={!listed}
        className="absolute inset-x-0 top-full z-20 mt-2 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg transition-[opacity,translate] duration-150 motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0"
      >
        {found.map((item, i) => (
          <li
            key={item}
            id={`${base}${i}`}
            role="option"
            aria-selected={i === at}
            onPointerDown={(event) => event.preventDefault()}
            onPointerMove={() => setAt(i)}
            onClick={() => add([item])}
            className="flex min-h-10 cursor-pointer items-center rounded-lg px-3 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
          >
            {item}
          </li>
        ))}
      </ul>
      <span role="status" className="sr-only">
        {note}
      </span>
    </div>
  );
}
