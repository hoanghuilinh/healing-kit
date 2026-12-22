import { CompareSlider, type CompareSliderProps } from "@/components/ui/compare-slider";

const photo = "/art/meadow.webp";

export default function CompareSliderDemo(props: Partial<CompareSliderProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-4 md:p-10">
      <CompareSlider
        className="aspect-4/3 w-full max-w-3xl rounded-2xl sm:aspect-16/10"
        before={<img src={photo} alt="The field at moonrise as shot, flat and gray" className="object-cover brightness-90 contrast-75 grayscale-75" />}
        after={<img src={photo} alt="The same field after grading, with color in the sky" className="object-cover" />}
        beforeLabel="As shot"
        afterLabel="Graded"
        {...props}
      />
    </div>
  );
}
