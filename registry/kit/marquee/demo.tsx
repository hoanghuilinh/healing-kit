import { Marquee, type MarqueeProps } from "@/components/ui/marquee";

const notes = [
  ["Minh Anh Trần", "Florist, Huế", "I stopped keeping a paper diary. The orders sort themselves by delivery time."],
  ["Jonas Weber", "Bakery owner, Leipzig", "Set it up between two batches of rye. That was in March."],
  ["Adaeze Obi", "Studio manager, Lagos", "Clients pick a slot, pay, and get the map. I only see the finished booking."],
  ["Lucía Ferrer", "Ceramics teacher, Valencia", "My waiting list fills cancelled seats before I notice them."],
  ["Đức Phạm", "Barber, Đà Nẵng", "Saturday used to be forty phone calls. Now it is just haircuts."],
];

export default function MarqueeDemo(props: Partial<MarqueeProps>) {
  const vertical = props.direction === "up" || props.direction === "down";
  return (
    <div className="flex min-h-svh items-center justify-center">
      <Marquee className={vertical ? "h-96 py-4" : "w-full py-6"} {...props}>
        {notes.map(([name, role, text]) => (
          <figure key={name} className="flex w-80 flex-col justify-between gap-6 rounded-2xl border bg-card p-5 text-card-foreground">
            <blockquote className="text-base leading-relaxed">{text}</blockquote>
            <figcaption className="text-sm">
              <span className="font-medium">{name}</span>
              <span className="block text-muted-foreground">{role}</span>
            </figcaption>
          </figure>
        ))}
      </Marquee>
    </div>
  );
}
