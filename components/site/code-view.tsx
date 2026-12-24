"use client";

import * as React from "react";
import { Tabs } from "@base-ui/react/tabs";
import { PenWritingIcon } from "@healing-icons/react";
import dynamic from "next/dynamic";

import type { TagPiece } from "@/lib/controls";
import { escapeHtml, mark } from "@/lib/paint";
import { cn } from "@/lib/utils";

import { CopyButton } from "./copy-button";
import type { LiveCode } from "./use-live-code";
import { useUrl } from "./use-url";

const LiveText = dynamic(() => import("./live-text").then((file) => file.LiveText));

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
  /** The parts of it that somebody can change here. */
  live?: LiveCode;
  onEdit?: () => void;
  /** Takes the place of the name while the code is being changed. */
  head?: React.ReactNode;
}

/** The code is highlighted ahead of time, so only what has been tuned is rewritten here. */
export function CodeView({ html, file, copy, onCopy, values, tag, usage, live, onEdit, head }: CodeViewProps) {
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
      // The space in front of it comes and goes with it, and so does a line with nothing else on it.
      spot.innerHTML = usage ? spot.dataset.usage + mark(usage) : "";
      const line = spot.closest<HTMLElement>(".line")!;
      line.hidden = !line.textContent;
    });

    // A tag can take fewer or more lines once it is tuned. Its first line takes them all, the others step aside.
    const [first, ...rest] = node.querySelectorAll<HTMLElement>("[data-tag]");
    if (!first) return;
    first.dataset.was ??= first.innerHTML;
    first.innerHTML = first.dataset.was;
    first.style.removeProperty("--more");
    rest.forEach((line) => (line.hidden = Boolean(tag)));
    if (!tag) return;
    const was = (part: string) => [...node.querySelectorAll<HTMLElement>(`[data-part="${part}"]`)].map((piece) => piece.innerHTML).join("\n");
    const pad = first.textContent.match(/^ */)![0];
    first.innerHTML = pad + tag.map(({ text, prop, tuned }, i) => (tuned ? mark(text) : i && !prop ? escapeHtml(text) : was(prop ?? "<"))).join("");
    first.style.setProperty("--more", String(first.textContent.split("\n").length - 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, html]);

  const open = live?.editing;
  const button = "h-11 shrink-0 rounded-full px-4 text-label hover:bg-secondary";
  return (
    <div className={cn("overflow-clip rounded-2xl bg-card shadow-work", open && "lg:flex lg:h-full lg:flex-col")}>
      {open ? (
        head
      ) : (
        <div className="flex h-12 items-center border-b pr-1.5 pl-5">
          <span className="mr-auto truncate font-mono text-label text-muted-foreground">{file}</span>
          {live && (
            <button type="button" onClick={onEdit} className={cn(button, "flex items-center gap-2.5")}>
              <PenWritingIcon size={18} />
              Edit
            </button>
          )}
          <CopyButton text={copy} label="Copy" onCopy={onCopy} className={button} />
        </div>
      )}
      <div
        ref={view}
        tabIndex={0}
        role="region"
        aria-label={file}
        onClick={open ? (event) => !(event.target as Element).closest("[data-editing]") && live.stray() : undefined}
        className={cn("overflow-auto py-4 font-mono text-label leading-[1.3125rem] [font-variant-ligatures:none] [&_code]:block [&_code]:w-max [&_code]:min-w-full [&_code]:px-5 [&_pre]:outline-none", open ? "numbered lg:min-h-0 lg:flex-1 lg:overscroll-contain" : "max-h-[36rem]")}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {live && (open || live.edited) && <LiveText live={live} view={view} />}
    </div>
  );
}

/** Component, usage and props, one at a time. The open one is part of the address. */
export function CodeTabs({ tuned, open, code, usage, props }: { tuned: string | false; /** The code has half of the screen, and the rest waits. */ open?: boolean; code: React.ReactNode; usage: React.ReactNode; props?: React.ReactNode }) {
  const [params, patch] = useUrl();
  return (
    <Tabs.Root value={open ? "code" : (params.get("tab") ?? "code")} onValueChange={(next) => patch({ tab: next === "code" ? null : String(next) })} className={open ? "min-w-0 max-lg:order-3 max-lg:mt-4 lg:min-h-0" : "mt-16"}>
      <div className={cn("flex flex-wrap items-center gap-x-6", open && "hidden")}>
        <h2 className="sr-only">{props ? "Code and props" : "Code"}</h2>
        <Tabs.List className="flex gap-1" aria-label={props ? "Code and props" : "Code"}>
          {[["code", "Component"], ["usage", "Usage"], ...(props ? [["props", "Props"]] : [])].map(([key, text]) => (
            <Tabs.Tab key={key} value={key} className="h-11 rounded-full px-4 text-body text-muted-foreground hover:text-foreground data-active:bg-secondary data-active:font-medium data-active:text-foreground">
              {text}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {tuned && <p className="text-label text-muted-foreground">Your {tuned} are already in the code below.</p>}
      </div>
      <Tabs.Panel value="code" keepMounted className={open ? "lg:h-full" : "mt-4"}>{code}</Tabs.Panel>
      <Tabs.Panel value="usage" className="mt-4">{usage}</Tabs.Panel>
      {props && <Tabs.Panel value="props" className="mt-4">{props}</Tabs.Panel>}
    </Tabs.Root>
  );
}
