import { LifeSize, type LifeSizeProps } from "@/components/ui/life-size";

export default function LifeSizeDemo(props: Partial<LifeSizeProps>) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-5 md:p-10">
      <div className="w-full max-w-3xl">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight text-balance">Will it fit on your shelf?</h2>
        <LifeSize src="/art/radio-sage-cut.webp" alt="A small green radio with a leather strap, seen from the front" width={144.6} height={105.2} {...props} />
      </div>
    </div>
  );
}
