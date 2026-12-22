import { FineSand, type FineSandProps } from "@/components/ui/fine-sand";

export default function FineSandDemo(props: Partial<FineSandProps>) {
  return (
    <div className="flex min-h-svh flex-col justify-center p-6 sm:px-12">
      <h2 className="text-[clamp(3.25rem,13.5vw,10rem)] leading-[0.95] font-semibold tracking-tighter">
        <FineSand lines={["Written in sand", "Gone by dawn"]} colors={["currentColor", "currentColor", "currentColor", "currentColor", "#e08a45"]} {...props} />
      </h2>
      <p className="mt-8 max-w-md text-lg text-muted-foreground">A festival on the beach at North Pier. Nothing we make this weekend is meant to last.</p>
    </div>
  );
}
