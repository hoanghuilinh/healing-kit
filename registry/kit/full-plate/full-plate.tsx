"use client";

import * as React from "react";
import { Combobox } from "@base-ui/react/combobox";
import { CheckIcon, ChevronDownIcon, MagnifierIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface PlateOption {
  value: string;
  label: string;
  /** Small text on the right, such as a price or a count. */
  note?: string;
}

export interface FullPlateProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  options: PlateOption[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The most that can be picked. */
  max?: number;
  label: string;
  placeholder?: string;
  searchLabel?: string;
  /** Name of the field in a form. One entry is sent for each pick. */
  name?: string;
}

/** Pick several from a list. The field stays one line high: what does not fit becomes a number. */
export function FullPlate({ options, value, defaultValue = [], onValueChange, max = 99, label, placeholder = "Pick a few", searchLabel = "Search", name, className, ...props }: FullPlateProps) {
  const [own, setOwn] = React.useState(defaultValue);
  const picked = value ?? own;
  const [open, setOpen] = React.useState(false);
  // Picks move to the top when the list opens, and stay put while you are in it.
  const [first, setFirst] = React.useState(picked);
  const line = React.useRef<HTMLSpanElement>(null);
  const [fits, setFits] = React.useState(99);
  const id = React.useId();
  const chosen = picked.map((one) => options.find((option) => option.value === one)!).filter(Boolean);
  const items = React.useMemo(() => [...options.filter((one) => first.includes(one.value)), ...options.filter((one) => !first.includes(one.value))], [options, first]);
  const full = picked.length >= max;

  const change = (next: string[]) => {
    if (next.length > max) return;
    setOwn(next);
    onValueChange?.(next);
  };

  const names = chosen.map((one) => one.label).join("|");
  React.useLayoutEffect(() => {
    const node = line.current!;
    const measure = () => {
      const chips = Array.from(node.querySelectorAll<HTMLElement>("[data-measure] > *"));
      const room = node.clientWidth;
      let used = 0;
      let count = 0;
      for (const chip of chips) {
        used += chip.offsetWidth + 6;
        // Leaves space for the number, unless this is the last one.
        if (used - 6 > room - (count === chips.length - 1 ? 0 : 44)) break;
        count++;
      }
      setFits(count);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    return () => resize.disconnect();
  }, [names]);

  const chip = "inline-flex h-7 max-w-40 shrink-0 items-center rounded-full bg-secondary px-3 text-sm text-secondary-foreground";

  return (
    <div className={cn("w-full", className)} {...props}>
      <Combobox.Root
        items={items}
        multiple
        open={open}
        onOpenChange={(next) => {
          if (next) setFirst(picked);
          setOpen(next);
        }}
        value={chosen}
        onValueChange={(next) => change(next.map((one) => one.value))}
        isItemEqualToValue={(a, b) => a.value === b.value}
      >
        <span id={`${id}label`} className="mb-1.5 block text-sm font-medium">
          {label}
        </span>
        <div className="relative">
          <Combobox.Trigger
            aria-labelledby={`${id}label ${id}now`}
            className="flex h-12 w-full items-center gap-3 rounded-2xl border bg-background pr-3.5 pl-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:border-ring"
          >
            <span ref={line} className="relative flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
              {!chosen.length && <span className="px-1.5 text-muted-foreground">{placeholder}</span>}
              {chosen.slice(0, Math.max(fits, 1)).map((one) => (
                <span key={one.value} aria-hidden className={cn(chip, "transition-[opacity,scale] duration-200 ease-out motion-reduce:transition-none starting:scale-80 starting:opacity-0", !fits && "min-w-0 shrink")}>
                  <span className="truncate">{one.label}</span>
                </span>
              ))}
              {chosen.length > Math.max(fits, 1) && (
                <span aria-hidden className="shrink-0 px-1 text-sm font-medium">
                  +{chosen.length - Math.max(fits, 1)}
                </span>
              )}
              <span aria-hidden data-measure="" className="invisible absolute top-0 left-0 flex gap-1.5">
                {chosen.map((one) => (
                  <span key={one.value} className={chip}>
                    <span className="truncate">{one.label}</span>
                  </span>
                ))}
              </span>
            </span>
            <ChevronDownIcon size={18} className={cn("shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
          </Combobox.Trigger>
          <span id={`${id}now`} className="sr-only">
            {chosen.length ? chosen.map((one) => one.label).join(", ") : placeholder}
          </span>
        </div>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={8} className="z-50 outline-none">
            <Combobox.Popup aria-label={label} className="flex max-h-[min(24rem,var(--available-height))] w-(--anchor-width) min-w-64 origin-(--transform-origin) flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:transition-none">
              <div className="flex shrink-0 items-center gap-2.5 border-b px-4">
                <MagnifierIcon size={18} className="shrink-0 text-muted-foreground" />
                <Combobox.Input aria-label={searchLabel} placeholder={searchLabel} className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm" />
              </div>
              <Combobox.Empty className="px-4 text-sm text-muted-foreground not-empty:py-5">Nothing by that name.</Combobox.Empty>
              <Combobox.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 empty:hidden">
                {(option: PlateOption) => {
                  const off = full && !picked.includes(option.value);
                  return (
                    <Combobox.Item key={option.value} value={option} disabled={off} className="group/option flex min-h-11 cursor-default items-center gap-3 rounded-xl px-2.5 text-sm outline-none data-disabled:text-muted-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground">
                      <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-[5px] border border-foreground/40 text-primary-foreground transition-colors duration-150 group-data-disabled/option:border-dashed group-data-selected/option:border-primary group-data-selected/option:bg-primary">
                        <Combobox.ItemIndicator className="transition-[scale] duration-200 ease-[cubic-bezier(0.3,1.6,0.5,1)] data-starting-style:scale-0 motion-reduce:transition-none">
                          <CheckIcon size={14} strokeWidth={2.4} />
                        </Combobox.ItemIndicator>
                      </span>
                      <span className="min-w-0 flex-1 truncate">{option.label}</span>
                      {option.note && <span className="shrink-0 text-xs text-muted-foreground">{option.note}</span>}
                    </Combobox.Item>
                  );
                }}
              </Combobox.List>
              <div className="flex h-12 shrink-0 items-center justify-between border-t pr-1.5 pl-4 text-sm">
                <span role="status" className="text-muted-foreground">
                  {full ? `That is all ${max}` : `${picked.length} picked${max < options.length ? `, ${max - picked.length} left` : ""}`}
                </span>
                <button type="button" disabled={!picked.length} onClick={() => change([])} className="flex h-9 items-center gap-1.5 rounded-lg px-3 font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40">
                  <XmarkIcon size={16} />
                  Clear
                </button>
              </div>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      {name && picked.map((one) => <input key={one} type="hidden" name={name} value={one} />)}
    </div>
  );
}
