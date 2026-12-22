"use client";

import * as React from "react";
import { ArrowUpRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { CopyChip } from "@/components/ui/copy-chip";

export interface PortfolioWork {
  title: string;
  text: string;
  /** A year, a client or a place. */
  note: string;
  image: string;
  /** What the picture shows, for people who cannot see it. */
  alt: string;
  href: string;
}

export interface PortfolioPageProps extends Omit<React.ComponentProps<"main">, "title"> {
  name: string;
  /** Your work in one sentence. It is the biggest thing on the page. */
  title: string;
  /** Whether you are free, such as "Booking from March". */
  status?: string;
  works: PortfolioWork[];
  /** About you. */
  children?: React.ReactNode;
  /** Kinds of work you take on, with what they cost or how long they take. */
  offers?: { name: string; note: string }[];
  /** Last thing people read before they write to you. */
  invite?: string;
  email: string;
  links?: { label: string; href: string }[];
  /** Where you are. With a time zone it also says what time it is there. */
  city?: string;
  /** Such as "Asia/Ho_Chi_Minh". */
  timeZone?: string;
}

/** A page for one person's work. Pictures wait as thin slits, and one is always open: the one you point at, or scroll to on a phone. */
export function PortfolioPage({ name, title, status, works, children, offers, invite = "Tell me what you are making", email, links = [], city, timeZone, className, ...props }: PortfolioPageProps) {
  return (
    <main className={cn("bg-background px-5 text-foreground md:px-10", className)} {...props}>
      <header className="flex min-h-20 flex-wrap items-center justify-between gap-x-8 gap-y-1 py-5 text-base">
        <p className="font-semibold tracking-tight">{name}</p>
        {status && <p className="text-muted-foreground max-sm:order-last max-sm:w-full">{status}</p>}
        <a href="#contact" className="-m-2 rounded-md p-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
          Contact
        </a>
      </header>

      <h1 className="max-w-[16ch] pt-14 pb-20 text-[clamp(2.75rem,8.6vw,8.5rem)] leading-[0.95] font-semibold tracking-tighter text-balance md:pt-24 md:pb-36">{title}</h1>

      <Works works={works} />

      {(children || offers) && (
        <section className="grid gap-x-16 gap-y-14 py-24 md:grid-cols-2 md:py-40">
          <div className="max-w-lg space-y-5 text-lg leading-relaxed text-pretty md:text-xl md:leading-relaxed">{children}</div>
          {offers && (
            <dl className="self-start border-t">
              {offers.map((offer) => (
                <div key={offer.name} className="flex flex-wrap items-baseline justify-between gap-x-6 border-b py-4">
                  <dt className="text-lg font-medium">{offer.name}</dt>
                  <dd className="text-muted-foreground">{offer.note}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}

      <footer id="contact" className="border-t pt-14 pb-8 md:pt-20">
        <h2 className="max-w-[14ch] text-[clamp(2.25rem,6vw,5.5rem)] leading-none font-semibold tracking-tighter text-balance">{invite}</h2>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a href={`mailto:${email}`} className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring">
            Write an email
          </a>
          <CopyChip value={email} tail={14} className="max-w-full" />
        </div>
        <div className="mt-20 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 text-sm text-muted-foreground md:mt-32">
          <LocalTime city={city} timeZone={timeZone} />
          <ul className="flex flex-wrap gap-x-6">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="-mx-1 inline-block rounded-md px-1 py-2 underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </main>
  );
}

function Works({ works }: { works: PortfolioWork[] }) {
  const list = React.useRef<HTMLUListElement>(null);
  const [open, setOpen] = React.useState(0);

  // Without a pointer to hover, the list opens whatever is in the middle of the screen.
  React.useEffect(() => {
    const node = list.current!;
    const touch = window.matchMedia("(hover: none)");
    let frame = 0;
    const pick = () => {
      frame = 0;
      if (!touch.matches) return;
      const box = node.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      const share = (window.innerHeight * 0.5 - box.top) / box.height;
      setOpen(Math.min(works.length - 1, Math.max(0, Math.floor(share * works.length))));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(pick);
    };
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
    };
  }, [works.length]);

  return (
    <ul ref={list} aria-label="Work" className="border-t">
      {/* Move, not enter: the page can slide under a still pointer while you use the keyboard. */}
      {works.map((work, i) => (
        <li key={work.href} onMouseMove={() => setOpen(i)} onFocus={() => setOpen(i)} className="border-b">
          <a
            href={work.href}
            className={cn(
              "group relative block overflow-hidden outline-none transition-[height] duration-600 ease-[cubic-bezier(0.3,0.9,0.2,1)] focus-visible:ring-3 focus-visible:ring-ring motion-reduce:transition-none",
              i === open ? "h-[27rem] md:h-[25rem]" : "h-32 md:h-24",
            )}
          >
            <span className={cn("flex items-baseline justify-between gap-4 pt-4 transition-colors duration-300 md:w-[calc(55%-2rem)] md:pt-6", i !== open && "text-muted-foreground")}>
              <span className="text-2xl font-semibold tracking-tight md:text-4xl">{work.title}</span>
              <span className="shrink-0 text-sm">{work.note}</span>
            </span>
            <span className={cn("absolute bottom-4 left-0 flex w-full items-end justify-between gap-8 transition-opacity duration-300 md:bottom-7 md:w-[calc(55%-2rem)]", i === open ? "opacity-100 delay-200" : "opacity-0")}>
              <span className="max-w-xs text-pretty">{work.text}</span>
              <ArrowUpRightIcon size={32} className="size-6 shrink-0 transition-[translate] duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 motion-reduce:transition-none md:size-8" />
            </span>
            <span className={cn("absolute inset-x-0 top-16 overflow-hidden rounded-xl bg-muted transition-[bottom] duration-600 ease-[cubic-bezier(0.3,0.9,0.2,1)] motion-reduce:transition-none md:top-3 md:bottom-3 md:left-[55%] md:rounded-2xl", i === open ? "bottom-24" : "bottom-4")}>
              <img src={work.image} alt={work.alt} loading={i ? "lazy" : undefined} className="absolute inset-x-0 top-1/2 h-[18rem] w-full -translate-y-1/2 object-cover md:h-[23.5rem]" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function LocalTime({ city, timeZone }: { city?: string; timeZone?: string }) {
  const [now, setNow] = React.useState<Date | null>(null);
  React.useEffect(() => {
    const tick = () => setNow(new Date());
    const first = requestAnimationFrame(tick);
    const every = setInterval(tick, 15_000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(every);
    };
  }, []);
  if (!city) return <span />;
  if (!now || !timeZone) return <p>{city}</p>;
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }).format(now);
  const hour = Number(time.slice(0, 2));
  return (
    <p>
      It is {time} in {city}. {hour >= 9 && hour < 18 ? "I am at my desk." : hour >= 7 && hour < 22 ? "I will read it, and answer in the morning." : "I am asleep. Your letter can wait here."}
    </p>
  );
}
