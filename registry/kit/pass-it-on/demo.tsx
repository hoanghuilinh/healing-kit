import { ChatBubbleIcon } from "@healing-icons/react";

import { PassItOn, type PassItOnProps } from "@/components/ui/pass-it-on";

const places = [{ name: "Message", icon: <ChatBubbleIcon size={21} />, href: (link: string) => `sms:?&body=${encodeURIComponent(link)}` }];

export default function PassItOnDemo(props: Partial<PassItOnProps>) {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-10 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-muted-foreground">Sunday, 6:50 in the morning</p>
          <h2 className="mt-1 text-5xl leading-none font-semibold tracking-tight sm:text-6xl">Walk out to the island</h2>
        </div>
        <PassItOn title="Walk out to the island, Sunday at 6:50" href="https://tidewalk.example/sunday" image="/art/tide.webp" text="Are you up for this one?" places={places} {...props} />
      </div>
      <img src="/art/tide.webp" alt="The sun low over calm water" className="mt-8 aspect-4/3 w-full rounded-3xl object-cover sm:aspect-2/1" />
      <p className="mt-6 max-w-xl text-lg text-pretty">Twice a month the sea pulls back far enough to walk across. It takes fifty minutes, and you have three hours before the water returns.</p>
    </div>
  );
}
