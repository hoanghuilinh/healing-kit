import { DryRun, type DryRunProps } from "@/components/ui/dry-run";

const turns = [
  { run: "npm create sourdough", out: ["Flour, water, salt. Found all three.", { text: "Starter is awake", tone: "good" as const, seconds: 1.4 }] },
  { run: "npm run bake -- --crust dark", out: [{ text: "Oven at 240 degrees", tone: "good" as const, seconds: 0.9 }, { text: "One loaf, 42 minutes", tone: "good" as const, seconds: 2 }, { text: "Let it cool before you cut it. Really.", tone: "warn" as const }] },
];

export default function DryRunDemo(props: Partial<DryRunProps>) {
  return (
    <div className="mx-auto grid min-h-svh w-full max-w-3xl content-center gap-6 px-5 py-10 sm:px-8">
      <h2 className="text-4xl leading-none font-semibold tracking-tight text-balance sm:text-6xl">Bread, from the command line</h2>
      <DryRun title="~/kitchen" turns={turns} {...props} />
      <p className="text-muted-foreground">
        <span className="pointer-coarse:hidden">Click into it and press any keys.</span>
        <span className="hidden pointer-coarse:inline">Keep tapping it to type along.</span> It knows what you mean.
      </p>
    </div>
  );
}
