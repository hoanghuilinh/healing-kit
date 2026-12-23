import { TwoMinds, type TwoMindsAnswer, type TwoMindsProps } from "@/components/ui/two-minds";

const answers: [TwoMindsAnswer, TwoMindsAnswer] = [
  {
    name: "Fern",
    note: "Answered right away",
    parts: [
      { topic: "Flour", text: "Any bread flour will do. Take 500 g for 4 pizzas, with 300 g of water and 10 g of salt." },
      { topic: "Rest", text: "Leave it on the counter for 2 hours, under a damp cloth." },
      { topic: "Shape", text: "Roll it out with a pin, as thin as you like.", marks: ["with a pin"] },
      { topic: "Oven", text: "Bake at 220 °C for 12 minutes, on the lowest shelf." },
    ],
  },
  {
    name: "Flint",
    note: "Thought about it first",
    parts: [
      { topic: "Flour", text: "Look for 12% protein or more. 500 g is enough for 4 pizzas, with 325 g of water and 10 g of salt." },
      { topic: "Rest", text: "Give it 24 hours in the fridge. The long wait is where the taste comes from." },
      { topic: "Shape", text: "Press it out from the middle with your fingers. Never use a pin, it flattens the rim.", marks: ["Never use a pin"] },
      { topic: "Oven", text: "As hot as it goes. At 280 °C it takes 6 minutes, and the rim gets its dark spots." },
      { topic: "Leftovers", text: "Freeze the dough you do not use, in a ball. It keeps for 3 months." },
    ],
  },
];

export default function TwoMindsDemo(props: Partial<TwoMindsProps>) {
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] place-items-center p-4 sm:p-8">
      <TwoMinds question="How do I make good pizza dough at home?" answers={answers} className="max-w-4xl" {...props} />
    </div>
  );
}
