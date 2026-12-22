"use client";

import { SignOff, type SignOffProps } from "@/components/ui/sign-off";

const groups = [
  { label: "Bakery", links: [{ label: "Today's loaves", href: "#loaves" }, { label: "Order for Saturday", href: "#order" }, { label: "Classes", href: "#classes" }] },
  { label: "Find us", links: [{ label: "Harbor street", href: "#harbor" }, { label: "Sunday market", href: "#market" }] },
  { label: "Say hello", links: [{ label: "Write to us", href: "#write" }, { label: "Work here", href: "#work" }] },
];

const join = () => new Promise<void>((done) => setTimeout(done, 600));

export default function SignOffDemo(props: Partial<SignOffProps>) {
  return (
    <div className="flex min-h-svh flex-col justify-end">
      <SignOff name="Kneadful" title="One letter a month, when the ovens are cooling." groups={groups} onJoin={join} joinLabel="Your email" className="border-t bg-card px-5 pt-12 text-card-foreground md:px-10 md:pt-16" {...props}>
        <span>Open from six, sold out by two.</span>
        <a href="#privacy" className="flex min-h-11 items-center underline-offset-4 hover:underline">
          Privacy
        </a>
      </SignOff>
    </div>
  );
}
