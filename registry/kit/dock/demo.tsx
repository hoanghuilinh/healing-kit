import { CalendarIcon, CameraIcon, EnvelopeIcon, GearIcon, MapIcon, MusicIcon } from "@healing-icons/react/fill";

import { Dock, type DockProps } from "@/components/ui/dock";

const apps = [
  { label: "Mail", icon: EnvelopeIcon, tile: "from-[#5aa9f0] to-[#1d62c9]", active: true },
  { label: "Calendar", icon: CalendarIcon, tile: "from-[#ff8d6b] to-[#d93a26]" },
  { label: "Maps", icon: MapIcon, tile: "from-[#86cf7b] to-[#2d8a4b]", active: true },
  { label: "Camera", icon: CameraIcon, tile: "from-[#a7adb8] to-[#4d5563]" },
  { label: "Music", icon: MusicIcon, tile: "from-[#ff7d9c] to-[#cf2456]" },
  { label: "Settings", icon: GearIcon, tile: "from-[#f3c567] to-[#c67d12]" },
];

export default function DockDemo(props: Partial<DockProps>) {
  return (
    <div className="flex min-h-svh items-end justify-center bg-[url(/art/ridges.webp)] bg-cover bg-center pt-24 pb-8">
      <Dock
        aria-label="Applications"
        items={apps.map(({ label, icon: Icon, tile, active }) => ({
          label,
          active,
          icon: (
            <span className={`grid size-full place-items-center bg-linear-to-b text-white ${tile}`}>
              <Icon size="58%" />
            </span>
          ),
        }))}
        {...props}
      />
    </div>
  );
}
