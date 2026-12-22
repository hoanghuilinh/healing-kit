import { QuickWord, type QuickWordProps } from "@/components/ui/quick-word";

const boats = [
  ["9:10", "Nordhavn to Lysø", "The small red one"],
  ["12:40", "Lysø to Nordhavn", "Takes bicycles"],
  ["25:10", "Nordhavn to Lysø", "Coffee on board"],
  ["18:30", "Lysø to Nordhavn", "The last one back"],
];

export default function QuickWordDemo(props: Partial<QuickWordProps>) {
  return (
    <div className="min-h-svh p-5 pb-28 sm:p-10">
      <div className="mx-auto max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight">Sunday boats</h2>
        <p className="mt-2 text-muted-foreground">One of these times cannot be right. Tell us which one.</p>
        <ul className="mt-8 divide-y border-y">
          {boats.map(([time, way, note]) => (
            <li key={time} className="flex items-center gap-4 py-4 sm:gap-8">
              <span className="w-14 text-xl font-medium tabular-nums sm:w-16">{time}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{way}</p>
                <p className="text-sm text-muted-foreground">{note}</p>
              </div>
              <button type="button" className="h-10 rounded-full border px-4 text-sm font-medium hover:bg-accent">
                Book
              </button>
            </li>
          ))}
        </ul>
        <img src="/art/tide.webp" alt="The harbour in the evening" className="mt-8 aspect-3/1 w-full rounded-2xl object-cover" />
      </div>
      <QuickWord onSend={() => new Promise((done) => setTimeout(done, 900))} {...props} />
    </div>
  );
}
