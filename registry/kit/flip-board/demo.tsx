import { FlipBoard, type FlipBoardProps } from "@/components/ui/flip-board";

const sailings = ["07:40 Hvar    B2\n08:15 Lastovo A1\n09:00 Vis     B1", "09:30 Korcula A2\n10:05 Mljet   B2\n10:45 Brac    A1", "11:20 Vis     B1\n12:00 Hvar    A2\n13:10 Solta   B2"];

export default function FlipBoardDemo(props: Partial<FlipBoardProps>) {
  return (
    <div className="grid min-h-svh place-items-center p-5 md:p-10">
      <div className="w-full max-w-2xl">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight md:text-3xl">Next boats out</h2>
        <FlipBoard text={sailings} {...props} />
        <p className="mt-5 text-muted-foreground">Gates open twenty minutes before.</p>
      </div>
    </div>
  );
}
