import { PortfolioPage, type PortfolioPageProps } from "@/components/ui/portfolio-page";

const works = [
  { title: "Swimming school gate", note: "Đà Nẵng", text: "Children run through it four times a day. The step on the left is for the ones who are not ready yet.", image: "/art/arches.webp", alt: "A tall orange archway open to the sea", href: "#gate" },
  { title: "Toy shop, moved weekly", note: "Hội An", text: "Every shelf is a toy as well. The owner rebuilds the room on Mondays.", image: "/art/blocks.webp", alt: "Large wooden blocks: a cone, a ball and a cube", href: "#toys" },
  { title: "The forgiving cup", note: "Own work", text: "Too heavy to knock over, wide enough to cool down. Made in runs of forty.", image: "/art/cup.webp", alt: "A thick white cup of coffee on an orange saucer", href: "#cup" },
  { title: "Garden for waiting", note: "Huế", text: "A hospital courtyard with five stones. You are allowed to climb four of them.", image: "/art/stones.webp", alt: "Five smooth stones stacked by size", href: "#garden" },
  { title: "One branch at a time", note: "Tokyo", text: "A vase with a neck so narrow that a bunch will not fit. People choose better.", image: "/art/vase.webp", alt: "A green vase holding a single leafy branch", href: "#vase" },
];

export default function PortfolioPageDemo(props: Partial<PortfolioPageProps>) {
  return (
    <PortfolioPage
      name="Mai Đỗ"
      title="I make rooms and objects people want to touch"
      status="Free from March"
      works={works}
      offers={[
        { name: "A room or a shop", note: "Three to five months" },
        { name: "An object, made in small runs", note: "Six weeks" },
        { name: "One honest afternoon", note: "I look, you ask" },
      ]}
      email="hello@maido.example"
      city="Hội An"
      timeZone="Asia/Ho_Chi_Minh"
      links={[
        { label: "Photos", href: "#photos" },
        { label: "Workshop dates", href: "#dates" },
      ]}
      {...props}
    >
      <p>I grew up above a paint shop and still judge a place by its door handles. These days I run a two-person studio with Tùng, who can build anything I am able to draw.</p>
      <p>We take four jobs a year. That is how many we can finish without hurrying the last coat.</p>
    </PortfolioPage>
  );
}
