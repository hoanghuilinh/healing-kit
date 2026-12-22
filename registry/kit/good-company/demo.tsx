"use client";

import { AnchorIcon, BusIcon, FeatherIcon, FireIcon, FlowerIcon, House3Icon, LeafIcon, MoonIcon, ThreadIcon, WaterWaveIcon } from "@healing-icons/react/fill";

import { GoodCompany, type Company, type GoodCompanyProps } from "@/components/ui/good-company";

const row = "flex items-center gap-2 whitespace-nowrap";
const companies: Company[] = [
  { name: "Fernway", by: "Mara Linde, design at Fernway", words: "We stopped arguing about buttons. That alone was worth it.", logo: <span className={`${row} text-xl font-semibold tracking-tight`}><LeafIcon size={22} />fernway</span> },
  { name: "Old Harbour", by: "Jonas Falk, web at Old Harbour", words: "Our booking page went out on a Tuesday. Nobody had to stay late.", logo: <span className={`${row} text-xs leading-tight font-bold tracking-[0.22em] uppercase`}><AnchorIcon size={24} /><span>Old<br />Harbour</span></span> },
  { name: "Nightbus", by: "Ines Duarte, founder of Nightbus", words: "I copied one in at the bus stop. It was live before I got home.", logo: <span className={`${row} text-xl font-black italic`}>nightbus<BusIcon size={22} /></span> },
  { name: "Paper Kite", by: "Theo Brandt, front end at Paper Kite", words: "It kept the small details I would have cut to save time.", logo: <span className="font-serif text-2xl italic">Paper Kite</span> },
  { name: "Saltbox", by: "Amara Osei, engineering at Saltbox", words: "New people find their way around it in a morning.", logo: <span className="rounded-md border-2 border-current px-2.5 py-1 text-sm font-black tracking-widest uppercase">Saltbox</span> },
  { name: "Loom & Co", by: "Hanna Weiss, brand at Loom & Co", words: "It looks like us, which is more than I can say for the last one.", logo: <span className={`${row} font-serif text-xl`}><ThreadIcon size={20} />Loom &amp; Co</span> },
  { name: "Halfmoon", by: "Luis Prado, product at Halfmoon", words: "Works with a keyboard, works with one hand, works on the train.", logo: <span className={`${row} text-lg font-light tracking-[0.12em]`}><MoonIcon size={20} />halfmoon</span> },
  { name: "Tin Roof", by: "Noor Haddad, owner of Tin Roof", words: "We kept the parts we liked and changed the rest. That was the point.", logo: <span className={`${row} text-lg font-extrabold tracking-tighter uppercase`}><House3Icon size={22} />Tin Roof</span> },
  { name: "Kiln", by: "Sam Okafor, developer at Kiln", words: "The code reads like someone cared.", logo: <span className={`${row} font-mono text-lg font-semibold`}><FireIcon size={20} />kiln_</span> },
  { name: "Meadowlark", by: "Clara Nilsen, editor at Meadowlark", words: "Our readers noticed before we told them.", logo: <span className={`${row} font-serif text-lg font-bold`}><FeatherIcon size={20} />Meadowlark</span> },
  { name: "Riverbed", by: "Petra Holm, operations at Riverbed", words: "It is quiet software. We have enough of the loud kind.", logo: <span className={`${row} text-lg font-medium`}><WaterWaveIcon size={22} />Riverbed</span> },
  { name: "Late Bloom", by: "Daniel Reyes, shop at Late Bloom", words: "I send people the link and they write back happy.", logo: <span className={`${row} text-base font-semibold`}><FlowerIcon size={22} />Late Bloom</span> },
];

export default function GoodCompanyDemo(props: Partial<GoodCompanyProps>) {
  return (
    <div className="mx-auto grid min-h-svh max-w-4xl content-center p-5 sm:p-8">
      <GoodCompany companies={companies} note="Point at one of them to hear how it went." {...props} />
    </div>
  );
}
