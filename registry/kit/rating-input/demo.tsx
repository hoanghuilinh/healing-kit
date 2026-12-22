import { RatingInput, type RatingInputProps } from "@/components/ui/rating-input";

export default function RatingInputDemo(props: Partial<RatingInputProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <img src="/art/cup.webp" alt="" className="size-20 rounded-2xl object-cover" />
        <h2 className="mt-5 text-xl font-semibold tracking-tight">How was the pour-over class?</h2>
        <p className="mt-1 mb-5 text-muted-foreground">Saturday morning with Hạnh</p>
        <RatingInput defaultValue={3.5} aria-label="Rate the pour-over class" {...props} />
      </div>
    </div>
  );
}
