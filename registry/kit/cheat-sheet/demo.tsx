import { CheatSheet, type CheatSheetProps } from "@/components/ui/cheat-sheet";

const groups = [
  {
    title: "Get around",
    items: [
      { label: "Find anything", keys: "Mod+K" },
      { label: "Go to inbox", keys: "G I" },
      { label: "Go to drafts", keys: "G D" },
      { label: "Next letter", keys: "J" },
      { label: "Letter before", keys: "K" },
      { label: "This sheet", keys: "?" },
    ],
  },
  {
    title: "Handle a letter",
    items: [
      { label: "Reply", keys: "R" },
      { label: "Archive", keys: "E" },
      { label: "Come back to it later", keys: "H" },
      { label: "Star", keys: "S" },
      { label: "Move up", keys: "Alt+ArrowUp" },
      { label: "Throw away", keys: "Backspace" },
    ],
  },
  {
    title: "Write",
    items: [
      { label: "New letter", keys: "C" },
      { label: "Send", keys: "Mod+Enter" },
      { label: "Bold", keys: "Mod+B" },
      { label: "Add a link", keys: "Shift+Mod+K" },
      { label: "Undo", keys: "Mod+Z" },
      { label: "Redo", keys: "Shift+Mod+Z" },
    ],
  },
];

export default function CheatSheetDemo(props: Partial<CheatSheetProps>) {
  return (
    <div className="grid min-h-svh place-content-center justify-items-center gap-10 p-6 text-center">
      <CheatSheet
        groups={groups}
        aria-label="Show the shortcuts"
        className="size-44 justify-center rounded-[2.25rem] border-0 bg-secondary p-0 text-7xl font-semibold shadow-[0_0.75rem_0_color-mix(in_oklab,var(--foreground)_20%,var(--background))] transition-[translate,box-shadow] duration-100 hover:bg-secondary active:translate-y-2.5 active:shadow-[0_0.125rem_0_color-mix(in_oklab,var(--foreground)_20%,var(--background))] motion-reduce:transition-none"
        {...props}
      >
        ?
      </CheatSheet>
      <p className="max-w-xs text-lg text-pretty text-muted-foreground">Press this key whenever you forget another one.</p>
    </div>
  );
}
