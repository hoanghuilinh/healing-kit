import { ThroughLetters, type ThroughLettersProps } from "@/components/ui/through-letters";

export default function ThroughLettersDemo(props: Partial<ThroughLettersProps>) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center overflow-clip p-6 text-center">
      <ThroughLetters text="Outside" images={["/art/dunes.webp", "/art/tide.webp", "/art/petals.webp"]} {...props} />
      <p className="mt-6 max-w-[40ch] text-lg text-pretty text-muted-foreground">It is still there. We checked this morning, and the light was good.</p>
    </div>
  );
}
