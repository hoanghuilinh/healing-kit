import { RadioCheck, type RadioCheckProps } from "@/components/ui/radio-check";

const log = [
  { time: "21:05", text: "Fog coming in from the west" },
  { time: "22:40", text: "Two boats asking for the harbor" },
  { time: "00:15", text: "Everyone home, kettle on" },
  { time: "03:30", text: "One whale, possibly two" },
  { time: "05:50", text: "Sun. Over and out" },
];

export default function RadioCheckDemo(props: Partial<RadioCheckProps>) {
  return (
    <div className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center p-6 sm:p-10">
      <h2 className="text-6xl font-semibold tracking-tighter sm:text-8xl">
        <RadioCheck {...props}>Loud and clear</RadioCheck>
      </h2>
      <p className="mt-5 text-lg text-muted-foreground">Last night on the radio at Skerry Light. Point at a line to hear it again.</p>
      <ul className="mt-10 border-t">
        {log.map(({ time, text }) => (
          <li key={time} className="border-b">
            <a href={`#${time}`} className="flex min-h-14 items-center gap-6 rounded-md text-lg outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-xl">
              <span className="w-14 shrink-0 text-muted-foreground">{time}</span>
              <RadioCheck className="font-medium">{text}</RadioCheck>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
