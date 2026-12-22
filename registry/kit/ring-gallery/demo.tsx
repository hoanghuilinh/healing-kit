import { RingGallery, type RingGalleryProps } from "@/components/ui/ring-gallery";

const prints = [
  { src: "/art/arches.webp", alt: "Sunlit arches in warm plaster", title: "Arches, noon", text: "Screen print, 50 by 65 cm" },
  { src: "/art/tide.webp", alt: "Sun low over a calm sea", title: "Slack tide", text: "Screen print, 50 by 65 cm" },
  { src: "/art/vase.webp", alt: "A green vase with one branch", title: "One branch", text: "Risograph, 30 by 40 cm" },
  { src: "/art/night.webp", alt: "Lit windows in a purple apartment block", title: "Third floor", text: "Screen print, 50 by 65 cm" },
  { src: "/art/petals.webp", alt: "Overlapping red petals", title: "Petals", text: "Risograph, 30 by 40 cm" },
  { src: "/art/meadow.webp", alt: "Moon over a field of flowers", title: "Moon field", text: "Screen print, 50 by 65 cm" },
  { src: "/art/stones.webp", alt: "Five stones stacked by the water", title: "Balance", text: "Linocut, 20 by 26 cm" },
];

export default function RingGalleryDemo(props: Partial<RingGalleryProps>) {
  return (
    <div className="grid min-h-svh content-center py-6">
      <RingGallery items={prints} label="Prints in the shop" {...props} />
    </div>
  );
}
