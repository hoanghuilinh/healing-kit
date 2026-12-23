import { LookOutside, type LookOutsideProps } from "@/components/ui/look-outside";

const temps = [11, 12, 14, 16, 17, 18, 19, 18, 16, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 9, 9, 10, 10, 11];
const clouds = [0.1, 0.2, 0.3, 0.3, 0.4, 0.5, 0.7, 0.9, 1, 1, 0.95, 0.8, 0.6, 0.4, 0.2, 0.1, 0.1, 0.1, 0.3, 0.4, 0.5, 0.4, 0.3, 0.2, 0.1];
const rain = [0, 0, 0, 0, 0, 0, 0, 0.1, 0.8, 1, 0.9, 0.3];

const hours = temps.map((temp, i) => ({ time: `${(8 + i) % 24}:00`, temp, clouds: clouds[i], rain: rain[i] ?? 0 }));

export default function LookOutsideDemo(props: Partial<LookOutsideProps>) {
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] place-items-center p-4 sm:p-6">
      <LookOutside place="Porto" hours={hours} sunrise="07:36" sunset="18:54" className="w-full max-w-2xl" {...props} />
    </div>
  );
}
