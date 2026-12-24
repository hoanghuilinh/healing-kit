import { WordWheel, type WordWheelProps } from "@/components/ui/word-wheel";

export default function WordWheelDemo(props: Partial<WordWheelProps>) {
  return (
    <div className="grid min-h-svh content-center p-6 md:p-14">
      <h2 className="text-[min(3rem,11.7vw)] leading-[1.1] font-semibold tracking-tight md:text-7xl">
        A table for <br />
        <WordWheel words={["two", "the whole team", "your mother", "one, and a book"]} {...props} />
      </h2>
      <p className="mt-2 max-w-md text-lg leading-8 text-muted-foreground">Fourteen seats by the river, open until the last guest leaves.</p>
    </div>
  );
}
