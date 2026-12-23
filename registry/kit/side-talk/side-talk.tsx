"use client";

import * as React from "react";
import { ArrowDownIcon, ArrowLeftIcon, HeartIcon, MsgIcon, XmarkIcon } from "@healing-icons/react";
import { HeartIcon as HeartFullIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface SideTalkComment {
  id: string;
  name: string;
  photo?: string;
  /** When it was written, as a date or in milliseconds. */
  at: string | number;
  text: React.ReactNode;
  likes?: number;
  liked?: boolean;
  replies?: SideTalkComment[];
}

export interface SideTalkProps extends Omit<React.ComponentProps<"section">, "children"> {
  comments: SideTalkComment[];
  /** What someone wrote, and the comment it answers. Null when it answers none. */
  onSend: (text: string, to: string | null) => void;
  onLike?: (id: string) => void;
  /** The last time this reader was here. Everything after it is new. */
  since?: string | number;
  /** The name of the reader. What they wrote themselves is never new. */
  me?: string;
  /** The comment that has its answers open from the start, if there is room next to it. */
  defaultOpen?: string;
  heading?: string;
  placeholder?: string;
  color?: string;
  locale?: string;
  /** Another moment than now, in milliseconds. */
  moment?: number;
}

const everyMinute = (tell: () => void) => {
  const clock = setInterval(tell, 5000);
  return () => clearInterval(clock);
};
const thisMinute = () => Math.floor(Date.now() / 60_000);
/** What the server says. Not 0, because clocks in test tools take that for now. */
const unknown = () => 1;

const stamp = (at: string | number) => (typeof at === "number" ? at : Date.parse(at));

/** "12 min. ago", and a date once that is easier to understand. */
function ago(at: string | number, now: number, locale: string) {
  const minutes = Math.round((now - stamp(at)) / 60_000);
  if (now <= 60_000 || minutes >= 6 * 1440) return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: now <= 60_000 ? "UTC" : undefined }).format(stamp(at));
  if (minutes < 1) return "just now";
  const say = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  return minutes < 60 ? say.format(-minutes, "minute") : minutes < 1440 ? say.format(-Math.round(minutes / 60), "hour") : say.format(-Math.round(minutes / 1440), "day");
}

/** Every comment in the order it is read, with the ones it stands under. */
const walk = (list: SideTalkComment[], path: string[] = []): { one: SideTalkComment; path: string[] }[] => list.flatMap((one) => [{ one, path }, ...walk(one.replies ?? [], [...path, one.id])]);

const tones = ["#2f5d8a", "#9a3f63", "#2c6e5a", "#8a5a14", "#5b4a94", "#a3492b"];

function Face({ name, photo, className }: { name: string; photo?: string; className?: string }) {
  if (photo) return <img src={photo} alt="" className={cn("shrink-0 rounded-full object-cover", className)} />;
  const tone = tones[[...name].reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % tones.length];
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white", className)} style={{ background: tone }}>
      {name[0]}
    </span>
  );
}

function Compose({ label, placeholder, action, value, onValue, onSend, className }: { label: string; placeholder: string; action: string; value: string; onValue: (value: string) => void; onSend: () => void; className?: string }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) onSend();
        event.currentTarget.querySelector("textarea")!.focus();
      }}
      className={cn("flex flex-col scroll-m-4 rounded-2xl border bg-background p-2 transition-shadow focus-within:ring-3 focus-within:ring-ring/50", className)}
    >
      <textarea
        rows={1}
        value={value}
        aria-label={label}
        placeholder={placeholder}
        onChange={(event) => onValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.currentTarget.form!.requestSubmit();
        }}
        className="field-sizing-content max-h-60 min-h-10 w-full resize-none bg-transparent px-2 py-1.75 text-base leading-6 outline-none placeholder:text-muted-foreground"
      />
      <span className={cn("grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none", value.trim() ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
        <span inert={!value.trim()} className="flex justify-end overflow-hidden">
          <button className="mt-1 min-h-10 rounded-lg bg-(--tint) px-4 text-sm font-medium text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-inset dark:bg-foreground dark:text-background">{action}</button>
        </span>
      </span>
    </form>
  );
}

