import { LensZoom, type LensZoomProps } from "@/components/ui/lens-zoom";

export default function LensZoomDemo(props: Partial<LensZoomProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-5 md:p-10">
      <figure className="grid w-full max-w-4xl gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-end">
        <LensZoom src="/art/petals.webp" alt="Risograph print of overlapping petals" className="aspect-square w-full rounded-2xl" {...props} />
        <figcaption>
          <h2 className="text-3xl font-semibold tracking-tight text-balance">Petals, second state</h2>
          <p className="mt-3 text-muted-foreground">Three inks on cotton paper, 40 by 50 cm. Look closely where the red crosses the yellow: the plates were moved by hand between passes.</p>
          <p className="mt-5 font-medium">$85, edition of 60</p>
        </figcaption>
      </figure>
    </div>
  );
}
