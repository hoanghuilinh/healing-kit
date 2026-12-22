import { ArrowUpIcon } from "@healing-icons/react";

import { RightSize, type RightSizeProps } from "@/components/ui/right-size";

const models = [
  { id: "sprout", name: "Sprout", note: "Short questions and small fixes", seconds: 1.5, cost: 0.2, thinks: false },
  { id: "reed", name: "Reed", note: "Everyday writing and code", seconds: 6, cost: 1 },
  { id: "oak", name: "Oak", note: "Long problems with many parts", seconds: 20, cost: 5 },
];

export default function RightSizeDemo(props: Partial<RightSizeProps>) {
  return (
    <div className="flex min-h-svh items-start justify-center px-4 pt-[9vh] pb-6">
      <form className="w-full max-w-lg rounded-3xl border bg-background p-3 shadow-sm">
        <textarea aria-label="Message" rows={2} defaultValue="Why do two of my tests fail only on Mondays?" className="block w-full resize-none bg-transparent px-2.5 pt-1.5 text-base outline-none" />
        <div className="mt-2 flex items-center justify-between">
          <RightSize models={models} defaultValue={{ model: "reed", effort: 2 }} {...props} />
          <button type="button" aria-label="Send" className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <ArrowUpIcon size={20} />
          </button>
        </div>
      </form>
    </div>
  );
}
