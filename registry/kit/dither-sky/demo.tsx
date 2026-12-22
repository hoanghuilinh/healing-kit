import { DitherSky, type DitherSkyProps } from "@/components/ui/dither-sky";

export default function DitherSkyDemo(props: Partial<DitherSkyProps>) {
  return (
    <DitherSky className="min-h-svh p-7 text-white md:p-12" {...props}>
      {/* Flat labels keep the words readable over any cloud. */}
      <h2 className="text-5xl leading-[1.22] font-semibold tracking-tighter md:text-7xl md:leading-[1.2]">
        <span className="box-decoration-clone bg-[#1b1b3a] px-3">
          Paper Planes, <br />
          side B
        </span>
      </h2>
      <p className="mt-3 max-w-xs text-lg leading-[1.8]">
        <span className="box-decoration-clone bg-[#1b1b3a] px-3 py-1">Eleven songs recorded on a rooftop between two storms.</span>
      </p>
    </DitherSky>
  );
}
