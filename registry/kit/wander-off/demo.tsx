import { WanderOff, type WanderOffProps } from "@/components/ui/wander-off";

const pictures = [
  { src: "/art/tide.webp", width: 1200, height: 800, alt: "A low sun over a calm sea", title: "Slack tide", note: "Screen print, 2024" },
  { src: "/art/vase.webp", width: 900, height: 1200, alt: "A green vase with one branch", title: "One branch", note: "Risograph, 2022" },
  { src: "/art/petals.webp", width: 1000, height: 1000, alt: "Overlapping red petals", title: "Forty petals", note: "Paper, 2025" },
  { src: "/art/night.webp", width: 900, height: 1200, alt: "Lit windows in a purple apartment block", title: "Third floor", note: "Screen print, 2023" },
  { src: "/art/dunes.webp", width: 1200, height: 800, alt: "Orange dunes with long ripples", title: "Second dune", note: "Lithograph, 2021" },
  { src: "/art/arches.webp", width: 900, height: 1200, alt: "Sunlit arches in warm plaster", title: "The wrong door", note: "Screen print, 2024" },
  { src: "/art/cup.webp", width: 1000, height: 1000, alt: "A thick white cup of coffee", title: "Before eight", note: "Risograph, 2023" },
  { src: "/art/meadow.webp", width: 1200, height: 800, alt: "The moon over a field of flowers", title: "Moon field", note: "Screen print, 2025" },
  { src: "/art/stones.webp", width: 900, height: 1200, alt: "Five stones stacked by the water", title: "On the third try", note: "Linocut, 2022" },
  { src: "/art/blocks.webp", width: 1000, height: 1000, alt: "Wooden blocks in blue, red and green", title: "Rainy Sunday", note: "Lithograph, 2021" },
  { src: "/art/ridges.webp", width: 1200, height: 800, alt: "Pale ridges in morning fog", title: "Nobody up yet", note: "Monotype, 2025" },
];

export default function WanderOffDemo(props: Partial<WanderOffProps>) {
  return (
    <WanderOff pictures={pictures} label="Prints" {...props}>
      <div className="p-2 text-center">
        <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">Get lost in here</h2>
        <p className="mt-3 text-muted-foreground sm:text-lg">Drag anywhere. There is no edge.</p>
      </div>
    </WanderOff>
  );
}
