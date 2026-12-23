import { RedLine, type RedLineProps } from "@/components/ui/red-line";

const before = `import { minutes, now } from "./clock";
import { tide } from "./harbor";

const CREW = 4;

/** Whether everybody can still get on. */
export function canBoard(ferry: Ferry, people: number) {
  if (people > ferry.seats) return false;
  if (ferry.closed) return false;
  const water = tide(ferry.pier);
  if (water < 1.2) return false;
  return true;
}

/** Rings the bell first, so that people look up. */
function announce(text: string) {
  speaker.play("bell");
  speaker.say(text);
}

export function departure(ferry: Ferry) {
  const late = now() - ferry.leaves;
  if (late > 0) {
    announce("Running late");
  }
  return ferry.leaves + late;
}
`;
const after = `import { minutes, now } from "./clock";
import { tide } from "./harbor";

const CREW = 4;

/** Rings the bell first, so that people look up. */
function announce(text: string) {
  speaker.play("bell");
  speaker.say(text);
}

/** Whether everybody can still get on. */
export function canBoard(ferry: Ferry, people: number) {
  if (people + CREW > ferry.seats) return false;
  if (ferry.closed) return false;
  const water = tide(ferry.pier);
  return water >= ferry.draft;
}

export function departure(ferry: Ferry) {
  const late = Math.max(0, now() - ferry.leaves);
  if (late > minutes(2)) {
    announce(\`Leaving \${late} minutes late\`);
  }
  return ferry.leaves + late;
}
`;
const notes = {
  14: "The crew needs seats too. Four of them stood on Sunday.",
  17: "Every boat sits at its own depth, so this now asks the boat.",
  21: "Leaving early used to count as less than zero minutes late.",
  22: "And nobody needs the bell for a single minute.",
};

export default function RedLineDemo(props: Partial<RedLineProps>) {
  return (
    <div className="grid min-h-svh grid-cols-[minmax(0,1fr)] place-items-center p-4">
      <RedLine before={before} after={after} notes={notes} file="boarding.ts" className="h-[calc(100svh-2rem)] max-h-[48rem] w-full max-w-3xl" {...props} />
    </div>
  );
}
