"use client";

import * as React from "react";
import { ArrowRightIcon, CheckIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface SignOffProps extends Omit<React.ComponentProps<"footer">, "title"> {
  /** Set across the whole width at the bottom. Short names look best. */
  name: string;
  /** One or two sentences at the top. */
  title?: React.ReactNode;
  groups: { label: string; links: { label: string; href: string }[] }[];
  /** Shows an email field. Throw an error with a message to show it under the field. */
  onJoin?: (email: string) => void | Promise<void>;
  joinLabel?: string;
  joined?: string;
  /** Small print, on the last line above the name. */
  children?: React.ReactNode;
  /** How far the letters rest below the edge, from 0 to 1. */
  sink?: number;
  /** How far from the pointer letters still rise, in widths of the footer. */
  reach?: number;
}

/** Footer that ends on your name. The letters stand half hidden and rise to meet the pointer. */
export function SignOff({ name, title, groups, onJoin, joinLabel = "Your email", joined = "You are on the list.", children, sink = 0.42, reach = 0.22, className, ...props }: SignOffProps) {
  return (
    <footer className={cn("@container/foot w-full overflow-clip", className)} {...props}>
      <div className="grid gap-10 @3xl/foot:grid-cols-[1.4fr_2fr] @3xl/foot:gap-16">
        <div>
          {title && <p className="max-w-sm text-2xl font-semibold tracking-tight text-balance">{title}</p>}
          {onJoin && <Join {...{ onJoin, joinLabel, joined }} />}
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 text-sm @xl/foot:grid-cols-3">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="pb-1.5 text-muted-foreground">{group.label}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="group inline-flex min-h-11 items-center rounded-md font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 @3xl/foot:min-h-9">
                      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-size-[0%_1px] bg-[0_100%] bg-no-repeat transition-[background-size] duration-300 ease-out group-hover:bg-size-[100%_1px] motion-reduce:transition-none">{link.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      {children && <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">{children}</div>}
      <Name {...{ name, sink, reach }} />
    </footer>
  );
}

function Name({ name, sink, reach }: Required<Pick<SignOffProps, "name" | "sink" | "reach">>) {
  const stage = React.useRef<HTMLDivElement>(null);
  const word = React.useRef<HTMLSpanElement>(null);
  // Size of the type as a share of the width. A guess first, then measured in the font you really use.
  const [fit, setFit] = React.useState({ size: 100 / (name.length * 0.6), shift: 0 });
  const letters = [...name];

  React.useLayoutEffect(() => {
    let live = true;
    const measure = () => {
      if (!live || !word.current || !stage.current) return;
      const look = getComputedStyle(word.current);
      const now = parseFloat(look.fontSize);
      const pen = document.createElement("canvas").getContext("2d");
      if (!pen || !now) return;
      // Letters carry air on both sides. Take it off, so the ink itself touches both margins.
      pen.font = `${look.fontWeight} 100px ${look.fontFamily}`;
      const [first, last] = [pen.measureText(name[0]), pen.measureText(name.at(-1)!)];
      const left = -first.actualBoundingBoxLeft / 100;
      const right = (last.width - last.actualBoundingBoxRight) / 100 + (parseFloat(look.letterSpacing) || 0) / now;
      const ink = word.current.getBoundingClientRect().width / now - left - right;
      if (ink > 0) setFit({ size: 100 / ink, shift: -left });
    };
    measure();
    void document.fonts?.ready.then(measure);
    return () => {
      live = false;
    };
  }, [name]);

  React.useEffect(() => {
    const node = stage.current!;
    const spans = [...word.current!.children] as HTMLElement[];
    const lift = (x: number | null) => {
      const box = node.getBoundingClientRect();
      for (const span of spans) {
        const middle = span.offsetLeft + span.offsetWidth / 2;
        const near = x === null ? 0 : Math.max(0, 1 - Math.abs(x - box.left - middle) / (box.width * reach));
        // Eased, so the tallest letter has shoulders instead of a peak.
        span.style.setProperty("--up", String(near * near * (3 - 2 * near)));
      }
    };
    const move = (event: PointerEvent) => event.pointerType === "mouse" && lift(event.clientX);
    const leave = () => lift(null);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    // Without a mouse the name stands up letter by letter as it scrolls into view.
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && spans.forEach((span) => span.style.setProperty("--up", "1")), { threshold: 0.5 });
    if (window.matchMedia("(hover: none)").matches) watch.observe(node);
    return () => {
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
      watch.disconnect();
    };
  }, [name, reach]);

  return (
    <div ref={stage} aria-hidden className="@container/name mt-2 overflow-clip select-none">
      <span
        ref={word}
        className="relative inline-block font-semibold tracking-[-0.04em] whitespace-pre"
        // A line exactly as tall as the capitals, with the room for the part that hides.
        style={{ fontSize: `${fit.size}cqw`, marginLeft: `${fit.shift}em`, lineHeight: 0.86, "--sink": sink } as React.CSSProperties}
      >
        {letters.map((letter, i) => (
          <span
            key={i}
            className="inline-block translate-y-[calc((1-var(--up,0))*var(--sink)*100%)] transition-[translate] duration-500 ease-[cubic-bezier(0.2,1.3,0.4,1)] motion-reduce:transition-none"
            style={{ transitionDelay: `${i * 12}ms` }}
          >
            {letter}
          </span>
        ))}
      </span>
    </div>
  );
}

function Join({ onJoin, joinLabel, joined }: Required<Pick<SignOffProps, "onJoin" | "joinLabel" | "joined">>) {
  const id = React.useId();
  const [state, setState] = React.useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = React.useState("");
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("email") as HTMLInputElement;
    if (!field.value.trim() || field.validity.typeMismatch) {
      setError("Check the address, something is missing.");
      return field.focus();
    }
    setError("");
    setState("busy");
    try {
      await onJoin(field.value.trim());
      setState("done");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "That did not work. Try again.");
      setState("idle");
    }
  };
  return (
    <div className="mt-6 max-w-sm">
      {state !== "done" && (
        <form noValidate onSubmit={submit} className="relative">
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder={joinLabel}
            aria-label={joinLabel}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}error` : undefined}
            onChange={() => error && setError("")}
            className="h-12 w-full rounded-full border border-input bg-transparent pr-14 pl-5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
          />
          <button type="submit" aria-label="Join" aria-busy={state === "busy"} className="absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-full bg-primary text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 aria-busy:opacity-60">
            <ArrowRightIcon size={18} />
          </button>
        </form>
      )}
      <p aria-live="polite" className="min-h-6 text-sm">
        {state === "done" ? (
          <span className="flex h-12 items-center gap-2 font-medium">
            <CheckIcon size={18} /> {joined}
          </span>
        ) : (
          error && (
            <span id={`${id}error`} className="block pt-2 pl-5 text-destructive">
              {error}
            </span>
          )
        )}
      </p>
    </div>
  );
}
