"use client";

import * as React from "react";
import { ArrowsExpandXIcon, MobileIcon, MonitorIcon, MoonIcon, SunIcon, TabletIcon } from "@healing-icons/react";
import Link from "next/link";

import { resolve, tuneSource, tuneUsage, writeProps, type Control, type Spots } from "@/lib/controls";
import { literal } from "@/lib/jsx.mjs";
import { cn } from "@/lib/utils";

import { CodeTabs, CodeView } from "./code-view";
import { CopyButton } from "./copy-button";
import { InstallLine } from "./install-line";
import { picture } from "./load";
import { Stage, tool } from "./stage";
import { Tune, useTuning } from "./tune";
import { useDark, useTaken } from "./use-url";
import type { TileEntry } from "./work";

export interface BenchData {
  entry: TileEntry & { description: string; category: string; categoryName: string };
  facts: string;
  controls: Control[];
  spots: Spots;
  code: string;
  codeHtml: string;
  usage: string;
  usageSpots: Spots;
  usageHtml: string;
  needs: string[];
  /** Other kit components this file imports. */
  parts: { slug: string; title: string }[];
}

const WIDTHS = [
  { key: "", label: "Fit the frame", icon: ArrowsExpandXIcon },
  { key: "1280", label: "Desktop, 1280 px", icon: MonitorIcon },
  { key: "768", label: "Tablet, 768 px", icon: TabletIcon },
  { key: "375", label: "Phone, 375 px", icon: MobileIcon },
];

/** Everything you do with one component: watch it, tune it, take it. */
export function Bench({ data, children }: { data: BenchData; children: React.ReactNode }) {
  const { entry, controls } = data;
  const tuning = useTuning(controls);
  const { params, patch, values, changed } = tuning;
  const siteDark = useDark();
  const [taken, take] = useTaken();

  const width = params.get("w") ?? "";
  const dark = params.has("theme") ? params.get("theme") === "dark" : siteDark;
  const props = Object.fromEntries(changed.map((c) => [c.prop, resolve(c, values[c.prop])]));
  const literals = Object.fromEntries(Object.entries(props).map(([prop, value]) => [prop, literal(value)]));
  const { here, more } = writeProps(data.usageSpots, props);
  const source = () => tuneSource(data.code, data.spots, props);

  return (
    <>
      <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Stage
          title={entry.title}
          src={`/preview/${entry.slug}`}
          still={(["light", "dark"] as const).map((theme) => <img key={theme} {...picture("/thumbs", entry.slug, theme)} sizes="(min-width: 1024px) 60vw, 100vw" alt="" loading={theme === "light" ? "eager" : "lazy"} className={cn("absolute inset-0 size-full object-cover", theme === "light" ? "dark:hidden" : "not-dark:hidden")} />)}
          orders={[{ kit: "props", props }, { kit: "theme", dark }]}
          width={width}
          onWidth={(w) => patch({ w })}
          left={
            <div role="group" aria-label="Preview width" className="flex max-lg:hidden">
              {WIDTHS.map(({ key, label, icon: Icon }) => (
                <button key={label} type="button" title={label} aria-label={label} aria-pressed={width === key} onClick={() => patch({ w: key || null })} className={tool}>
                  <Icon size={19} />
                </button>
              ))}
            </div>
          }
          tools={
            <button type="button" title={dark ? "Show on light" : "Show on dark"} aria-label={dark ? "Show on light" : "Show on dark"} onClick={() => patch({ theme: !dark === siteDark ? null : dark ? "light" : "dark" })} className={cn(tool, "max-lg:-ml-3")}>
              {dark ? <SunIcon size={19} /> : <MoonIcon size={19} />}
            </button>
          }
        />

        <aside className="relative">
          <Heading {...entry} taken={taken.has(entry.slug)} from={{ href: `/components?category=${entry.category}`, text: entry.categoryName }} facts={data.facts} />
          <div className="mt-6 max-lg:hidden"><CopyCode text={source} tuned={changed.length > 0} onCopy={() => take(entry.slug)} /></div>
          <div className="mt-3"><InstallLine slug={entry.slug} onCopy={() => take(entry.slug)} /></div>
          <Needs slug={entry.slug} packages={data.needs} parts={data.parts} />
          <Tune controls={controls} tuning={tuning} undo={tuning.undo} />
        </aside>
      </div>

      <CodeTabs
        tuned={changed.length > 0 && "settings"}
        code={<CodeView html={data.codeHtml} values={literals} file={`components/ui/${entry.slug}.tsx`} copy={source} onCopy={() => take(entry.slug)} />}
        usage={<CodeView html={data.usageHtml} values={here} usage={more} file="The example in the frame above" copy={() => tuneUsage(data.usage, data.usageSpots, props)} />}
        props={children}
      />
      <CopyBar><CopyCode text={source} tuned={changed.length > 0} onCopy={() => take(entry.slug)} /></CopyBar>
    </>
  );
}

