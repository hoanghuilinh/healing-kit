"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface InsidePicture {
  src: string;
  /** What is in it. It is also the name of the button. */
  alt: string;
  /** Point to keep in view, such as "50% 30%". */
  position?: string;
}

export interface StepInsideProps extends Omit<React.ComponentProps<"section">, "children"> {
  /** The headline, with pictures between the words. */
  line: (string | InsidePicture)[];
  /** Below the headline. Drawn a second time on the open picture, so leave out ids. */
  children?: React.ReactNode;
  /** Milliseconds for a picture to fill the section. */
  pace?: number;
  /** How much the open picture is darkened behind the words, from 0 to 1. */
  shade?: number;
}

const headline = "text-[clamp(2.25rem,7.2vw,5.5rem)] leading-[1.12] font-semibold tracking-tight text-balance";
const pill = "relative -my-[0.1em] inline-block h-[0.82em] w-[1.75em] overflow-hidden rounded-full align-[-0.08em]";

/** Opening section with small pictures between the words. Point at one and it opens up behind the whole headline. */
export function StepInside({ ref, line, children, pace = 700, shade = 0.45, className, style, ...props }: StepInsideProps) {
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!);
  const [open, setOpen] = React.useState(false);
  // The last picture is on top. The one before it stays below until it is covered.
  const [stack, setStack] = React.useState<number[]>([]);
  const [holes, setHoles] = React.useState<Record<number, string>>({});
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const pictures = line.flatMap((part, i) => (typeof part === "string" ? [] : [{ ...part, i }]));
  const cover = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(cover.current);
    },
    [],
  );

  // The shape of the small picture, cut out of the big one.
  const hole = (button: HTMLElement) => {
    const [box, home] = [button.getBoundingClientRect(), root.current!.getBoundingClientRect()];
    return `inset(${box.top - home.top}px ${home.right - box.right}px ${home.bottom - box.bottom}px ${box.left - home.left}px round ${box.height / 2}px)`;
  };
  const enter = (i: number, button: HTMLElement) => {
    clearTimeout(timer.current);
    // A short wait, so a pointer on its way to somewhere else does not open every picture it crosses.
    timer.current = setTimeout(() => {
      setHoles((all) => ({ ...all, [i]: hole(button) }));
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setStack((was) => [...(open ? was.filter((one) => one !== i).slice(-1) : []), i]);
          setOpen(true);
        }),
      );
      clearTimeout(cover.current);
      cover.current = setTimeout(() => setStack((was) => was.slice(-1)), pace + 80);
    }, 90);
  };
  const leave = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 120);
  };

  return (
    <section
      ref={root}
      className={cn("relative isolate overflow-hidden", className)}
      style={style}
      onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
      {...props}
    >
      <h2 className={headline}>
        {line.map((part, i) =>
          typeof part === "string" ? (
            <React.Fragment key={i}>{part} </React.Fragment>
          ) : (
            <React.Fragment key={i}>
              <button
                type="button"
                aria-label={`Show ${part.alt}`}
                aria-pressed={open && stack.at(-1) === i}
                onPointerEnter={(event) => event.pointerType === "mouse" && enter(i, event.currentTarget)}
                onPointerLeave={(event) => event.pointerType === "mouse" && leave()}
                onFocus={(event) => event.currentTarget.matches(":focus-visible") && enter(i, event.currentTarget)}
                onBlur={leave}
                onClick={(event) => {
                  // With a finger: one tap opens it, another closes it.
                  if ((event.nativeEvent as PointerEvent).pointerType !== "touch") return;
                  if (open && stack.at(-1) === i) setOpen(false);
                  else enter(i, event.currentTarget);
                }}
                className={cn(pill, "outline-none focus-visible:ring-4 focus-visible:ring-ring")}
              >
                <img src={part.src} alt="" className="absolute inset-0 size-full object-cover" style={{ objectPosition: part.position }} />
              </button>{" "}
            </React.Fragment>
          ),
        )}
      </h2>
      {children}
      {/* The open picture lies on top with its own white copy of the words, so every letter changes colour exactly where the edge passes. */}
      {pictures.map((picture) => {
        const level = stack.indexOf(picture.i);
        const top = level === stack.length - 1;
        const wide = open && level >= 0;
        return (
          holes[picture.i] && (
            <div
              key={picture.i}
              aria-hidden
              inert
              className={cn(className, "pointer-events-none absolute inset-0 isolate m-0 text-white transition-[clip-path,visibility] ease-[cubic-bezier(0.7,0,0.2,1)] motion-reduce:transition-none", !wide && "invisible")}
              style={{ clipPath: wide ? "inset(0px 0px 0px 0px round 0px)" : holes[picture.i], transitionDuration: `${top ? pace : 0}ms`, zIndex: 10 + level }}
            >
              <img src={picture.src} alt="" className="absolute inset-0 -z-10 size-full object-cover" style={{ objectPosition: picture.position }} />
              <span className="absolute inset-0 -z-10 bg-black" style={{ opacity: shade }} />
              <p className={headline}>
                {line.map((part, i) => (
                  <React.Fragment key={i}>
                    {typeof part === "string" ? (
                      part
                    ) : (
                      <span className={cn(pill, "shadow-[0_0_0_2px_white]")}>
                        <img src={part.src} alt="" className="absolute inset-0 size-full object-cover" style={{ objectPosition: part.position }} />
                      </span>
                    )}{" "}
                  </React.Fragment>
                ))}
              </p>
              {children}
            </div>
          )
        );
      })}
    </section>
  );
}
