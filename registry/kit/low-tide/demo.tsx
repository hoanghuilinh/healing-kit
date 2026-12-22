import { LowTide, type LowTideProps } from "@/components/ui/low-tide";

const parts = [
  { id: "route", label: "The route", text: "Five days and 61 kilometers, hut to hut, from the bus stop at Hollin to the lighthouse. No day is longer than seven hours, and the third is short on purpose: that is where the view is.", more: "Walk it south to north. The wind is behind you then, and the climb comes on a fresh pair of legs. Red and white marks lead the way, and where the fog hides them there are cairns every fifty steps." },
  { id: "pack", label: "What to pack", text: "Shoes you already know. One dry layer that stays dry. A sheet sleeping bag, because the huts have blankets but nothing under them.", more: "Leave the stove at home. Every hut cooks at six, and there is always soup left at nine. Bring cash for the small one on day two, which has never owned a card reader." },
  { id: "huts", label: "The huts", text: "Four of them, with twelve to forty beds each. They fill up on Fridays. Call a day ahead, and call again if you are not coming, because somebody else is still walking.", more: "Boots stay in the porch. Lights go out at ten. Whoever is last out in the morning closes the shutters and sweeps the stairs." },
  { id: "weather", label: "The weather", text: "It changes at noon. If the far ridge is gone, you have an hour. If the near one is gone, you should already be sitting down with a cup of something.", more: "June has snow in the shade, July has storms after three, and September has neither but gets dark early. Pick the one you would rather complain about." },
  { id: "there", label: "Getting there", text: "The 7:40 train from the coast meets the bus at Hollin. It waits for the train, even when the train is late, and the driver knows why you are there.", more: "At the far end, the lighthouse keeper sells ice cream and a boat ticket. The last boat leaves at five." },
];

export default function LowTideDemo(props: Partial<LowTideProps>) {
  return (
    <div className="bg-background">
      <LowTide
        brand={
          <a href="#top" className="rounded-md text-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            Ridgeline
          </a>
        }
        links={parts.map(({ id, label }) => ({ href: `#${id}`, label }))}
        {...props}
      >
        <a href="#there" className="flex h-11 items-center rounded-full bg-primary px-4.5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50">
          Book a bed
        </a>
      </LowTide>
      <div id="top" className="relative grid h-[88svh] min-h-120 place-items-end overflow-hidden">
        <img src="/art/ridges.webp" alt="Blue mountain ridges, one behind the other" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-black/70 to-transparent to-60%" />
        <h2 className="relative mx-auto w-full max-w-3xl px-6 pb-14 text-5xl font-semibold tracking-tight text-balance text-white sm:text-7xl">Five days on the ridge</h2>
      </div>
      <div className="mx-auto max-w-3xl px-6 pb-[40svh]">
        {parts.map(({ id, label, text, more }) => (
          <section key={id} id={id} className="scroll-mt-8 pt-24">
            <h3 className="text-3xl font-semibold tracking-tight">{label}</h3>
            <p className="mt-5 text-xl leading-relaxed">{text}</p>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{more}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
