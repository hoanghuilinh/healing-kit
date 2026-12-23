"use client";

import * as React from "react";
import { CheckIcon, Copy2Icon, PrintIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { PointHere } from "@/components/ui/point-here";
import { StampInk } from "@/components/ui/rubber-stamp";

export interface InvoiceLine {
  title: string;
  /** What it was, in a few words. */
  text?: string;
  /** How many, such as 3. Left out, it is one thing at one price. */
  count?: number;
  /** What is counted, such as "days". */
  unit?: string;
  price: number;
}

export interface InvoicePageProps extends Omit<React.ComponentProps<"main">, "children"> {
  number: string;
  /** Such as "2026-12-04". */
  date: string;
  due: string;
  from: { name: string; email: string; lines: string[] };
  to: { name: string; lines: string[] };
  items: InvoiceLine[];
  /** Percent on top of the lines, such as 21. */
  tax?: number;
  taxName?: string;
  /** What came in before, such as a deposit. */
  before?: { label: string; amount: number }[];
  /** Where the money goes. In euros, it also becomes a code that bank apps can scan. */
  bank?: { iban: string; bic?: string; name?: string };
  /** A page to pay another way, such as by card. */
  link?: { label: string; href: string };
  /** The day the money arrived. Puts a stamp on the sheet. */
  paid?: string;
  /** Somebody says the money is on its way, or takes that back. */
  onSent?: (sent: boolean) => void;
  /** Their own order number, once they wrote it on the sheet. */
  onReference?: (reference: string) => void;
  note?: React.ReactNode;
  currency?: string;
  /** What it prints on. */
  paper?: "A4" | "Letter";
  /** Color of the stamp. */
  ink?: string;
  /** Color of the pen that marks a line. */
  pen?: string;
  /** Another day than today, such as "2026-12-10". */
  today?: string;
  locale?: string;
}

const DAY = 86400000;
const ring = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
const never = () => () => {};
const dayHere = () => new Intl.DateTimeFormat("en-CA").format(new Date());

/** What bank apps in Europe read: who, where to, how much and what for, always in this order (EPC069-12). */
const transfer = (bank: { iban: string; bic?: string; name: string }, amount: number, reference: string) =>
  ["BCD", "002", "1", "SCT", bank.bic ?? "", bank.name.slice(0, 70), bank.iban.replace(/\s/g, ""), `EUR${amount.toFixed(2)}`, "", "", reference.slice(0, 140)].join("\n");

/** One thing to type into a bank app. A press copies it, without the spaces that are only there to read it. */
function Copy({ label, value, shown = value }: { label: string; value: string; shown?: string }) {
  const [state, setState] = React.useState<"idle" | "done" | "failed">("idle");
  React.useEffect(() => {
    if (state === "idle") return;
    const wait = setTimeout(() => setState("idle"), 1600);
    return () => clearTimeout(wait);
  }, [state]);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(value).then(
          () => setState("done"),
          () => setState("failed"),
        )
      }
      className={cn("group -mx-2 flex min-h-13 w-[calc(100%+1rem)] cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-accent print:min-h-0 print:py-1", ring)}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-foreground/70">{label}</span>
        <span className="block font-medium tabular-nums">{shown}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 text-xs text-foreground/70 group-hover:text-foreground print:hidden">
        <span role="status">{state === "done" ? "Copied" : state === "failed" ? "Select it to copy" : ""}</span>
        {state === "done" ? <CheckIcon size={18} aria-hidden /> : <Copy2Icon size={18} title="Copy" />}
      </span>
    </button>
  );
}

