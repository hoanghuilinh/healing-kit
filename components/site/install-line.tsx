"use client";

import * as React from "react";

import { command, REPO, RUNNERS, type Runner } from "@/lib/site";

import { CopyButton } from "./copy-button";
import { useStored } from "./use-url";

/** The install command, in the package manager the reader picked last. */
export function InstallLine({ slug, onCopy }: { slug: string | string[]; onCopy?: () => void }) {
  const [runner, setRunner] = useStored<Runner>("runner", "npm");
  return (
    <div className="rounded-2xl bg-secondary p-1.5">
      <div role="group" aria-label="Package manager" className="flex">
        {(Object.keys(RUNNERS) as Runner[]).map((name) => (
          <button key={name} type="button" aria-pressed={runner === name} onClick={() => setRunner(name)} className="h-9 rounded-full px-3 text-label text-muted-foreground hover:text-foreground aria-pressed:font-medium aria-pressed:text-foreground max-lg:h-11">
            {name}
          </button>
        ))}
        <CopyButton iconOnly text={() => command(slug, runner)} label="Copy install command" done="Command copied" onCopy={onCopy} className="ml-auto size-9 rounded-full hover:bg-background max-lg:size-11" />
      </div>
      <code className="block px-3 pt-0.5 pb-2.5 font-mono text-label leading-relaxed break-words">
        {RUNNERS[runner]}{" "}
        {[slug].flat().map((name) => (
          <React.Fragment key={name}>
            <span className="whitespace-nowrap">{REPO}/</span>
            <wbr />
            <span className="whitespace-nowrap">{name}</span>{" "}
          </React.Fragment>
        ))}
      </code>
    </div>
  );
}
