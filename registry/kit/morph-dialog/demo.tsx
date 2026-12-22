import {
  MorphDialog,
  MorphDialogContent,
  MorphDialogDescription,
  MorphDialogTitle,
  MorphDialogTrigger,
  type MorphDialogProps,
} from "@/components/ui/morph-dialog";

const rooms = [
  { name: "Tide House", place: "Quy Nhơn", price: "$140", art: "/art/tide.webp", text: "Two bedrooms on the last street before the sand. The kitchen opens onto the porch, and the porch opens onto the sea." },
  { name: "Dune Cabin", place: "Mũi Né", price: "$95", art: "/art/dunes.webp", text: "One room, one long window and a hammock. Red sand on the left, white sand a twenty minute walk to the right." },
  { name: "Cloud Loft", place: "Đà Lạt", price: "$120", art: "/art/ridges.webp", text: "A pine loft at 1,500 meters. Mornings start in fog, so there is a fireplace and a very good kettle." },
];

export default function MorphDialogDemo(props: Partial<MorphDialogProps>) {
  return (
    <div className="mx-auto grid min-h-svh max-w-4xl content-center gap-4 p-6 sm:grid-cols-3">
      {rooms.map((room) => (
        <MorphDialog key={room.name} {...props}>
          <MorphDialogTrigger className="w-full">
            <img src={room.art} alt="" className="aspect-3/2 w-full object-cover" />
            <span className="flex items-baseline justify-between p-4">
              <span className="font-medium">{room.name}</span>
              <span className="text-sm text-muted-foreground">{room.price}</span>
            </span>
          </MorphDialogTrigger>
          <MorphDialogContent>
            <img src={room.art} alt="" className="aspect-3/2 w-full object-cover" />
            <div className="p-6 md:p-8">
              <div className="flex items-baseline justify-between gap-4">
                <MorphDialogTitle className="text-2xl font-semibold tracking-tight">{room.name}</MorphDialogTitle>
                <p className="text-muted-foreground">{room.price} a night</p>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{room.place}</p>
              <MorphDialogDescription className="mt-4 leading-relaxed">{room.text}</MorphDialogDescription>
              <button type="button" className="mt-6 h-11 w-full rounded-full bg-primary font-medium text-primary-foreground hover:bg-primary/90">
                Check dates
              </button>
            </div>
          </MorphDialogContent>
        </MorphDialog>
      ))}
    </div>
  );
}
