import { PricingFit, type PricingFitProps } from "@/components/ui/pricing-fit";

const plans = [
  { name: "Solo", text: "For one desk and one idea.", base: 0, max: 1, points: ["Three open projects", "Shared links that expire", "Files up to 200 MB"], action: "Start for free" },
  { name: "Studio", text: "For teams who make things together.", base: 24, included: 3, each: 7, max: 20, points: ["Projects without a limit", "Clients comment without an account", "Versions kept for a year"], action: "Try it for 14 days" },
  { name: "House", text: "For several teams under one roof.", base: 160, included: 20, each: 5, points: ["Everything in Studio", "One bill for every team", "Sign in with your own accounts", "A person who answers in an hour"], action: "Talk to Hà" },
];

export default function PricingFitDemo(props: Partial<PricingFitProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center px-5 py-14 md:px-10">
      <PricingFit title="Pay for the size you are" text="Move the slider. We point at the cheapest plan that holds all of you." plans={plans} className="max-w-5xl" {...props} />
    </div>
  );
}
