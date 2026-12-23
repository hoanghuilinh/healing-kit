import { FreshLinen, type FreshLinenProps } from "@/components/ui/fresh-linen";

const prints = [
  { src: "/art/arches.webp", width: 900, height: 1200, alt: "Sunlit arches in warm plaster", title: "Arches", note: "Washed linen, 50 by 67 cm" },
  { src: "/art/petals.webp", width: 1000, height: 1000, alt: "Overlapping red petals", title: "Petals", note: "Washed linen, 58 by 58 cm" },
  { src: "/art/vase.webp", width: 900, height: 1200, alt: "A green vase with one branch", title: "One branch", note: "Washed linen, 50 by 67 cm" },
  { src: "/art/tide.webp", width: 1200, height: 800, alt: "A low sun over a calm sea", title: "Slack tide", note: "Washed linen, 71 by 47 cm" },
  { src: "/art/stones.webp", width: 900, height: 1200, alt: "Five stones stacked by the water", title: "Third try", note: "Washed linen, 50 by 67 cm" },
  { src: "/art/cup.webp", width: 1000, height: 1000, alt: "A thick white cup of coffee", title: "Before eight", note: "Washed linen, 58 by 58 cm" },
  { src: "/art/night.webp", width: 900, height: 1200, alt: "Lit windows in a purple apartment block", title: "Still awake", note: "Washed linen, 50 by 67 cm" },
];

export default function FreshLinenDemo(props: Partial<FreshLinenProps>) {
  return (
    <div className="flex min-h-svh items-center py-6">
      <FreshLinen prints={prints} label="Tea towels" {...props} />
    </div>
  );
}
