import { StackDeck, type StackDeckProps } from "@/components/ui/stack-deck";

const shots = [
  { src: "/art/petals.webp", name: "Garden wall", when: "Monday, 7:10" },
  { src: "/art/cup.webp", name: "Second coffee", when: "Tuesday, 10:32" },
  { src: "/art/dunes.webp", name: "Mũi Né", when: "Thursday, 17:45" },
  { src: "/art/arches.webp", name: "The old post office", when: "Friday, 15:20" },
  { src: "/art/meadow.webp", name: "Walk home", when: "Saturday, 22:05" },
];

export default function StackDeckDemo(props: Partial<StackDeckProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-4">
      <StackDeck
        names={shots.map((shot) => shot.name)}
        cardClassName="rounded-3xl"
        cards={shots.map((shot) => (
          <figure key={shot.name} className="flex flex-col bg-white p-3 text-neutral-900">
            <img src={shot.src} alt="" className="min-h-0 flex-1 rounded-2xl object-cover" />
            <figcaption className="flex items-baseline justify-between px-1 pt-3 pb-1">
              <span className="font-medium">{shot.name}</span>
              <span className="text-sm text-neutral-600">{shot.when}</span>
            </figcaption>
          </figure>
        ))}
        {...props}
      />
    </div>
  );
}
