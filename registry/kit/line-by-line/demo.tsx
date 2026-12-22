import { LineByLine, type LineByLineProps } from "@/components/ui/line-by-line";

const code = `// Runs a task again if it fails, but not forever.
export async function patiently(task, tries = 4) {
  for (let turn = 1; turn <= tries; turn++) {
    try {
      return await task();
    } catch (error) {
      if (turn === tries) throw error;
      const pause = 250 * 2 ** turn;
      const luck = Math.random() * 200;
      await sleep(pause + luck);
    }
  }
}

const page = await patiently(() => fetch("/tides"));
`;

const notes = [
  { lines: [3, 5] as [number, number], title: "Try, and leave early", text: "The first time it works, return ends the whole function. The loop is only for bad days." },
  { lines: [7, 7] as [number, number], title: "Give up out loud", text: "On the last turn the real error is thrown again, so whoever called this knows what went wrong." },
  { lines: [8, 8] as [number, number], title: "Wait longer each time", text: "Half a second, one, two. A server that is struggling needs room, not more knocking." },
  { lines: [9, 10] as [number, number], title: "Add a little luck", text: "Without it, a thousand phones that failed together would all come back together." },
];

export default function LineByLineDemo(props: Partial<LineByLineProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-4 md:p-8">
      <LineByLine file="patiently.js" code={code} notes={notes} start={2} className="max-w-4xl" {...props} />
    </div>
  );
}
