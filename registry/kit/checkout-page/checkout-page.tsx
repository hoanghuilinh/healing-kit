"use client";

import * as React from "react";
import { ChevronDownIcon, LockIcon, MinusIcon, PlusIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { FollowThrough } from "@/components/ui/follow-through";
import { NumberRoll } from "@/components/ui/number-roll";

export interface CheckoutPageItem {
  id: string;
  name: string;
  text?: string;
  image: string;
  price: number;
  count: number;
}

export interface CheckoutPageOrder {
  email: string;
  name: string;
  street: string;
  city: string;
  postcode: string;
  delivery: string;
  items: { id: string; count: number }[];
  total: number;
}

export interface CheckoutPageProps extends Omit<React.ComponentProps<"main">, "children"> {
  /** Name of the shop. */
  brand: string;
  /** Where the way back goes. */
  back?: string;
  items: CheckoutPageItem[];
  delivery: { id: string; name: string; text: string; price: number }[];
  /** ISO code of the currency. */
  currency?: string;
  /** Sends the order. Card details stay in your payment provider's fields, never in here. */
  onPay: (order: CheckoutPageOrder) => Promise<unknown>;
  /** The payment provider's own fields. */
  payment?: React.ReactNode;
  /** What people read under the button. */
  promise?: string;
}

const FIELDS = [
  { id: "email", label: "Email", type: "email", auto: "email", wide: true, help: "For the receipt and the tracking link", wrong: "This address looks unfinished" },
  { id: "name", label: "Full name", type: "text", auto: "name", wide: true, wrong: "Who is it for?" },
  { id: "street", label: "Street and number", type: "text", auto: "street-address", wide: true, wrong: "Where should it go?" },
  { id: "postcode", label: "Postcode", type: "text", auto: "postal-code", wrong: "Add the postcode" },
  { id: "city", label: "City", type: "text", auto: "address-level2", wrong: "Add the city" },
] as const;
type Key = (typeof FIELDS)[number]["id"];

/** A checkout on one page. The bill sits beside it like a receipt, and stays right while you change your mind. */
export function CheckoutPage({ brand, back = "#", items, delivery, currency = "EUR", onPay, payment, promise, className, ...props }: CheckoutPageProps) {
  const id = React.useId();
  const [counts, setCounts] = React.useState<Record<string, number>>(() => Object.fromEntries(items.map((item) => [item.id, item.count])));
  const [way, setWay] = React.useState(delivery[0].id);
  const [form, setForm] = React.useState<Record<Key, string>>({ email: "", name: "", street: "", postcode: "", city: "" });
  const [left, setLeft] = React.useState<Partial<Record<Key, boolean>>>({});
  const [open, setOpen] = React.useState(false);
  const [paid, setPaid] = React.useState(false);
  const done = React.useRef<HTMLHeadingElement>(null);

  const money = (value: number) => new Intl.NumberFormat("en", { style: "currency", currency }).format(value);
  const list = items.filter((item) => counts[item.id] > 0);
  const sum = list.reduce((all, item) => all + item.price * counts[item.id], 0);
  const ship = delivery.find((one) => one.id === way)!;
  const total = list.length ? sum + ship.price : 0;
  const good = (key: Key) => (key === "email" ? /^\S+@\S+\.\S{2,}$/.test(form.email.trim()) : form[key].trim().length > 1);

  const pay = async () => {
    const missing = FIELDS.filter((field) => !good(field.id));
    if (missing.length) {
      setLeft(Object.fromEntries(FIELDS.map((field) => [field.id, true])));
      document.getElementById(id + missing[0].id)?.focus();
      throw new Error("missing");
    }
    await onPay({ ...form, delivery: way, items: list.map((item) => ({ id: item.id, count: counts[item.id] })), total });
    setTimeout(() => setPaid(true), 900);
  };
  React.useEffect(() => {
    if (paid) done.current?.focus();
  }, [paid]);

  const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  const step = cn("grid size-9 place-items-center rounded-full hover:bg-foreground/10 pointer-coarse:size-11", ring);
  const heading = "text-xl font-semibold tracking-tight";

  const receipt = (
    <div className="relative bg-card text-card-foreground [--bite:7px] [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%/calc(2*var(--bite))_100%] px-5 pt-6 pb-9 md:px-7">
      <ul className="space-y-5">
        {items.map((item) => {
          const count = counts[item.id];
          return (
            <li key={item.id} className={cn("flex gap-4 transition-opacity duration-200 motion-reduce:transition-none", !count && "opacity-60")}>
              <img src={item.image} alt="" className="size-18 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <p className={cn("font-medium", !count && "line-through")}>{item.name}</p>
                  <p className="tabular-nums">{money(item.price * count)}</p>
                </div>
                {item.text && <p className="text-sm text-muted-foreground">{item.text}</p>}
                {!paid && (
                  <div role="group" aria-label={`How many: ${item.name}`} className="mt-1 -ml-2 flex items-center">
                    <button type="button" aria-label="One less" disabled={!count} onClick={() => setCounts({ ...counts, [item.id]: count - 1 })} className={cn(step, "disabled:opacity-40")}>
                      <MinusIcon size={16} />
                    </button>
                    <span role="status" className="w-6 text-center text-sm font-medium tabular-nums">
                      {count}
                    </span>
                    <button type="button" aria-label="One more" onClick={() => setCounts({ ...counts, [item.id]: count + 1 })} className={step}>
                      <PlusIcon size={16} />
                    </button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <dl className="mt-6 space-y-1.5 border-t border-dashed border-foreground/30 pt-5 text-sm [&>div]:flex [&>div]:justify-between">
        <div>
          <dt className="text-muted-foreground">Goods</dt>
          <dd className="tabular-nums">{money(sum)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{ship.name}</dt>
          <dd className="tabular-nums">{ship.price ? money(ship.price) : "Free"}</dd>
        </div>
        <div className="items-baseline pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd className="text-2xl tracking-tight">
            <NumberRoll value={total} format={{ style: "currency", currency }} announce />
          </dd>
        </div>
      </dl>
    </div>
  );

  return (
    <main className={cn("min-h-svh bg-background text-foreground lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(24rem,42%)]", className)} {...props}>
      <div className="px-5 pt-6 pb-16 md:px-10 md:pt-10 lg:justify-self-end lg:pr-16">
        <div className="mx-auto max-w-lg lg:mx-0 lg:w-[32rem]">
          <a href={back} className={cn("-m-2 inline-block rounded-md p-2 text-lg font-semibold tracking-tight", ring)}>
            {brand}
          </a>

          {paid ? (
            <div className="pt-16 transition-[opacity,translate] duration-500 motion-reduce:transition-none starting:translate-y-3 starting:opacity-0">
              <h1 ref={done} tabIndex={-1} className="text-4xl font-semibold tracking-tight text-balance outline-none">
                Thank you, {form.name.trim().split(/\s+/)[0]}
              </h1>
              <p className="mt-4 max-w-md text-lg leading-8 text-muted-foreground">
                {ship.name} to {form.street}, {form.city}. The receipt is on its way to {form.email}.
              </p>
            </div>
          ) : (
            <form noValidate onSubmit={(event) => event.preventDefault()}>
              <h1 className="mt-8 text-4xl font-semibold tracking-tight md:mt-12">Checkout</h1>

              {/* On a phone the bill folds into one line. */}
              <div className="-mx-5 mt-6 bg-muted lg:hidden">
                <button type="button" aria-expanded={open} aria-controls={`${id}bill`} onClick={() => setOpen(!open)} className={cn("flex h-14 w-full items-center gap-2 px-5", ring)}>
                  {open ? "Hide the bill" : "Show the bill"}
                  <ChevronDownIcon size={18} className={cn("transition-[rotate] duration-200 motion-reduce:transition-none", open && "rotate-180")} />
                  <span className="ml-auto font-semibold tabular-nums">{money(total)}</span>
                </button>
                <div id={`${id}bill`} inert={!open} className={cn("grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                  <div className="min-h-0 overflow-clip">
                    <div className="px-5 pb-6">{receipt}</div>
                  </div>
                </div>
              </div>

              <h2 className={cn(heading, "mt-10")}>Where to</h2>
              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4">
                {FIELDS.map((field) => {
                  const wrong = left[field.id] && !good(field.id);
                  const note = wrong ? field.wrong : "help" in field ? field.help : null;
                  return (
                    <div key={field.id} className={"wide" in field ? "col-span-2" : undefined}>
                      <label htmlFor={id + field.id} className="mb-1.5 block text-sm font-medium">
                        {field.label}
                      </label>
                      <input
                        id={id + field.id}
                        type={field.type}
                        autoComplete={field.auto}
                        value={form[field.id]}
                        aria-invalid={wrong || undefined}
                        aria-describedby={note ? `${id}${field.id}note` : undefined}
                        onChange={(event) => setForm({ ...form, [field.id]: event.target.value })}
                        onBlur={() => form[field.id] && setLeft({ ...left, [field.id]: true })}
                        className={cn("h-12 w-full rounded-lg border bg-background px-3.5 text-base aria-invalid:border-destructive", ring)}
                      />
                      {note && (
                        <p id={`${id}${field.id}note`} className={cn("mt-1.5 text-sm", wrong ? "text-destructive" : "text-muted-foreground")}>
                          {note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <fieldset className="mt-10">
                <legend className={heading}>How fast</legend>
                <div className="mt-4 divide-y rounded-xl border">
                  {delivery.map((one) => (
                    <label key={one.id} className="flex cursor-pointer items-center gap-4 p-4 first:rounded-t-xl last:rounded-b-xl hover:bg-accent has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
                      <input type="radio" name={`${id}way`} checked={way === one.id} onChange={() => setWay(one.id)} className="peer sr-only" />
                      <span aria-hidden className="size-5 shrink-0 rounded-full border-2 border-foreground/50 transition-[border-width,border-color] duration-150 peer-checked:border-6 peer-checked:border-primary motion-reduce:transition-none" />
                      <span className="flex-1">
                        <span className="block font-medium">{one.name}</span>
                        <span className="text-sm text-foreground/75">{one.text}</span>
                      </span>
                      <span className="tabular-nums">{one.price ? money(one.price) : "Free"}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {payment && (
                <>
                  <h2 className={cn(heading, "mt-10")}>Payment</h2>
                  <div className="mt-4">{payment}</div>
                </>
              )}

              <FollowThrough type="submit" onPress={pay} disabled={!list.length} busy="Paying" done="Paid" failed="Check and try again" rest={0} className="mt-8 h-14 w-full text-lg disabled:opacity-50">
                <LockIcon size={18} />
                {list.length ? `Pay ${money(total)}` : "Your bag is empty"}
              </FollowThrough>
              {promise && <p className="mt-4 text-center text-sm leading-6 text-muted-foreground">{promise}</p>}
            </form>
          )}
        </div>
      </div>
      <aside aria-label="Your bill" className="bg-muted px-10 pt-28 max-lg:hidden">
        <div className="sticky top-16 max-w-md drop-shadow-lg drop-shadow-black/8">{receipt}</div>
      </aside>
    </main>
  );
}
