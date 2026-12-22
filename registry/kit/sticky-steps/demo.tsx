import { StickySteps, type StickyStepsProps } from "@/components/ui/sticky-steps";

const steps = [
  { title: "Dig it in winter", text: "The clay comes from the bank behind the kiln. Winter clay is dense and cold, and it needs a month outside before anyone touches it.", visual: <img src="/art/dunes.webp" alt="Layered red clay hills" /> },
  { title: "Throw it in one breath", text: "Six turns of the wheel, one pull up, one pull in. If the wall wobbles we start over. Nobody fixes a wobble.", visual: <img src="/art/vase.webp" alt="A round green vase with a single branch" /> },
  { title: "Stack it with care", text: "Pieces lean on each other in the kiln. A thumb of space between two rims is the difference between a set and a lump.", visual: <img src="/art/stones.webp" alt="Smooth stones balanced in a stack" /> },
  { title: "Drink from it for years", text: "The glaze keeps changing for a while. Coffee finds the fine lines first, and that is when the cup becomes yours.", visual: <img src="/art/cup.webp" alt="A white cup of coffee on an orange saucer" /> },
];

export default function StickyStepsDemo(props: Partial<StickyStepsProps>) {
  return (
    <div className="mx-auto max-w-6xl px-5 md:px-10">
      <StickySteps steps={steps} {...props} />
    </div>
  );
}
