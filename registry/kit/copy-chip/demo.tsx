import { CopyChip, type CopyChipProps } from "@/components/ui/copy-chip";

export default function CopyChipDemo(props: Partial<CopyChipProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <h2 className="text-2xl font-semibold tracking-tight">Bring a friend along</h2>
        <p className="mt-2 mb-6 text-muted-foreground">They get a free month, and so do you. The link works for ten people.</p>
        <CopyChip value="https://nightswim.example/join/linden-street-7QX2" className="w-full" {...props} />
      </div>
    </div>
  );
}
