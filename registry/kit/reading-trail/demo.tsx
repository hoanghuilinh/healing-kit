import { ReadingTrail, type ReadingTrailProps } from "@/components/ui/reading-trail";

const parts = [
  { id: "starter", title: "Wake the starter", level: 1, text: "Take it out of the fridge the night before. Feed it equal weights of flour and water, and leave the lid loose. By morning it should have doubled and smell like yogurt." },
  { id: "water", title: "Water first", level: 2, text: "Warm days want cold water. Aim for dough at 24°C: add the temperature of the room, the flour and the water, and keep the sum near 72." },
  { id: "salt", title: "Salt later", level: 2, text: "Hold the salt back for thirty minutes. The flour drinks better without it, and the dough comes together with half the work." },
  { id: "rise", title: "The long rise", level: 1, text: "Fold every half hour for two hours, then leave it alone. You are waiting for a dome, a few bubbles at the edge, and a wobble when you nudge the bowl." },
  { id: "shape", title: "Shape once", level: 1, text: "Flour the top, not the bench. Turn the dough out, pull the edges to the middle, and drag it toward you until the skin is tight." },
  { id: "score", title: "Score with one cut", level: 2, text: "Hold the blade almost flat and cut a hand long, a finger deep. One sure cut opens better than four careful ones." },
  { id: "bake", title: "Bake dark", level: 1, text: "Twenty minutes with the lid on, twenty five without. Go one shade past where you want to stop. The flavor is in the last five minutes." },
];

export default function ReadingTrailDemo(props: Partial<ReadingTrailProps>) {
  return (
    <div className="mx-auto grid max-w-4xl gap-x-16 gap-y-10 px-6 py-12 sm:grid-cols-[11rem_minmax(0,1fr)] md:py-16">
      <ReadingTrail items={parts} className="self-start sm:sticky sm:top-16" {...props} />
      <article className="pb-[30svh]">
        <h2 className="mb-10 text-4xl font-semibold tracking-tight text-balance">One loaf, two days, no rush</h2>
        {parts.map(({ id, title, level, text }) => (
          <section key={id} className="mb-12">
            <h3 id={id} className={level === 1 ? "text-2xl font-semibold tracking-tight outline-none" : "text-lg font-semibold outline-none"}>
              {title}
            </h3>
            <p className="mt-3 max-w-prose text-lg leading-relaxed text-muted-foreground">{text}</p>
          </section>
        ))}
      </article>
    </div>
  );
}
