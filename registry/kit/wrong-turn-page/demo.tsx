import { WrongTurnPage, type WrongTurnPageProps } from "@/components/ui/wrong-turn-page";

const pages = [
  { href: "#walks", title: "All walks", text: "Forty of them, by length" },
  { href: "#walks/moth-meadow", title: "Moth meadow", text: "3 km, after dark" },
  { href: "#walks/three-ridges", title: "The three ridges", text: "14 km, start early" },
  { href: "#shop/maps", title: "Paper maps", text: "Folded the right way" },
  { href: "#about", title: "Who walks with you", text: "Four guides and a dog" },
  { href: "#contact", title: "Write to us", text: "We answer in the evening" },
];

export default function WrongTurnPageDemo(props: Partial<WrongTurnPageProps>) {
  return (
    <WrongTurnPage
      path="/walk/moth-medow"
      pages={pages}
      image="/art/tide.webp"
      whispers={[
        { text: "Not here.", x: 0.14, y: 0.2 },
        { text: "Nor here.", x: 0.72, y: 0.14 },
        { text: "Warmer.", x: 0.62, y: 0.3 },
      ]}
      {...props}
    />
  );
}
