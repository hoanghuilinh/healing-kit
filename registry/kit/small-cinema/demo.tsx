import { SmallCinema, type SmallCinemaProps } from "@/components/ui/small-cinema";

export default function SmallCinemaDemo(props: Partial<SmallCinemaProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-4 md:p-8">
      <SmallCinema
        title="One day out"
        src={[
          { src: "/art/one-day-out.webm", type: "video/webm" },
          { src: "/art/one-day-out.mp4", type: "video/mp4" },
        ]}
        poster="/art/one-day-out.webp"
        captions={{ src: "/art/one-day-out.vtt", label: "English", lang: "en" }}
        chapters={[
          { at: 0, title: "Before light" },
          { at: 5.5, title: "The ridges" },
          { at: 10.5, title: "Noon" },
          { at: 15.5, title: "The sea" },
        ]}
        className="max-w-4xl"
        {...props}
      />
    </div>
  );
}
