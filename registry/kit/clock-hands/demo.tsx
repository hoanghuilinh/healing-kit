import { ClockHands, type ClockHandsProps } from "@/components/ui/clock-hands";

export default function ClockHandsDemo(props: Partial<ClockHandsProps>) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-7 p-6 text-center">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">When should we ring?</h2>
        <p className="mt-1 text-muted-foreground">Move the hands, or type it.</p>
      </div>
      <ClockHands label="When to ring" defaultValue="16:35" {...props} />
    </div>
  );
}
