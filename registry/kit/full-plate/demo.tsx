import { FullPlate, type FullPlateProps } from "@/components/ui/full-plate";

const options = [
  { value: "olives", label: "Olives", note: "green" },
  { value: "peppers", label: "Roasted peppers" },
  { value: "feta", label: "Feta", note: "sheep" },
  { value: "onion", label: "Pickled onion" },
  { value: "egg", label: "Soft egg" },
  { value: "herbs", label: "Too many herbs" },
  { value: "chili", label: "Chili oil", note: "hot" },
  { value: "chickpeas", label: "Crisp chickpeas" },
  { value: "lemon", label: "Burnt lemon" },
  { value: "bread", label: "Extra bread" },
];

export default function FullPlateDemo(props: Partial<FullPlateProps>) {
  return (
    <div className="flex min-h-svh items-start justify-center px-6 pt-[14vh] pb-6">
      <FullPlate options={options} defaultValue={["olives", "herbs", "lemon", "egg"]} max={6} label="On your flatbread" placeholder="Pick up to six" searchLabel="Search toppings" className="max-w-sm" {...props} />
    </div>
  );
}
