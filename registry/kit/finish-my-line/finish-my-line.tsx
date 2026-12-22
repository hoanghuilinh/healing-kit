"use client";

import * as React from "react";
import { ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface FinishMyLineProps extends Omit<React.ComponentProps<"textarea">, "value" | "defaultValue" | "children"> {
  /** Gets everything written so far and answers with what could come next. Your model goes here. */
  suggest: (text: string, signal: AbortSignal) => Promise<string>;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Milliseconds of quiet before it asks. */
  delay?: number;
}

const never = () => () => {};
const key = "rounded-md border bg-background px-1.5 py-0.5 font-sans text-xs font-medium text-foreground";

/** A text field that quietly offers the rest of your sentence. Take it with Tab, take one word, or just keep typing. */
export function FinishMyLine({ ref, suggest, value: controlled, defaultValue = "", onValueChange, delay = 420, rows = 5, className, onChange, onKeyDown, onSelect, onFocus, onBlur, ...props }: FinishMyLineProps) {
  const area = React.useRef<HTMLTextAreaElement>(null);
  React.useImperativeHandle(ref, () => area.current!);
  const [own, setOwn] = React.useState(defaultValue);
  const text = controlled ?? own;
  // `whole` is the text with the suggestion already in it. Typing along with it simply uses it up.
  const [offer, setOffer] = React.useState({ id: 0, whole: "", rest: "" });
  const [refused, setRefused] = React.useState<string | null>(null);
  const [end, setEnd] = React.useState(true);
  const [composing, setComposing] = React.useState(false);
  const [taken, setTaken] = React.useState({ id: 0, from: -1 });
  const mac = React.useSyncExternalStore(never, () => /mac|iphone|ipad/i.test(navigator.platform), () => false);
  const hint = React.useId();

  const ask = React.useRef(suggest);
  React.useEffect(() => void (ask.current = suggest));

  const rest = end && offer.whole.length > text.length && offer.whole.startsWith(text) ? offer.whole.slice(text.length) : "";
  const quiet = !end || composing || Boolean(rest) || refused === text || !text.trim();
  React.useEffect(() => {
    if (quiet) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const answer = await ask.current(text, stop.signal);
        if (answer && !stop.signal.aborted) setOffer(({ id }) => ({ id: id + 1, whole: text + answer, rest: answer }));
      } catch {
        // No suggestion is no reason to bother anyone.
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [text, quiet, delay]);

  // Half a word of Japanese or Vietnamese is not worth asking about.
  React.useEffect(() => {
    const node = area.current!;
    const watch = (event: Event) => setComposing(event.type === "compositionstart");
    ["compositionstart", "compositionend"].forEach((name) => node.addEventListener(name, watch));
    return () => ["compositionstart", "compositionend"].forEach((name) => node.removeEventListener(name, watch));
  }, []);

  const take = (piece: string) => {
    const node = area.current!;
    node.focus();
    node.setSelectionRange(text.length, text.length);
    setTaken(({ id }) => ({ id: id + 1, from: text.length }));
    // This way Undo still works, which setting the value would break.
    if (document.execCommand("insertText", false, piece)) return;
    node.setRangeText(piece, text.length, text.length, "end");
    node.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const look = () => {
    const node = area.current!;
    setEnd(document.activeElement !== node || (node.selectionStart === node.value.length && node.selectionEnd === node.value.length));
  };
  const drop = () => setRefused(text);

  const shown = refused === text ? "" : rest;
  const type = "col-start-1 row-start-1 m-0 w-full px-5 pt-4.5 pb-1 font-[inherit] text-[length:inherit] leading-[inherit] tracking-[inherit] whitespace-pre-wrap wrap-break-word";
  // Named after where each word ends, which stays the same while you type along with it.
  const words = Array.from(shown.matchAll(/\s*\S+|\s+$/g), (part) => ({ word: part[0], at: text.length + part.index + part[0].length }));

  return (
    <div data-offer={shown ? "" : undefined} className={cn("group/line w-full rounded-2xl border bg-card text-lg leading-relaxed text-card-foreground focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50", className)}>
      <div className="grid">
        <textarea
          ref={area}
          value={text}
          rows={rows}
          aria-autocomplete="inline"
          aria-describedby={hint}
          {...props}
          onChange={(event) => {
            setOwn(event.target.value);
            onValueChange?.(event.target.value);
            onChange?.(event);
            look();
          }}
          onSelect={(event) => {
            look();
            onSelect?.(event);
          }}
          onFocus={(event) => {
            look();
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setEnd(true);
            onBlur?.(event);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || !shown || event.nativeEvent.isComposing) return;
            if (event.key === "Tab" && !event.shiftKey) {
              event.preventDefault();
              take(shown);
            } else if (event.key === "ArrowRight" && (event.ctrlKey || event.altKey)) {
              event.preventDefault();
              take(shown.match(/^\s*\S+/)?.[0] ?? shown);
            } else if (event.key === "Escape") {
              event.stopPropagation();
              drop();
            }
          }}
          className={cn(type, "resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted-foreground")}
        />
        {/* The same text once more, invisible, so the suggestion starts exactly where the writing stops. */}
        <div aria-hidden className={cn(type, "pointer-events-none")}>
          <span className="text-transparent">{taken.from >= 0 && taken.from < text.length ? text.slice(0, taken.from) : text}</span>
          {taken.from >= 0 && taken.from < text.length && (
            <span key={taken.id} className="rounded-sm bg-primary/0 text-transparent transition-colors duration-900 ease-out motion-reduce:transition-none starting:bg-primary/20">
              {text.slice(taken.from)}
            </span>
          )}
          <wbr />
          {shown && (
            <span
              data-rest=""
              onPointerDown={(event) => event.preventDefault()}
              // The first click only means "let me write here". With the caret already there, it means yes.
              onClick={() => {
                if (document.activeElement === area.current) return take(shown);
                area.current!.focus();
                area.current!.setSelectionRange(text.length, text.length);
              }}
              className="pointer-events-auto cursor-text text-muted-foreground group-focus-within/line:cursor-pointer"
            >
              {words.map(({ word, at }, i) => (
                <span key={`${offer.id}-${at}`} className="transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0" style={{ transitionDelay: `${i * 28}ms` }}>
                  {word}
                </span>
              ))}
            </span>
          )}
          {"\u200b"}
        </div>
      </div>
      {/* Keeps its height, so the field does not jump when an offer comes or goes. */}
      <div className="flex min-h-13 items-center px-5 py-2 text-sm text-muted-foreground opacity-0 transition-opacity duration-200 group-data-offer/line:opacity-100 motion-reduce:transition-none pointer-coarse:px-3">
        <p id={hint} className="flex flex-wrap items-center gap-x-4 gap-y-1 pointer-coarse:sr-only">
          <span>
            <kbd className={key}>Tab</kbd> takes it
          </span>
          <span>
            <kbd className={cn(key, "inline-flex items-center gap-1")}>
              {mac ? "Option" : "Ctrl"} <ArrowRightIcon size={12} aria-label="Right" />
            </kbd>{" "}
            takes one word
          </span>
          <span>
            <kbd className={key}>Esc</kbd> drops it
          </span>
        </p>
        <div className="hidden gap-1 pointer-coarse:flex" inert={!shown}>
          <button type="button" onClick={() => take(shown)} className="h-11 rounded-full bg-secondary px-4 font-medium text-secondary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            Take it
          </button>
          <button type="button" onClick={drop} className="h-11 rounded-full px-4 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            No thanks
          </button>
        </div>
      </div>
      <p role="status" className="sr-only">
        {shown && `Suggestion: ${offer.rest.trim()}`}
      </p>
    </div>
  );
}
