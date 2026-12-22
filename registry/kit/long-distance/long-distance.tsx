"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { Combobox } from "@base-ui/react/combobox";
import { CheckIcon, ChevronDownIcon, EarthIcon, MagnifierIcon } from "@healing-icons/react";
import { MoonIcon, SunIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface PhoneDetails {
  /** Two letters, such as VN. Empty while the code is still being typed. */
  country: string;
  /** Turns true once there are enough digits for that country. */
  complete: boolean;
}

export interface LongDistanceProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  label?: string;
  /** The number the way computers write it, such as "+84912345678". */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: PhoneDetails) => void;
  /** Where to start, in two letters. Left out, the clock of the device tells. */
  country?: string;
  /** Name of the field in a form. */
  name?: string;
  required?: boolean;
  /** Tells what time it is over there, whenever that is not the time here. */
  showTime?: boolean;
  /** Decides how countries and times are written. */
  locale?: string;
}

interface Place {
  iso: string;
  code: string;
  /** What people dial in front of the number at home. It is not part of it. */
  trunk: string;
  /** How the digits are grouped, for numbers that start a certain way. */
  shapes: [start: string, sizes: number[]][];
  least: number;
  zones: string[];
}

// Country, code, what goes in front at home, the groups of a mobile number (and of others, by how they start), the fewest digits, the clock.
const places: Place[] = `
AE 971 0 234 8 Asia/Dubai
AM 374 0 26 8 Asia/Yerevan
AR 54 0 244|9:1244 10 America/Argentina/Buenos_Aires
AT 43 0 36|1:134 6 Europe/Vienna
AU 61 0 333|2:144|3:144|7:144|8:144 9 Australia/Perth Australia/Sydney
AZ 994 0 2322 9 Asia/Baku
BD 880 0 46 6 Asia/Dhaka
BE 32 0 3222|2:1322|3:1322|9:1322 8 Europe/Brussels
BG 359 0 234 6 Europe/Sofia
BH 973 - 44 8 Asia/Bahrain
BR 55 0 254 10 America/Manaus America/Sao_Paulo
CA 1 1 334 10 America/Vancouver America/Toronto
CH 41 0 2322 9 Europe/Zurich
CI 225 - 2224 10 Africa/Abidjan
CL 56 - 144 9 America/Santiago
CM 237 - 12222 9 Africa/Douala
CN 86 0 344|10:244|2:244 10 Asia/Shanghai
CO 57 0 334 10 America/Bogota
CR 506 - 44 8 America/Costa_Rica
CY 357 - 26 8 Asia/Nicosia
CZ 420 - 333 9 Europe/Prague
DE 49 0 47|30:244|40:244|89:244 6 Europe/Berlin
DK 45 - 2222 8 Europe/Copenhagen
DZ 213 0 3222 8 Africa/Algiers
EC 593 0 234 8 America/Guayaquil
EE 372 - 44 7 Europe/Tallinn
EG 20 0 334 8 Africa/Cairo
ES 34 - 3222 9 Europe/Madrid
ET 251 0 234 9 Africa/Addis_Ababa
FI 358 0 234 5 Europe/Helsinki
FR 33 0 12222 9 Europe/Paris
GB 44 0 46|2:244|3:334|8:334 9 Europe/London
GE 995 0 3222 9 Asia/Tbilisi
GH 233 0 234 9 Africa/Accra
GR 30 - 334 10 Europe/Athens
GT 502 - 44 8 America/Guatemala
HK 852 - 44 8 Asia/Hong_Kong
HR 385 0 234 8 Europe/Zagreb
HU 36 06 234 8 Europe/Budapest
ID 62 0 344|21:244 7 Asia/Jakarta Asia/Jayapura
IE 353 0 234 7 Europe/Dublin
IL 972 0 234 8 Asia/Jerusalem
IN 91 0 55 10 Asia/Kolkata
IQ 964 0 334 8 Asia/Baghdad
IR 98 0 334 10 Asia/Tehran
IS 354 - 34 7 Atlantic/Reykjavik
IT 39 - 334|02:244|06:244 6 Europe/Rome
JO 962 0 144 8 Asia/Amman
JP 81 0 244|3:144|6:144 9 Asia/Tokyo
KE 254 0 36 7 Africa/Nairobi
KH 855 0 233 8 Asia/Phnom_Penh
KR 82 0 244|2:144 8 Asia/Seoul
KW 965 - 44 8 Asia/Kuwait
KZ 7 8 334 10 Asia/Almaty
LA 856 0 2233 8 Asia/Vientiane
LB 961 0 233 7 Asia/Beirut
LK 94 0 234 9 Asia/Colombo
LT 370 0 35 8 Europe/Vilnius
LU 352 - 333 6 Europe/Luxembourg
LV 371 - 233 8 Europe/Riga
MA 212 0 12222 9 Africa/Casablanca
MN 976 0 44 8 Asia/Ulaanbaatar
MO 853 - 44 8 Asia/Macau
MT 356 - 44 8 Europe/Malta
MX 52 - 334|55:244|33:244|81:244 10 America/Tijuana America/Mexico_City
MY 60 0 234|3:144 8 Asia/Kuala_Lumpur
NG 234 0 334 10 Africa/Lagos
NL 31 0 144|2:234|10:234|3:234|4:234|5:234|7:234 9 Europe/Amsterdam
NO 47 - 323 8 Europe/Oslo
NP 977 0 37 8 Asia/Kathmandu
NZ 64 0 234 8 Pacific/Auckland
OM 968 - 44 8 Asia/Muscat
PA 507 - 44 7 America/Panama
PE 51 0 333 8 America/Lima
PH 63 0 334 8 Asia/Manila
PK 92 0 37 9 Asia/Karachi
PL 48 - 333 9 Europe/Warsaw
PT 351 - 333 9 Europe/Lisbon
PY 595 0 36 7 America/Asuncion
QA 974 - 44 8 Asia/Qatar
RO 40 0 333 9 Europe/Bucharest
RS 381 0 234 7 Europe/Belgrade
RU 7 8 3322 10 Europe/Moscow Asia/Vladivostok
SA 966 0 234 9 Asia/Riyadh
SE 46 0 2322|8:1332 7 Europe/Stockholm
SG 65 - 44 8 Asia/Singapore
SI 386 0 233 8 Europe/Ljubljana
SK 421 0 333 9 Europe/Bratislava
SN 221 - 2322 9 Africa/Dakar
TH 66 0 234|2:134 8 Asia/Bangkok
TN 216 - 233 8 Africa/Tunis
TR 90 0 3322 10 Europe/Istanbul
TW 886 0 333|2:144 8 Asia/Taipei
TZ 255 0 333 9 Africa/Dar_es_Salaam
UA 380 0 234 9 Europe/Kyiv
UG 256 0 333 9 Africa/Kampala
US 1 1 334 10 America/Los_Angeles America/New_York
UY 598 0 233 8 America/Montevideo
UZ 998 - 2322 9 Asia/Tashkent
VE 58 0 334 10 America/Caracas
VN 84 0 333|2:244 9 Asia/Ho_Chi_Minh
ZA 27 0 234 9 Africa/Johannesburg`
  .trim()
  .split("\n")
  .map((row) => {
    const [iso, code, trunk, shapes, least, ...zones] = row.split(" ");
    const read = (one: string) => (one.includes(":") ? one : `:${one}`).split(":");
    return { iso, code, trunk: trunk === "-" ? "" : trunk, shapes: shapes.split("|").map((one) => [read(one)[0], [...read(one)[1]].map(Number)]), least: Number(least), zones };
  });
