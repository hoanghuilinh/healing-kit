import { OpenBook, type OpenBookProps } from "@/components/ui/open-book";

const response = {
  library: "Harbor Street",
  open: true,
  updated: "2026-12-23T08:12:00Z",
  librarian: { name: "Noor", desk: 2, languages: ["en", "ar", "nl"], away: null },
  books: [
    { id: 4071, title: "The Long Thaw", pages: 312, spine: "#2c5a43", lent: false, due: null },
    { id: 4096, title: "Eleven Kettles", pages: 188, spine: "#c4543a", lent: true, due: "2027-01-04" },
    { id: 4102, title: "A Field Guide to Fog", pages: 96, spine: "#8a94a0", lent: true, due: "2026-12-29" },
    { id: 4117, title: "Salt Ledger", pages: 441, spine: "#1d4e69", lent: false, due: null },
    { id: 4120, title: "Night Bakers", pages: 254, spine: "#d9a441", lent: true, due: "2027-01-11" },
  ],
  rules: { days: 21, fine: 0, quiet: "after eight, and on the stairs at all times" },
  floorPlan: "https://example.com/plans/second-floor.png",
};

export default function OpenBookDemo(props: Partial<OpenBookProps>) {
  return (
    <div className="grid min-h-svh place-items-center p-4">
      <OpenBook data={response} name="response" className="max-h-[calc(100svh-2rem)] w-full max-w-3xl" {...props} />
    </div>
  );
}
