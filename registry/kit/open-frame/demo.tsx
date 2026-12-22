import { OpenFrame, type OpenFrameProps } from "@/components/ui/open-frame";

const photos = [
  { src: "/art/tide.webp", width: 1200, height: 800, alt: "Calm sea with a low sun", title: "Low tide, seven in the evening", caption: "Linus said the sand would hold. It mostly did." },
  { src: "/art/arches.webp", width: 900, height: 1200, alt: "An orange archway open to the sea", title: "The wrong door", caption: "We were looking for the bakery." },
  { src: "/art/petals.webp", width: 1000, height: 1000, alt: "A red paper flower from above", title: "For Hạnh", caption: "Forty petals, cut on the train." },
  { src: "/art/dunes.webp", width: 1200, height: 800, alt: "Orange dunes with long ripples", title: "Second dune from the road" },
  { src: "/art/night.webp", width: 900, height: 1200, alt: "City windows lit at dusk", title: "Too late for the bus", caption: "The walk back took two hours. Nobody minded." },
  { src: "/art/cup.webp", width: 1000, height: 1000, alt: "A thick white cup of coffee", title: "Café at the turn" },
  { src: "/art/stones.webp", width: 900, height: 1200, alt: "Five smooth stones stacked by size", title: "Five, on the third try", caption: "Tomas holds the record with seven." },
  { src: "/art/ridges.webp", width: 1200, height: 800, alt: "Pale ridges in morning fog", title: "Before the village woke" },
  { src: "/art/vase.webp", width: 900, height: 1200, alt: "A green vase with one branch", title: "What we brought home" },
];

export default function OpenFrameDemo(props: Partial<OpenFrameProps>) {
  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <h2 className="mb-5 text-2xl font-semibold tracking-tight">A week by the sea</h2>
      <OpenFrame photos={photos} {...props} />
    </div>
  );
}
