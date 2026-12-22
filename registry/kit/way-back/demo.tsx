import { House2Icon } from "@healing-icons/react";

import { WayBack, type WayBackProps } from "@/components/ui/way-back";

const pages = (base: string, labels: string[]) => labels.map((label) => ({ label, href: `#${base}/${label.toLowerCase().replaceAll(" ", "-")}` }));

const trail = [
  { label: "Archive", href: "#archive", icon: <House2Icon size={18} className="shrink-0" />, inside: pages("archive", ["Letters", "Maps", "Sound", "Film"]) },
  { label: "Maps", href: "#archive/maps", inside: pages("maps", ["Coasts", "Rivers", "Mountains", "Cities that moved"]) },
  { label: "Rivers", href: "#maps/rivers", inside: pages("rivers", ["Upper Danube", "The Loire", "Red River", "Lower Mekong"]) },
  { label: "Red River", href: "#rivers/red-river", inside: pages("red", ["Sheets 1 to 12", "Field notes", "Later copies"]) },
  { label: "Field notes", href: "#red/field-notes" },
];

export default function WayBackDemo(props: Partial<WayBackProps>) {
  return (
    <div className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center gap-6 p-6">
      <WayBack trail={trail} {...props} />
      <div className="px-2">
        <h2 className="text-3xl font-semibold tracking-tight">Field notes</h2>
        <p className="mt-2 max-w-[52ch] text-pretty text-muted-foreground">Forty pages in pencil, written on the ferry between two banks. The water stains are part of the record.</p>
      </div>
      <div className="grid grid-cols-3 gap-3 px-2">
        {["ridges", "tide", "stones"].map((name) => (
          <img key={name} src={`/art/${name}.webp`} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
        ))}
      </div>
    </div>
  );
}
