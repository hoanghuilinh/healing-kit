import { AllAround, type AllAroundProps } from "@/components/ui/all-around";

export default function AllAroundDemo(props: Partial<AllAroundProps>) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-5 md:p-10">
      <div className="w-full max-w-2xl">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight text-balance">The little radio, from every side</h2>
        <AllAround
          src={[
            { src: "/art/radio.webm", type: 'video/webm; codecs="vp9"' },
            { src: "/art/radio.mp4", type: "video/mp4" },
          ]}
          poster="/art/radio.webp"
          name="the radio"
          stops={[
            { at: 0, label: "Front", text: "One dial to find something, one for how loud. That is the whole manual.", pin: [65.5, 46.5] },
            { at: 60, label: "Strap", text: "Harness leather, sewn by hand. It gets darker the more you carry it.", pin: [34.4, 33] },
            { at: 180, label: "Back", text: "Two AA batteries, behind a door that any coin opens.", pin: [50, 57] },
            { at: 290, label: "Plugs", text: "Headphones on top, and a USB-C socket below, for the days you stay in.", pin: [59.5, 64] },
          ]}
          {...props}
        />
      </div>
    </div>
  );
}
