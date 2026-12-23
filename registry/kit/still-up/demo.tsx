import { StillUp, type StillUpIncident, type StillUpProps } from "@/components/ui/still-up";

const services = [
  { id: "site", name: "Website" },
  { id: "uploads", name: "Uploads" },
  { id: "prints", name: "Prints" },
  { id: "mail", name: "Email" },
];

const incidents: StillUpIncident[] = [
  { services: ["uploads"], from: "2026-12-10T07:40Z", kind: "slow", what: "Everyone is sending in their holiday photos. We are making room." },
  { services: ["site", "uploads"], from: "2026-11-24T14:05Z", to: "2026-11-24T16:20Z", kind: "down", what: "We shipped a mistake, and put the old version back." },
  { services: ["mail"], from: "2026-11-02T19:10Z", to: "2026-11-03T06:30Z", kind: "slow", what: "The company that delivers our mail had a long night." },
  { services: ["prints"], from: "2026-10-12T08:15Z", to: "2026-10-13T11:00Z", kind: "down", what: "A printer broke down. The new part came the next morning." },
];

export default function StillUpDemo(props: Partial<StillUpProps>) {
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] place-items-center p-4 sm:p-8">
      <StillUp services={services} incidents={incidents} checked="2026-12-10T09:30Z" className="max-w-2xl" {...props} />
    </div>
  );
}
