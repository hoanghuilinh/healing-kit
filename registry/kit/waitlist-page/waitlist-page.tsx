"use client";

import * as React from "react";
import { ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { CopyChip } from "@/components/ui/copy-chip";
import { DitherSky } from "@/components/ui/dither-sky";
import { TearTicket } from "@/components/ui/tear-ticket";

export interface WaitlistPageProps extends Omit<React.ComponentProps<"main">, "children" | "title"> {
  /** Name of your product. */
  brand: string;
  title: string;
  text: string;
  /** What the ticket promises, such as a date. */
  promise?: string;
  /** Text on the button. */
  action?: string;
  /** Saves the address and gives back their place in line, and a link to share. */
  onJoin: (email: string) => Promise<{ place: number; link: string }>;
  /** Sky colors, from the top down to the light. */
  colors?: string[];
}

/** A page for something that is not out yet. People leave an address and get a ticket with their place in line. */
export function WaitlistPage({ brand, title, text, promise = "Early access", action = "Save my place", onJoin, colors, className, ...props }: WaitlistPageProps) {
  const id = React.useId();
  const [email, setEmail] = React.useState("");
  const [state, setState] = React.useState<"idle" | "busy" | "wrong" | "failed">("idle");
  const [pass, setPass] = React.useState<{ place: number; link: string } | null>(null);
  const ticket = React.useRef<HTMLDivElement>(null);
  const problem = state === "wrong" ? "That address looks unfinished. Check the part after @." : state === "failed" ? "We could not save it just now. Your address is still here, so try again." : "";

  React.useEffect(() => {
    if (pass) ticket.current?.focus({ preventScroll: true });
  }, [pass]);

  const join = async (event: React.FormEvent) => {
    event.preventDefault();
    if (state === "busy") return;
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) return setState("wrong");
    setState("busy");
    try {
      setPass(await onJoin(email.trim()));
      setState("idle");
    } catch {
      setState("failed");
    }
  };

  return (
    <main className={cn("grid min-h-svh grid-cols-1 bg-background text-foreground lg:grid-cols-2", className)} {...props}>
      <div className="flex flex-col px-6 py-6 md:px-12 md:py-10">
        <p className="text-lg font-semibold tracking-tight">{brand}</p>
        <div className="my-auto max-w-md py-14">
          <h1 className="text-5xl font-semibold tracking-tighter text-balance md:text-6xl">{title}</h1>
          <p className="mt-5 text-lg text-pretty text-muted-foreground">{text}</p>
          {pass ? (
            <div className="mt-9 transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0">
              <p className="mb-3 font-medium">Every friend who joins moves you up ten places.</p>
              <CopyChip value={pass.link} className="w-full" />
            </div>
          ) : (
            <form noValidate onSubmit={join} className="mt-9">
              <label htmlFor={id} className="mb-2 block text-sm font-medium">
                Your email
              </label>
              <div className={cn("flex rounded-full border border-input p-1.5 focus-within:ring-3 focus-within:ring-ring/50", problem && "border-destructive")}>
                <input
                  id={id}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  aria-invalid={state === "wrong"}
                  aria-describedby={`${id}note`}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (state !== "busy") setState("idle");
                  }}
                  className="min-w-0 flex-1 bg-transparent px-4 text-base outline-none placeholder:text-muted-foreground"
                />
                <button type="submit" aria-disabled={state === "busy"} className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring aria-disabled:opacity-70">
                  <span className="max-sm:sr-only">{state === "busy" ? "Saving" : action}</span>
                  <ArrowRightIcon size={18} />
                </button>
              </div>
              <p id={`${id}note`} role={problem ? "alert" : undefined} className={cn("mt-3 min-h-10 text-sm", problem ? "text-foreground" : "text-muted-foreground")}>
                {problem || "One letter when it opens. Nothing else, ever."}
              </p>
            </form>
          )}
        </div>
      </div>
      <DitherSky colors={colors} className="flex min-h-[26rem] items-center justify-center p-6 lg:m-3 lg:rounded-3xl">
        {pass && (
          <div ref={ticket} tabIndex={-1} className="w-full max-w-xs outline-none transition-[translate,rotate,opacity] duration-900 ease-[cubic-bezier(0.2,1.1,0.3,1)] motion-reduce:transition-none starting:translate-y-40 starting:rotate-6 starting:opacity-0">
            <TearTicket
              paperClassName="bg-white text-neutral-900"
              stub={
                <span className="flex items-baseline justify-between px-6 pt-6 pb-5 text-sm">
                  <span className="font-medium">Keep this half</span>
                  <span className="font-mono">No. {String(pass.place).padStart(4, "0")}</span>
                </span>
              }
            >
              <div className="px-6 pt-6 pb-8">
                <p className="text-sm">{brand}</p>
                <p className="mt-8 text-sm">Your place in line</p>
                <p className="text-6xl font-semibold tracking-tighter">{pass.place.toLocaleString("en-US")}</p>
                <p className="mt-6 font-medium">{promise}</p>
              </div>
            </TearTicket>
          </div>
        )}
      </DitherSky>
    </main>
  );
}
