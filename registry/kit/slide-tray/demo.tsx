import { SlideTray, type SlideTrayProps } from "@/components/ui/slide-tray";

const slides = [
  { src: "/art/tide.webp", alt: "Orange evening over a calm sea", title: "Low water", text: "The beach is twice as wide until seven." },
  { src: "/art/dunes.webp", alt: "Red dunes with long ripples", title: "The far dunes", text: "Forty minutes on foot, ten coming back." },
  { src: "/art/ridges.webp", alt: "Blue ridges fading into mist", title: "Nine ridges", text: "On a clear day you can count them." },
  { src: "/art/meadow.webp", alt: "Full moon over a meadow", title: "Up late", text: "The flowers close at midnight. Really." },
  { src: "/art/petals.webp", alt: "Soft petals", title: "Back garden", text: "Nobody planted these." },
];

export default function SlideTrayDemo(props: Partial<SlideTrayProps>) {
  return (
    <div className="flex min-h-svh flex-col justify-center overflow-clip py-6">
      <h2 className="mb-6 px-6 text-center text-3xl font-semibold tracking-tight">Places nearby</h2>
      <SlideTray slides={slides} label="Places nearby" className="mx-auto max-w-4xl px-3" {...props} />
    </div>
  );
}
