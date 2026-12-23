"use client";

import * as React from "react";

import { MotherTongue, type Tongue, type MotherTongueProps } from "@/components/ui/mother-tongue";

const languages: Tongue[] = [
  { code: "en" },
  { code: "vi" },
  { code: "ja" },
  { code: "ko" },
  { code: "zh" },
  { code: "fr" },
  { code: "es" },
  { code: "de" },
  { code: "uk" },
  { code: "ar" },
  { code: "hi", done: 0.8 },
  { code: "tr", done: 0.6 },
];

const words: Record<string, [string, string, string]> = {
  en: ["Open until six", "Last entry is at five. Children come in free.", "Buy a ticket"],
  vi: ["Mở cửa đến 6 giờ tối", "Vào cửa muộn nhất lúc 5 giờ. Trẻ em được miễn phí.", "Mua vé"],
  ja: ["午後6時まで開館", "最終入館は午後5時です。お子さまは無料です。", "チケットを買う"],
  ko: ["오후 6시까지 관람", "마지막 입장은 오후 5시입니다. 어린이는 무료입니다.", "티켓 구매"],
  zh: ["开放至下午六点", "最后入场时间为下午五点。儿童免费。", "购票"],
  fr: ["Ouvert jusqu’à 18 h", "Dernière entrée à 17 h. Gratuit pour les enfants.", "Acheter un billet"],
  es: ["Abierto hasta las seis", "Última entrada a las cinco. Los niños entran gratis.", "Comprar entrada"],
  de: ["Geöffnet bis 18 Uhr", "Letzter Einlass um 17 Uhr. Kinder haben freien Eintritt.", "Ticket kaufen"],
  uk: ["Відчинено до 18:00", "Останній вхід о 17:00. Для дітей вхід вільний.", "Купити квиток"],
  ar: ["مفتوح حتى السادسة", "آخر دخول في الخامسة. الدخول مجاني للأطفال.", "شراء تذكرة"],
  hi: ["शाम छह बजे तक खुला", "आख़िरी प्रवेश पाँच बजे। बच्चों का प्रवेश निःशुल्क।", "टिकट खरीदें"],
  tr: ["18.00’e kadar açık", "Son giriş 17.00’de. Çocuklar ücretsiz.", "Bilet al"],
};

const from = (code: string) => (code === "ar" ? "rtl" : "ltr");

export default function MotherTongueDemo(props: Partial<MotherTongueProps>) {
  const [chosen, setChosen] = React.useState("en");
  const [shown, setShown] = React.useState("en");
  const [title, note, action] = words[shown];
  return (
    <main className="flex min-h-svh flex-col bg-[#f3ede2] p-5 text-[#22201c] sm:p-8 dark:bg-[#1b1917] dark:text-[#f3ede2]">
      {/* The menu stays where it is until somebody has chosen. */}
      <header dir={from(chosen)} className="flex items-center justify-between gap-4">
        <p lang="en" dir="ltr" className="leading-[1.1] font-semibold">
          Harbor
          <br />
          Museum
        </p>
        <MotherTongue languages={languages} value={chosen} onValueChange={setChosen} onTry={setShown} className="-me-3" {...props} />
      </header>
      <article lang={shown} dir={from(shown)} className="grid flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(13rem,1fr)_auto] gap-6 pt-5 sm:grid-cols-[minmax(0,1fr)_42%] sm:grid-rows-1 sm:gap-8 sm:pt-6">
        <div className="relative overflow-clip rounded-3xl sm:order-last">
          <img src="/art/arches.webp" alt="" className="absolute size-full object-cover object-[50%_25%]" />
        </div>
        <div key={shown} className="self-end transition-opacity duration-200 motion-reduce:transition-none starting:opacity-0">
          <h2 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl">{title}</h2>
          <p className="mt-4 min-h-14 max-w-md text-lg text-pretty">{note}</p>
          <button type="button" className="mt-4 h-11 rounded-full bg-[#22201c] px-5 font-medium text-[#f3ede2] outline-none hover:bg-[#3b3731] focus-visible:ring-3 focus-visible:ring-[#22201c]/40 dark:bg-[#f3ede2] dark:text-[#22201c] dark:hover:bg-white">
            {action}
          </button>
        </div>
      </article>
    </main>
  );
}
