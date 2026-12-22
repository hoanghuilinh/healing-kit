import { StoryTime, type StoryTimeProps } from "@/components/ui/story-time";

const stories = [
  {
    name: "The kiln",
    face: "/art/vase.webp",
    when: "2 h",
    frames: [
      { src: "/art/vase.webp", alt: "A dark green vase with one branch in it", text: "First one out this morning, and it did not crack" },
      { src: "/art/cup.webp", alt: "A white mug on an orange plate", text: "Second coffee, third batch" },
      { src: "/art/stones.webp", alt: "Five smooth stones, balanced", text: "Everything on this shelf is a glaze test" },
    ],
  },
  {
    name: "North trail",
    face: "/art/ridges.webp",
    when: "5 h",
    frames: [
      { src: "/art/ridges.webp", alt: "Ridges in the morning mist", text: "Above the clouds before breakfast" },
      { src: "/art/dunes.webp", alt: "Sand dunes with sharp ripples", text: "Day four. Still sand." },
      { src: "/art/meadow.webp", alt: "The moon over a field of flowers", text: "Camp, ten minutes to midnight" },
    ],
  },
  {
    name: "Old town",
    face: "/art/arches.webp",
    when: "8 h",
    frames: [
      { src: "/art/arches.webp", alt: "An orange arch with the sea behind it", text: "Found the door with the view" },
      { src: "/art/tide.webp", alt: "The sun low over the sea", text: "Last boat back, nobody in a hurry" },
      { src: "/art/night.webp", alt: "Lit windows in the evening", text: "Everyone is home" },
    ],
  },
  {
    name: "Paper shop",
    face: "/art/petals.webp",
    when: "1 d",
    frames: [
      { src: "/art/petals.webp", alt: "A flower cut from red paper", text: "Forty petals, one pair of scissors" },
      { src: "/art/blocks.webp", alt: "A cone, a ball and a blue cube", text: "New shapes for the window" },
    ],
  },
];

export default function StoryTimeDemo(props: Partial<StoryTimeProps>) {
  return (
    <div className="grid min-h-svh items-center py-6">
      <StoryTime stories={stories} {...props} />
    </div>
  );
}
