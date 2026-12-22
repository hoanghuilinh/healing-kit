import { TurnOver, type TurnOverProps } from "@/components/ui/turn-over";

export default function TurnOverDemo(props: Partial<TurnOverProps>) {
  return (
    <div className="grid min-h-svh place-items-center overflow-hidden p-5">
      <TurnOver
        front={
          <div className="relative aspect-[3/2]">
            <img src="/art/ridges.webp" alt="Blue hills fading into morning fog" className="absolute inset-0 size-full object-cover" draggable={false} />
            <p className="absolute bottom-4 left-5 text-2xl font-semibold tracking-tight text-white sm:text-3xl text-shadow-lg/30">Greetings from up here</p>
          </div>
        }
        back={
          <div className="grid aspect-[3/2] grid-cols-[3fr_2fr] text-sm">
            <p className="border-r p-4 leading-6 md:p-5">
              Dear Mai,
              <br />
              the fog left at nine and took the whole valley with it. Tomorrow we walk to the lake. Save me some plums. <br />
              Jonas
            </p>
            <div className="flex flex-col p-4 md:p-5">
              <img src="/art/petals.webp" alt="" className="ml-auto h-16 w-13 border-4 border-white object-cover shadow-sm outline-1 outline-black/10" draggable={false} />
              <p className="mt-auto space-y-2 *:block *:border-b *:pb-1">
                <span>Mai Trần</span>
                <span>12 Plum Lane</span>
                <span>Tartu</span>
              </p>
            </div>
          </div>
        }
        {...props}
      />
    </div>
  );
}
