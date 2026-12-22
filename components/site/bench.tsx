"use client";

import * as React from "react";
import { Tabs } from "@base-ui/react/tabs";
import { ArrowsExpandDiagonalIcon, ArrowsExpandXIcon, MobileIcon, MonitorIcon, MoonIcon, RefreshClockwiseIcon, SunIcon, TabletIcon, UndoIcon } from "@healing-icons/react";
import Link from "next/link";

import { literal, parse, resolve, tuneSource, tuneUsage, writeProps, type Control, type Spots, type Value } from "@/lib/controls";
import { cn } from "@/lib/utils";

import { CopyButton } from "./copy-button";
import { InstallLine } from "./install-line";
import { Knob } from "./knobs";
import type { StageOrder, StageReport } from "./preview-stage";
import { picture, whenIdle } from "./load";
import { useDark, useTaken, useUrl } from "./use-url";
import type { TileEntry } from "./work";

export interface BenchData {
  entry: TileEntry & { description: string; category: string; categoryName: string };
  facts: string;
  controls: Control[];
  spots: Spots;
  code: string;
  codeHtml: string;
  usage: string;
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
const tool = "grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground aria-pressed:text-foreground aria-pressed:bg-secondary";

/** Everything you do with one component: watch it, tune it, take it. */
export function Bench({ data, children }: { data: BenchData; children: React.ReactNode }) {
  const { entry, controls } = data;
  const [params, patch] = useUrl();
  const siteDark = useDark();
  const [taken, take] = useTaken();

  const values = React.useMemo(() => Object.fromEntries(controls.map((c) => [c.prop, parse(c, params.get(c.prop))])), [controls, params]);
  const tuned = controls.filter((c) => values[c.prop] !== c.default);
  const literals = Object.fromEntries(tuned.map((c) => [c.prop, literal(c, values[c.prop])]));
  const props = Object.fromEntries(tuned.map((c) => [c.prop, resolve(c, values[c.prop])]));
  const written = writeProps(controls, values);

  const copyCode = <CopyButton text={() => tuneSource(data.code, data.spots, literals)} label={tuned.length ? "Copy tuned code" : "Copy code"} done="Copied, paste it in" onCopy={() => take(entry.slug)} className="h-12 w-full rounded-full bg-primary text-body font-medium text-primary-foreground hover:bg-primary/85" />;
  const set = (control: Control, value: Value) => patch({ [control.prop]: value === control.default ? null : String(value) });

  return (
    <>
      <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Stage slug={entry.slug} title={entry.title} props={props} width={params.get("w") ?? ""} dark={params.has("theme") ? params.get("theme") === "dark" : siteDark} siteDark={siteDark} patch={patch} />

        <aside className="relative">
          <Link href={`/components?category=${entry.category}`} className="inline-flex min-h-11 items-center text-label text-muted-foreground underline-offset-4 hover:text-foreground hover:underline lg:min-h-0">
            {entry.categoryName}
          </Link>
          <h1 className="text-title font-medium">
            {entry.title}
            {taken.has(entry.slug) && <span role="img" aria-label="You have taken this one" title="You have taken this one" className="ml-3 inline-block size-3 rounded-full bg-dot align-middle motion-safe:animate-in motion-safe:zoom-in-0 motion-safe:duration-200" />}
          </h1>
          <p className="mt-1 text-body text-muted-foreground first-letter:uppercase">{entry.kind}</p>
          <p className="mt-3 text-body text-pretty">{entry.description}</p>
          <p className="mt-2 text-label text-muted-foreground">{data.facts}</p>

          <div className="mt-6 max-lg:hidden">{copyCode}</div>
          <div className="mt-3"><InstallLine slug={entry.slug} onCopy={() => take(entry.slug)} /></div>
          <Needs slug={entry.slug} packages={data.needs} parts={data.parts} />

          {controls.length > 0 && (
            <section aria-label="Settings" className="mt-6 border-t pt-4">
              <div className="flex h-9 items-center justify-between">
                <h2 className="text-body font-medium">Tune it</h2>
                <button type="button" disabled={!tuned.length} onClick={() => patch(Object.fromEntries(controls.map((c) => [c.prop, null])))} className="flex h-11 items-center gap-1.5 rounded-full px-2 text-label hover:text-foreground disabled:invisible">
                  <UndoIcon size={15} />
                  Reset
                </button>
              </div>
              <div className="mt-2 space-y-1">
                {controls.map((control) => (
                  <Knob key={control.prop} control={control} value={values[control.prop]} onChange={(value) => set(control, value)} />
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>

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
          {tuned.length > 0 && <p className="text-label text-muted-foreground">Your settings are already in the code below.</p>}
        </div>
        <Tabs.Panel value="code" keepMounted className="mt-4">
          <CodeView html={data.codeHtml} literals={literals} file={`components/ui/${entry.slug}.tsx`} copy={() => tuneSource(data.code, data.spots, literals)} onCopy={() => take(entry.slug)} />
        </Tabs.Panel>
        <Tabs.Panel value="usage" className="mt-4">
          <CodeView html={data.usageHtml} usage={written} file="The example in the frame above" copy={() => tuneUsage(data.usage, written)} />
        </Tabs.Panel>
        <Tabs.Panel value="props" className="mt-4">
          {children}
        </Tabs.Panel>
      </Tabs.Root>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">{copyCode}</div>
    </>
  );
}

function Needs({ slug, packages, parts }: { slug: string; packages: string[]; parts: { slug: string; title: string }[] }) {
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

function Stage({ slug, title, props, width, dark, siteDark, patch }: { slug: string; title: string; props: Record<string, unknown>; width: string; dark: boolean; siteDark: boolean; patch: (changes: Record<string, string | null>) => void }) {
  const wall = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef<HTMLDivElement>(null);
  const screen = React.useRef<HTMLIFrameElement>(null);
  const [awake, setAwake] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [room, setRoom] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const sent = JSON.stringify(props);

  React.useEffect(() => {
    const resize = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    resize.observe(wall.current!);
    const listen = (event: MessageEvent<StageReport>) => {
      if (event.source === screen.current?.contentWindow && event.data?.kit === "ready") setReady(true);
    };
    window.addEventListener("message", listen);
    // The picture is already there. The live demo loads once the page itself has settled.
    const stop = whenIdle(() => setAwake(true), 1200);
    return () => {
      stop();
      resize.disconnect();
      window.removeEventListener("message", listen);
    };
  }, []);

  const order = (message: StageOrder) => screen.current?.contentWindow?.postMessage(message, location.origin);
  React.useEffect(() => {
    if (ready) order({ kit: "props", props: JSON.parse(sent) });
  }, [ready, sent]);
  React.useEffect(() => {
    if (ready) order({ kit: "theme", dark });
  }, [ready, dark]);

  const asked = Math.min(1600, Math.max(280, Number(width) || 0));
  const fixed = Boolean(Number(width)) && room > 0;
  const scale = fixed ? Math.min(1, room / asked) : 1;
  const shown = fixed ? asked * scale : room;
  const resizeTo = (next: number) => patch({ w: next >= room - 8 ? null : String(Math.round(Math.max(280, next))) });

  return (
    <div className="relative min-w-0">
      <div aria-hidden className="spotlight pointer-events-none absolute -inset-x-[12%] -top-[20%] bottom-[-4%]" />
      <div ref={wall} className="relative">
        <div ref={frame} className="relative mx-auto h-[min(38rem,72svh)] min-h-88 bg-card shadow-work max-lg:h-[min(30rem,62svh)]" style={{ width: fixed ? shown : undefined }}>
          <div className="absolute inset-0 overflow-hidden rounded-[3px]">
            {!ready && (["light", "dark"] as const).map((theme) => <img key={theme} {...picture("/thumbs", slug, theme)} sizes="(min-width: 1024px) 60vw, 100vw" alt="" loading={theme === "light" ? "eager" : "lazy"} className={cn("absolute inset-0 size-full object-cover", theme === "light" ? "dark:hidden" : "not-dark:hidden")} />)}
            <iframe ref={screen} title={`${title} preview`} src={awake ? `/preview/${slug}` : undefined} allow="clipboard-write" className={cn("absolute top-0 left-0 max-w-none origin-top-left transition-opacity duration-200", !ready && "opacity-0", dragging && "pointer-events-none")} style={{ width: fixed ? asked : "100%", height: `${100 / scale}%`, transform: scale < 1 ? `scale(${scale})` : undefined }} />
          </div>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Preview width"
            aria-orientation="horizontal"
            aria-valuemin={280}
            aria-valuemax={Math.round(room) || 1280}
            aria-valuenow={Math.round(shown) || 1280}
            aria-valuetext={`${Math.round(fixed ? asked : room)} pixels`}
            className="group absolute inset-y-0 -right-7 flex w-7 cursor-ew-resize touch-none items-center justify-center max-lg:hidden"
            onKeyDown={(event) => {
              const step = { ArrowLeft: -20, ArrowRight: 20, Home: -9999, End: 9999 }[event.key];
              if (!step) return;
              event.preventDefault();
              resizeTo(shown + step);
            }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              setDragging(true);
            }}
            onPointerMove={(event) => {
              if (!dragging) return;
              const box = wall.current!.getBoundingClientRect();
              resizeTo(Math.abs(event.clientX - 14 - (box.left + box.width / 2)) * 2);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
          >
            <span className={cn("h-14 w-1 rounded-full bg-input transition-[background-color,height] group-hover:h-20 group-hover:bg-foreground", dragging && "h-20 bg-foreground")} />
          </div>
        </div>
      </div>

      <div className="relative mt-3 flex items-center lg:-ml-3">
        <div role="group" aria-label="Preview width" className="flex max-lg:hidden">
          {WIDTHS.map(({ key, label, icon: Icon }) => (
            <button key={label} type="button" title={label} aria-label={label} aria-pressed={width === key} onClick={() => patch({ w: key || null })} className={tool}>
              <Icon size={19} />
            </button>
          ))}
        </div>
        {fixed && <span className="px-3 text-label text-muted-foreground tabular-nums max-lg:hidden">{asked} px</span>}
        <div className="flex max-lg:-ml-3 lg:ml-auto">
          <button type="button" title="Run again" aria-label="Run again" onClick={() => order({ kit: "replay" })} className={tool}>
            <RefreshClockwiseIcon size={19} />
          </button>
          <button type="button" title={dark ? "Show on light" : "Show on dark"} aria-label={dark ? "Show on light" : "Show on dark"} onClick={() => patch({ theme: !dark === siteDark ? null : dark ? "light" : "dark" })} className={tool}>
            {dark ? <SunIcon size={19} /> : <MoonIcon size={19} />}
          </button>
          <button
            type="button"
            title="Full screen"
            aria-label="Full screen"
            onClick={() => {
              const node = screen.current as HTMLIFrameElement;
              if (node.requestFullscreen) node.requestFullscreen().catch(() => window.open(node.src));
              else window.open(node.src);
            }}
            className={tool}
          >
            <ArrowsExpandDiagonalIcon size={19} />
          </button>
        </div>
      </div>
    </div>
  );
}

function CodeView({ html, literals, usage, file, copy, onCopy }: { html: string; literals?: Record<string, string>; usage?: string; file: string; copy: () => string; onCopy?: () => void }) {
  const view = React.useRef<HTMLDivElement>(null);
  const key = JSON.stringify(literals ?? usage);

  // The code is highlighted ahead of time, so only the tuned values are rewritten here.
  React.useEffect(() => {
    const node = view.current!;
    node.querySelectorAll<HTMLElement>("[data-spot]").forEach((spot) => {
      const text = literals?.[spot.dataset.spot!];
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
