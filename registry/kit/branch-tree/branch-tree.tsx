"use client";

import * as React from "react";
import { ChevronRightIcon, FileIcon, FolderIcon, FolderOpenIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface BranchTreeItem {
  id: string;
  name: string;
  /** Anything with a list, even an empty one, is a folder. */
  children?: BranchTreeItem[];
  icon?: React.ReactNode;
}

export interface BranchTreeProps extends Omit<React.ComponentProps<"ul">, "onSelect" | "defaultValue"> {
  /** Name of the tree for screen readers. */
  label: string;
  items?: BranchTreeItem[];
  defaultItems?: BranchTreeItem[];
  /** Runs after a rename or a move, with the whole tree. */
  onItemsChange?: (items: BranchTreeItem[]) => void;
  selected?: string;
  defaultSelected?: string;
  onSelect?: (item: BranchTreeItem) => void;
  defaultOpen?: string[];
  /** Let people rename with F2 and move by dragging. */
  editable?: boolean;
  /** How far each level steps in, in pixels. */
  indent?: number;
}

type Row = { item: BranchTreeItem; path: string[] };

const walk = (items: BranchTreeItem[], open: Set<string> | null, path: string[] = []): Row[] =>
  items.flatMap((item) => [{ item, path }, ...(item.children && (!open || open.has(item.id)) ? walk(item.children, open, [...path, item.id]) : [])]);
const change = (items: BranchTreeItem[], id: string, next: (item: BranchTreeItem) => BranchTreeItem | null): BranchTreeItem[] =>
  items.flatMap((item) => (item.id === id ? (next(item) ?? []) : item.children ? { ...item, children: change(item.children, id, next) } : item));
/** Folders first, then by name, as people expect from files. */
const order = (items: BranchTreeItem[]) => [...items].sort((a, b) => Number(!a.children) - Number(!b.children) || a.name.localeCompare(b.name, undefined, { numeric: true }));

/** A file tree that shows the way back: the branch to what you picked is drawn in ink. */
export function BranchTree({ ref, label, items: controlled, defaultItems = [], onItemsChange, selected: chosen, defaultSelected, onSelect, defaultOpen = [], editable = true, indent = 20, className, ...props }: BranchTreeProps) {
  const [inner, setInner] = React.useState(defaultItems);
  const items = controlled ?? inner;
  const [pick, setPick] = React.useState(defaultSelected);
  const selected = chosen ?? pick;
  const [open, setOpen] = React.useState(() => new Set(defaultOpen));
  const [focus, setFocus] = React.useState(defaultSelected);
  const [naming, setNaming] = React.useState<string | null>(null);
  const [drag, setDrag] = React.useState<{ id: string; x: number; y: number; into: string | null; moved: boolean } | null>(null);
  const [said, setSaid] = React.useState("");
  const tree = React.useRef<HTMLUListElement>(null);
  React.useImperativeHandle(ref, () => tree.current!);
  const typed = React.useRef({ text: "", at: 0 });
  const wait = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const skip = React.useRef(false);

  React.useEffect(() => () => clearTimeout(wait.current), []);

  const rows = walk(items, open);
  const all = walk(items, null);
  const trail = all.find((row) => row.item.id === selected)?.path ?? [];
  // One stop for Tab. It moves with the arrows.
  const stop = rows.some((row) => row.item.id === focus) ? focus : rows[0]?.item.id;

  const save = (next: BranchTreeItem[]) => {
    setInner(next);
    onItemsChange?.(next);
  };
  const row = (id: string) => tree.current!.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`);
  const go = (id?: string) => {
    if (!id) return;
    setFocus(id);
    row(id)?.focus();
  };
  const toggle = (id: string, on = !open.has(id)) =>
    setOpen((old) => {
      const next = new Set(old);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const choose = (item: BranchTreeItem) => {
    setFocus(item.id);
    if (item.children) return toggle(item.id);
    setPick(item.id);
    onSelect?.(item);
  };
  const rename = (item: BranchTreeItem, name: string) => {
    setNaming(null);
    if (name.trim() && name.trim() !== item.name) save(change(items, item.id, (old) => ({ ...old, name: name.trim() })));
    requestAnimationFrame(() => go(item.id));
  };
  const drop = (id: string, into: string | null) => {
    const from = all.find((one) => one.item.id === id)!;
    if ((from.path.at(-1) ?? null) === into) return;
    const rest = change(items, id, () => null);
    save(into ? change(rest, into, (folder) => ({ ...folder, children: order([...folder.children!, from.item]) })) : order([...rest, from.item]));
    if (into) toggle(into, true);
    setFocus(id);
    setTimeout(() => row(id)?.focus({ preventScroll: true }), 60);
    setSaid(`${from.item.name} moved to ${into ? all.find((one) => one.item.id === into)!.item.name : "the top"}`);
  };

  const key = (event: React.KeyboardEvent, { item, path }: Row) => {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    const at = rows.findIndex((one) => one.item.id === item.id);
    const isOpen = open.has(item.id);
    if (event.key === "ArrowDown") go(rows[at + 1]?.item.id);
    else if (event.key === "ArrowUp") go(rows[at - 1]?.item.id);
    else if (event.key === "Home") go(rows[0].item.id);
    else if (event.key === "End") go(rows.at(-1)!.item.id);
    else if (event.key === "ArrowRight" && item.children) {
      if (isOpen) go(item.children[0]?.id);
      else toggle(item.id, true);
    } else if (event.key === "ArrowLeft") {
      if (item.children && isOpen) toggle(item.id, false);
      else go(path.at(-1));
    } else if (event.key === "Enter" || event.key === " ") choose(item);
    else if (event.key === "F2" && editable) setNaming(item.id);
    else if (event.key.length === 1) {
      // Type the start of a name to jump there.
      const now = event.timeStamp;
      const text = (now - typed.current.at < 700 ? typed.current.text : "") + event.key.toLowerCase();
      typed.current = { text, at: now };
      const from = text.length > 1 ? at : at + 1;
      go([...rows.slice(from), ...rows.slice(0, from)].find((one) => one.item.name.toLowerCase().startsWith(text))?.item.id);
    } else return;
    event.preventDefault();
  };

  const move = (event: React.PointerEvent) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
    if (!drag.moved) tree.current!.setPointerCapture(event.pointerId);
    const under = document.elementsFromPoint(event.clientX, event.clientY).find((node) => tree.current!.contains(node) && node.closest("[data-row]"))?.closest<HTMLElement>("[data-row]");
    const target = under && all.find((one) => one.item.id === under.dataset.row);
    let into = target ? (target.item.children ? target.item.id : (target.path.at(-1) ?? null)) : null;
    // A folder cannot go inside itself.
    const inside = into && [...(all.find((one) => one.item.id === into)?.path ?? []), into];
    if (inside && inside.includes(drag.id)) into = all.find((one) => one.item.id === drag.id)!.path.at(-1) ?? null;
    if (into !== drag.into) {
      clearTimeout(wait.current);
      // Rest over a closed folder and it opens.
      if (into && !open.has(into)) wait.current = setTimeout(toggle, 600, into, true);
    }
    setDrag({ ...drag, into, moved: true });
    const ghost = tree.current!.querySelector<HTMLElement>("[data-ghost]");
    if (ghost) {
      const box = tree.current!.getBoundingClientRect();
      ghost.style.translate = `${event.clientX - box.left + 12}px ${event.clientY - box.top + 8}px`;
    }
  };
  const up = () => {
    clearTimeout(wait.current);
    if (drag?.moved) {
      drop(drag.id, drag.into);
      skip.current = true;
      setTimeout(() => (skip.current = false));
    }
    setDrag(null);
  };

  const branch = (list: BranchTreeItem[], path: string[]): React.ReactNode =>
    list.map((item, i) => {
      const isOpen = open.has(item.id);
      const on = selected === item.id;
      const deep = path.length;
      const parent = path.at(-1);
      // Ink runs down the parent line only as far as the child it leads to.
      const inTrail = parent && trail.includes(parent) && (on || trail.includes(item.id));
      const after = parent && trail.includes(parent) && list.findIndex((one) => one.id === selected || trail.includes(one.id)) > i;
      return (
        <li key={item.id} role="none" className="relative">
          {deep > 0 && (
            <>
              <span aria-hidden className={cn("absolute top-0 w-px bg-border", i === list.length - 1 ? "h-4" : "h-full")} style={{ left: deep * indent - indent / 2 + 6 }} />
              <span
                aria-hidden
                className={cn("absolute top-0 z-10 w-[1.5px] origin-top bg-primary transition-[scale] duration-250 ease-out motion-reduce:transition-none", after ? "h-full" : "h-4 rounded-bl-md", !inTrail && !after && "scale-y-0")}
                style={{ left: deep * indent - indent / 2 + 6 }}
              />
              <span aria-hidden className={cn("absolute top-4 h-px bg-border", inTrail && "h-[1.5px] bg-primary")} style={{ left: deep * indent - indent / 2 + 6, width: indent / 2 - 2 }} />
            </>
          )}
          <div
            data-row={item.id}
            role="treeitem"
            aria-level={deep + 1}
            aria-setsize={list.length}
            aria-posinset={i + 1}
            aria-expanded={item.children ? isOpen : undefined}
            aria-selected={on}
            tabIndex={stop === item.id ? 0 : -1}
            onFocus={() => setFocus(item.id)}
            onClick={() => !skip.current && naming !== item.id && choose(item)}
            onDoubleClick={() => editable && !item.children && setNaming(item.id)}
            onKeyDown={(event) => key(event, { item, path })}
            onPointerDown={(event) => {
              if (editable && event.button === 0 && event.pointerType === "mouse" && naming !== item.id) setDrag({ id: item.id, x: event.clientX, y: event.clientY, into: null, moved: false });
            }}
            className={cn(
              "relative flex h-8 cursor-default items-center gap-2 rounded-md pr-3 text-sm outline-none select-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11",
              on && "bg-accent font-medium text-accent-foreground",
              drag?.moved && drag.id === item.id && "opacity-40",
              drag?.moved && drag.into === item.id && "bg-primary/10 ring-2 ring-primary",
            )}
            style={{ marginLeft: deep * indent, paddingLeft: item.children ? 4 : 8 }}
          >
            {item.children && <ChevronRightIcon size={14} className={cn("-mr-1 shrink-0 text-muted-foreground transition-[rotate] duration-200 motion-reduce:transition-none", isOpen && "rotate-90")} />}
            <span aria-hidden className={cn("shrink-0 text-muted-foreground", (on || trail.includes(item.id)) && "text-foreground")}>
              {item.icon ?? (item.children ? isOpen ? <FolderOpenIcon size={16} /> : <FolderIcon size={16} /> : <FileIcon size={16} />)}
            </span>
            {naming === item.id ? (
              <input
                autoFocus
                aria-label={`New name for ${item.name}`}
                defaultValue={item.name}
                onFocus={(event) => {
                  event.stopPropagation();
                  // Keep the ending, as file managers do.
                  const dot = item.name.lastIndexOf(".");
                  event.target.setSelectionRange(0, dot > 0 && !item.children ? dot : item.name.length);
                }}
                onBlur={(event) => rename(item, event.target.value)}
                onKeyDown={(event) => {
                  event.stopPropagation();
                  if (event.key === "Escape") event.currentTarget.value = item.name;
                  if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur();
                }}
                className="-mx-1.5 h-6 min-w-0 flex-1 rounded border border-ring bg-background px-1.5 text-foreground outline-none"
              />
            ) : (
              <span className="truncate">{item.name}</span>
            )}
          </div>
          {item.children && (
            <div className={cn("grid transition-[grid-template-rows,visibility] duration-250 ease-out motion-reduce:transition-none", isOpen ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]")}>
              <ul role="group" className="-mx-1 min-h-0 overflow-clip px-1">
                {branch(item.children, [...path, item.id])}
                {!item.children.length && (
                  <li role="none" className="flex h-8 items-center text-sm text-muted-foreground" style={{ marginLeft: (deep + 1) * indent + 8 }}>
                    Empty
                  </li>
                )}
              </ul>
            </div>
          )}
        </li>
      );
    });

  return (
    <>
      <ul ref={tree} role="tree" aria-label={label} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={cn("relative w-full", drag?.moved && "cursor-grabbing **:cursor-grabbing", drag?.moved && drag.into === null && "rounded-md ring-2 ring-primary/40 ring-offset-4 ring-offset-background", className)} {...props}>
        {branch(items, [])}
        {drag?.moved && (
          <li role="none" data-ghost="" className="pointer-events-none absolute top-0 left-0 z-20 rounded-md bg-primary px-2.5 py-1 text-sm text-primary-foreground shadow-lg">
            {all.find((one) => one.item.id === drag.id)?.item.name}
          </li>
        )}
      </ul>
      <p role="status" className="sr-only">
        {said}
      </p>
    </>
  );
}
