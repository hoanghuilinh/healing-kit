import { NeedleField, type NeedleFieldProps } from "@/components/ui/needle-field";

export default function NeedleFieldDemo(props: Partial<NeedleFieldProps>) {
  return (
    <NeedleField className="grid min-h-svh place-items-center p-6 text-foreground" {...props}>
      <div className="max-w-xl rounded-full bg-[radial-gradient(closest-side,var(--background)_62%,transparent)] px-10 py-24 text-center md:px-20 md:py-32">
        <h2 className="text-5xl font-semibold tracking-tight text-balance md:text-6xl">Find your north</h2>
        <p className="mx-auto mt-4 max-w-xs leading-7 text-foreground/80">Weekend courses in reading maps, for people who always follow the phone.</p>
      </div>
    </NeedleField>
  );
}
