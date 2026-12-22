import { RainyPane, type RainyPaneProps } from "@/components/ui/rainy-pane";

export default function RainyPaneDemo(props: Partial<RainyPaneProps>) {
  return (
    <RainyPane className="flex min-h-svh flex-col justify-end p-7 md:p-14" {...props}>
      <h2 className="max-w-xl text-5xl font-semibold tracking-tight text-balance md:text-6xl">Stay in. We saved you a seat</h2>
      <p className="mt-4 max-w-sm text-lg leading-7">Soup until ten, records until late. The umbrella by the door is anybody&apos;s.</p>
    </RainyPane>
  );
}
