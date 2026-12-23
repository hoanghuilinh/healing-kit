import { ShowOfHands, type ShowOfHandsProps } from "@/components/ui/show-of-hands";

export default function ShowOfHandsDemo(props: Partial<ShowOfHandsProps>) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-5 md:p-10">
      <ShowOfHands
        className="max-w-xl"
        question="When do you do your best work?"
        options={[
          { label: "Before anyone is up", votes: 104 },
          { label: "In the middle of the day", votes: 37 },
          { label: "When everyone has gone home", votes: 81 },
          { label: "The night before it is due", votes: 126 },
        ]}
        {...props}
      />
    </div>
  );
}
