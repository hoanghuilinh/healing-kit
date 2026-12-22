import { ShelfCard, type ShelfCardProps } from "@/components/ui/shelf-card";

export default function ShelfCardDemo(props: Partial<ShelfCardProps>) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-6">
      <h2 className="mb-5 w-full max-w-xs text-2xl font-semibold tracking-tight sm:max-w-4xl">On the shelf this week</h2>
      <div className="grid w-full max-w-xs gap-6 sm:max-w-4xl sm:grid-cols-3">
        <ShelfCard
          name="Monday mug"
          price="$24"
          note="Holds one and a half coffees"
          href="#mug"
          views={[
            { src: "/art/cup.webp", alt: "the mug on its plate", position: "45% 50%" },
            { src: "/art/cup.webp", alt: "the rim, from above", position: "48% 22%", zoom: 2 },
            { src: "/art/cup.webp", alt: "the handle", position: "8% 40%", zoom: 2.2 },
          ]}
          {...props}
        />
        <ShelfCard
          name="Wide shoulder vase"
          price="$68"
          note="Thrown by hand, glazed twice"
          href="#vase"
          defaultCount={1}
          className="max-sm:hidden"
          views={[
            { src: "/art/vase.webp", alt: "the vase with one branch" },
            { src: "/art/vase.webp", alt: "the glaze up close", position: "62% 58%", zoom: 2.4 },
            { src: "/art/vase.webp", alt: "the neck and the leaves", position: "52% 22%", zoom: 1.9 },
          ]}
        />
        <ShelfCard
          name="Four calm stones"
          price="$31"
          note="Stack them again when they fall"
          href="#stones"
          className="max-sm:hidden"
          views={[
            { src: "/art/stones.webp", alt: "all four, stacked" },
            { src: "/art/stones.webp", alt: "the two on top", position: "50% 26%", zoom: 2.2 },
            { src: "/art/stones.webp", alt: "the big one below", position: "40% 76%", zoom: 1.9 },
          ]}
        />
      </div>
    </div>
  );
}