/** One branch of the talk. Next to its comment when there is room, over the page when there is not. */
function Branch({ of, label, open, sheet, away, onLeave, className, style, children }: { of: string; label: string; open: boolean; sheet: boolean; away: boolean; onLeave: () => void; className?: string; style: React.CSSProperties; children: React.ReactNode }) {
  const box = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const node = box.current!;
    if (node.open && (!open || node.matches(":modal") !== sheet)) node.close();
    if (!open || node.open) return;
    if (sheet) node.showModal();
    else node.open = true;
  }, [open, sheet]);
  // The keyboard of a phone takes half of the screen. What is left is for the talk.
  React.useEffect(() => {
    const [node, screen] = [box.current!, window.visualViewport];
    if (!open || !sheet || !screen) return;
    const fit = () => {
      if (screen.scale > 1.01) return;
      node.style.setProperty("--high", `${screen.height}px`);
      node.style.setProperty("--top", `${screen.offsetTop}px`);
    };
    fit();
    screen.addEventListener("resize", fit);
    screen.addEventListener("scroll", fit);
    return () => {
      screen.removeEventListener("resize", fit);
      screen.removeEventListener("scroll", fit);
    };
  }, [open, sheet]);
  return (
    <dialog
      ref={box}
      data-branch={of}
      data-column
      aria-label={label}
      inert={away}
      tabIndex={-1}
      style={style}
      onCancel={(event) => {
        event.preventDefault();
        onLeave();
      }}
      onClick={(event) => sheet && event.target === event.currentTarget && onLeave()}
      className={cn(
        "m-0 max-h-none max-w-none p-0 text-foreground outline-none",
        sheet
          ? "fixed top-(--top,0px) right-0 bottom-auto left-auto h-(--high,100dvh) w-[min(100vw,28rem)] translate-x-full overflow-hidden bg-background shadow-2xl transition-[translate,display,overlay] transition-discrete duration-300 ease-[cubic-bezier(0.3,0.9,0.3,1)] backdrop:bg-black/30 backdrop:opacity-0 backdrop:transition-opacity backdrop:duration-300 open:translate-x-0 open:backdrop:opacity-100 motion-reduce:transition-none starting:open:translate-x-full starting:open:backdrop:opacity-0"
          : "static mt-(--at) min-h-(--least) w-(--col) shrink-0 rounded-2xl rounded-tl-none opacity-0 transition-[opacity,display] transition-discrete duration-250 open:opacity-100 motion-reduce:transition-none starting:open:opacity-0",
        className,
      )}
    >
      {children}
    </dialog>
  );
}

