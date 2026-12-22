import { SingAlong, type SingAlongProps } from "@/components/ui/sing-along";

export default function SingAlongDemo(props: Partial<SingAlongProps>) {
  return (
    <div className="mx-auto w-full max-w-4xl px-6 pt-[22vh] pb-[62vh]">
      <p className="mb-8 text-muted-foreground">Scroll to sing.</p>
      <SingAlong
        text="Put the kettle on before the rain gets in. Leave your boots beside the door. Somebody will ask you where on earth you have been, and you will say, only to the shore."
        className="text-[clamp(2rem,6vw,4rem)] leading-[1.9]"
        {...props}
      />
    </div>
  );
}
