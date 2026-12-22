import { FrameByFrame, type FilmNote, type FrameByFrameProps } from "@/components/ui/frame-by-frame";

const notes: FilmNote[] = [
  { from: 0.17, to: 0.33, title: "The shade", text: "One sheet of steel, spun until it is a cone. The inside stays white, so the light goes down to the table and not up to the ceiling." },
  { from: 0.37, to: 0.48, place: "right", title: "The bulb", text: "Nothing is glued in. When it goes dark one day, turn it out and put in the next one." },
  { from: 0.52, to: 0.65, place: "low left", title: "The battery", text: "It is also the weight that keeps the lamp standing. One part, two jobs." },
  { from: 0.88, to: 1, light: true, title: "And back together", text: "One small key fits every screw. It hangs under the base, where you will find it in ten years." },
];

export default function FrameByFrameDemo(props: Partial<FrameByFrameProps>) {
  return (
    <>
      <FrameByFrame
        src={[
          { src: "/art/lamp.webm", type: "video/webm" },
          { src: "/art/lamp.mp4", type: "video/mp4" },
        ]}
        poster="/art/lamp.webp"
        alt="A red table lamp comes apart in the air: knob, shade, bulb, stem, base and battery. Then it goes back together, evening falls, and it lights up."
        title="A lamp in six parts"
        text="It comes apart in your hands, and goes back together."
        notes={notes}
        {...props}
      />
      <div className="grid justify-items-center gap-6 px-5 py-24 text-center">
        <h2 className="text-4xl font-semibold tracking-tight">Red, green or chalk</h2>
        <a href="#order" className="rounded-full bg-primary px-6 py-3.5 font-medium text-primary-foreground outline-offset-2 outline-ring hover:bg-primary/90 focus-visible:outline-3">
          Order one, 140 €
        </a>
      </div>
    </>
  );
}
