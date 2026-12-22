import { OneQuestion, type Question, type OneQuestionProps } from "@/components/ui/one-question";

const questions: Question[] = [
  { id: "name", ask: "What should we call you?", short: "Name", placeholder: "Mai, or anything else" },
  { id: "bread", ask: "Which loaf is yours?", short: "Loaf", type: "choice", options: ["Dark rye", "Seeded wheat", "Plain white", "Surprise me"] },
  { id: "days", ask: "When do you pick it up?", hint: "Choose as many as you like.", short: "Days", type: "many", options: ["Tuesday", "Thursday", "Saturday"] },
  { id: "email", ask: "Where do we write if the oven breaks?", hint: "It has happened twice.", short: "Email", type: "email", placeholder: "name@example.com" },
  { id: "note", ask: "Anything the baker should know?", short: "Note", type: "long", optional: true, placeholder: "No nuts, please" },
];

export default function OneQuestionDemo(props: Partial<OneQuestionProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <OneQuestion questions={questions} onSend={() => new Promise((done) => setTimeout(done, 900))} thanks="See you at the counter. Your loaf will have your name on it." {...props} />
    </div>
  );
}
