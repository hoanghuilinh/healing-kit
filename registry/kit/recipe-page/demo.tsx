import { cn } from "@/lib/utils";
import { RecipePage, type RecipePageProps } from "@/components/ui/recipe-page";

/** Where the eggs go. The middle of the pan is 0 0, and the pan is 1 wide on every side. */
const nest = (eggs: number) =>
  Array.from({ length: 8 }, (_, i) => {
    const around = eggs > 5 ? eggs - 1 : eggs;
    if (i >= around) return { x: 0, y: 0 };
    const turn = (i / around) * Math.PI * 2 + (eggs === 2 ? 0.3 : 0.75);
    const far = eggs === 2 ? 0.45 : eggs === 4 ? 0.56 : 0.65;
    return { x: Math.cos(turn) * far, y: Math.sin(turn) * far };
  });
const wide = { 2: 1.02, 4: 0.92, 6: 0.76, 8: 0.64 };
/** One of those units, as a share of the picture. */
const UNIT = 100 / 2.75;

function Pan({ people, step }: { people: number; step?: number }) {
  const eggs = (people * 2) as keyof typeof wide;
  const spots = nest(eggs);
  // No eggs before it is their turn.
  const ready = step === undefined || step >= 3;
  return (
    <div className="absolute inset-0 [container-type:size]">
      <div role="img" aria-label={ready ? `A black iron pan with tomato sauce, white cheese, parsley and ${eggs} eggs` : "A black iron pan with tomato sauce"} className="absolute top-1/2 left-1/2 aspect-square w-[max(100cqw,66.7cqh)] -translate-1/2">
        <img src="/art/shakshuka.webp" srcSet="/art/shakshuka-small.webp 800w, /art/shakshuka.webp 1280w" sizes="(min-width: 1024px) max(50vw, 67vh), 100vw" alt="" className="absolute top-1/2 h-auto w-full -translate-y-1/2" />
        {spots.map((spot, i) => {
          const here = ready && i < eggs;
          return (
            <img
              key={i}
              src={`/art/shakshuka-egg-${(i % 3) + 1}.webp`}
              alt=""
              className={cn("absolute -translate-1/2 transition-[opacity,scale,left,top,width] duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none", !here && "scale-125 opacity-0 duration-250 ease-out")}
              style={{ left: `${(50 + spot.x * UNIT).toFixed(2)}%`, top: `${(50 + spot.y * UNIT).toFixed(2)}%`, width: `${(wide[eggs] * UNIT).toFixed(2)}%`, transitionDelay: here ? `${i * 70}ms` : "0ms" }}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function RecipePageDemo(props: Partial<RecipePageProps>) {
  return (
    <RecipePage
      name="Eggs in tomato sauce"
      line="Soft eggs, sweet tomatoes, and enough sauce to finish the bread. One pan, and it goes straight to the table."
      minutes={35}
      facts={["One pan", "No meat"]}
      photo="/art/shakshuka.webp"
      picture={(now) => <Pan {...now} />}
      back={{ label: "All recipes", href: "#recipes" }}
      ingredients={[
        { id: "oil", name: "olive oil", amount: 2, unit: "tbsp" },
        { id: "onion", name: ["onion", "onions"], amount: 1 },
        { id: "pepper", name: ["red pepper", "red peppers"], amount: 1 },
        { id: "garlic", name: "garlic", amount: 3, unit: ["clove of", "cloves of"] },
        { id: "cumin", name: "ground cumin", amount: 1, unit: "tsp" },
        { id: "paprika", name: "sweet paprika", amount: 1, unit: "tsp" },
        { id: "tomatoes", name: "whole tomatoes", note: "from a can", amount: 400, unit: "g", us: { amount: 14, unit: "oz" } },
        { id: "eggs", name: ["egg", "eggs"], amount: 4, whole: true },
        { id: "feta", name: "feta", amount: 60, unit: "g", us: { amount: 2, unit: "oz" } },
        { id: "parsley", name: "Parsley", note: "a good handful" },
        { id: "bread", name: "Bread", note: "more than you think" },
      ]}
      steps={[
        { title: "Start slow", text: "Warm {oil} in a wide pan. Slice {onion} and {pepper} thin, and let them go soft and sweet with a pinch of salt.", timer: { name: "Onions", minutes: 10 } },
        { title: "Wake up the spices", text: "Chop {garlic} and stir it in with {cumin} and {paprika}. When the whole kitchen smells of it, go on.", timer: { name: "Spices", minutes: 1 } },
        { title: "Make the sauce", text: "Add {tomatoes} and break them up with a spoon. Let it bubble until the spoon leaves a trail.", timer: { name: "Sauce", minutes: 12 } },
        { title: "Crack in the eggs", text: "Make a dent in the sauce for each egg, and crack in {eggs}. Put the lid on. The white should set, the yolk should not.", timer: { name: "Eggs", minutes: 6 } },
        { title: "Take the pan to the table", text: "Crumble {feta} over it, tear up the parsley, and call everyone. Eat it with bread." },
      ]}
      notes={[
        { title: "No lid?", text: "A baking tray does the same job, and so does a big plate." },
        { title: "Make it the day before", text: "The sauce keeps for three days in the fridge. Warm it up and add the eggs just before you eat." },
        { title: "Too many people for one pan", text: "Use two. Eggs that are packed too tight cook unevenly." },
      ]}
      {...props}
    />
  );
}
