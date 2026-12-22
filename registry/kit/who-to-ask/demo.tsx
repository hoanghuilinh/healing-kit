import { WhoToAsk, type WhoToAskProps } from "@/components/ui/who-to-ask";

const rows: [id: string, name: string, role: string, boss: string, about: string][] = [
  ["ines", "Ines Duarte", "Owner", "", "anything the others could not answer"],
  ["tomas", "Tomas Lind", "Head baker", "ines", "dough, ovens and who bakes when"],
  ["yusuf", "Yusuf Adeyemi", "Night baker", "tomas", "sourdough, and what goes on at three in the morning"],
  ["mai", "Mai Phan", "Pastry", "tomas", "birthday cakes and allergies"],
  ["signe", "Signe Holm", "Miller", "tomas", "flour, seeds and sacks that did not arrive"],
  ["owen", "Owen Pryce", "Apprentice", "tomas", "washing up, for now"],
  ["rosa", "Rosa Bell", "Three shops", "ines", "keys, opening hours and complaints"],
  ["kofi", "Kofi Mensah", "Harbour shop", "rosa", "orders for boats"],
  ["lena", "Lena Weiss", "Weekdays", "kofi", "the coffee machine"],
  ["piet", "Piet Bakker", "Weekends", "kofi", "lost umbrellas"],
  ["ana", "Ana Costa", "Hill shop", "rosa", "the terrace and the cat"],
  ["elif", "Elif Kaya", "Station shop", "rosa", "early trains"],
  ["arthur", "Arthur Penn", "Money", "ines", "invoices, rent and insurance"],
  ["nora", "Nora Quinn", "Wages", "arthur", "payslips, holidays and sick days"],
  ["hugo", "Hugo Marsh", "Two vans", "ines", "deliveries and parking fines"],
  ["bea", "Bea Novak", "Drives north", "hugo", "the bridge, and when it is open"],
  ["sam", "Sam Otieno", "Drives south", "hugo", "the red van"],
];
const people = rows.map(([id, name, role, boss, about]) => ({ id, name, role, boss: boss || undefined, about, href: `mailto:${id}@example.com` }));

export default function WhoToAskDemo(props: Partial<WhoToAskProps>) {
  return (
    <div className="mx-auto grid min-h-svh max-w-6xl content-center p-5 sm:p-10">
      <WhoToAsk people={people} defaultWho="rosa" {...props} />
    </div>
  );
}
