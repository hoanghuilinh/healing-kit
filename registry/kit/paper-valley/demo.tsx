import { PaperValley, type PaperValleyProps } from "@/components/ui/paper-valley";

export default function PaperValleyDemo(props: Partial<PaperValleyProps>) {
  return (
    <div className="bg-background">
      <PaperValley className="h-svh min-h-120 text-[#1f3d3b]" {...props}>
        <div className="px-6 pt-[7svh] text-center">
          <h2 className="mx-auto max-w-[11ch] text-[clamp(2.75rem,min(8.5vw,12svh),6.5rem)] leading-[0.95] font-semibold tracking-[-0.045em]">Walk home the long way</h2>
          <p className="mx-auto mt-5 max-w-[34ch] text-lg leading-7">Four days, three huts, and a valley that keeps getting deeper.</p>
        </div>
      </PaperValley>
      <div className="mx-auto grid max-w-4xl gap-10 px-6 py-24 md:grid-cols-3">
        {[
          ["Day one", "Up through the larches to the first hut. Soup at seven."],
          ["Day two", "The ridge. Start early, the clouds come at noon."],
          ["Day three", "Down to the river, shoes off, feet in."],
        ].map(([title, text]) => (
          <div key={title}>
            <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
            <p className="mt-2 leading-7 text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
