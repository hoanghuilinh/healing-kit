import { Quicksilver, type QuicksilverProps } from "@/components/ui/quicksilver";

export default function QuicksilverDemo(props: Partial<QuicksilverProps>) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-6 text-center">
      <h2 className="max-w-xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Every ring here starts as a puddle</h2>
      <p className="mt-4 max-w-md text-lg text-muted-foreground">Bring an old one. We melt it down with you, and you pour the new one yourself.</p>
      <div className="mt-9 flex flex-wrap justify-center gap-4">
        <Quicksilver {...props}>Come and pour</Quicksilver>
        <Quicksilver metal="gold">See the rings</Quicksilver>
      </div>
    </div>
  );
}
