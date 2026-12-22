"use client";

import * as React from "react";
import { CheckIcon, FileIcon, RefreshClockwiseIcon, XmarkIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";

export interface FileDropItem {
  id: string;
  file: File;
  /** From 0 to 1. */
  progress: number;
  state: "sending" | "done" | "failed";
  preview?: string;
}

export interface FileDropProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** Same format as the accept attribute of a file input. */
  accept?: string;
  /** Largest file, in megabytes. */
  maxSize?: number;
  /** Most files at once. */
  maxFiles?: number;
  title?: string;
  /** Sends one file. Call report with 0 to 1 as it goes, and throw to mark it failed. */
  upload?: (file: File, report: (progress: number) => void) => Promise<void>;
  onItemsChange?: (items: FileDropItem[]) => void;
  /** Files to start with. */
  defaultFiles?: File[];
}

const sizeOf = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : `${(bytes / 1e6).toFixed(1)} MB`);
const fits = (file: File, accept: string) =>
  !accept ||
  accept.split(",").some((rule) => {
    const want = rule.trim().toLowerCase();
    if (want.startsWith(".")) return file.name.toLowerCase().endsWith(want);
    return want.endsWith("/*") ? file.type.startsWith(want.slice(0, -1)) : file.type === want;
  });

/** Upload area whose paper stack fans out when files hover over it. Shows previews, progress and a way to retry. */
export function FileDrop({
  accept = "image/*,application/pdf",
  maxSize = 10,
  maxFiles = 6,
  title = "Drop files here",
  upload,
  onItemsChange,
  defaultFiles,
  className,
  ...props
}: FileDropProps) {
  const [items, setItems] = React.useState<FileDropItem[]>([]);
  const [over, setOver] = React.useState(false);
  const [problem, setProblem] = React.useState("");
  const depth = React.useRef(0);
  const field = React.useRef<HTMLInputElement>(null);
  const latest = React.useRef<FileDropItem[]>([]);
  const id = React.useId();

  const update = (change: (list: FileDropItem[]) => FileDropItem[]) => {
    latest.current = change(latest.current);
    setItems(latest.current);
    onItemsChange?.(latest.current);
  };
  const patch = (key: string, next: Partial<FileDropItem>) => update((list) => list.map((item) => (item.id === key ? { ...item, ...next } : item)));

  const send = async (item: FileDropItem) => {
    patch(item.id, { state: "sending", progress: 0 });
    try {
      await upload?.(item.file, (progress) => patch(item.id, { progress: Math.min(1, progress) }));
      patch(item.id, { state: "done", progress: 1 });
    } catch {
      patch(item.id, { state: "failed" });
    }
  };
  const take = (files: File[]) => {
    const room = maxFiles - latest.current.length;
    const wrong = files.find((file) => !fits(file, accept));
    const heavy = files.find((file) => file.size > maxSize * 1e6);
    const good = files.filter((file) => fits(file, accept) && file.size <= maxSize * 1e6);
    if (wrong) setProblem(`${wrong.name} is not a type we can take.`);
    else if (heavy) setProblem(`${heavy.name} is over ${maxSize} MB. Try a smaller version.`);
    else if (good.length > room) setProblem(`You can add up to ${maxFiles} files. The rest were left out.`);
    else setProblem("");
    const added = good.slice(0, Math.max(0, room)).map((file) => ({
      id: crypto.randomUUID(),
      file,
      progress: 0,
      state: "sending" as const,
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
    }));
    update((list) => [...list, ...added]);
    added.forEach(send);
  };
  const remove = (item: FileDropItem) => {
    if (item.preview) URL.revokeObjectURL(item.preview);
    update((list) => list.filter((other) => other.id !== item.id));
    setProblem("");
    field.current?.focus();
  };

  const started = React.useRef(false);
  const first = React.useEffectEvent(() => {
    if (started.current || !defaultFiles?.length) return;
    started.current = true;
    take(defaultFiles);
  });
  React.useEffect(() => first(), [defaultFiles]);
  React.useEffect(() => () => latest.current.forEach((item) => item.preview && URL.revokeObjectURL(item.preview)), []);

  const limits = [accept.includes("image/") && "Photos", accept.includes("pdf") && "PDF"].filter(Boolean).join(" or ") || "Any type";
  const sheet = "absolute inset-0 rounded-lg border bg-background shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none";

  return (
    <div className={cn("w-full", className)} {...props}>
      <label
        htmlFor={id}
        data-over={over || undefined}
        onDragEnter={(event) => {
          event.preventDefault();
          depth.current += 1;
          setOver(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => {
          depth.current -= 1;
          if (depth.current <= 0) setOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          depth.current = 0;
          setOver(false);
          take([...event.dataTransfer.files]);
        }}
        className={cn(
          "group flex cursor-pointer items-center gap-8 rounded-2xl bg-muted p-6 transition-[background-color,box-shadow] duration-200",
          "hover:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
          over && "bg-accent ring-2 ring-foreground",
        )}
      >
        <span aria-hidden className="relative ml-4 h-16 w-13 shrink-0">
          <span className={cn(sheet, "-translate-x-1 -rotate-10 group-hover:-translate-x-1.5 group-hover:-rotate-14 group-data-over:-translate-x-4 group-data-over:-translate-y-1 group-data-over:-rotate-24")} />
          <span className={cn(sheet, "translate-x-1 rotate-8 group-hover:translate-x-1.5 group-hover:rotate-12 group-data-over:translate-x-4 group-data-over:-translate-y-1 group-data-over:rotate-24")} />
          <span className={cn(sheet, "grid place-items-center text-muted-foreground group-data-over:-translate-y-2")}>
            <FileIcon size={22} />
          </span>
        </span>
        <span className="min-w-0">
          <span className="block text-lg font-medium">{over ? "Let go to add them" : title}</span>
          <span className="block text-sm text-foreground/75">
            or <span className="text-foreground underline underline-offset-4">choose from your device</span>. {limits}, {maxSize} MB max.
          </span>
        </span>
        <input
          ref={field}
          id={id}
          type="file"
          multiple={maxFiles > 1}
          accept={accept}
          className="sr-only"
          onChange={(event) => {
            take([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
      </label>

      <p role="alert" className={cn("text-sm text-destructive", problem && "mt-3")}>
        {problem}
      </p>

      {items.length > 0 && (
        <ul className="mt-3">
          {items.map((item) => (
            <li key={item.id} className="relative flex items-center gap-4 py-2.5 transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0">
              <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
                {item.preview ? <img src={item.preview} alt="" className={cn("size-full object-cover transition-opacity", item.state === "sending" && "opacity-50")} /> : <FileIcon size={20} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.file.name}</span>
                <span className={cn("block text-sm tabular-nums", item.state === "failed" ? "text-destructive" : "text-muted-foreground")}>
                  {item.state === "failed" ? "Did not go through" : item.state === "done" ? sizeOf(item.file.size) : `${Math.round(item.progress * 100)}% of ${sizeOf(item.file.size)}`}
                </span>
                <span
                  role="progressbar"
                  aria-label={`Sending ${item.file.name}`}
                  aria-valuenow={Math.round(item.progress * 100)}
                  className={cn("mt-1.5 block h-1 overflow-hidden rounded-full bg-muted transition-opacity duration-500", item.state !== "sending" && "hidden")}
                >
                  <span className="block h-full origin-left rounded-full bg-primary transition-transform duration-200 motion-reduce:transition-none" style={{ transform: `scaleX(${item.progress})` }} />
                </span>
              </span>
              {item.state === "done" && <CheckIcon size={18} aria-label="Sent" className="transition-[scale] duration-300 motion-reduce:transition-none starting:scale-0" />}
              {item.state === "failed" && (
                <button type="button" onClick={() => send(item)} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
                  <RefreshClockwiseIcon size={16} />
                  Try again
                </button>
              )}
              <button type="button" aria-label={`Remove ${item.file.name}`} onClick={() => remove(item)} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                <XmarkIcon size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
