import { OpenLate, type OpenLateProps } from "@/components/ui/open-late";

export default function OpenLateDemo(props: Partial<OpenLateProps>) {
  return <OpenLate className="min-h-svh" text={"Open late\nHot soup, cold beer"} {...props} />;
}
