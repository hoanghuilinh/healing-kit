import { ByTheYard, type ByTheYardProps } from "@/components/ui/by-the-yard";

export default function ByTheYardDemo(props: Partial<ByTheYardProps>) {
  return (
    <div className="@container grid min-h-svh grid-cols-[minmax(0,1fr)] content-center py-10">
      <ByTheYard words={["Tulips on Tuesday", "Peonies by May", "Dahlias until the frost"]} className="py-[6cqw]" {...props}>
        <h2 className="text-center text-[29cqw] leading-none font-semibold tracking-[-0.045em] sm:text-[26cqw]">Bloom</h2>
      </ByTheYard>
      <p className="mx-auto mt-4 max-w-sm px-6 text-center text-lg text-balance text-muted-foreground sm:mt-0 sm:text-xl">Cut flowers from the field behind the shop, Thursday to Sunday.</p>
      <ByTheYard words={["Thursday 9 to 6", "Friday 9 to 6", "Saturday 8 to 4", "Sunday 9 to 1"]} colors={["#f1c6d0", "#2f6b4f", "#17352a"]} size={56} speed={-30} className="mt-8 h-56" />
    </div>
  );
}
