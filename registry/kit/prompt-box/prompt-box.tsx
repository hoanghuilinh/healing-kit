"use client";

import * as React from "react";
import { ArrowUpIcon, FileIcon, PlusIcon, XmarkIcon } from "@healing-icons/react";
import { MediaStopIcon } from "@healing-icons/react/fill";

import { cn } from "@/lib/utils";

export interface PromptBoxProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  /** Ideas that take turns in the empty box. The right arrow key, or a tap, puts one in. */
  ideas?: string[];
  /** Seconds each idea stays. */
  pace?: number;
  /** True while an answer is on its way. The send button becomes stop. */
  busy?: boolean;
  onSend?: (text: string, files: File[]) => void;
  onStop?: () => void;
  accept?: string;
  /** Extra controls next to the attach button, such as a model picker. */
  tools?: React.ReactNode;
}

const IDEAS = ["Plan a quiet weekend in Hội An", "Turn my notes into a one page brief", "Explain this error in plain words"];

/** Message box for an assistant: grows with the text, takes pasted images, and suggests a way to begin. */
export function PromptBox({ ideas = IDEAS, pace = 4, busy = false, onSend, onStop, accept = "image/*,.pdf,.txt,.md", tools, className, "aria-label": label = "Message", ...props }: PromptBoxProps) {
  const [text, setText] = React.useState("");
  const [files, setFiles] = React.useState<{ id: string; file: File; url?: string }[]>([]);
  const [turn, setTurn] = React.useState(0);
  const area = React.useRef<HTMLTextAreaElement>(null);
  const picker = React.useRef<HTMLInputElement>(null);
  const kept = React.useRef(files);
  const idea = ideas.length ? ideas[turn % ideas.length] : "";
  const ready = text.trim().length > 0 || files.length > 0;

  React.useLayoutEffect(() => {
    const node = area.current!;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [text]);

  React.useEffect(() => {
    if (text || ideas.length < 2 || pace <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => !document.hidden && setTurn((n) => n + 1), pace * 1000);
    return () => clearInterval(timer);
  }, [text, ideas.length, pace]);

  React.useEffect(() => {
    kept.current = files;
  }, [files]);
  React.useEffect(() => () => kept.current.forEach(({ url }) => url && URL.revokeObjectURL(url)), []);

  const attach = (list: Iterable<File>) =>
    setFiles((now) => [...now, ...[...list].map((file) => ({ id: crypto.randomUUID(), file, url: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined }))]);
  const use = () => {
    setText(idea);
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(idea.length, idea.length);
    });
  };
  const send = () => {
    if (busy || !ready) return;
    onSend?.(text.trim(), files.map(({ file }) => file));
    files.forEach(({ url }) => url && URL.revokeObjectURL(url));
    setText("");
    setFiles([]);
  };

  return (
    <form
      className={cn("relative w-full rounded-3xl border border-input bg-card p-2 text-card-foreground shadow-sm transition-shadow focus-within:border-ring/60 focus-within:shadow-lg", className)}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        attach(event.dataTransfer.files);
      }}
      {...props}
    >
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2 p-1.5">
          {files.map(({ id, file, url }) => (
            <li key={id} className="relative transition-[opacity,scale] duration-200 motion-reduce:transition-none starting:scale-90 starting:opacity-0">
              {url ? (
                <img src={url} alt={file.name} className="size-16 rounded-xl object-cover" />
              ) : (
                <span className="flex h-16 max-w-52 items-center gap-2.5 rounded-xl bg-muted pr-9 pl-3 text-sm">
                  <FileIcon size={18} className="shrink-0" />
                  <span className="truncate">{file.name}</span>
                </span>
              )}
              <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((now) => now.filter((other) => other.id !== id))} className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-foreground text-background outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                <XmarkIcon size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <textarea
          ref={area}
          rows={1}
          aria-label={label}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onPaste={(event) => {
            if (!event.clipboardData.files.length) return;
            event.preventDefault();
            attach(event.clipboardData.files);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
            if (event.key === "ArrowRight" && !text && idea) {
              event.preventDefault();
              use();
            }
          }}
          className="block max-h-52 min-h-12 w-full resize-none overflow-y-auto bg-transparent px-3 py-2.5 text-base leading-7 outline-none"
        />
        {!text && idea && (
          <div className="pointer-events-none absolute inset-x-3 top-2.5 flex items-start gap-3 text-base leading-7">
            <span key={turn} aria-hidden className="min-w-0 truncate text-muted-foreground transition-[opacity,translate] duration-400 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
              {idea}
            </span>
            <button type="button" onClick={use} aria-label={`Use this idea: ${idea}`} className="pointer-events-auto ml-auto h-7 shrink-0 rounded-md bg-muted px-2 text-xs font-medium text-foreground outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
              Use
            </button>
          </div>
        )}
      </div>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Attach files" onClick={() => picker.current?.click()} className="grid size-10 place-items-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          <PlusIcon size={20} />
        </button>
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          accept={accept}
          onChange={(event) => {
            attach(event.target.files ?? []);
            event.target.value = "";
          }}
        />
        {tools}
        <button
          type="button"
          onClick={busy ? onStop : send}
          aria-label={busy ? "Stop" : "Send"}
          disabled={!busy && !ready}
          className="relative ml-auto grid size-10 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-[scale,background-color,color] duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-92 disabled:bg-muted disabled:text-muted-foreground motion-reduce:transition-none"
        >
          <ArrowUpIcon size={20} className={cn("col-start-1 row-start-1 transition-[opacity,translate] duration-200 motion-reduce:transition-none", busy && "-translate-y-4 opacity-0")} />
          <MediaStopIcon size={18} className={cn("col-start-1 row-start-1 transition-[opacity,scale] duration-200 motion-reduce:transition-none", !busy && "scale-50 opacity-0")} />
        </button>
      </div>
    </form>
  );
}