const also: Record<string, string> = { AE: "uae emirates", CI: "ivory coast", CZ: "czech republic", GB: "uk england scotland wales britain", NL: "holland", TR: "turkey", US: "usa america" };
const placed = (name: string) => (/^(United|Nether|Philip)/.test(name) ? `the ${name}` : name);
const placeOf = (iso: string) => places.find((one) => one.iso === iso);

/** Full width and Arabic digits are digits too. */
const digits = (text: string) => text.normalize("NFKC").replace(/[٠-٩۰-۹]/g, (one) => String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(one) % 10)).replace(/\D/g, "");
const sum = (sizes: number[]) => sizes.reduce((a, b) => a + b, 0);

/** The digits of a number at home: what goes in front, the number itself, and its groups. */
const parts = (all: string, { trunk, shapes }: Place) => {
  // An 8 in front could also be the number itself, until there is one digit too many.
  const front = trunk && all.startsWith(trunk) && (trunk !== "8" || all.length > sum(shapes[0][1])) ? trunk : "";
  const own = all.slice(front.length);
  const sizes = shapes.findLast(([start]) => own.startsWith(start))![1];
  return { front, own, sizes };
};
const lay = (all: string, place: Place) => {
  const { front, own, sizes } = parts(all, place);
  let at = 0;
  const groups = sizes.map((size, i) => own.slice(at, (at += i === sizes.length - 1 ? 99 : size))).filter(Boolean);
  return front === "0" ? front + groups.join(" ") : [front, ...groups].filter(Boolean).join(" ");
};

