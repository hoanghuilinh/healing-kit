"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { BagShopping2Icon, ChevronDownIcon, EnvelopeIcon, MinusIcon, PlusIcon, TruckIcon, XmarkIcon } from "@healing-icons/react";
import { StarIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";
import { AllAround, type AllAroundProps } from "@/components/ui/all-around";
import { LifeSize } from "@/components/ui/life-size";
import { NumberRoll } from "@/components/ui/number-roll";

export interface ProductPageColor {
  id: string;
  name: string;
  /** Any CSS color. The top of the page takes on a little of it. */
  tone: string;
  pictures: { src: string; alt: string }[];
  /** The thing with nothing behind it. This is what jumps into the bag, and what the real size is shown with. */
  cut: string;
  /** How many are left. At 0 the button makes room for a note when it returns. */
  stock?: number;
  /** When a sold out one returns, such as "in the middle of January". */
  back?: string;
}

export interface ProductPageReview {
  name: string;
  stars: number;
  /** ISO date. */
  date: string;
  /** Which one they bought. */
  color?: string;
  title: string;
  text: string;
}

export interface ProductPageProps extends Omit<React.ComponentProps<"main">, "children"> {
  brand: string;
  links?: { label: string; href: string }[];
  name: string;
  /** One sentence under the name. */
  line: string;
  price: number;
  /** ISO code of the currency. */
  currency?: string;
  colors: ProductPageColor[];
  /** The hour the courier comes, how many working days it takes, the time zone of the shop, and the days nobody works, as "12-25". */
  delivery: { cutoff: number; days: number; zone: string; closed?: string[] };
  promises?: { icon?: React.ReactNode; text: string }[];
  details?: { title: string; text: React.ReactNode }[];
  /** A film of one full turn. */
  around?: Pick<AllAroundProps, "src" | "poster" | "stops"> & { title: string; text: string };
  /** Real size in millimetres. */
  size?: { title: string; text: string; width: number; height: number };
  /** How many people gave 5, 4, 3, 2 and 1 stars. */
  ratings: number[];
  reviews: ProductPageReview[];
  /** Where the bag leads. */
  checkout?: string;
  onBag?: (bag: Record<string, number>) => void;
  /** Someone left their address for a color that is sold out. */
  onNotify?: (email: string, color: string) => void;
}

/** When the courier leaves, and the day it arrives. Weekends and holidays do not count. */
function plan(now: number, { cutoff, days, zone, closed = [] }: ProductPageProps["delivery"]) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(now);
  const clock = Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
  const day = new Date(Date.UTC(clock.year, clock.month - 1, clock.day));
  const rest = () => day.getUTCDay() % 6 === 0 || closed.includes(day.toISOString().slice(5, 10));
  const next = () => {
    do day.setUTCDate(day.getUTCDate() + 1);
    while (rest());
  };
  const left = rest() ? 0 : Math.max(0, cutoff * 60 - clock.hour * 60 - clock.minute);
  if (!left) next();
  for (let i = 0; i < days; i++) next();
  return { left, day };
}
const often = (tell: () => void) => {
  const timer = setInterval(tell, 5000);
  return () => clearInterval(timer);
};
const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function Stars({ value, size = 18 }: { value: number; size?: number }) {
  const row = Array.from({ length: 5 }, (_, i) => <StarIcon key={i} size={size} className="shrink-0" />);
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="relative inline-flex text-foreground/20">
      {row}
      <span className="absolute inset-y-0 left-0 flex overflow-hidden text-foreground" style={{ width: `${value * 20}%` }}>
        {row}
      </span>
    </span>
  );
}

function Stepper({ label, value, min = 1, max, onStep, className }: { label: string; value: number; min?: number; max: number; onStep: (value: number) => void; className?: string }) {
  const button = cn("grid aspect-square h-full place-items-center rounded-full transition-colors hover:not-aria-disabled:bg-accent hover:not-aria-disabled:text-accent-foreground aria-disabled:opacity-35", ring);
  return (
    <div role="group" aria-label={label} className={cn("flex h-12 shrink-0 items-center rounded-full border bg-background", className)}>
      <button type="button" aria-label="One less" aria-disabled={value <= min} onClick={() => value > min && onStep(value - 1)} className={button}>
        <MinusIcon size={18} />
      </button>
      <span aria-live="polite" className="min-w-5 text-center font-medium tabular-nums">
        {value}
      </span>
      <button type="button" aria-label="One more" aria-disabled={value >= max} onClick={() => value < max && onStep(value + 1)} className={button}>
        <PlusIcon size={18} />
      </button>
    </div>
  );
}

