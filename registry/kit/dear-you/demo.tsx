"use client";

import { DearYou, type DearYouProps } from "@/components/ui/dear-you";

export default function DearYouDemo(props: Partial<DearYouProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center px-6 py-12">
      <DearYou
        title="Write to the workshop"
        letter={[
          "Hello, I am ",
          { name: "name", label: "Your name", hint: "your name", autoComplete: "name" },
          " and I would like ",
          { name: "wish", label: "What you would like", hint: "a chair, maybe", type: "choice", options: ["a chair", "a table for eight", "something repaired", "to learn how"] },
          ". There is no hurry, but ",
          { name: "when", label: "When", hint: "spring", type: "choice", options: ["spring", "summer", "before the wedding"], optional: true },
          " would be nice. Write back to ",
          { name: "email", label: "Your email", hint: "you@example.com", type: "email", autoComplete: "email" },
          ".",
        ]}
        onSend={() => new Promise((done) => setTimeout(done, 700))}
        aside="Read by Hạnh, who makes the chairs."
        className="max-w-3xl"
        {...props}
      />
    </div>
  );
}
