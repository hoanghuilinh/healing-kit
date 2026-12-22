import { MeshDrift, type MeshDriftProps } from "@/components/ui/mesh-drift";

export default function MeshDriftDemo(props: Partial<MeshDriftProps>) {
  return (
    <MeshDrift className="flex min-h-svh flex-col justify-between p-8 text-white md:p-12" {...props}>
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/60 via-black/10 to-black/30" />
      <p className="text-sm font-medium">Tidewater Radio</p>
      <div>
        <h2 className="max-w-[14ch] text-4xl font-medium tracking-tight text-balance md:text-6xl">
          Slow music for late evenings
        </h2>
        <p className="mt-4 max-w-sm text-base">Every night from nine, two hours of tape loops, field recordings and quiet piano.</p>
      </div>
    </MeshDrift>
  );
}
