import { RubberStamp, type RubberStampProps } from "@/components/ui/rubber-stamp";

const ROWS = [
  ["Who", "Biscuit, four years old, brown"],
  ["Days", "Tuesday and Thursday"],
  ["Why", "Morale"],
  ["Known risks", "Sandwiches left at nose height"],
];

export default function RubberStampDemo(props: Partial<RubberStampProps>) {
  return (
    <div className="grid min-h-svh grid-cols-[minmax(0,34rem)] content-center justify-center p-5">
      <RubberStamp label="Approved" note="Office of good ideas" action="Mark the request as approved" hint="Press the stamp, or drag it where you want it." spot={[72, 82]} {...props}>
        <article className="rounded-md border bg-card px-6 pt-7 pb-24 text-card-foreground shadow-sm sm:px-9">
          <h2 className="text-2xl font-semibold tracking-tight text-balance">Request to bring a dog to work</h2>
          <dl className="mt-5 divide-y border-y text-sm">
            {ROWS.map(([name, text]) => (
              <div key={name} className="flex gap-4 py-2.5">
                <dt className="w-24 shrink-0 text-muted-foreground">{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </article>
      </RubberStamp>
    </div>
  );
}
