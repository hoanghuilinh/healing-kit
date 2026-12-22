import { ArticlePage, MarginNote, type ArticlePageProps } from "@/components/ui/article-page";

export default function ArticlePageDemo(props: Partial<ArticlePageProps>) {
  return (
    <ArticlePage
      brand="Slow Tide"
      links={[
        { label: "Stories", href: "#stories" },
        { label: "Letters", href: "#letters" },
        { label: "Print edition", href: "#print" },
      ]}
      title="The man who counts the tide by hand"
      standfirst="Every harbour has a sensor now. One of them still has Tomas, a wooden pole, and a notebook that starts in 1987."
      author={{ name: "Lan Phạm", about: "Writes about people who measure things.", photo: "/art/petals.webp" }}
      date="4 June"
      minutes={6}
      cover={{ src: "/art/tide.webp", alt: "A low sun over a calm sea", credit: "The bay at ten past five, half an hour before low water." }}
      audio={{ src: "/art/rain-on-tin.mp3", title: "Music for reading", text: "Paper Planes, side B" }}
      opening={
        <>
          <p>
            Low water is at 5:42, and Tomas is there at 5:30. He leans his bicycle on the same rail, takes off one glove, and looks at the pole. Then he looks at the sky, which has nothing to do with it, and writes down a number.
            <MarginNote>The pole is oak, marked every five centimetres. It was replaced once, in 2004, after a ferry leaned on it.</MarginNote>
          </p>
          <p>The harbour has had an electronic gauge for nineteen years. It is accurate to a millimetre and sends a reading every minute. Nobody asked him to stop, so he did not.</p>
        </>
      }
      parts={[
        {
          id: "notebooks",
          title: "Fourteen notebooks",
          content: (
            <>
              <p>
                They stand on a kitchen shelf between the salt and the radio. Each line has a date, a height and a word or two. <em>Fog. Two seals. Quiet.</em> On the day his daughter was born the line says only <em>4.10, late.</em>
              </p>
              <p>
                The numbers agree with the machine almost every time. When they do not, it is usually the machine.
                <MarginNote>In the winter of 2011 weed grew over the sensor. The harbour office used his notebook to repair six weeks of data.</MarginNote> Weed, ice, a curious crab: a sensor cannot tell you it is wrong. A person at least looks surprised.
              </p>
            </>
          ),
        },
        {
          id: "slow",
          title: "What slow looking finds",
          content: (
            <>
              <p>A reading every minute tells you what the water did. Going there tells you what else was happening. He knows which week the terns come back, that the mussels moved to the north side of the pier, and that the last step is now under water at spring tide. It was not, when he started.</p>
              <p>
                That last step is the reason a student from the university came to photograph all fourteen notebooks.
                <MarginNote>The scans are public. The coffee stains were kept.</MarginNote> The sensor began too late to see it.
              </p>
            </>
          ),
        },
        {
          id: "after",
          title: "Who goes next",
          content: (
            <>
              <p>He is seventy-one, and his knees have opinions about ladders. Last autumn a girl of twelve started turning up at low water with a notebook of her own. He has not said anything about it. He only moved his bicycle a little, so there is room for two.</p>
              <p>Her first line reads: <em>3.85. Cold. Man was already here.</em></p>
            </>
          ),
        },
      ]}
      hearts={318}
      next={[
        { title: "A week without a lamp", text: "What moths do with a garden once you let the dark back in.", href: "#moths", cover: "/art/meadow.webp" },
        { title: "Five stones", text: "On balance, and on knowing when to leave.", href: "#stones", cover: "/art/stones.webp" },
        { title: "The third floor is awake", text: "Notes from an apartment block at 2 a.m.", href: "#floor", cover: "/art/night.webp" },
      ]}
      {...props}
    />
  );
}
