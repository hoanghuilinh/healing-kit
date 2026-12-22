import { SideScroll, type SideScrollProps } from "@/components/ui/side-scroll";

const photo = (src: string, alt: string, caption: string, width: string) => (
  <figure className={`flex flex-col ${width}`}>
    <img src={src} alt={alt} className="min-h-0 w-full flex-1 rounded-2xl object-cover" />
    <figcaption className="mt-3 text-sm text-muted-foreground">{caption}</figcaption>
  </figure>
);

export default function SideScrollDemo(props: Partial<SideScrollProps>) {
  return (
    <>
      <SideScroll title="One day on the coast road" aside="Shot between five in the morning and midnight, all from the same bus seat." {...props}>
        {photo("/art/ridges.webp", "Layers of hills in morning mist", "5:10, before the driver spoke", "w-[84vw] max-w-3xl")}
        <div className="flex w-72 flex-col justify-end pb-9 md:w-96">
          <p className="text-2xl leading-snug font-medium tracking-tight text-pretty md:text-3xl">The window on the left gets the sea until noon. Then the road turns and everyone wants your seat.</p>
        </div>
        {photo("/art/arches.webp", "An orange archway open to the sea", "9:45, tea stop", "w-[62vw] max-w-sm")}
        {photo("/art/dunes.webp", "Rippled dunes under a pale sky", "13:20, windows shut", "w-[84vw] max-w-4xl")}
        {photo("/art/cup.webp", "A white cup of coffee on an orange saucer", "15:00, still hot", "w-[62vw] max-w-sm")}
        {photo("/art/tide.webp", "Low sun over a calm sea", "17:55, nobody talking", "w-[84vw] max-w-3xl")}
        <div className="flex w-72 flex-col justify-between rounded-2xl bg-primary p-7 text-primary-foreground md:w-96">
          <p className="text-2xl leading-snug font-medium tracking-tight text-pretty md:text-3xl">The 5:00 bus leaves again tomorrow.</p>
          <a href="#seats" className="self-start rounded-full bg-primary-foreground px-5 py-3 text-sm font-medium text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring">
            See the seats
          </a>
        </div>
      </SideScroll>
      <p className="px-5 py-28 text-center text-lg text-muted-foreground md:py-40">And then the page goes on as usual.</p>
    </>
  );
}
