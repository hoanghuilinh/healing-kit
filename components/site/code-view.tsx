"use client";

import * as React from "react";
import { Tabs } from "@base-ui/react/tabs";

import type { TagPiece } from "@/lib/controls";

import { CopyButton } from "./copy-button";
import { useUrl } from "./use-url";

/** Marks what has been tuned. A value over several lines is marked line by line, without the space before it. */
const mark = (text: string) => text.split("\n").map((line, i, all) => `${/^ */.exec(line)![0]}<span data-tuned${all.length > 1 ? '="many"' : ""}>${escape(line.trimStart())}</span>`).join("\n");
const escape = (text: string) => text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

interface CodeViewProps {
  html: string;
  file: string;
  copy: () => string;
  onCopy?: () => void;
  /** Tuned defaults, by prop, already written as code. */
  values?: Record<string, string>;
  /** The tuned JSX tag, in pieces. */
  tag?: TagPiece[];
  /** Props to write into the marked place of the example. */
  usage?: string;
}

/** The code is highlighted ahead of time, so only what has been tuned is rewritten here. */
export function CodeView({ html, file, copy, onCopy, values, tag, usage }: CodeViewProps) {
  const view = React.useRef<HTMLDivElement>(null);
  const key = JSON.stringify([values, tag, usage]);

  React.useEffect(() => {
    const node = view.current!;
    node.querySelectorAll<HTMLElement>("[data-spot]").forEach((spot) => {
      const text = values?.[spot.dataset.spot!];
      spot.dataset.was ??= spot.innerHTML;
      if (text === undefined) {
        spot.innerHTML = spot.dataset.was;
        delete spot.dataset.tuned;
      } else {
        spot.textContent = text;
        spot.dataset.tuned = "";
      }
    });
    node.querySelectorAll<HTMLElement>("[data-usage]").forEach((spot) => {
      spot.textContent = usage ?? "";
      if (usage) spot.dataset.tuned = "";
      else delete spot.dataset.tuned;
    });

    // A tag can take fewer or more lines once it is tuned. Its first line takes them all, the others step aside.
    const [first, ...rest] = node.querySelectorAll<HTMLElement>("[data-tag]");
    if (!first) return;
    first.dataset.was ??= first.innerHTML;
    first.innerHTML = first.dataset.was;
    rest.forEach((line) => (line.hidden = Boolean(tag)));
    if (!tag) return;
    const was = (part: string) => [...node.querySelectorAll<HTMLElement>(`[data-part="${part}"]`)].map((piece) => piece.innerHTML).join("\n");
    const pad = first.textContent.match(/^ */)![0];
    first.innerHTML = pad + tag.map(({ text, prop, tuned }, i) => (tuned ? mark(text) : i && !prop ? escape(text) : was(prop ?? "<"))).join("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, html]);

  return (
    <div className="overflow-hidden rounded-2xl bg-card shadow-work">
      <div className="flex h-12 items-center border-b pr-1.5 pl-5">
        <span className="truncate font-mono text-label text-muted-foreground">{file}</span>
        <CopyButton text={copy} label="Copy" onCopy={onCopy} className="ml-auto h-11 rounded-full px-4 text-label hover:bg-secondary" />
      </div>
      <div ref={view} tabIndex={0} role="region" aria-label={file} className="max-h-[36rem] overflow-auto py-4 font-mono text-label leading-relaxed [&_code]:block [&_code]:w-max [&_code]:min-w-full [&_code]:px-5 [&_pre]:outline-none" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

/** Component, usage and props, one at a time. The open one is part of the address. */
export function CodeTabs({ tuned, code, usage, props }: { tuned: boolean; code: React.ReactNode; usage: React.ReactNode; props: React.ReactNode }) {
  const [params, patch] = useUrl();
  return (
    <Tabs.Root value={params.get("tab") ?? "code"} onValueChange={(next) => patch({ tab: next === "code" ? null : String(next) })} className="mt-16">
      <div className="flex flex-wrap items-center gap-x-6">
        <h2 className="sr-only">Code and props</h2>
        <Tabs.List className="flex gap-1" aria-label="Code and props">
          {[["code", "Component"], ["usage", "Usage"], ["props", "Props"]].map(([key, text]) => (
            <Tabs.Tab key={key} value={key} className="h-11 rounded-full px-4 text-body text-muted-foreground hover:text-foreground data-active:bg-secondary data-active:font-medium data-active:text-foreground">
              {text}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {tuned && <p className="text-label text-muted-foreground">Your settings are already in the code below.</p>}
      </div>
      <Tabs.Panel value="code" keepMounted className="mt-4">{code}</Tabs.Panel>
      <Tabs.Panel value="usage" className="mt-4">{usage}</Tabs.Panel>
      <Tabs.Panel value="props" className="mt-4">{props}</Tabs.Panel>
    </Tabs.Root>
  );
}
