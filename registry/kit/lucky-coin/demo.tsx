import { LuckyCoin, type LuckyCoinProps } from "@/components/ui/lucky-coin";

export default function LuckyCoinDemo(props: Partial<LuckyCoinProps>) {
  return (
    <div className="grid min-h-svh place-items-center p-5">
      <article className="w-full max-w-96 rounded-[2rem] border bg-card p-3 text-card-foreground shadow-xl">
        <img src="/art/cup.webp" alt="A white mug of coffee on an orange cloth" className="aspect-3/2 w-full rounded-[1.25rem] object-cover object-[50%_40%]" />
        <div className="px-3 pt-5 pb-4">
          <h2 className="text-2xl font-semibold tracking-tight">Sorry about the wait</h2>
          <p className="mt-1.5 text-muted-foreground">The oven was slower than us this morning. Here is something for next time.</p>
        </div>
        <LuckyCoin className="rounded-[1.25rem]" {...props}>
          <div className="flex h-36 flex-col items-center justify-center bg-[#f7e3c8] text-center text-[#4b2a10]">
            <p className="text-2xl font-semibold tracking-tight transition-[scale] duration-700 ease-[cubic-bezier(0.3,1.8,0.5,1)] in-data-open:scale-110 motion-reduce:transition-none">One cinnamon roll</p>
            <p className="mt-1">On us, until Sunday</p>
          </div>
        </LuckyCoin>
      </article>
    </div>
  );
}
