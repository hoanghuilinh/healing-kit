"use client";

import * as React from "react";
import { ArrowRightIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface PostmarkedProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: string;
  /** What will arrive, and how often. */
  text: string;
  /** Picture on the stamp. */
  stamp: string;
  /** Written in the postmark. */
  place?: string;
  /** Paper color. The ink stays dark on it. */
  paper?: string;
  /** Ink color of the postmark. */
  ink?: string;
  /** Runs with the address. Throw an error to show its message. */
  onJoin?: (email: string) => void | Promise<unknown>;
  /** Written on the card once it is sent. */
  thanks?: string;
}

/** Newsletter sign up as a postcard. Write your address on it, and it gets stamped and sent. */
export function Postmarked({ title, text, stamp, place = "Healing Kit", paper = "#f6efe1", ink = "#b4342a", onJoin, thanks = "Sent. The first one is on its way.", className, ...props }: PostmarkedProps) {
  const id = React.useId();
  const input = React.useRef<HTMLInputElement>(null);
  const [state, setState] = React.useState<"empty" | "busy" | "sent">("empty");
  const [error, setError] = React.useState("");
  const [day, setDay] = React.useState("");
  const sent = state === "sent";

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state !== "empty") return;
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError(email ? "That address is missing something. It looks like name@example.com." : "Write your email on the line first.");
      input.current?.focus();
      return;
    }
    setState("busy");
    try {
      await onJoin?.(email);
      setDay(new Date().toLocaleDateString("en", { day: "numeric", month: "short" }));
      setState("sent");
      // The button leaves with the letter, so the focus stays behind on the line.
      input.current?.focus({ preventScroll: true });
    } catch (reason) {
      setState("empty");
      setError(reason instanceof Error && reason.message ? reason.message : "The post office is closed. Please try again.");
    }
  };

  return (
    <section aria-labelledby={`${id}title`} className={cn("w-full max-w-4xl", className)} {...props}>
      <form noValidate onSubmit={send} className={cn("@container relative rounded-lg text-[#2b2620] shadow-xl shadow-black/15 ring-1 ring-black/5 transition-[rotate,translate] duration-500 ease-[cubic-bezier(.3,1.4,.5,1)] motion-reduce:transition-none", sent && "translate-y-1 -rotate-1")} style={{ backgroundColor: paper }}>
        <div className="grid @2xl:min-h-92 @2xl:grid-cols-2">
          <div className="flex flex-col justify-center p-7 pr-32 @2xl:border-r @2xl:border-black/15 @2xl:p-10">
            <h2 id={`${id}title`} className="text-3xl font-semibold tracking-tight text-balance @2xl:text-4xl">
              {title}
            </h2>
            <p className="mt-4 max-w-sm leading-relaxed text-pretty text-[#2b2620]/80">{text}</p>
          </div>
          <div className="flex flex-col justify-end p-7 pt-2 @2xl:p-10 @2xl:pt-44">
            <label htmlFor={`${id}email`} className="text-sm text-[#2b2620]/75">
              To<span className="sr-only">, your email</span>
            </label>
            <div className="flex items-end gap-3 border-b-2 border-[#2b2620]/35 transition-colors focus-within:border-[#2b2620] has-aria-invalid:border-[#a3261d]">
              <input
                ref={input}
                id={`${id}email`}
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                readOnly={state !== "empty"}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}note`}
                onChange={() => setError("")}
                className="h-12 w-0 min-w-0 flex-1 bg-transparent text-xl tracking-tight outline-none placeholder:text-[#2b2620]/60"
              />
              <button type="submit" disabled={state === "busy"} className={cn("mb-1.5 inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#2b2620] px-3.5 text-sm font-medium text-white outline-none hover:bg-black focus-visible:ring-3 focus-visible:ring-[#2b2620]/40 disabled:opacity-60 @md:px-5", sent && "hidden")}>
                <span className="@max-md:sr-only">{state === "busy" ? "Sending" : "Send"}</span> <ArrowRightIcon size={17} />
              </button>
            </div>
            <p id={`${id}note`} role="status" className={cn("mt-2.5 min-h-10 text-sm text-pretty", error ? "text-[#a3261d]" : "text-[#2b2620]/75", sent && "font-medium text-[#2b2620]")}>
              {error || (sent ? thanks : "One click to leave, at the bottom of every letter.")}
            </p>
          </div>
        </div>

        <div aria-hidden className="absolute top-6 right-6 @2xl:top-8 @2xl:right-9">
          {/* The perforated edge: a paper frame with a row of round holes cut along each side. */}
          <div className="rotate-2 drop-shadow-sm">
            <div className="bg-white p-2 [--hole:5px] [mask:radial-gradient(circle,#0000_2.6px,#000_3px)_-5px_-5px/10px_10px,linear-gradient(#000_0_0)_center/calc(100%-9px)_calc(100%-9px)_no-repeat]">
              <img src={stamp} alt="" draggable={false} className="h-24 w-19 object-cover @2xl:h-30 @2xl:w-24" />
            </div>
          </div>
          {sent && (
            <div className="absolute top-14 -left-7 flex -rotate-14 items-center @2xl:top-8 @2xl:-left-14 transition-[scale,opacity] duration-200 ease-in motion-reduce:transition-none starting:scale-150 starting:opacity-0" style={{ color: ink }}>
              <span className="grid size-20 shrink-0 place-content-center @2xl:size-24 rounded-full border-3 border-current text-center text-[0.65rem] leading-tight font-bold tracking-wide shadow-[inset_0_0_0_3px_transparent,inset_0_0_0_4.5px_currentColor]">
                <span className="mx-auto block max-w-16">{place}</span>
                <span className="mt-1 block text-sm">{day}</span>
              </span>
              <span className="-ml-0.5 h-12 w-10 @2xl:w-20 bg-[repeating-linear-gradient(currentColor_0_2.5px,transparent_2.5px_10px)] [mask:linear-gradient(90deg,#000,#000a)]" />
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
