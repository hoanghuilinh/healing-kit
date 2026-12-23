import { FirstSnow, type FirstSnowProps } from "@/components/ui/first-snow";

export default function FirstSnowDemo(props: Partial<FirstSnowProps>) {
  return (
    <FirstSnow className="grid min-h-svh place-items-center px-6 py-20 sm:px-12" {...props}>
      <div className="grid w-full max-w-5xl items-center gap-12 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-16">
        <div>
          <h2 data-snow className="text-6xl leading-[1.05] font-semibold tracking-[-0.045em] sm:text-7xl lg:text-8xl">
            Snowed in until Monday
          </h2>
          <p className="mt-6 max-w-sm text-lg leading-7 text-pretty opacity-85">The road is closed, the stove is on, and there is soup for eleven.</p>
          <button type="button" data-snow className="mt-9 h-13 rounded-full bg-[#c8321f] px-7 font-medium text-white outline-none focus-visible:ring-3 focus-visible:ring-current/50 active:translate-y-px">
            Call the hut
          </button>
        </div>
        <figure className="max-md:hidden">
          <img data-snow src="/art/ridges.webp" alt="Blue mountain ridges, one behind the other" className="aspect-[4/5] w-full rounded-3xl object-cover" />
        </figure>
      </div>
    </FirstSnow>
  );
}
