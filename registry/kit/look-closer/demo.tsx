import { LookCloser, type LookCloserProps } from "@/components/ui/look-closer";

const spots = [
  { name: "Armchair", x: 56.5, y: 58, zoom: 1.7, aside: "€640", text: "Wide-rib corduroy over beech. Deep enough to sit sideways with your legs over the arm." },
  { name: "Floor lamp", x: 79, y: 23, aside: "€180", text: "Brushed brass and a linen shade. It lights the page and leaves the rest of the room alone." },
  { name: "Side table", x: 28, y: 70, aside: "€120", text: "Solid walnut, 42 cm across: one cup, one book, no room for a phone." },
  { name: "Low Sun", x: 34.5, y: 20, aside: "€45", text: "Screen print in four colors on cotton paper, 50 by 70 cm. The frame comes with it." },
  { name: "Rubber plant", x: 10, y: 55, aside: "€38", text: "Happy a step away from the window. Water it when you finish a book." },
  { name: "The cat", x: 82, y: 90, aside: "Not for sale", text: "Came with the shop. Has never moved for a customer." },
];

export default function LookCloserDemo(props: Partial<LookCloserProps>) {
  return (
    <div className="mx-auto grid min-h-svh max-w-6xl content-center p-4 sm:p-8">
      <LookCloser src="/art/corner.webp" alt="A reading corner in the afternoon sun: an orange armchair, a brass floor lamp, a small walnut table with a cup and a book, a plant, a framed print and a cat asleep on the rug." width={2000} height={1500} spots={spots} heading="The reading corner" {...props} />
    </div>
  );
}
