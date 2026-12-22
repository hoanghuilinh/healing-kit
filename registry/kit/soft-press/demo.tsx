import { SoftPress, type SoftPressProps } from "@/components/ui/soft-press";

export default function SoftPressDemo(props: Partial<SoftPressProps>) {
  return (
    <div className="flex min-h-svh flex-col justify-center gap-8 overflow-clip px-[7vw] py-16">
      <SoftPress text={"Knead it until\nit pushes back"} className="text-[clamp(2.6rem,11.5vw,9.5rem)] leading-[1.02]" {...props} />
      <p className="max-w-[42ch] text-lg leading-7 text-muted-foreground">Bread class, Sundays at eight. Bring an apron and somebody who likes toast.</p>
    </div>
  );
}
