import { WindowLight, type WindowLightProps } from "@/components/ui/window-light";

export default function WindowLightDemo(props: Partial<WindowLightProps>) {
  return (
    <WindowLight className="flex min-h-svh flex-col justify-end p-7 md:p-14" {...props}>
      <h2 className="max-w-lg text-5xl font-semibold tracking-tight text-balance md:text-6xl">Rooms that wake up slowly</h2>
      <p className="mt-4 max-w-sm text-lg leading-7">Nine rooms facing east. Breakfast until you are done with it.</p>
    </WindowLight>
  );
}
