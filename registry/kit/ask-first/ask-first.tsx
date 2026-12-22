"use client";

import * as React from "react";
import { ArrowRotateAnticlockwiseIcon, CheckIcon, HandIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface AskFirstRequest {
  id: string;
  /** What it wants to do, as an action: "Send an email to Mai". */
  title: string;
  /** Why it wants to, in one line. */
  reason?: string;
  icon?: React.ReactNode;
  /** Exactly what will happen: who gets it, how much, which file. */
  details?: { label: string; value: React.ReactNode }[];
  /** Set it when nobody can take the action back. Says so, and never offers to skip asking. */
  final?: boolean;
  /** Offers to stop asking for this kind of thing, such as "reading your calendar". */
  always?: string;
}

export interface AskFirstAnswer {
  allowed: boolean;
  /** They ticked the box to stop asking for this kind. */
  always: boolean;
  /** What to do instead, when they said no and wrote something. */
  instead?: string;
}

export interface AskFirstProps extends React.ComponentProps<"section"> {
  /** Everything waiting for an answer, oldest first. Answered ones may stay in the list. */
  requests: AskFirstRequest[];
  /** Gets the answer. Return a promise and the receipt shows the action running, done, or failed with another try. */
  onAnswer: (request: AskFirstRequest, answer: AskFirstAnswer) => void | Promise<unknown>;
  /** Name of the assistant. */
  name?: string;
  allowLabel?: string;
  denyLabel?: string;
  /** Keeps the buttons from acting right after a request appears, in milliseconds, so a click meant for something else does nothing. */
  guard?: number;
}

type Receipt = { state: "working" | "done" | "failed" | "no"; instead?: string; answer: AskFirstAnswer };

/** An assistant asks before it acts. One request at a time, with what exactly will happen, and a receipt for every answer. */
export function AskFirst({ requests, onAnswer, name = "Assistant", allowLabel = "Allow once", denyLabel = "Don't", guard = 700, className, ref, ...props }: AskFirstProps) {
  const id = React.useId();
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const card = React.useRef<HTMLDivElement>(null);
  const [receipts, setReceipts] = React.useState<Record<string, Receipt>>({});
  const [always, setAlways] = React.useState(false);
  const [saying, setSaying] = React.useState(false);
  const [instead, setInstead] = React.useState("");
  const [ready, setReady] = React.useState("");

  const now = requests.find((request) => !receipts[request.id]);
  const waiting = requests.filter((request) => !receipts[request.id]).length;
  const current = now?.id;

  React.useEffect(() => {
    if (!current) return;
    const clock = setTimeout(() => setReady(current), guard);
    return () => clearTimeout(clock);
  }, [current, guard]);
  const armed = !!current && (ready === current || guard <= 0);

  const file = async (request: AskFirstRequest, answer: AskFirstAnswer) => {
    const put = (state: Receipt["state"]) => setReceipts((all) => ({ ...all, [request.id]: { state, answer, instead: answer.instead } }));
    const result = onAnswer(request, answer);
    if (!answer.allowed) return put("no");
    if (!result) return put("done");
    put("working");
    try {
      await result;
      put("done");
    } catch {
      put("failed");
    }
  };
  const answer = (allowed: boolean) => {
    if (!now || !armed) return;
    void file(now, { allowed, always: allowed && always, instead: (!allowed && instead.trim()) || undefined });
    setAlways(false);
    setSaying(false);
    setInstead("");
    // Focus rests on the next request itself, not on its buttons.
    requestAnimationFrame(() => (card.current ?? root.current)?.focus({ preventScroll: true }));
  };

  const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  const button = cn("h-11 rounded-full px-5 text-sm font-medium transition-opacity motion-reduce:transition-none aria-disabled:cursor-default motion-safe:aria-disabled:opacity-60", ring);
  return (
    <section ref={root} tabIndex={-1} aria-label={`${name} asks first`} className={cn("w-full max-w-md outline-none", className)} {...props}>
      <ul className="empty:hidden">
        {requests.map((request) => {
          const receipt = receipts[request.id];
          if (!receipt) return null;
          const failed = receipt.state === "failed";
          return (
            <li key={request.id} className="flex min-h-11 items-start gap-3 py-2 pl-1 transition-opacity duration-400 motion-reduce:transition-none starting:opacity-0">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center">
                {receipt.state === "working" ? (
                  <span className="size-4 animate-spin rounded-full border-2 border-foreground/25 border-t-foreground motion-reduce:animate-none" />
                ) : receipt.state === "done" ? (
                  <CheckIcon size={18} />
                ) : (
                  <XmarkIcon size={18} />
                )}
              </span>
              <span className="min-w-0 flex-1 text-sm leading-6">
                <span className={cn(receipt.state === "no" && "text-muted-foreground line-through")}>{request.title}</span>
                <span role="status" className="block text-muted-foreground">
                  {{ working: "Doing it now", done: receipt.answer.always ? "Done. It will not ask again." : "Done, because you allowed it", failed: "It did not work", no: receipt.instead ? `Not done. You said: ${receipt.instead}` : "Not done" }[receipt.state]}
                </span>
              </span>
              {failed && (
                <button type="button" onClick={() => void file(request, receipt.answer)} className={cn("flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium hover:bg-accent", ring)}>
                  <ArrowRotateAnticlockwiseIcon size={16} />
                  Try again
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {now && (
        <div
          key={now.id}
          ref={card}
          tabIndex={-1}
          role="group"
          aria-labelledby={`${id}title`}
          className="mt-2 overflow-hidden rounded-3xl border bg-card text-card-foreground shadow-sm outline-none transition-[opacity,translate] duration-400 ease-out focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none starting:translate-y-3 starting:opacity-0"
        >
          <div className="p-5 pb-4">
            <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>{name} wants to</span>
              {waiting > 1 && <span>{waiting - 1} more after this</span>}
            </div>
            <div className="mt-3 flex items-start gap-3.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-secondary-foreground">{now.icon ?? <HandIcon size={22} />}</span>
              <div className="min-w-0">
                <h2 id={`${id}title`} className="text-lg leading-6 font-semibold tracking-tight text-balance">
                  {now.title}
                </h2>
                {now.reason && <p className="mt-1 text-sm leading-5.5 text-muted-foreground">{now.reason}</p>}
              </div>
            </div>
            {!!now.details?.length && (
              <dl className="mt-4 divide-y rounded-2xl border text-sm">
                {now.details.map((detail) => (
                  <div key={detail.label} className="flex gap-4 px-4 py-2.5">
                    <dt className="w-20 shrink-0 text-muted-foreground">{detail.label}</dt>
                    <dd className="min-w-0 flex-1 leading-5.5 break-words whitespace-pre-line">{detail.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {now.final && <p className="mt-3 text-sm font-medium">This cannot be taken back.</p>}
            {now.always && !now.final && !saying && (
              <label className="mt-2 flex min-h-11 w-fit cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" checked={always} onChange={(event) => setAlways(event.target.checked)} className="size-4.5 cursor-pointer accent-primary" />
                Stop asking about {now.always}
              </label>
            )}
          </div>

          {saying ? (
            <form
              className="border-t bg-muted/50 p-4"
              onSubmit={(event) => {
                event.preventDefault();
                answer(false);
              }}
            >
              <label htmlFor={`${id}instead`} className="text-sm font-medium">
                What should it do instead?
              </label>
              <input
                id={`${id}instead`}
                autoFocus
                value={instead}
                onChange={(event) => setInstead(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSaying(false);
                }}
                placeholder="You can leave this empty"
                className={cn("mt-2 h-11 w-full rounded-xl border border-input bg-background px-3.5 text-base text-foreground placeholder:text-muted-foreground md:text-sm", ring)}
              />
              <div className="mt-3 flex gap-2">
                <button type="submit" className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}>
                  {instead.trim() ? "Tell it" : "Just don't"}
                </button>
                <button type="button" onClick={() => setSaying(false)} className={cn(button, "hover:bg-accent")}>
                  Back
                </button>
              </div>
            </form>
          ) : (
            <div className="flex gap-2 px-5 pb-5">
              <button type="button" aria-disabled={!armed} onClick={() => answer(true)} className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}>
                {always ? "Allow from now on" : allowLabel}
              </button>
              <button type="button" aria-disabled={!armed} onClick={() => armed && setSaying(true)} className={cn(button, "border border-input hover:bg-accent")}>
                {denyLabel}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
