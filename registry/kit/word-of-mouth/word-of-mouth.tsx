"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface WordOfMouthQuote {
  text: string;
  name: string;
  /** Who they are, such as a job or a town. */
  role?: string;
  photo?: string;
  /** Topic to the exact words in `text` that speak about it. */
  about: { [topic: string]: string | undefined };
}

export interface WordOfMouthProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: React.ReactNode;
  quotes: WordOfMouthQuote[];
  /** Topic to start on. Leave out to show everything. */
  defaultTopic?: string;
  /** Word for the button that shows them all. */
  allLabel?: string;
  /** Any CSS color for the marker. Text stays readable on about a third of it. */
  marker?: string;
  /** Milliseconds for the quotes to change places. */
  duration?: number;
}

/** Testimonials people can question. Pick a topic: quotes about it come first, with the words that matter marked. */
export function WordOfMouth({ title, quotes, defaultTopic, allLabel = "Everything", marker = "#f59e0b", duration = 500, className, style, ...props }: WordOfMouthProps) {
  const [topic, setTopic] = React.useState<string | null>(defaultTopic ?? null);
  const list = React.useRef<HTMLUListElement>(null);
  const before = React.useRef<Map<Element, DOMRect> | null>(null);
  const topics = React.useMemo(() => [...new Set(quotes.flatMap((quote) => Object.keys(quote.about)))], [quotes]);
  const order = topic ? [...quotes].sort((a, b) => Number(topic in b.about) - Number(topic in a.about)) : quotes;

  const ask = (next: string | null) => {
    before.current = new Map([...list.current!.children].map((item) => [item, item.getBoundingClientRect()]));
    setTopic(next);
  };

  // Every quote slides from where it was to where it is now.
  React.useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!was || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [item, from] of was) {
      const to = item.getBoundingClientRect();
      const [x, y] = [from.left - to.left, from.top - to.top];
      if (x || y) item.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration, easing: "cubic-bezier(0.3, 0.9, 0.2, 1)" });
    }
  }, [topic, duration]);

  return (
    <section className={cn("@container/quotes w-full", className)} style={{ "--ink": `color-mix(in oklab, ${marker} 32%, transparent)`, ...style } as React.CSSProperties} {...props}>
      <h2 className="text-3xl font-semibold tracking-tight text-balance @3xl/quotes:text-4xl">{title}</h2>
      <div role="group" aria-label="Topic" className="mt-6 flex flex-wrap gap-1.5">
        {[null, ...topics].map((name) => {
          const count = name ? quotes.filter((quote) => name in quote.about).length : quotes.length;
          return (
            <button
              key={name ?? ""}
              type="button"
              aria-pressed={topic === name}
              onClick={() => topic !== name && ask(name)}
              className="flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {name ?? allLabel}
              <span className="opacity-75">{count}</span>
            </button>
          );
        })}
      </div>
      <ul ref={list} className="mt-6 columns-1 gap-4 @2xl/quotes:columns-2 @5xl/quotes:columns-3">
        {order.map((quote) => {
          const words = topic ? quote.about[topic] : undefined;
          const at = words ? quote.text.indexOf(words) : -1;
          return (
            <li key={quote.name} className={cn("relative mb-4 break-inside-avoid", at >= 0 && "z-1")}>
              <figure className={cn("rounded-2xl border bg-card p-5 text-card-foreground transition-colors duration-300 motion-reduce:transition-none", topic && at < 0 && "border-transparent bg-transparent text-muted-foreground")}>
                <blockquote className={cn("leading-7 text-pretty transition-colors duration-300 motion-reduce:transition-none", at >= 0 && "text-muted-foreground")}>
                  {at < 0 ? (
                    quote.text
                  ) : (
                    <>
                      {quote.text.slice(0, at)}
                      <mark key={topic} className="bg-transparent bg-[linear-gradient(var(--ink),var(--ink))] bg-size-[100%_100%] bg-no-repeat box-decoration-clone px-0.5 font-medium text-foreground transition-[background-size] delay-200 duration-600 ease-out motion-reduce:transition-none starting:bg-size-[0%_100%]">
                        {words}
                      </mark>
                      {quote.text.slice(at + words!.length)}
                    </>
                  )}
                </blockquote>
                <figcaption className="mt-4 flex items-center gap-3 text-sm">
                  {quote.photo ? (
                    <img src={quote.photo} alt="" className="size-10 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden className="grid size-10 place-items-center rounded-full bg-secondary font-semibold text-secondary-foreground">
                      {quote.name[0]}
                    </span>
                  )}
                  <span>
                    <span className="block font-medium">{quote.name}</span>
                    {quote.role && <span className="block text-muted-foreground">{quote.role}</span>}
                  </span>
                </figcaption>
              </figure>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
