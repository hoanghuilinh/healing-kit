import { WholeWall, type WholeWallProps } from "@/components/ui/whole-wall";

export default function WholeWallDemo(props: Partial<WholeWallProps>) {
  return (
    <div className="flex min-h-svh flex-col p-5 sm:p-8">
      <div className="flex items-center justify-between">
        <a href="#home" className="rounded-md text-xl font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          Casa Duna
        </a>
        <WholeWall
          current="#rooms"
          links={[
            { label: "Rooms", href: "#rooms", art: "/art/arches.webp", note: "Seven, all with a door to the sea" },
            { label: "Kitchen", href: "#kitchen", art: "/art/cup.webp", note: "Breakfast until it is gone" },
            { label: "Garden", href: "#garden", art: "/art/petals.webp", note: "Pick what you like" },
            { label: "Walks", href: "#walks", art: "/art/dunes.webp", note: "Two hours, or all day" },
            { label: "Find us", href: "#find", art: "/art/tide.webp", note: "The last house on the road" },
          ]}
          {...props}
        >
          <p className="flex flex-wrap gap-x-8 gap-y-1">
            <span>12 Dune Road, North Pier</span>
            <a href="#call" className="-my-3 inline-block py-3 underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-white/60">
              Call the kitchen, someone is always there
            </a>
          </p>
        </WholeWall>
      </div>
      <div className="my-auto max-w-2xl py-16">
        <h2 className="text-5xl font-semibold tracking-tight text-balance sm:text-7xl">A small house at the end of the sand</h2>
        <p className="mt-6 text-lg text-muted-foreground">Seven rooms, one long table, and no clock in the hall.</p>
      </div>
    </div>
  );
}
