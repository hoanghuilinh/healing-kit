"use client";

import * as React from "react";
import { MagnifierIcon, PlusIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface AnswerListItem {
  question: string;
  answer: React.ReactNode;
  /** Other words people may search for. */
  keywords?: string;
}

export interface AnswerListProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  title: React.ReactNode;
  /** Goes under the title, such as a way to reach you. */
  aside?: React.ReactNode;
  items: AnswerListItem[];
  /** Open one at a time. */
  single?: boolean;
  /** Search box over the list. */
  search?: boolean;
  placeholder?: string;
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
const read = (node: React.ReactNode): string =>
  typeof node === "string" || typeof node === "number" ? String(node) : Array.isArray(node) ? node.map(read).join(" ") : React.isValidElement<{ children?: React.ReactNode }>(node) ? read(node.props.children) : "";

/** Questions people ask. Built on native details, so the browser's own find opens the right answer too. */
export function AnswerList({ title, aside, items, single = true, search = true, placeholder = "Search the answers", className, ...props }: AnswerListProps) {
  const id = React.useId();
  const [query, setQuery] = React.useState("");
  const words = plain(query).split(/\s+/).filter(Boolean);
  const found = items.filter((item) => {
    const text = plain(`${item.question} ${item.keywords ?? ""} ${read(item.answer)}`);
    return words.every((word) => text.includes(word));
  });

  return (
    <section aria-labelledby={id} className={cn("@container w-full", className)} {...props}>
      <div className="grid gap-x-16 gap-y-8 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="@3xl:sticky @3xl:top-10 @3xl:self-start">
          <h2 id={id} className="text-4xl font-semibold tracking-tight text-balance">
            {title}
          </h2>
          {aside && <div className="mt-4 text-muted-foreground">{aside}</div>}
          {search && (
            <label className="mt-6 flex h-12 items-center gap-3 rounded-full bg-muted px-5 focus-within:ring-3 focus-within:ring-ring/50">
              <MagnifierIcon size={18} className="shrink-0 text-foreground/75" />
              <span className="sr-only">{placeholder}</span>
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-foreground/70" />
            </label>
          )}
          <p role="status" className="sr-only">
            {query && `${found.length} of ${items.length} questions match`}
          </p>
        </div>
        <div>
          {items.map((item) => (
            <details
              key={item.question}
              name={single ? id : undefined}
              hidden={!found.includes(item)}
              className="group border-b first:border-t [&::details-content]:h-0 [&::details-content]:overflow-y-clip [&::details-content]:opacity-0 [&::details-content]:transition-[height,opacity,content-visibility] [&::details-content]:duration-350 [&::details-content]:ease-[cubic-bezier(0.3,0.9,0.2,1)] [&::details-content]:[transition-behavior:allow-discrete] motion-reduce:[&::details-content]:transition-none open:[&::details-content]:h-auto open:[&::details-content]:opacity-100"
              style={{ interpolateSize: "allow-keywords" } as React.CSSProperties}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-lg py-5 text-lg font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                {item.question}
                <PlusIcon size={20} className="shrink-0 transition-[rotate] duration-300 group-open:rotate-45 motion-reduce:transition-none" />
              </summary>
              <div className="max-w-prose pr-10 pb-6 leading-relaxed text-muted-foreground">{item.answer}</div>
            </details>
          ))}
          {!found.length && (
            <p className="border-y py-6">
              Nothing about “{query}” yet.{" "}
              <button type="button" onClick={() => setQuery("")} className="h-11 rounded-full px-2 font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                Show all questions
              </button>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