/** A page for one thing you sell. People can turn it around, see how big it really is, and what the ones who own it say. */
export function ProductPage({ brand, links = [], name, line, price, currency = "EUR", colors, delivery, promises = [], details = [], around, size, ratings, reviews, checkout = "#", onBag, onNotify, className, ...props }: ProductPageProps) {
  const id = React.useId();
  const [picked, setPicked] = React.useState(colors[0].id);
  /** The color the pictures show, and the one they showed before. They follow once the new pictures have arrived. */
  const [[worn, was], setWorn] = React.useState([colors[0].id, ""]);
  const [count, setCount] = React.useState(1);
  const [bag, setBag] = React.useState<Record<string, number>>({});
  const [gone, setGone] = React.useState<{ id: string; count: number } | null>(null);
  const [flying, setFlying] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const [away, setAway] = React.useState(false);
  const [at, setAt] = React.useState(0);
  const [stars, setStars] = React.useState(0);
  const [asked, setAsked] = React.useState<Record<string, string>>({});
  const flyer = React.useRef<HTMLImageElement>(null);
  const basket = React.useRef<HTMLButtonElement>(null);
  const counter = React.useRef<HTMLDivElement>(null);
  const viewer = React.useRef<HTMLDialogElement>(null);
  const pressed = React.useRef(false);

  const color = colors.find((one) => one.id === picked) ?? colors[0];
  const files = color.pictures.map(({ src }) => src).join("\n");
  React.useEffect(() => {
    let stale = false;
    const load = files.split("\n").map((src) => Object.assign(new Image(), { src }).decode().catch(() => {}));
    void Promise.all(load).then(() => !stale && setWorn((now) => (now[0] === picked ? now : [picked, now[0]])));
    return () => {
      stale = true;
    };
  }, [files, picked]);
  React.useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    watch.observe(counter.current!);
    return () => watch.disconnect();
  }, []);

  const money = (value: number) => new Intl.NumberFormat("en", { style: "currency", currency, minimumFractionDigits: value % 1 ? 2 : 0 }).format(value);
  const inside = Object.values(bag).reduce((sum, one) => sum + one, 0);
  const left = (color.stock ?? 99) - (bag[color.id] ?? 0);
  const minute = React.useSyncExternalStore(often, () => Math.floor(Date.now() / 60000), () => 0);
  const { left: rest, day } = plan(minute * 60000, delivery);
  const total = ratings.reduce((sum, one) => sum + one, 0);
  const average = Math.round((ratings.reduce((sum, one, i) => sum + one * (5 - i), 0) / Math.max(1, total)) * 10) / 10;
  const told = reviews.filter((review) => !stars || review.stars === stars);

  const fill = (next: Record<string, number>) => {
    setBag(next);
    onBag?.(next);
  };
  /** The thing itself jumps into the bag. The bag opens when it lands, and leaves your place on the page alone. */
  const put = (event: React.MouseEvent) => {
    const many = Math.min(count, left);
    if (many < 1) return;
    fill({ ...bag, [color.id]: (bag[color.id] ?? 0) + many });
    setCount(1);
    setGone(null);
    pressed.current = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setOpen(true);
    const [thing, home, start, end] = [flyer.current!, basket.current!, event.currentTarget.getBoundingClientRect(), basket.current!.getBoundingClientRect()];
    const [x, y] = [start.x + start.width / 2, start.y + start.height / 2];
    const [dx, dy] = [end.x + end.width / 2 - x, end.y + end.height / 2 - y];
    setFlying((now) => now + many);
    const flight = thing.animate(
      Array.from({ length: 25 }, (_, i) => {
        const t = i / 24;
        const grow = t < 0.3 ? 0.3 + (t / 0.3) * 0.7 : 1 - 0.88 * ((t - 0.3) / 0.7) ** 2;
        return { opacity: 1, transform: `translate(${x + dx * t * t * (3 - 2 * t)}px, ${y + dy * t ** 1.4 - Math.sin(Math.PI * t) * 60}px) translate(-50%, -50%) rotate(${Math.sin(Math.PI * t) * 14 * Math.sign(dx)}deg) scale(${grow})` };
      }),
      { duration: 780 },
    );
    flight.onfinish = () => {
      home.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 320, easing: "ease-out" });
      setFlying((now) => now - many);
      setOpen(true);
    };
  };
  const look = (index: number) => {
    const node = viewer.current!;
    node.showModal();
    node.querySelectorAll("img")[index].scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" });
  };

  const add = (
    <>
      <span>{left > 0 ? "Put in bag" : "All of them are yours"}</span>
      {left > 0 && <NumberRoll value={price * count} locale="en" format={{ style: "currency", currency, minimumFractionDigits: price % 1 ? 2 : 0 }} />}
    </>
  );
  const button = cn("flex h-12 items-center justify-between gap-6 rounded-full bg-primary px-6 font-medium whitespace-nowrap text-primary-foreground transition-[scale,opacity] duration-150 active:scale-98 aria-disabled:opacity-50", ring);

  return (
    <main className={cn("bg-background text-foreground", className)} {...props}>
      <style href="product-page" precedence="default">{`@keyframes product-page{from{opacity:0}}`}</style>
      <div style={{ "--tone": color.tone } as React.CSSProperties} className="bg-[color-mix(in_oklab,var(--tone)_13%,var(--background))] transition-colors duration-700 md:rounded-b-[2.5rem]">
        <header className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 md:h-20 md:px-10">
          <p className="text-xl font-semibold tracking-tight">{brand}</p>
          <nav aria-label="Shop" className="hidden gap-8 text-sm font-medium md:flex">
            {links.map((link) => (
              <a key={link.label} href={link.href} className={cn("rounded-sm underline-offset-4 hover:underline", ring)}>
                {link.label}
              </a>
            ))}
          </nav>
          {/* Holds the place of the bag, which stays on the screen. */}
          <span className="size-12" />
        </header>
        <Popover.Root
          open={open}
          onOpenChange={(next) => {
            pressed.current = true;
            setOpen(next);
          }}
        >
          <div className="pointer-events-none fixed inset-x-0 top-0 z-30">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-end px-5 md:h-20 md:px-10">
              <Popover.Trigger ref={basket} aria-label={`Bag, ${inside} ${inside === 1 ? "thing" : "things"}`} className={cn("pointer-events-auto relative grid size-12 place-items-center rounded-full border bg-background text-foreground transition-colors hover:border-foreground/40", ring)}>
                <BagShopping2Icon size={22} />
                {inside - flying > 0 && (
                  <span aria-hidden className="absolute -top-1 -right-1 grid h-5.5 min-w-5.5 place-items-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums">
                    {inside - flying}
                  </span>
                )}
              </Popover.Trigger>
            </div>
          </div>
          <Popover.Portal>
            <Popover.Positioner align="end" sideOffset={10} collisionPadding={12} className="z-50">
              <Popover.Popup
                initialFocus={() => pressed.current}
                finalFocus={() => pressed.current}
                className="flex max-h-(--available-height) w-[min(23rem,var(--available-width))] origin-(--transform-origin) flex-col overflow-y-auto rounded-3xl border bg-popover p-5 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-200 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none"
              >
                <Popover.Title className="text-lg font-semibold tracking-tight">{inside ? "In your bag" : "Your bag is empty"}</Popover.Title>
                <ul className="grid">
                  {colors.map(
                    (one) =>
                      bag[one.id] > 0 && (
                        <li key={one.id} className="flex items-center gap-4 border-b py-4 last:border-0">
                          <img src={one.pictures[0].src} alt="" className="size-16 rounded-xl object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{one.name}</p>
                            <p className="text-sm text-muted-foreground tabular-nums">{money(price * bag[one.id])}</p>
                          </div>
                          <Stepper
                            label={`${one.name}, how many`}
                            className="h-10"
                            value={bag[one.id]}
                            min={0}
                            max={one.stock ?? 99}
                            onStep={(next) => {
                              fill({ ...bag, [one.id]: next });
                              setGone(next ? null : { id: one.id, count: 1 });
                            }}
                          />
                        </li>
                      ),
                  )}
                </ul>
                {gone && (
                  <p className="mt-3 flex items-center justify-between gap-4 text-sm">
                    {colors.find((one) => one.id === gone.id)?.name} is out of the bag.
                    <button
                      type="button"
                      autoFocus
                      onClick={() => {
                        fill({ ...bag, [gone.id]: gone.count });
                        setGone(null);
                      }}
                      className={cn("h-10 shrink-0 rounded-full border px-4 font-medium transition-colors hover:border-foreground/40", ring)}
                    >
                      Put it back
                    </button>
                  </p>
                )}
                {inside > 0 && (
                  <a href={checkout} className={cn(button, "mt-2")}>
                    Check out <span className="tabular-nums">{money(price * inside)}</span>
                  </a>
                )}
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>

        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-14 pb-10 md:px-10 md:pb-14 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="relative">
            <div role="group" aria-label="Pictures" onScroll={(event) => setAt(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))} className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:grid md:grid-cols-2 md:gap-3 md:overflow-visible">
              {color.pictures.map((picture, i) => (
                <button key={i} type="button" aria-label={`Look closer: ${picture.alt}`} onClick={() => look(i)} className={cn("relative aspect-square w-full shrink-0 cursor-zoom-in snap-center overflow-hidden bg-muted focus-visible:z-1 md:rounded-3xl", ring, i === 0 && "md:col-span-2 md:aspect-5/4")}>
                  {[was, worn].map((which, layer) => {
                    const src = colors.find((one) => one.id === which)?.pictures[i]?.src;
                    return src && <img key={which} src={src} alt="" className={cn("absolute inset-0 size-full object-cover", layer && was && "z-1 animate-[product-page_500ms_ease-out_both] motion-reduce:animate-none")} style={{ animationDelay: `${i * 70}ms` }} />;
                  })}
                </button>
              ))}
            </div>
            <div aria-hidden className="absolute inset-x-0 bottom-4 z-2 flex justify-center gap-1.5 md:hidden">
              {color.pictures.map((_, i) => (
                <span key={i} className={cn("h-1.5 rounded-full bg-[#1a1512] transition-[width,opacity] duration-300 motion-reduce:transition-none", i === at ? "w-6" : "w-1.5 opacity-30")} />
              ))}
            </div>
          </div>

          <div className="px-5 pt-8 md:px-0 lg:sticky lg:top-24 lg:self-start lg:pt-2">
            <h1 className="text-4xl font-semibold tracking-tight text-balance">{name}</h1>
            <p className="mt-3 text-pretty text-foreground/75">{line}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <p className="text-2xl font-semibold tracking-tight tabular-nums">{money(price)}</p>
              <a href={`#${id}reviews`} className={cn("flex h-10 items-center gap-2 rounded-full text-sm underline-offset-4 hover:underline", ring)}>
                <Stars value={average} />
                {total} people
              </a>
            </div>

            <fieldset className="mt-6">
              <legend className="text-sm">
                <span className="font-medium">{color.name}</span>
                <span className="text-foreground/75">{color.stock === 0 ? ", sold out" : left > 0 && left <= 5 ? `, ${left} left` : ""}</span>
              </legend>
              <div className="mt-3 flex gap-3">
                {colors.map((one) => (
                  <label key={one.id} className="relative grid size-12 cursor-pointer place-items-center rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-transparent transition-shadow duration-200 has-checked:ring-foreground has-focus-visible:ring-4 has-focus-visible:ring-ring/60">
                    <input
                      type="radio"
                      name={`${id}color`}
                      checked={one.id === picked}
                      onChange={() => {
                        setPicked(one.id);
                        setCount(1);
                      }}
                      className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full outline-none"
                    />
                    <span aria-hidden className="pointer-events-none relative size-10.5 overflow-hidden rounded-full border border-foreground/15" style={{ background: one.tone }}>
                      {one.stock === 0 && <span className="absolute inset-0 bg-[linear-gradient(to_top_right,transparent_calc(50%-1px),#1a1512_calc(50%-1px),#1a1512_calc(50%+1px),transparent_calc(50%+1px))]" />}
                    </span>
                    <span className="sr-only">
                      {one.name}
                      {one.stock === 0 && ", sold out"}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div ref={counter} className="mt-6">
              {color.stock !== 0 ? (
                <div className="flex flex-wrap gap-2">
                  <Stepper label="How many" value={count} max={Math.max(1, left)} onStep={setCount} />
                  <button type="button" aria-disabled={left < 1 || undefined} onClick={put} className={cn(button, "flex-1")}>
                    {add}
                  </button>
                </div>
              ) : asked[color.id] ? (
                <p role="status" className="flex min-h-12 items-center gap-3 rounded-2xl bg-background px-4 py-3 text-sm">
                  <EnvelopeIcon size={20} className="shrink-0" />
                  <span className="min-w-0 break-words">
                    We write to {asked[color.id]} once, when {color.name} is back.
                  </span>
                </p>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const email = String(new FormData(event.currentTarget).get("email"));
                    setAsked({ ...asked, [color.id]: email });
                    onNotify?.(email, color.id);
                  }}
                >
                  <label htmlFor={`${id}email`} className="text-sm">
                    {color.name} is back {color.back ?? "soon"}. We can tell you when.
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input id={`${id}email`} name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="h-12 min-w-0 flex-1 rounded-full border bg-background px-5 outline-none placeholder:text-foreground/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                    <button type="submit" className={button}>
                      Tell me
                    </button>
                  </div>
                </form>
              )}
            </div>

            <ul className="mt-6 grid gap-3 text-sm">
              <li hidden={color.stock === 0} className="flex items-start gap-3 [[hidden]]:hidden">
                <TruckIcon size={20} className="shrink-0" />
                <span className="min-h-10 text-pretty text-foreground/75">
                  {!minute ? (
                    `With you in ${delivery.days} working days.`
                  ) : (
                    <>
                      <span className="font-medium text-foreground">{rest ? `Order in the next ${[rest >= 60 && `${Math.floor(rest / 60)} h`, rest % 60 > 0 && `${rest % 60} min`].filter(Boolean).join(" ")}` : "Order today"}</span>, and it is with you on {new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(day)}.
                    </>
                  )}
                </span>
              </li>
              {promises.map((promise) => (
                <li key={promise.text} className="flex items-start gap-3 text-foreground/75 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-foreground">
                  {promise.icon}
                  {promise.text}
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-foreground/15">
              {details.map((detail) => (
                <details key={detail.title} name={`${id}details`} className="group/more border-b border-foreground/15 [interpolate-size:allow-keywords] motion-safe:[&::details-content]:h-0 motion-safe:[&::details-content]:overflow-clip motion-safe:[&::details-content]:transition-[height,content-visibility] motion-safe:[&::details-content]:transition-discrete motion-safe:[&::details-content]:duration-300 motion-safe:open:[&::details-content]:h-auto">
                  <summary className={cn("flex h-13 cursor-pointer list-none items-center justify-between rounded-sm font-medium [&::-webkit-details-marker]:hidden", ring)}>
                    {detail.title}
                    <ChevronDownIcon size={20} className="transition-transform duration-300 group-open/more:rotate-180 motion-reduce:transition-none" />
                  </summary>
                  <div className="pb-5 text-sm leading-6 text-pretty text-foreground/75">{detail.text}</div>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-y-20 px-5 pt-20 pb-32 md:gap-y-28 md:px-10 md:pt-28">
        {around && (
          <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="lg:order-1">
              <h2 className="text-3xl font-semibold tracking-tight text-balance">{around.title}</h2>
              <p className="mt-3 text-pretty text-muted-foreground">{around.text}</p>
            </div>
            <AllAround src={around.src} poster={around.poster} stops={around.stops} name={name} />
          </section>
        )}
        {size && (
          <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-14 gap-y-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-balance">{size.title}</h2>
              <p className="mt-3 text-pretty text-muted-foreground">{size.text}</p>
            </div>
            <LifeSize src={color.cut} alt={`${name} in ${color.name}, seen from the front`} width={size.width} height={size.height} />
          </section>
        )}

        <section id={`${id}reviews`} aria-label="Reviews" className="grid scroll-mt-10 grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div className="lg:sticky lg:top-10 lg:self-start">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">From people who own one</h2>
            <p className="mt-5 flex items-center gap-4">
              <span className="text-6xl font-semibold tracking-tighter tabular-nums">{average}</span>
              <span className="grid gap-1 text-sm text-muted-foreground">
                <Stars value={average} />
                {total} people
              </span>
            </p>
            <div role="group" aria-label="Show reviews with" className="mt-5 -ml-2">
              {ratings.map((people, i) => (
                <button key={i} type="button" aria-pressed={stars === 5 - i} onClick={() => setStars(stars === 5 - i ? 0 : 5 - i)} className={cn("flex h-10 w-full items-center gap-3 rounded-xl px-2 text-sm tabular-nums transition-opacity duration-200 hover:bg-accent hover:text-accent-foreground", ring, stars && stars !== 5 - i && "opacity-60")}>
                  <span className="flex w-8 items-center justify-between font-medium">
                    {5 - i}
                    <StarIcon size={14} />
                    <span className="sr-only"> stars, </span>
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/10">
                    <span className="block h-full rounded-full bg-foreground" style={{ width: `${(people / Math.max(1, ...ratings)) * 100}%` }} />
                  </span>
                  <span className="w-7 text-right">{people}</span>
                  <span className="sr-only"> people</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p aria-live="polite" className={cn("flex h-10 items-center gap-4 text-sm text-muted-foreground", !stars && "sr-only")}>
              {!stars ? "" : told.length ? `${told.length} of the ${ratings[5 - stars]} with ${stars} ${stars === 1 ? "star" : "stars"} wrote something.` : `Nobody with ${stars} ${stars === 1 ? "star" : "stars"} wrote anything.`}
              {stars > 0 && (
                <button type="button" onClick={() => setStars(0)} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", ring)}>
                  Show all
                </button>
              )}
            </p>
            <ul className="divide-y">
              {told.map((review) => (
                <li key={review.name + review.date} className="py-8 transition-opacity duration-500 first:pt-0 motion-reduce:transition-none starting:opacity-0">
                  <Stars value={review.stars} size={16} />
                  <h3 className="mt-3 text-xl font-semibold tracking-tight text-balance">{review.title}</h3>
                  <p className="mt-2 max-w-[62ch] leading-7 text-pretty">{review.text}</p>
                  <p className="mt-4 text-sm text-muted-foreground">
                    {review.name}, <time dateTime={review.date}>{new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(review.date))}</time>
                    {review.color && `, bought ${review.color}`}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* The button follows once it has left the screen. */}
      <div inert={!away} className={cn("fixed inset-x-0 bottom-0 z-20 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none md:inset-x-auto md:bottom-5 md:left-1/2 md:w-136 md:-translate-x-1/2 md:rounded-full md:border md:p-2 md:shadow-xl", !away && "translate-y-full opacity-0 md:translate-y-[calc(100%+1.25rem)]")}>
        <div className="flex items-center gap-3">
          <img src={color.pictures[0].src} alt="" className="size-12 rounded-xl object-cover md:rounded-full" />
          <p className="min-w-0 flex-1 text-sm leading-5">
            <span className="hidden truncate font-medium md:block">{name}</span>
            <span className="block truncate max-md:font-medium md:text-muted-foreground">{color.name}</span>
          </p>
          {color.stock === 0 ? (
            <button
              type="button"
              onClick={() => {
                counter.current!.scrollIntoView({ block: "center" });
                counter.current!.querySelector("input")?.focus({ preventScroll: true });
              }}
              className={button}
            >
              Tell me when it is back
            </button>
          ) : (
            <button type="button" aria-disabled={left < 1 || undefined} onClick={put} className={button}>
              {add}
            </button>
          )}
        </div>
      </div>
      <p role="status" className="sr-only">
        {inside ? `${inside} ${inside === 1 ? "thing" : "things"} in your bag, ${money(price * inside)}.` : ""}
      </p>
      <img ref={flyer} src={color.cut} alt="" className="pointer-events-none fixed top-0 left-0 z-50 w-36 opacity-0 md:w-48" />

      <dialog
        ref={viewer}
        aria-label={`Pictures of ${name}`}
        onClick={(event) => event.target instanceof HTMLImageElement || viewer.current!.close()}
        className="m-0 size-full max-h-none max-w-none bg-background text-foreground opacity-0 transition-[opacity,display,overlay] transition-discrete duration-200 backdrop:bg-transparent open:opacity-100 motion-reduce:transition-none starting:open:opacity-0"
      >
        <div className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-contain">
          {color.pictures.map((picture) => (
            <div key={picture.src} className="grid size-full shrink-0 snap-center place-items-center">
              <img src={picture.src} alt={picture.alt} className="max-h-dvh max-w-full object-contain" />
            </div>
          ))}
        </div>
        <button type="button" autoFocus aria-label="Close the pictures" className={cn("fixed top-4 right-4 grid size-12 place-items-center rounded-full border bg-background transition-colors hover:border-foreground/40", ring)}>
          <XmarkIcon size={22} />
        </button>
      </dialog>
    </main>
  );
}
