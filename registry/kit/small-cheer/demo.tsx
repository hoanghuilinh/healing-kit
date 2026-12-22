import { SmallCheer, type SmallCheerProps } from "@/components/ui/small-cheer";

export default function SmallCheerDemo(props: Partial<SmallCheerProps>) {
  return (
    <div className="grid min-h-svh place-items-center p-6">
      <article className="w-full max-w-md">
        <img src="/art/meadow.webp" alt="Moon over a field of flowers" className="aspect-[2/1] w-full rounded-2xl object-cover" />
        <h2 className="mt-5 text-2xl font-semibold tracking-tight">Planting for moths</h2>
        <p className="mt-2 mb-7 leading-7 text-muted-foreground">White flowers, a warm wall and no lamp. By June the garden had a night shift.</p>
        <SmallCheer count={248} {...props} />
      </article>
    </div>
  );
}
