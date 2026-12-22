"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { AnswerList, type AnswerListItem } from "@/components/ui/answer-list";
import { PricingFit, type PricingFitProps } from "@/components/ui/pricing-fit";
import { WordReveal } from "@/components/ui/word-reveal";

export interface LandingPageProps extends Omit<React.ComponentProps<"main">, "children" | "title"> {
  /** Name of your product. */
  brand: string;
  links?: { label: string; href: string }[];
  /** What people get, in their words. */
  title: string;
  text: string;
  /** Text on the main button. It is the same everywhere on the page. */
  action?: string;
  href: string;
  /** Takes the fear out of pressing it. */
  note?: string;
  /** The product itself, small enough to play with. */
  demo: React.ReactNode;
  steps: { title: string; text: string }[];
  /** The reason it exists. Comes in word by word. */
  belief?: string;
  pricing: Pick<PricingFitProps, "title" | "text" | "plans" | "unit" | "stops" | "defaultStop" | "yearly" | "currency">;
  questions: AnswerListItem[];
  /** Last line before the footer. */
  closing: string;
}

/** A home page for a product. It opens with the product running, then says how it works, what it costs, and what people usually ask. */
export function LandingPage({ brand, links = [], title, text, action = "Try it free", href, note, demo, steps, belief, pricing, questions, closing, className, ...props }: LandingPageProps) {
  const [past, setPast] = React.useState(false);
  const main = React.useRef<HTMLAnchorElement>(null);

  // The button in the bar shows up once the big one is gone.
  React.useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    seen.observe(main.current!);
    return () => seen.disconnect();
  }, []);

  const button = "inline-flex shrink-0 items-center justify-center rounded-full bg-primary font-medium whitespace-nowrap text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring";

  return (
    <main className={cn("bg-background text-foreground", className)} {...props}>
      <header className="sticky top-0 z-20 bg-background">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-5 md:px-10">
          <a href="#top" className="-m-2 rounded-md p-2 text-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring">
            {brand}
          </a>
          <nav aria-label="Main" className="flex gap-6 max-md:hidden">
            {links.map((link) => (
              <a key={link.href} href={link.href} className="-mx-2 rounded-md px-2 py-2 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring">
                {link.label}
              </a>
            ))}
          </nav>
          <a href={href} inert={!past} className={cn(button, "ml-auto h-11 px-5 text-sm transition-[opacity,translate] duration-300 motion-reduce:transition-none", !past && "-translate-y-2 opacity-0")}>
            {action}
          </a>
        </div>
      </header>

      <section id="top" className="scroll-mt-20 pt-10 md:pt-16">
        <div className="mx-auto grid max-w-7xl items-end gap-x-16 gap-y-7 px-5 md:px-10 lg:grid-cols-[1.7fr_1fr]">
          <h1 className="text-[clamp(2.75rem,6.6vw,6rem)] leading-[0.98] font-semibold tracking-tighter text-balance">{title}</h1>
          <div className="max-w-md pb-1">
            <p className="text-lg text-pretty text-muted-foreground">{text}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a ref={main} href={href} className={cn(button, "h-13 px-7 text-base")}>
                {action}
              </a>
              {note && <p className="text-sm text-muted-foreground">{note}</p>}
            </div>
          </div>
        </div>
        <div className="mt-12 md:mt-16">{demo}</div>
      </section>

      <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 md:px-10 md:py-36">
        <h2 className="sr-only">How it works</h2>
        <ol className="border-t">
          {steps.map((step) => (
            <li key={step.title} className="grid gap-x-16 gap-y-3 border-b py-8 md:py-10 lg:grid-cols-[1.7fr_1fr] lg:items-baseline">
              <h3 className="text-3xl font-semibold tracking-tight text-balance md:text-5xl">{step.title}</h3>
              <p className="max-w-md text-lg text-pretty text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {belief && (
        <section className="bg-primary px-5 py-28 text-primary-foreground md:px-10 md:py-44">
          <WordReveal className="mx-auto max-w-5xl text-3xl leading-tight font-medium tracking-tight text-pretty md:text-6xl md:leading-[1.08]">{belief}</WordReveal>
        </section>
      )}

      <section id="price" className="scroll-mt-20 px-5 py-24 md:px-10 md:py-36">
        <PricingFit {...pricing} className="mx-auto max-w-6xl" />
      </section>

      <section id="questions" className="mx-auto max-w-7xl scroll-mt-20 px-5 pb-28 md:px-10 md:pb-40">
        <AnswerList title="Before you ask" items={questions} search={questions.length > 6} />
      </section>

      <footer className="border-t px-5 md:px-10">
        <div className="mx-auto max-w-7xl pt-16 pb-8 md:pt-24">
          <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
            <h2 className="max-w-[16ch] text-4xl leading-none font-semibold tracking-tighter text-balance md:text-7xl">{closing}</h2>
            <a href={href} className={cn(button, "h-13 px-7 text-base")}>
              {action}
            </a>
          </div>
          <div className="mt-20 flex flex-wrap items-center justify-between gap-x-10 gap-y-2 text-sm text-muted-foreground md:mt-28">
            <p>{brand}</p>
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
        </div>
      </footer>
    </main>
  );
}
