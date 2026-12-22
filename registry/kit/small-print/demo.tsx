import { SmallPrint, type SmallPrintProps } from "@/components/ui/small-print";

const kinds = [
  { id: "needed", title: "Keeping you signed in", text: "Without these the door locks behind you on every page.", needed: true, keeps: [{ name: "session", time: "until you close the tab" }, { name: "csrf", time: "until you close the tab" }] },
  { id: "memory", title: "Remembering what you like", text: "Your language, your theme, and the size of the text.", keeps: [{ name: "prefs", time: "1 year" }] },
  { id: "counting", title: "Counting visits", text: "How many people read a page. Not who they are.", keeps: [{ name: "visit_day", time: "24 hours" }, { name: "came_from", time: "30 days" }] },
];

export default function SmallPrintDemo(props: Partial<SmallPrintProps>) {
  return (
    <div className="relative flex min-h-svh items-end justify-center overflow-hidden bg-[url(/art/ridges.webp)] bg-cover bg-center p-4 sm:justify-start sm:p-6">
      <SmallPrint kinds={kinds} {...props} />
    </div>
  );
}
