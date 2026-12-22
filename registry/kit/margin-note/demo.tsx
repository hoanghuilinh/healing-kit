import { MarginNote, type MarginNoteProps } from "@/components/ui/margin-note";

export default function MarginNoteDemo(props: Partial<MarginNoteProps>) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-4xl flex-col justify-center px-6 py-20">
      <MarginNote
        defaultMarks={[
          { id: "a", start: 79, end: 124, color: 0, note: "Same at the dye works. Nobody trusts a clock near a kettle." },
          { id: "b", start: 263, end: 300, color: 1 },
        ]}
        className="text-lg leading-8 md:text-xl md:leading-9"
        {...props}
      >
        <p>
          There is no clock in the baking room. The bakers go by the smell of the crust, the sound the loaf makes when you knock on it, and the light in the yard. Ask one of them how long a loaf needs and you get a shrug, then a story.
        </p>
        <p className="mt-6">What they do agree on is the waiting. Dough that is hurried tastes of hurry, they say, and it goes stale by the evening. So the room is built around long pauses: a bench by the window, a pot of tea that is never quite finished, a radio nobody listens to.</p>
      </MarginNote>
    </div>
  );
}