/** Makes sense of whatever was typed or pasted: +84 (0)912…, 0084…, tel:+84…, or just the number. */
const take = (raw: string, here: Place): { place: Place; text: string } => {
  const plain = raw.normalize("NFKC").replace(/(ext|x|#|;).*$/i, "");
  const abroad = /^[^\d+]*\+/.test(plain) || /^00/.test(digits(plain)) || (here.code === "1" && /^011/.test(digits(plain)));
  if (!abroad) return { place: here, text: lay(digits(plain).slice(0, 16), here) };
  const all = digits(plain.replace("(0)", "")).replace(plain.includes("+") ? "" : /^(00|011)/, "").slice(0, 16);
  const fits = places.filter((one) => all.startsWith(one.code));
  // Several countries can share a code. The one that is showing wins, then the biggest, which happens to be the last by letter.
  const place = fits.includes(here) ? here : fits.at(-1);
  if (!place) return { place: here, text: `+${all}` };
  const rest = all.slice(place.code.length);
  return { place: place.code === "7" && rest ? placeOf(/^[67]/.test(rest) ? "KZ" : "RU")! : place, text: lay(rest, place) };
};

const everyMinute = (tell: () => void) => {
  const clock = setInterval(tell, 5000);
  return () => clearInterval(clock);
};
const thisMinute = () => Math.floor(Date.now() / 60000);
const never = () => () => {};
const guess = () => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (places.find((one) => one.zones.includes(zone)) ?? placeOf(new Intl.Locale(navigator.language).region ?? ""))?.iso ?? "US";
};
const hourAt = (timeZone: string, moment: number) => Number(new Intl.DateTimeFormat("en", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(moment));
const asleep = (hour: number) => hour < 7 || hour >= 22;

/** A small window on the sky over there. The sun goes down on one side of it, the moon comes up on the other. */
function Sky({ hour }: { hour: number }) {
  const [wheel, setWheel] = React.useState({ hour, turn: hour * 15 });
  // The short way around, so eleven at night to one is two hours on and not twenty-two back.
  if (wheel.hour !== hour) setWheel({ hour, turn: wheel.turn + (((hour - wheel.hour + 36) % 24) - 12) * 15 });
  const dark = hour < 6 || hour >= 20;
  return (
    <span aria-hidden className="relative size-9 shrink-0 overflow-hidden rounded-full transition-[background-color] duration-700 motion-reduce:transition-none" style={{ backgroundColor: dark ? "#1e2a4a" : hour < 8 || hour >= 17 ? "#e28d5c" : "#6aaedb" }}>
      <span className={cn("absolute inset-0 bg-[radial-gradient(circle_at_24%_38%,#fff_0.6px,transparent_1.1px),radial-gradient(circle_at_74%_26%,#fff_0.7px,transparent_1.2px),radial-gradient(circle_at_80%_62%,#fff_0.5px,transparent_1px)] transition-opacity duration-700 motion-reduce:transition-none", !dark && "opacity-0")} />
      <span className="absolute top-6.5 left-1/2 transition-[rotate] duration-1000 ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none" style={{ rotate: `${wheel.turn}deg` }}>
        <MoonIcon size={15} className={cn("absolute -top-[18.5px] -left-[7.5px] text-[#f4efdc] transition-opacity duration-500 motion-reduce:transition-none", !dark && "opacity-0")} />
        <SunIcon size={17} className={cn("absolute top-[2.5px] -left-[8.5px] text-[#ffe08a] transition-opacity duration-500 motion-reduce:transition-none", dark && "opacity-0")} />
      </span>
    </span>
  );
}

/** A phone number from anywhere. It knows the country from the first digits, shows how many are still missing, and what time it is where it will ring. */
export function LongDistance({ label = "Phone number", value, defaultValue = "", onValueChange, country, name, required, showTime = true, locale = "en", className, ...props }: LongDistanceProps) {
  const id = React.useId();
  const field = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const tick = React.useSyncExternalStore(everyMinute, thisMinute, () => 0);
  const near = React.useSyncExternalStore(never, guess, () => "");
  const [first] = React.useState(() => take(value ?? defaultValue, placeOf(country ?? "") ?? places[0]));
  const [picked, setPicked] = React.useState(first.text || country ? first.place.iso : "");
  const [text, setText] = React.useState(first.text);
  const [left, setLeft] = React.useState(false);
  const [told, setTold] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const place = placeOf(picked || near) ?? placeOf("US")!;
  const unknown = text.startsWith("+");
  const { own, sizes } = parts(unknown ? "" : digits(text), place);
  const number = (all: string, at: Place) => (all.startsWith("+") ? `+${digits(all)}` : parts(digits(all), at).own && `+${at.code}${parts(digits(all), at).own}`);
  const whole = number(text, place);

  // The number was changed from outside.
  const [given, setGiven] = React.useState(value);
  if (value !== given) {
    setGiven(value);
    if (value !== undefined && value !== whole) {
      const next = take(value, place);
      setText(next.text);
      setPicked(next.place.iso);
    }
  }

  const names = React.useMemo(() => {
    const [long, short] = (["long", "short"] as const).map((style) => new Intl.DisplayNames([locale], { type: "region", style }));
    return Object.fromEntries(places.map(({ iso }) => [iso, (iso === "HK" || iso === "MO" ? short : long).of(iso)!]));
  }, [locale]);
  const time = (timeZone: string) => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone }).format(tick * 60000);

  const problem = () => {
    if (unknown) return digits(text) ? `No country starts with ${text}.` : "";
    const [short, over] = [Math.min(place.least, sum(sizes)) - own.length, place.least === sum(place.shapes[0][1]) ? own.length - Math.max(place.least, sum(sizes)) : 0];
    if (own && short > 0) return `${short} ${short === 1 ? "digit is" : "digits are"} missing for a number in ${placed(names[place.iso])}.`;
    return over > 0 ? `${over} ${over === 1 ? "digit" : "digits"} too many for a number in ${placed(names[place.iso])}.` : "";
  };
  const wrong = problem();
  const complete = Boolean(own) && !wrong;
  React.useEffect(() => input.current!.setCustomValidity(wrong), [wrong]);

  const put = (next: string, at: Place) => {
    setText(next);
    setPicked(at.iso);
    const { own, sizes } = parts(next.startsWith("+") ? "" : digits(next), at);
    onValueChange?.(number(next, at), { country: next.startsWith("+") ? "" : at.iso, complete: own.length >= Math.min(at.least, sum(sizes)) && own.length > 0 });
  };
  const write = (event: React.ChangeEvent<HTMLInputElement>) => {
    const box = event.currentTarget;
    if ((event.nativeEvent as InputEvent).isComposing) return setText(box.value);
    const next = take(box.value, place);
    // Spaces come and go and a code may be taken off the front, so the caret is found from the back.
    let at = next.text.length;
    for (let after = digits(box.value.slice(box.selectionStart ?? box.value.length)).length; after > 0 && at > 0; at--) if (/\d/.test(next.text[at - 1])) after--;
    if (next.place !== place) setTold(`${names[next.place.iso]}, +${next.place.code}`);
    flushSync(() => put(next.text, next.place));
    box.setSelectionRange(at, at);
  };
  const press = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const box = event.currentTarget;
    const at = box.selectionStart ?? 0;
    if (at !== box.selectionEnd) return;
    if (event.key === "Backspace" && !text) {
      // The code can be taken back the same way it was typed.
      event.preventDefault();
      return put(`+${place.code.slice(0, -1)}`, place);
    }
    // Deleting a space deletes the digit behind it.
    if (event.key === "Backspace" && text[at - 1] === " ") box.setSelectionRange(at - 1, at - 1);
    if (event.key === "Delete" && text[at] === " ") box.setSelectionRange(at + 1, at + 1);
  };

  // One zero for each digit that is still to come, in its group.
  let used = own.length;
  const ghost = unknown
    ? ""
    : sizes
        .map((size, i) => {
          const here = Math.min(used, size);
          used -= here;
          return (here || !i ? "" : " ") + "0".repeat(size - here);
        })
        .join("");

  const zones = place.zones.map((zone) => ({ zone, time: time(zone), hour: hourAt(zone, tick * 60000) }));
  const here = tick > 0 && new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(tick * 60000);
  const away = showTime && tick > 0 && !unknown && zones.every((one) => one.time !== here);
  const night = zones.every((one) => asleep(one.hour));
  const shown = left && wrong ? wrong : "";

  const wanted = query.trim().toLowerCase();
  const order = [...new Set([place, ...(near ? [placeOf(near)!] : []), ...[...places].sort((a, b) => names[a.iso].localeCompare(names[b.iso], locale))])];
  const rank = ({ iso, code }: Place) => {
    const plain = (one: string) => one.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
    const words = `${plain(names[iso])} ${also[iso] ?? ""}`;
    if (/^\+?\d+$/.test(wanted)) return code.startsWith(digits(wanted)) ? 0 : 9;
    return iso.toLowerCase() === wanted || (also[iso] ?? "").split(" ").includes(wanted) ? 0 : words.startsWith(plain(wanted)) ? 1 : words.includes(` ${plain(wanted)}`) ? 2 : words.includes(plain(wanted)) ? 3 : 9;
  };
  const found = wanted ? order.filter((one) => rank(one) < 9).sort((a, b) => rank(a) - rank(b)) : order;

  return (
    <div className={cn("w-full", className)} {...props}>
      <label htmlFor={`${id}field`} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div ref={field} className={cn("flex h-13 items-center rounded-2xl border bg-background transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/40", shown && "border-destructive focus-within:border-destructive focus-within:ring-destructive/30")}>
        <Combobox.Root
          items={order}
          filteredItems={found}
          autoHighlight
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            setQuery("");
          }}
          inputValue={query}
          onInputValueChange={setQuery}
          value={place}
          onValueChange={(next) => next && put(unknown ? "" : lay(digits(text), next), next)}
        >
          <Combobox.Trigger aria-label="Country" className={cn("group ml-1.5 flex h-10 shrink-0 items-center gap-2 rounded-xl px-2.5 outline-none transition-[background-color,opacity] hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-accent", !near && !picked && "opacity-0")}>
            <span className="sr-only">{unknown ? "Pick one" : names[place.iso]}</span>
            {unknown ? (
              <EarthIcon size={18} className="text-muted-foreground" />
            ) : (
              <span key={place.iso} className="flex items-baseline gap-1.5 transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground group-hover:text-foreground">{place.iso}</span>
                <span className="font-medium tabular-nums">+{place.code}</span>
              </span>
            )}
            <ChevronDownIcon size={16} className="text-muted-foreground transition-transform duration-200 group-data-popup-open:rotate-180 motion-reduce:transition-none" />
          </Combobox.Trigger>
          <Combobox.Portal>
            <Combobox.Positioner anchor={field} align="start" sideOffset={8} className="z-50 outline-none">
              <Combobox.Popup aria-label="Country" finalFocus={input} className="flex max-h-[min(22rem,var(--available-height))] w-(--anchor-width) min-w-72 origin-(--transform-origin) flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none">
                <div className="flex shrink-0 items-center gap-2.5 border-b px-4">
                  <MagnifierIcon size={18} className="shrink-0 text-muted-foreground" />
                  <Combobox.Input aria-label="Country or code" placeholder="Country or code" className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm" />
                </div>
                <Combobox.Empty className="px-4 text-sm text-muted-foreground not-empty:py-5">No country by that name or code.</Combobox.Empty>
                <Combobox.List className="min-h-0 flex-1 scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 empty:hidden">
                  {(one: Place) => (
                    <Combobox.Item key={one.iso} value={one} className="flex min-h-11 cursor-default items-center gap-3 rounded-xl px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-highlighted:**:text-accent-foreground">
                      <span aria-hidden className="w-6 shrink-0 text-xs font-semibold tracking-wide text-muted-foreground">
                        {one.iso}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {names[one.iso]} <span className="text-muted-foreground">+{one.code}</span>
                      </span>
                      <Combobox.ItemIndicator>
                        <CheckIcon size={16} />
                      </Combobox.ItemIndicator>
                      {showTime && (
                        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                          {asleep(hourAt(one.zones[0], tick * 60000)) && <MoonIcon size={12} />}
                          {time(one.zones[0])}
                        </span>
                      )}
                    </Combobox.Item>
                  )}
                </Combobox.List>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
        <span aria-hidden className="h-6 w-px shrink-0 bg-border" />
        <span className="relative min-w-0 flex-1 self-stretch text-lg tabular-nums">
          <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center overflow-hidden pl-3.5 whitespace-pre">
            <span className="invisible">{text}</span>
            {[...ghost].map((one, i) => (one === " " ? <span key={i}> </span> : <span key={i} className="grid w-[1ch] shrink-0 place-items-center before:size-1 before:rounded-full before:bg-muted-foreground/45" />))}
          </span>
          <input
            ref={input}
            id={`${id}field`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required={required}
            value={text}
            onChange={write}
            onCompositionEnd={(event) => {
              const next = take(event.currentTarget.value, place);
              put(next.text, next.place);
            }}
            onKeyDown={press}
            onFocus={() => setLeft(false)}
            onBlur={() => setLeft(true)}
            aria-invalid={Boolean(shown)}
            aria-describedby={`${id}note`}
            className="absolute inset-0 w-full bg-transparent pl-3.5 outline-none"
          />
        </span>
        <span aria-hidden className="grid w-11 shrink-0 place-items-center">
          {complete && <CheckIcon size={20} className="transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.3,1.7,0.5,1)] motion-reduce:transition-none starting:scale-40 starting:opacity-0" />}
        </span>
      </div>
      <div id={`${id}note`} className={cn("grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none", shown || away ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
        <div className="min-h-0 overflow-hidden text-sm">
          {shown ? (
            <p className="pt-2.5 text-destructive">{shown}</p>
          ) : (
            away && (
              <div className="flex items-center gap-3 pt-3">
                <Sky hour={zones[0].hour} />
                <p className="min-w-0 leading-snug text-muted-foreground">
                  <span className="font-medium text-foreground">{zones.length > 1 ? zones.map((one) => `${one.time} in ${one.zone.split("/").at(-1)!.replaceAll("_", " ")}`).join(", ") : `${zones[0].time} in ${placed(names[place.iso])}`}</span>
                  {night && <span className="block">Most people are asleep.</span>}
                </p>
              </div>
            )
          )}
        </div>
      </div>
      <span role="status" className="sr-only">
        {told}
      </span>
      {name && <input type="hidden" name={name} value={whole} />}
    </div>
  );
}
