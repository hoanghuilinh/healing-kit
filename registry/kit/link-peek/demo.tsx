import { LinkPeek, type LinkPeekProps } from "@/components/ui/link-peek";

export default function LinkPeekDemo(props: Partial<LinkPeekProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6 pt-64">
      <p className="max-w-[34ch] text-2xl leading-[1.5] tracking-tight text-pretty md:text-3xl md:leading-[1.5]">
        We left before the village woke, along{" "}
        <LinkPeek href="#ridge" title="The three ridges" text="Fourteen kilometres, mostly up. Start early and you have the fog to yourself." image="/art/ridges.webp" note="Walk no. 12, 6 hours" {...props}>
          the path over the ridges
        </LinkPeek>
        , and came down to{" "}
        <LinkPeek href="#cafe" title="Café at the turn" text="Two tables, one cake a day. It is usually gone by eleven." image="/art/cup.webp" note="Open until the cake runs out">
          the only café
        </LinkPeek>{" "}
        just as the cake came out.
      </p>
    </div>
  );
}