/** A bill that is easy to pay. The slip comes off once the money is sent, so nobody pays twice, and the sheet gets its stamp when it arrives. */
export function InvoicePage({
  number,
  date,
  due,
  from,
  to,
  items,
  tax = 0,
  taxName = "VAT",
  before = [],
  bank,
  link,
  paid,
  onSent,
  onReference,
  note,
  currency = "EUR",
  paper = "A4",
  ink = "#c8321f",
  pen = "#ffc21a",
  today: given,
  locale = "en-US",
  className,
  style,
  ...props
}: InvoicePageProps) {
  const id = React.useId();
  const here = React.useSyncExternalStore(never, dayHere, () => null);
  const today = given ?? here;
  const [sent, setSent] = React.useState(false);
  const [marked, setMarked] = React.useState<number[]>([]);
  const [reference, setReference] = React.useState("");
  const after = React.useRef<HTMLHeadingElement>(null);
  const sheet = React.useRef<HTMLElement>(null);
  const last = React.useRef({ top: 0, width: 0 });

  const cents = (amount: number) => Math.round(amount * 100) / 100;
  const each = items.map(({ count = 1, price }) => cents(count * price));
  const sum = cents(each.reduce((all, one) => all + one, 0));
  const onTop = cents((sum * tax) / 100);
  const total = cents(sum + onTop - before.reduce((all, one) => all + one.amount, 0));
  const money = (amount: number, short?: boolean) => new Intl.NumberFormat(locale, { style: "currency", currency, ...(short && Number.isInteger(amount) && { maximumFractionDigits: 0 }) }).format(amount);
  const day = (at: string, how: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" }) => new Intl.DateTimeFormat(locale, { ...how, timeZone: "UTC" }).format(Date.parse(at));
  const full = { month: "long", day: "numeric", year: "numeric" } as const;

  const left = today && Math.round((Date.parse(due) - Date.parse(today)) / DAY);
  const late = typeof left === "number" && left < 0;
  const off = sent || Boolean(paid);
  const payee = bank && { ...bank, name: bank.name ?? from.name };
  const send = (next: boolean) => {
    setSent(next);
    onSent?.(next);
  };
  React.useEffect(() => {
    if (sent) after.current?.focus({ preventScroll: true });
  }, [sent]);
  // On a phone all the news is above the sheet, so the sheet glides to its new place.
  React.useLayoutEffect(() => {
    const node = sheet.current!;
    const now = { top: node.getBoundingClientRect().top - node.closest("main")!.getBoundingClientRect().top, width: window.innerWidth };
    const moved = now.width === last.current.width ? last.current.top - now.top : 0;
    last.current = now;
    if (Math.abs(moved) > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) node.animate([{ translate: `0 ${moved}px` }, { translate: "0 0" }], { duration: 600, delay: sent && !paid ? 250 : 0, fill: "backwards", easing: "cubic-bezier(0.3, 0, 0.1, 1)" });
  });

  const [head, lead] = paid
    ? ["is paid. Thank you.", `It arrived on ${day(paid)}.`]
    : sent
      ? ["is on its way.", "Thank you. This page says so as soon as it arrives."]
      : late
        ? [`is ${-left === 1 ? "a day" : `${-left} days`} late.`, `It was due on ${day(due)}. It happens, and all you need to pay it is right here.`]
        : [`by ${day(due)}.`, left === null ? "" : left === 0 ? "That is today." : left === 1 ? "That is tomorrow." : `That is in ${left} days.`];

  const question = marked.toSorted((a, b) => a - b);
  const mail = `mailto:${from.email}?subject=${encodeURIComponent(`Invoice ${number}`)}&body=${encodeURIComponent(question.map((i) => `${items[i].title}, ${money(each[i])}\n\n`).join("\n"))}`;
  const wet = `color-mix(in oklab, ${pen} var(--wet), transparent)`;

  return (
    <main
      className={cn("min-h-svh overflow-x-clip bg-muted text-foreground dark:bg-background print:min-h-0 print:bg-background print:[--background:#fff] print:[--border:#d4d4d4] print:[--card-foreground:#111] print:[--card:#fff] print:[--foreground:#111] print:[color-scheme:light]", className)}
      style={style}
      {...props}
    >
      {/* Has no `precedence`, so it leaves with the page. The rest of the site prints the way it did. */}
      <style>{`@page{size:${paper};margin:0}@media print{html,body{background:#fff!important}}`}</style>
      <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-8 print:max-w-none print:p-0">
        <header className="flex h-16 items-center justify-between gap-4 text-sm sm:h-20 print:hidden">
          <p className="font-semibold tracking-tight">{from.name}</p>
          <button type="button" onClick={() => window.print()} className={cn("flex h-10 cursor-pointer items-center gap-2 rounded-full border bg-card px-4 font-medium hover:border-foreground/40", ring)}>
            <PrintIcon size={18} aria-hidden />
            <span>
              Print<span className="max-sm:hidden"> or save as PDF</span>
            </span>
          </button>
        </header>

        <div className="pt-6 pb-10 sm:pt-10 sm:pb-14 print:hidden" role="status">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
            {money(total, true)} <span className="block text-balance">{head}</span>
          </h1>
          <p className="mt-4 min-h-7 text-lg leading-7 text-pretty text-foreground/75">{lead}</p>
        </div>

        <div className={cn("relative grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_21rem] print:flex print:flex-col", paper === "A4" ? "print:min-h-[296mm]" : "print:min-h-[278mm]")}>
          {/* What happens after. It waits behind the slip. */}
          {off && (
            <section aria-labelledby={`${id}after`} className="col-start-1 row-start-1 pb-10 transition-opacity delay-400 duration-500 motion-reduce:transition-none lg:col-start-2 lg:pt-4 lg:pl-10 starting:opacity-0 print:hidden">
              <h2 ref={after} tabIndex={-1} id={`${id}after`} className="font-medium outline-none">
                {paid ? "All done" : "What happens now"}
              </h2>
              <ol className="mt-5">
                {[
                  ["You sent it", true],
                  [paid ? `It arrived on ${day(paid, { month: "long", day: "numeric" })}` : "It arrives, mostly on the next working day", Boolean(paid)],
                  [paid ? "The sheet has its stamp" : "The sheet gets its stamp, right here", Boolean(paid)],
                ].map(([text, done], i) => (
                  <li key={i} className="relative flex gap-3 pb-6 text-sm leading-6 last:pb-0">
                    {i < 2 && <span aria-hidden className="absolute top-6 bottom-0 left-3 w-px bg-foreground/20" />}
                    <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full border transition-colors", done ? "border-foreground bg-foreground text-background" : "border-foreground/30")}>
                      {done && <CheckIcon size={14} />}
                    </span>
                    <span className={cn(!done && "text-foreground/75")}>{text}</span>
                  </li>
                ))}
              </ol>
              {!paid && (
                <button type="button" onClick={() => send(false)} className={cn("mt-6 -ml-3 h-10 cursor-pointer rounded-lg px-3 text-sm font-medium hover:bg-foreground/8", ring)}>
                  Not sent after all
                </button>
              )}
            </section>
          )}

          {/* The slip. It hangs on by the holes between it and the sheet. */}
          <aside
            aria-labelledby={`${id}pay`}
            inert={off}
            className={cn(
              "z-10 col-start-1 row-start-1 origin-bottom-left transition-[display,translate,rotate,opacity] transition-discrete duration-700 ease-in [filter:drop-shadow(0_1px_1px_rgb(0_0_0/0.1))] motion-reduce:transition-none lg:col-start-2 print:order-2 print:mt-auto print:[filter:none]",
              off && "absolute hidden w-full -translate-y-6 rotate-3 opacity-0 lg:static lg:translate-x-10 lg:translate-y-24 lg:rotate-8",
            )}
          >
            <div className="h-full rounded-t-2xl bg-card p-5 text-card-foreground [mask:radial-gradient(circle_at_50%_100%,transparent_2.5px,#000_3px)_50%_0/10px_100%] sm:p-8 sm:max-lg:grid sm:max-lg:grid-cols-[14rem_minmax(0,1fr)] sm:max-lg:grid-rows-[auto_auto_1fr] sm:max-lg:gap-x-10 lg:rounded-l-none lg:rounded-r-2xl lg:[mask:radial-gradient(circle_at_0_50%,transparent_2.5px,#000_3px)_0_50%/100%_10px] print:grid print:grid-cols-[42mm_minmax(0,1fr)] print:grid-rows-[auto_auto_1fr] print:gap-x-[10mm] print:rounded-none print:border-t print:border-dashed print:border-[#999] print:px-[18mm] print:py-[8mm] print:[mask:none]">
              <h2 id={`${id}pay`} className="text-lg font-semibold tracking-tight sm:max-lg:col-start-2 print:col-start-2">
                {payee ? "Pay it from your bank" : "Pay it"}
              </h2>
              {/* Nobody can scan the phone they are holding, so there it is left out. */}
              {payee && currency === "EUR" && (
                <>
                  <p className="mt-1 hidden text-sm text-pretty text-foreground/75 sm:block sm:max-lg:col-start-2 print:col-start-2">Your bank app can scan this. It fills in the rest.</p>
                  <PointHere value={transfer(payee, total, number)} label={`Code to pay ${money(total)} with a bank app`} round={0.4} className="mt-4 hidden w-full self-start rounded-xl border sm:block sm:max-lg:col-start-1 sm:max-lg:row-span-3 sm:max-lg:row-start-1 sm:max-lg:mt-0 print:col-start-1 print:row-span-3 print:row-start-1 print:mt-0 print:border-0" />
                </>
              )}
              <div className="mt-4 sm:max-lg:col-start-2 print:col-start-2 print:mt-2">
                {payee && (
                  <div className="print:grid print:grid-cols-2 print:gap-x-[8mm]">
                    <Copy label="To" value={payee.name} />
                    <Copy label="IBAN" value={payee.iban.replace(/\s/g, "")} shown={payee.iban.replace(/\s/g, "").replace(/(.{4})(?=.)/g, "$1 ")} />
                    <Copy label="Amount" value={total.toFixed(2)} shown={money(total)} />
                    <Copy label="Reference" value={number} />
                  </div>
                )}
                {link && (
                  <a href={link.href} className={cn("mt-4 flex h-11 items-center justify-center rounded-xl border px-5 text-sm font-medium hover:border-foreground/40 print:hidden", ring)}>
                    {link.label}
                  </a>
                )}
                <button type="button" onClick={() => send(true)} className={cn("mt-4 h-11 w-full cursor-pointer rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-[scale] active:scale-98 motion-reduce:transition-none print:hidden", ring)}>
                  I have sent it
                </button>
              </div>
            </div>
          </aside>

          {/* The sheet. */}
          <article ref={sheet} aria-label={`Invoice ${number}`} className="min-w-0 [filter:drop-shadow(0_1px_1px_rgb(0_0_0/0.1))] lg:col-start-1 lg:row-start-1 print:[filter:none]">
            <div className="h-full rounded-b-2xl bg-card p-5 text-card-foreground [mask:radial-gradient(circle_at_50%_0,transparent_2.5px,#000_3px)_50%_0/10px_100%] sm:p-10 lg:rounded-l-2xl lg:rounded-r-none lg:[mask:radial-gradient(circle_at_100%_50%,transparent_2.5px,#000_3px)_0_50%/100%_10px] print:rounded-none print:px-[18mm] print:pt-[18mm] print:pb-0 print:[mask:none]">
              <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
                <p className="text-xl font-semibold tracking-tight">Invoice {number}</p>
                <p className="text-sm text-foreground/75">
                  {day(date, full)}
                  <span className="hidden print:inline">, to be paid by {day(due, full)}</span>
                </p>
              </div>

              <div className="mt-8 grid gap-x-8 gap-y-6 text-sm leading-6 max-sm:grid-cols-2 sm:grid-cols-3 print:mt-[8mm] print:leading-5">
                {(
                  [
                    ["From", from],
                    ["For", to],
                  ] as const
                ).map(([label, who]) => (
                  <div key={label}>
                    <p className="text-foreground/70">{label}</p>
                    <p className="font-medium">{who.name}</p>
                    {who.lines.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                ))}
                <div className={cn("max-sm:col-span-2", !reference && "print:hidden")}>
                  <label htmlFor={`${id}reference`} className="text-foreground/70">
                    Your reference
                  </label>
                  <input
                    id={`${id}reference`}
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    onBlur={() => onReference?.(reference)}
                    maxLength={40}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Write it here"
                    aria-describedby={`${id}why`}
                    className="block h-7 w-full rounded-none border-b border-dashed border-foreground/40 bg-transparent text-base font-medium outline-none placeholder:font-normal placeholder:text-foreground/60 focus-visible:border-solid focus-visible:border-foreground sm:text-sm print:border-0"
                  />
                  <p id={`${id}why`} className="mt-1 text-xs text-foreground/70 print:hidden">
                    Goes on the sheet when you print it.
                  </p>
                </div>
              </div>

              <ul className="mt-10 border-t print:mt-[8mm]">
                {items.map((item, i) => {
                  const on = marked.includes(i);
                  return (
                    <li key={i} className="border-b break-inside-avoid">
                      <button
                        type="button"
                        aria-pressed={on}
                        title={on ? undefined : "Mark this line"}
                        onClick={() => setMarked(on ? marked.filter((one) => one !== i) : [...marked, i])}
                        className={cn("-mx-3 grid w-[calc(100%+1.5rem)] cursor-pointer grid-cols-[minmax(0,1fr)_auto] gap-x-6 rounded-lg px-3 py-4 text-left hover:bg-accent/60 print:py-2.5", ring)}
                      >
                        <span className="min-w-0">
                          <span
                            className="-mx-[0.16em] box-decoration-slice rounded-[0.2em_0.45em_0.25em_0.4em] bg-no-repeat px-[0.16em] font-medium transition-[background-size] duration-300 ease-out [--wet:75%] motion-reduce:transition-none dark:[--wet:45%] print:bg-none!"
                            style={{ backgroundImage: `linear-gradient(100deg, ${wet}, color-mix(in oklab, ${pen} calc(var(--wet) * 0.8), transparent) 40%, ${wet})`, backgroundPosition: "0 60%", backgroundSize: `${on ? 100 : 0}% 88%` }}
                          >
                            {item.title}
                          </span>
                          {item.text && <span className="mt-0.5 block text-sm text-pretty text-foreground/75">{item.text}</span>}
                          {item.count !== undefined && (
                            <span className="mt-0.5 block text-sm text-foreground/75">
                              {item.count.toLocaleString(locale)} {item.unit} at {money(item.price)}
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums">{money(each[i])}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 flex flex-col-reverse justify-between gap-x-10 gap-y-8 break-inside-avoid sm:flex-row">
                <div className="min-w-0 text-sm sm:max-w-64">
                  {paid ? (
                    <StampInk
                      label="Paid"
                      note={day(paid, { month: "short", day: "numeric", year: "numeric" })}
                      ink={ink}
                      seed={41}
                      className="mt-4 ml-3 origin-top-left scale-125 -rotate-7 transition-[scale,opacity] delay-500 duration-150 ease-in motion-reduce:transition-none starting:scale-190 starting:opacity-0"
                    />
                  ) : (
                    <div className="print:hidden">
                      <p className="font-medium">Something not right?</p>
                      {question.length ? (
                        <a href={mail} className={cn("mt-2 inline-flex h-10 items-center rounded-lg border px-4 font-medium hover:border-foreground/40", ring)}>
                          Ask about {question.length === 1 ? "this line" : `these ${question.length} lines`}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-pretty text-foreground/75">Mark the line it is about, and ask {from.name}.</p>
                      )}
                    </div>
                  )}
                </div>
                <dl className="grid w-full shrink-0 content-start gap-2 text-sm tabular-nums sm:w-72">
                  {[["Subtotal", sum] as const, ...(tax ? [[`${taxName} ${tax}%`, onTop] as const] : []), ...before.map(({ label, amount }) => [label, -amount] as const)].map(([label, amount]) => (
                    <div key={label} className="flex justify-between gap-6">
                      <dt className="text-foreground/75">{label}</dt>
                      <dd>{money(amount)}</dd>
                    </div>
                  ))}
                  <div className="mt-1 flex justify-between gap-6 border-t-2 border-foreground pt-3 text-xl font-semibold tracking-tight">
                    <dt>{paid ? "Paid" : "To pay"}</dt>
                    <dd>{money(total)}</dd>
                  </div>
                </dl>
              </div>

              {note && <div className="mt-10 border-t pt-6 text-sm leading-6 text-pretty text-foreground/75 print:mt-[8mm]">{note}</div>}
            </div>
          </article>
        </div>
      </div>
    </main>
  );
}
