import { AnswerList, type AnswerListProps } from "@/components/ui/answer-list";

const items = [
  { question: "Can I bring my dog?", answer: "Yes, two at most. They sleep downstairs, where the floor is cool, and Mr. Tâm will want to walk them.", keywords: "pet cat animal" },
  { question: "What time can we arrive?", answer: "From two in the afternoon. If your bus gets in earlier, leave your bags in the kitchen and go for a swim.", keywords: "check in early" },
  { question: "Is there a kitchen we can use?", answer: "There is one kitchen for all nine rooms. The left shelf in the fridge is yours, and the good knife stays in the drawer.", keywords: "cook food" },
  { question: "What happens if the sea is rough?", answer: "We tell you the evening before and cook something slow. If the ferry stops, you stay for free until it runs again.", keywords: "weather storm cancel refund" },
  { question: "Do you take cards?", answer: "Cards, bank transfer, and cash. The island has one ATM and it naps on Sundays.", keywords: "pay payment money" },
];

export default function AnswerListDemo(props: Partial<AnswerListProps>) {
  return (
    <div className="px-5 py-14 md:px-10 md:py-20">
      <AnswerList title="Before you pack" aside={<p>Not here? Call the house at any hour. Someone is usually awake.</p>} items={items} className="mx-auto max-w-5xl" {...props} />
    </div>
  );
}
