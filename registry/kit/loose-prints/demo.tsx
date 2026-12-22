import { LoosePrints, type LoosePrintsProps } from "@/components/ui/loose-prints";

const images = ["vase", "dunes", "night", "cup", "petals", "ridges", "arches", "tide"].map((name) => `/art/${name}.webp`);

export default function LoosePrintsDemo(props: Partial<LoosePrintsProps>) {
  return (
    <LoosePrints images={images} className="grid min-h-svh place-items-center p-6" {...props}>
      <div className="max-w-md text-center">
        <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">Eight summers, one drawer</h2>
        <p className="mx-auto mt-4 max-w-xs text-lg text-pretty text-muted-foreground">Prints from a camera that never learned the date.</p>
      </div>
    </LoosePrints>
  );
}
