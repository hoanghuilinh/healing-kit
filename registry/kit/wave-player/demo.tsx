import { WavePlayer, type WavePlayerProps } from "@/components/ui/wave-player";

export default function WavePlayerDemo(props: Partial<WavePlayerProps>) {
  return (
    <div className="grid min-h-svh place-items-center p-4 md:p-10">
      <WavePlayer src="/art/rain-on-tin.mp3" title="Rain on Tin" text="Paper Planes, side B" cover="/art/vase.webp" className="max-w-2xl" {...props} />
    </div>
  );
}
