import { FaceStack, type FaceStackProps } from "@/components/ui/face-stack";

const people = [
  { name: "Hanh Ly", note: "brings bread", here: true },
  { name: "Linus Oder", note: "has the van" },
  { name: "Mai Sato", note: "knows the way", here: true },
  { name: "Tove Berg", note: "might be late" },
  { name: "Ravi Nair" },
  { name: "Ana Reis", note: "brings a dog" },
  { name: "Joon Park" },
  { name: "Elsa Wirth", note: "only Saturday" },
];

export default function FaceStackDemo(props: Partial<FaceStackProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <img src="/art/ridges.webp" alt="" className="aspect-[16/9] w-full rounded-3xl object-cover" />
        <h2 className="mt-5 text-2xl font-semibold tracking-tight">The three ridges</h2>
        <p className="mt-1 text-muted-foreground">Saturday, six in the morning</p>
        <FaceStack people={people} title="Walking" className="mt-5 mb-8" {...props} />
      </div>
    </div>
  );
}