/** A talk where every branch has a place of its own, next to the comment it answers. */
export function SideTalk({ comments, onSend, onLike, since, me, defaultOpen, heading, placeholder = "What do you think?", color = "#87590f", locale = "en-US", moment, className, style, ref, ...props }: SideTalkProps) {
  const id = React.useId();
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const tick = React.useSyncExternalStore(everyMinute, thisMinute, unknown);
  const now = moment ?? tick * 60_000;

  const all = walk(comments);
  const byId = new Map(all.map((each) => [each.one.id, each]));
  const isNew = (one: SideTalkComment) => since !== undefined && one.name !== me && stamp(one.at) > stamp(since);
  const news = all.filter(({ one }) => isNew(one));

  // The branches that are there, and how many of them are open. One that closes stays until it is out of sight.
  const [branch, setBranch] = React.useState(() => {
    const from = defaultOpen === undefined ? undefined : byId.get(defaultOpen);
    const path = from ? [...from.path, from.one.id] : [];
    return { path, depth: path.length };
  });
  const path = branch.path.filter((one) => byId.has(one));
  const which = path.join();
  const depth = Math.min(branch.depth, path.length);
  const gone = path.length > depth;
  React.useEffect(() => {
    if (!gone) return;
    const wait = setTimeout(() => setBranch(({ path, depth }) => ({ path: path.slice(0, depth), depth })), 400);
    return () => clearTimeout(wait);
  }, [gone]);

  // Where the eyes go next: to a comment, to a branch, or back to the button it came from.
  const aim = React.useRef<{ to: "row" | "branch" | "field" | "chip"; id: string }>(null);
  const openTo = (next: string[], then: typeof aim.current) => {
    aim.current = then;
    setBranch({ path: next, depth: next.length });
  };
  const leave = (level: number) => {
    aim.current = { to: "chip", id: path[level] };
    setBranch({ path, depth: level });
  };

  const [at, setAt] = React.useState<string>();
  const place = news.findIndex(({ one }) => one.id === at);
  const further = () => {
    const next = news[(place + 1) % news.length];
    setAt(next.one.id);
    openTo(next.path, { to: "row", id: next.one.id });
  };

  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const draft = (key: string) => ({ value: drafts[key] ?? "", onValue: (value: string) => setDrafts((all) => ({ ...all, [key]: value })) });
  const mine = React.useRef<string>(null);
  const send = (to: string | null) => {
    mine.current = to ?? "";
    onSend((drafts[to ?? ""] ?? "").trim(), to);
    setDrafts((all) => ({ ...all, [to ?? ""]: "" }));
  };

  // The answers begin at the height of the comment, so every branch has to know where that is.
  const [room, setRoom] = React.useState<"beside" | "over">();
  const sheet = room === "over";
  React.useLayoutEffect(() => {
    const node = root.current!;
    const strip = node.querySelector<HTMLElement>("[data-strip]")!;
    const align = () => {
      const wide = getComputedStyle(strip).getPropertyValue("--wide") === "1";
      setRoom((was) => {
        // Nothing covers a page that has only just been opened.
        if (!was && !wide) setBranch({ path: [], depth: 0 });
        return wide ? "beside" : "over";
      });
      const { top } = strip.getBoundingClientRect();
      for (const column of strip.querySelectorAll<HTMLElement>("[data-branch]")) {
        const box = strip.querySelector(`[data-row="${CSS.escape(column.dataset.branch!)}"]`)!.getBoundingClientRect();
        column.style.setProperty("--at", `${box.top - top}px`);
        column.style.setProperty("--least", `${box.height + 32}px`);
      }
    };
    align();
    const watch = new ResizeObserver(align);
    watch.observe(strip);
    for (const column of strip.querySelectorAll("[data-column]")) watch.observe(column);
    return () => watch.disconnect();
  }, [which]);

  React.useEffect(() => {
    const [node, goal] = [root.current!, aim.current];
    if (!goal) return;
    aim.current = null;
    const row = node.querySelector<HTMLElement>(`[data-row="${CSS.escape(goal.id)}"]`);
    const open = node.querySelector<HTMLElement>(`[data-branch="${CSS.escape(goal.id)}"]`);
    const spot = { row: row?.querySelector<HTMLElement>("[data-next]") ?? row, chip: row?.querySelector<HTMLElement>("[data-chip]"), branch: open, field: open?.querySelector("textarea") }[goal.to];
    spot?.focus({ preventScroll: true });
    if (goal.to === "row") row?.scrollIntoView({ block: "center", inline: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [branch]);

  // What you just wrote should be in sight.
  React.useEffect(() => {
    const to = mine.current;
    if (to === null) return;
    mine.current = null;
    const rows = root.current!.querySelectorAll<HTMLElement>(`[data-list="${CSS.escape(to)}"] > li`);
    // In a branch the box you write in comes right after it, and it should not slip away either.
    (root.current!.querySelector(`[data-branch="${CSS.escape(to)}"]:not(:modal) form`) ?? rows[rows.length - 1])?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [all.length]);

  const list = (of: SideTalkComment[], level: number, to: string) => (
    <ol data-list={to}>
      {of.map((one, i) => {
        const open = level < depth && path[level] === one.id;
        const replies = one.replies ?? [];
        const inside = walk(replies).filter((each) => isNew(each.one)).length;
        const line = isNew(one) && !(of[i - 1] && isNew(of[i - 1]));
        return (
          <li key={one.id} className={cn(room && "transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0")}>
            {line && (
              <p className="flex items-center gap-3 pt-3 pb-1 text-xs font-medium text-(--ink) @2xl:px-4">
                New
                <span aria-hidden className="h-px flex-1 bg-(--ink)/30" />
              </p>
            )}
            <article
              data-row={one.id}
              tabIndex={-1}
              aria-label={`${one.name}, ${ago(one.at, now, locale)}`}
              className={cn(
                "relative flex scroll-m-24 gap-3 rounded-2xl py-3.5 outline-none @2xl:px-4",
                at === one.id && "bg-(--ink)/10 @max-2xl:-mx-3 @max-2xl:px-3",
                // It runs over into the branch it has opened, and both become one shape.
                open &&
                  !sheet &&
                  "rounded-r-none bg-(--sheet) before:absolute before:top-0 before:left-full before:h-full before:w-(--reach) before:bg-(--sheet) after:absolute after:top-full after:left-[calc(100%+var(--reach)-1rem)] after:size-4 after:bg-[radial-gradient(circle_at_0_100%,transparent_calc(1rem-0.5px),var(--sheet)_1rem)]",
              )}
              style={{ "--sheet": `var(--sheet-${level % 2})`, "--reach": level ? "1.5rem" : "1rem" } as React.CSSProperties}
            >
              <Face name={one.name} photo={one.photo} className="mt-0.5 size-9 text-sm" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold">{one.name}</span>
                  <span className="text-sm text-foreground/65">{ago(one.at, now, locale)}</span>
                </p>
                <div id={`${id}${one.id}`} className="mt-0.5 text-pretty wrap-anywhere whitespace-pre-line">
                  {one.text}
                </div>
                <div className="-ml-2 flex flex-wrap items-center gap-x-1 pt-1 text-sm text-foreground/75">
                  {(onLike || one.likes) && (
                    <button type="button" aria-pressed={Boolean(one.liked)} aria-label={`Like, ${one.likes ?? 0}`} onClick={() => onLike?.(one.id)} className={cn("flex min-h-10 items-center gap-1.5 rounded-lg px-2 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", one.liked && "text-(--ink)")}>
                      {one.liked ? <HeartFullIcon size={17} className="transition-transform duration-300 starting:scale-50" /> : <HeartIcon size={17} />}
                      {one.likes || ""}
                    </button>
                  )}
                  <button
                    type="button"
                    data-chip
                    aria-expanded={open}
                    onClick={() => (open ? leave(level) : openTo([...path.slice(0, level), one.id], { to: replies.length ? "branch" : "field", id: one.id }))}
                    className={cn("flex min-h-10 items-center gap-2 rounded-lg px-2 font-medium outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", open && "text-foreground")}
                  >
                    {replies.length ? (
                      <>
                        <span aria-hidden className="flex">
                          {[...new Map(replies.map((reply) => [reply.name, reply])).values()].slice(0, 3).map((reply) => (
                            <Face key={reply.name} name={reply.name} photo={reply.photo} className="-ml-1 size-5 text-[0.625rem] ring-2 ring-(--under) first:ml-0" />
                          ))}
                        </span>
                        {`${replies.length} ${replies.length === 1 ? "reply" : "replies"}`}
                      </>
                    ) : (
                      <>
                        <MsgIcon size={17} />
                        Reply
                      </>
                    )}
                    {inside > 0 && <span className="rounded-full bg-(--ink) px-1.5 text-xs leading-5 text-background">{inside} new</span>}
                  </button>
                  {/* The way to the next one travels along, so nobody has to go back up for it. */}
                  {at === one.id && place < news.length - 1 && (
                    <button type="button" data-next aria-describedby={`${id}${one.id}`} onClick={further} className="ml-auto flex min-h-10 items-center gap-1.5 rounded-lg px-2 font-medium text-(--ink) outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      Next new
                      <ArrowDownIcon size={16} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          </li>
        );
      })}
    </ol>
  );

  const name = heading ?? `${all.length} ${all.length === 1 ? "comment" : "comments"}`;

  return (
    <section
      ref={root}
      aria-labelledby={`${id}title`}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !depth || event.nativeEvent.isComposing) return;
        event.preventDefault();
        leave(depth - 1);
      }}
      className={cn(
        "@container text-foreground [--ink:var(--tint)] [--sheet-0:color-mix(in_oklab,var(--tint)_9%,var(--background))] [--sheet-1:color-mix(in_oklab,var(--tint)_19%,var(--background))] [--under:var(--background)] dark:[--ink:color-mix(in_oklab,var(--tint)_55%,white)] dark:[--sheet-0:color-mix(in_oklab,var(--tint)_20%,var(--background))] dark:[--sheet-1:color-mix(in_oklab,var(--tint)_36%,var(--background))]",
        className,
      )}
      style={{ "--tint": color, ...style } as React.CSSProperties}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-x-4 pb-4 @2xl:px-4">
        <h2 id={`${id}title`} className="text-2xl leading-10 font-semibold tracking-tight">
          {name}
        </h2>
        {news.length > 0 && (
          <button type="button" onClick={further} className="flex h-10 items-center gap-1.5 rounded-full bg-(--ink) pr-3 pl-4 text-sm font-medium text-background outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
            {place < 0 ? `${news.length} new` : `${place + 1} of ${news.length} new`}
            <ArrowDownIcon size={16} />
          </button>
        )}
      </div>
      <div className="overflow-x-clip @max-2xl:-mx-3 @max-2xl:px-3">
        <div
          data-strip
          className="flex flex-col gap-4 transition-transform duration-350 ease-[cubic-bezier(0.3,0.9,0.3,1)] [--col:calc((100cqw-1rem)/2)] motion-reduce:transition-none @2xl:flex-row @2xl:items-start @2xl:[--wide:1]"
          style={{ transform: !sheet && depth > 1 ? `translateX(calc(${1 - depth} * (var(--col) + 1rem)))` : undefined }}
        >
          <div data-column inert={!sheet && depth > 1} className={cn("shrink-0 transition-opacity duration-300 @max-2xl:order-2 @2xl:w-(--col)", !sheet && depth > 1 && "opacity-0")}>
            {list(comments, 0, "")}
          </div>
          <Compose label="Your comment" placeholder={placeholder} action="Post" {...draft("")} onSend={() => send(null)} className={cn("transition-[opacity,box-shadow] duration-300 motion-reduce:transition-none @2xl:sticky @2xl:top-4 @2xl:mt-1.5 @2xl:min-w-0 @2xl:flex-1 starting:opacity-0", !sheet && path.length > 0 && "hidden")} />
          {path.map((one, level) => {
            const { one: comment } = byId.get(one)!;
            const replies = comment.replies ?? [];
            const first = !sheet && level === depth - 2;
            const away = !sheet && level < depth - 2;
            return (
              <Branch key={one} of={one} label={`Replies to ${comment.name}`} open={Boolean(room) && level < depth} sheet={sheet} away={away} onLeave={() => leave(level)} className={cn(!sheet && "bg-(--under)", first && "rounded-tl-2xl", away && "open:opacity-0")} style={{ "--under": sheet ? "var(--background)" : `var(--sheet-${level % 2})` } as React.CSSProperties}>
                <div className={cn(sheet ? "flex h-full flex-col px-4" : "p-2")}>
                  <div className={cn("flex shrink-0 items-center gap-1", sheet ? "-mx-2 h-16" : "h-11 pl-2")}>
                    {(sheet || first) && (
                      <button type="button" aria-label="Back" onClick={() => leave(sheet ? level : depth - 1)} className="-ml-1 grid size-11 place-items-center rounded-xl outline-none hover:bg-foreground/6 focus-visible:ring-3 focus-visible:ring-ring/50">
                        <ArrowLeftIcon size={18} />
                      </button>
                    )}
                    <p className={cn("min-w-0 flex-1 truncate text-sm font-medium", !sheet && !first && "pl-2")}>{`${replies.length ? "Replies" : "Reply"} to ${comment.name}`}</p>
                    {!sheet && (
                      <button type="button" aria-label="Close" onClick={() => leave(level)} className={cn("grid size-11 place-items-center rounded-xl outline-none hover:bg-foreground/6 focus-visible:ring-3 focus-visible:ring-ring/50", first && "invisible")}>
                        <XmarkIcon size={16} />
                      </button>
                    )}
                  </div>
                  <div className={cn(sheet && "@container -mx-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3")}>
                    {sheet && <blockquote className="mb-2 line-clamp-6 border-l-2 border-(--ink) py-0.5 pl-3.5 text-pretty text-foreground/75">{comment.text}</blockquote>}
                    {list(replies, level + 1, one)}
                  </div>
                  <Compose label={`Your reply to ${comment.name}`} placeholder={`Reply to ${comment.name.split(" ")[0]}`} action="Reply" {...draft(one)} onSend={() => send(one)} className={cn("shrink-0", sheet ? "mt-2 mb-4" : "mt-1")} />
                </div>
              </Branch>
            );
          })}
        </div>
      </div>
    </section>
  );
}
