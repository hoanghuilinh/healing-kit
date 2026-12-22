import { LongDistance, type LongDistanceProps } from "@/components/ui/long-distance";

export default function LongDistanceDemo(props: Partial<LongDistanceProps>) {
  return (
    <div className="mx-auto grid min-h-svh max-w-md content-center p-5">
      <h2 className="text-2xl font-semibold tracking-tight text-balance">Who should we call if you miss the last boat?</h2>
      <p className="mt-2 mb-8 text-muted-foreground">Somebody on dry land. They can be anywhere in the world.</p>
      <LongDistance label="Their phone number" defaultValue="+8491234" name="phone" {...props} />
    </div>
  );
}
