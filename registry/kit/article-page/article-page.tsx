"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { ReadingTrail } from "@/components/ui/reading-trail";
import { SmallCheer } from "@/components/ui/small-cheer";
import { WavePlayer } from "@/components/ui/wave-player";

export interface ArticlePagePart {
  id: string;
  title: string;
  content: React.ReactNode;
}

export interface ArticlePageProps extends Omit<React.ComponentProps<"main">, "children" | "title"> {
  /** Name of the magazine or blog. */
  brand: string;
  links?: { label: string; href: string }[];
  title: string;
  /** One or two sentences that sell the story. */
  standfirst: string;
  author: { name: string; about: string; photo?: string };
  date: string;
  minutes: number;
  cover: { src: string; alt: string; credit?: string };
  /** The story read aloud. */
  audio?: { src: string; title: string; text?: string };
  /** Text before the first heading. Starts with a large letter. */
  opening: React.ReactNode;
  parts: ArticlePagePart[];
  /** Hearts so far. Leave out to hide them. */
  hearts?: number;
  next?: { title: string; text: string; href: string; cover: string }[];
  /** Heading over the stories at the end. */
  nextTitle?: string;
}

/** A story, set properly: one good column, notes in the margin, a trail of where you are, and something to read next. */
export function ArticlePage({ brand, links = [], title, standfirst, author, date, minutes, cover, audio, opening, parts, hearts, next, nextTitle = "Read next", className, ...props }: ArticlePageProps) {
  const link = "-mx-2 rounded-md px-2 py-2.5 outline-none hover:underline underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring";
  return (
    <main className={cn("bg-background text-foreground", className)} {...props}>
      <header className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 md:px-10">
        <a href="#top" className={cn(link, "font-serif text-xl font-bold hover:no-underline")}>
          {brand}
        </a>
        <nav aria-label="Main" className="flex gap-6 text-sm max-sm:hidden">
          {links.map((one) => (
            <a key={one.href} href={one.href} className={link}>
              {one.label}
            </a>
          ))}
        </nav>
      </header>

      <article id="top">
        <div className="mx-auto grid max-w-7xl gap-x-14 gap-y-8 px-5 pt-8 md:px-10 md:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <h1 className="font-serif text-[clamp(2.75rem,6.4vw,5.75rem)] leading-[0.98] font-medium tracking-[-0.03em] text-balance">{title}</h1>
          <div className="lg:pb-3">
            <p className="max-w-[34ch] text-xl leading-8 text-pretty md:text-2xl md:leading-9">{standfirst}</p>
            <p className="mt-6 text-sm text-muted-foreground">
              {author.name}, {date}. {minutes} minutes to read.
            </p>
          </div>
        </div>
        <figure className="mx-auto mt-10 max-w-7xl md:mt-14 md:px-10">
          <img src={cover.src} alt={cover.alt} className="aspect-[4/3] w-full object-cover md:aspect-[21/9]" />
          {cover.credit && <figcaption className="mt-3 px-5 text-sm text-muted-foreground md:px-0">{cover.credit}</figcaption>}
        </figure>

        {/* Trail, story, margin. The margin is where the notes go. */}
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-12 px-5 pt-12 md:px-10 md:pt-20 lg:grid-cols-[11rem_minmax(0,38rem)]">
          <ReadingTrail items={parts.map(({ id, title }) => ({ id, title }))} className="sticky top-10 self-start max-lg:hidden" />
          <div className="font-serif text-[1.1875rem] leading-[1.7]">
            {audio && <WavePlayer {...audio} bar={6} height={40} className="mb-10 font-sans leading-normal" />}
            <div className="[&>p+p]:mt-[1.1em] first-letter:mr-2.5 first-letter:font-medium first-letter:[initial-letter:3]">{opening}</div>
            {parts.map((part) => (
              <section key={part.id} className="[&>p+p]:mt-[1.1em]">
                <h2 id={part.id} className="mt-14 mb-4 text-3xl leading-tight font-medium tracking-tight text-balance outline-none">
                  {part.title}
                </h2>
                {part.content}
              </section>
            ))}
            <div className="mt-16 flex flex-wrap items-center gap-x-10 gap-y-6 border-t pt-8 font-sans text-base leading-6">
              <div className="flex min-w-60 flex-1 items-center gap-4">
                {author.photo && <img src={author.photo} alt="" className="size-16 rounded-full object-cover" />}
                <p>
                  <span className="block font-semibold">{author.name}</span>
                  <span className="text-muted-foreground">{author.about}</span>
                </p>
              </div>
              {hearts !== undefined && <SmallCheer count={hearts} />}
            </div>
          </div>
        </div>
      </article>

      {next && (
        <section aria-label={nextTitle} className="mx-auto max-w-7xl px-5 pt-24 pb-16 md:px-10 md:pt-36">
          <h2 className="font-serif text-3xl font-medium tracking-tight">{nextTitle}</h2>
          <div className="mt-8 grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
            {next.map((story) => (
              <a key={story.title} href={story.href} className="group rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-4">
                <span className="block h-56 overflow-hidden md:h-72">
                  <img src={story.cover} alt="" loading="lazy" className="size-full object-cover transition-[scale] duration-500 ease-out group-hover:scale-103 motion-reduce:transition-none" />
                </span>
                <span className="mt-4 block font-serif text-2xl leading-tight font-medium text-balance decoration-1 underline-offset-4 group-hover:underline">{story.title}</span>
                <span className="mt-2 block leading-6 text-muted-foreground">{story.text}</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

/** A thought that would slow the sentence down. It sits in the margin, or opens under the line on a small screen. */
export function MarginNote({ children, label = "note" }: { children: React.ReactNode; label?: string }) {
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="relative mx-0.5 rounded-sm bg-foreground/10 px-1.5 font-sans text-[0.7em] leading-normal outline-none after:absolute after:-inset-3 hover:bg-foreground/20 focus-visible:ring-3 focus-visible:ring-ring aria-expanded:bg-foreground aria-expanded:text-background xl:hidden"
      >
        {label}
      </button>
      <span
        id={id}
        role="note"
        className={cn(
          "font-sans text-sm leading-5.5 text-muted-foreground",
          "xl:float-right xl:clear-right xl:-mr-[17.5rem] xl:block xl:w-60 xl:border-t xl:border-foreground xl:pt-2",
          open ? "max-xl:my-4 max-xl:block max-xl:border-y max-xl:py-3" : "max-xl:hidden",
        )}
      >
        {children}
      </span>
    </>
  );
}
