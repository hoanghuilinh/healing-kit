import { OpenWide, type OpenWideProps } from "@/components/ui/open-wide";

export default function OpenWideDemo(props: Partial<OpenWideProps>) {
  return (
    <>
      <OpenWide before="A house" after="by the sea" visual={<img src="/art/tide.webp" alt="Low sun over a calm sea" />} {...props}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <p className="max-w-lg text-2xl font-medium tracking-tight text-balance md:text-4xl">Nine rooms, one long table, and the tide for an alarm clock.</p>
          <a href="#rooms" className="rounded-full bg-white px-6 py-3 text-base font-medium text-black outline-none focus-visible:ring-3 focus-visible:ring-white/60">
            Find a room
          </a>
        </div>
      </OpenWide>
      <p className="mx-auto max-w-xl px-5 py-28 text-lg leading-relaxed text-pretty md:py-40">The house was a net store until 1974. We kept the doors wide enough for a boat, which is why the breakfast room is so bright.</p>
    </>
  );
}