export function Heading({ title, kind, description, facts, from, taken }: { title: string; kind: string; description: string; facts: string; from: { href: string; text: string }; taken: boolean }) {
  return (
    <>
      <Link href={from.href} className="inline-flex min-h-11 items-center text-label text-muted-foreground underline-offset-4 hover:text-foreground hover:underline lg:min-h-0">
        {from.text}
      </Link>
      <h1 className="text-title font-medium">
        {title}
        {taken && <span role="img" aria-label="You have taken this one" title="You have taken this one" className="ml-3 inline-block size-3 rounded-full bg-dot align-middle motion-safe:animate-in motion-safe:zoom-in-0 motion-safe:duration-200" />}
      </h1>
      <p className="mt-1 text-body text-muted-foreground first-letter:uppercase">{kind}</p>
      <p className="mt-3 text-body text-pretty">{description}</p>
      <p className="mt-2 text-label text-muted-foreground">{facts}</p>
    </>
  );
}

export function CopyCode({ text, tuned, label = tuned ? "Copy tuned code" : "Copy code", onCopy, className }: { text: () => string; tuned: boolean; label?: string; onCopy: () => void; className?: string }) {
  return <CopyButton text={text} label={label} done="Copied, paste it in" onCopy={onCopy} className={cn("h-12 w-full rounded-full bg-primary text-body font-medium text-primary-foreground hover:bg-primary/85", className)} />;
}

/** On a phone the copy button stays within reach of the thumb. */
export function CopyBar({ children }: { children: React.ReactNode }) {
  return <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">{children}</div>;
}

export function Needs({ slug, packages, parts }: { slug: string; packages: string[]; parts: { slug: string; title: string }[] }) {
  const line = `npm i ${packages.join(" ")}`;
  return (
    <div className="mt-3 text-label text-muted-foreground">
      {parts.length > 0 && (
        <p className="mb-2">
          Made with{" "}
          {parts.map((part, i) => (
            <React.Fragment key={part.slug}>
              {i > 0 && (i === parts.length - 1 ? " and " : ", ")}
              <Link href={`/components/${part.slug}`} className="text-foreground underline underline-offset-4">{part.title}</Link>
            </React.Fragment>
          ))}
          . The command brings {parts.length > 1 ? "them" : "it"} along.
        </p>
      )}
      <p>
        Copying by hand? Paste into <code className="font-mono whitespace-nowrap text-foreground">ui/{slug}.tsx</code>
        {parts.length > 0 && (parts.length > 1 ? ", copy the others too" : ", copy the other one too")}
        {packages.length ? " and run" : ". Nothing else to install."}
      </p>
      {packages.length > 0 && (
        <p className="flex items-center justify-between gap-2">
          <code className="font-mono text-foreground">{line}</code>
          <CopyButton iconOnly text={line} label={`Copy ${line}`} className="-my-1 mr-1.5 size-9 shrink-0 rounded-full hover:bg-secondary max-lg:size-11" />
        </p>
      )}
    </div>
  );
}
