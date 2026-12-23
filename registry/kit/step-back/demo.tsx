import { ArrowDownIcon } from "@healing-icons/react";

import { StepBack, type StepBackPicture, type StepBackProps } from "@/components/ui/step-back";

const OAK = "#b98b5b";
const PICTURES: StepBackPicture[] = [
  { src: "/art/tide.webp", alt: "Low sun over a calm sea", title: "Low sun, 6:41", note: "Print, 90 × 60 cm", ratio: 1.5 },
  { src: "/art/vase.webp", alt: "A green vase with olive branches", title: "What the neighbor cut back", note: "Print, 45 × 60 cm", ratio: 0.75, frame: OAK },
  { src: "/art/stones.webp", alt: "Four stones, one on top of the other", title: "Eleventh try", note: "Print, 45 × 60 cm", ratio: 0.75 },
  { src: "/art/petals.webp", alt: "A red paper flower", title: "Paper, scissors", note: "Print, 40 × 40 cm", size: 0.8, frame: OAK },
  { src: "/art/dunes.webp", alt: "Sand dunes in the evening", title: "Nobody for an hour", note: "Print, 60 × 40 cm", ratio: 1.5, size: 0.9, frame: OAK },
  { src: "/art/arches.webp", alt: "A row of arches in warm light", title: "Shade, finally", note: "Print, 45 × 60 cm", ratio: 0.75, frame: "#efeae2" },
  { src: "/art/cup.webp", alt: "A cup on a table", title: "Second cup", note: "Print, 40 × 40 cm", size: 0.72 },
  { src: "/art/ridges.webp", alt: "Hills behind hills in the mist", title: "Six hills, maybe seven", note: "Print, 60 × 40 cm", ratio: 1.5, size: 0.9 },
  { src: "/art/night.webp", alt: "Windows lit up in a town at night", title: "Everyone is home", note: "Print, 45 × 60 cm", ratio: 0.75, size: 0.9 },
];

export default function StepBackDemo(props: Partial<StepBackProps>) {
  return (
    <>
      <StepBack
        pictures={PICTURES}
        className="bg-[#e4dfd5] dark:bg-[#1d1e20]"
        opening={
          <div className="flex size-full flex-col items-center justify-center gap-6 px-6 text-center">
            <h2 className="text-[clamp(2.5rem,8vw,6.5rem)] leading-[0.98] font-semibold tracking-tighter text-balance">You are standing too close</h2>
            <p className="flex items-center gap-2 text-lg font-medium">
              <ArrowDownIcon className="size-5" /> Take a few steps back
            </p>
          </div>
        }
        {...props}
      >
        <h2 className="text-3xl font-semibold tracking-tight text-balance lg:text-4xl">Nine quiet things</h2>
        <p className="mt-3 text-pretty max-lg:text-sm">Pictures made before breakfast. Upstairs, until March 2. Press one to walk up to it.</p>
        <a href="#visit" className="mt-4 inline-block rounded-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">
          Plan a visit
        </a>
      </StepBack>
      <p id="visit" className="mx-auto max-w-xl px-5 py-28 text-lg leading-relaxed text-pretty md:py-40">Open Thursday to Sunday, from ten until the light goes. The stairs creak. That is how we know you are here.</p>
    </>
  );
}
