import { ImageAccordion, type ImageAccordionProps } from "@/components/ui/image-accordion";

const places = [
  { src: "/art/tide.webp", alt: "Sun low over a calm sea", title: "The bay", text: "Swim from the pier before eight, while the water is still flat." },
  { src: "/art/dunes.webp", alt: "Orange dunes in late light", title: "Red dunes", text: "Go an hour before sunset and walk in from the north side." },
  { src: "/art/ridges.webp", alt: "Hills in morning fog", title: "Pine hills", text: "Fog until nine. Bring a jacket, even in June." },
  { src: "/art/night.webp", alt: "Lit windows in a purple apartment block", title: "Old quarter", text: "Dinner starts late. Follow the lights on the third floor." },
  { src: "/art/meadow.webp", alt: "Moon over a field of flowers", title: "Moon field", text: "Open on the three nights around the full moon." },
];

export default function ImageAccordionDemo(props: Partial<ImageAccordionProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-4 md:p-8">
      <ImageAccordion items={places} defaultIndex={1} className="max-w-5xl" {...props} />
    </div>
  );
}
