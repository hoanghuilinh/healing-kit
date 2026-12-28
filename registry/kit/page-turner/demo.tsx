"use client";

import { PageTurner, type PageTurnerProps } from "@/components/ui/page-turner";

const Picture = ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} draggable={false} className="size-full object-cover" />;

const Hour = ({ time, title, children, paper = "#f7f1e5" }: { time: string; title: string; children: string; paper?: string }) => (
  <div className="flex h-full flex-col justify-between p-[11cqw] text-[#22201b]" style={{ backgroundColor: paper }}>
    <p className="text-[24cqw] leading-none font-semibold tracking-tighter">{time}</p>
    <div>
      <h2 className="text-[7.4cqw] leading-tight font-semibold tracking-tight">{title}</h2>
      <p className="mt-[3cqw] text-[5cqw] leading-normal text-pretty">{children}</p>
    </div>
  </div>
);

const PAGES = [
  <div key="cover" className="relative h-full text-[#fff6ea]">
    <Picture src="/art/arches.webp" alt="" />
    <h2 className="absolute inset-x-[11cqw] top-[9cqw] text-[19cqw] leading-[0.92] font-semibold tracking-tighter text-[#3b1206]">One Slow Day</h2>
  </div>,
  <div key="inside" className="h-full bg-[#1f4b52]" />,
  <div key="title" className="flex h-full flex-col justify-between bg-[#f7f1e5] p-[11cqw] text-[#22201b]">
    <p className="text-[9cqw] leading-tight font-semibold tracking-tight">One Slow Day, by the hour</p>
    <p className="text-[5cqw] leading-normal">For anyone who has been told to hurry up.</p>
  </div>,
  <Hour key="6" time="6:10" title="The hills are still putting themselves together">
    One row at a time, the near ones last. Nobody has asked you for anything yet. Keep it that way for an hour.
  </Hour>,
  <Picture key="ridges" src="/art/ridges.webp" alt="Rows of hills in the morning fog" />,
  <Picture key="cup" src="/art/cup.webp" alt="A cup of coffee on an orange saucer" />,
  <Hour key="8" time="8:30" title="Coffee, sitting down" paper="#f3d9c4">
    Not on the way to somewhere. The biscuit on the side is not a reward. It is just a biscuit, and it is very good.
  </Hour>,
  <Hour key="16" time="4:45" title="The sea does this every day" paper="#dbe7e4">
    It goes out, it thinks about it, it comes back. You could have been here yesterday. You are here now.
  </Hour>,
  <Picture key="tide" src="/art/tide.webp" alt="Evening sun over a calm sea" />,
  <Picture key="night" src="/art/night.webp" alt="A city at night with its windows lit" />,
  <Hour key="22" time="10:20" title="Every window is somebody else's day" paper="#e4d9e6">
    Count the lit ones. When you lose count, start again. When you do not want to start again, go to bed.
  </Hour>,
  <div key="back" className="grid h-full place-items-center bg-[#f4704c] text-[7.4cqw] font-semibold tracking-tight text-[#3b1206]">Same time tomorrow</div>,
];

export default function PageTurnerDemo(props: Partial<PageTurnerProps>) {
  return (
    <div className="grid min-h-svh content-center bg-secondary/60 px-5 py-4 sm:px-8">
      <PageTurner aria-label="One Slow Day" className="mx-auto max-w-[max(17rem,72svh-4.5rem)] sm:[@media(min-height:31.5rem)]:max-w-[min(56rem,128svh-4.25rem)]" pages={PAGES} defaultPage={3} {...props} />
    </div>
  );
}
