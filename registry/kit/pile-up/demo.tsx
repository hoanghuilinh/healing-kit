import { PileUp, type PileUpProps } from "@/components/ui/pile-up";

function Day({ line, text, link, art, alt }: { line: string; text: string; link: string; art: string; alt: string }) {
  return (
    <div className="grid gap-6 px-5 pt-2 pb-5 md:grid-cols-2 md:gap-10 md:px-8 md:pb-8">
      <div className="flex flex-col">
        <p className="max-w-[16ch] text-3xl leading-[1.05] font-semibold tracking-tight text-balance md:text-5xl">{line}</p>
        <p className="mt-4 max-w-[38ch] md:text-lg md:leading-7">{text}</p>
        <a href="#book" className="mt-auto w-fit pt-5 font-medium underline underline-offset-4 outline-offset-4 outline-current focus-visible:outline-2">
          {link}
        </a>
      </div>
      <img src={art} alt={alt} className="h-44 w-full rounded-2xl object-cover md:h-72" />
    </div>
  );
}

const sheets = [
  { title: "Thursday", note: "Arrive", color: "#f3d9c0", ink: "#3b2415", content: <Day line="Nothing is planned" text="The gate is open from two. Find your bed, lose your shoes, and eat whenever the bell goes." link="How to get here" art="/art/dunes.webp" alt="Orange dunes in low light" /> },
  { title: "Friday", note: "Clay", color: "#e8674a", ink: "#2a0f08", content: <Day line="Make one bad bowl" text="Everybody's first bowl leans. We fire them all, and the worst one gets the best shelf." link="What to wear" art="/art/cup.webp" alt="A thick white cup on an orange saucer" /> },
  { title: "Saturday", note: "Water", color: "#bcd8d6", ink: "#0f2d33", content: <Day line="Walk out at low tide" text="Leave at seven with Linus, who knows where the sand is firm. Back before the sea is." link="See the tide times" art="/art/tide.webp" alt="Calm sea at sunset" /> },
  { title: "Sunday", note: "Leave slowly", color: "#1f3a36", ink: "#f0ead9", content: <Day line="Take the late train" text="Breakfast runs until noon. Your bowl is wrapped in newspaper, next to the door." link="Book the weekend" art="/art/vase.webp" alt="A green vase with one branch" /> },
];

export default function PileUpDemo(props: Partial<PileUpProps>) {
  return (
    <div className="mx-auto max-w-5xl px-4 md:px-8">
      <h2 className="flex min-h-[46svh] max-w-[14ch] items-end pb-10 text-5xl leading-none font-semibold tracking-tighter md:text-7xl">Four days at the kiln</h2>
      <PileUp sheets={sheets} {...props} />
      <p className="flex min-h-[70svh] items-center text-lg text-muted-foreground">Twelve beds, four weekends a year.</p>
    </div>
  );
}
