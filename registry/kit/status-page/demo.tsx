import { StatusPage, type StatusIncident, type StatusPageProps } from "@/components/ui/status-page";

const services = [
  { id: "site", name: "Website" },
  { id: "uploads", name: "Uploads" },
  { id: "prints", name: "Prints" },
  { id: "mail", name: "Email" },
];

const incidents: StatusIncident[] = [
  {
    title: "Uploads are slow",
    services: ["uploads"],
    from: "2026-12-10T07:40Z",
    kind: "slow",
    what: "Everyone is sending in their holiday photos",
    news: [
      { at: "2026-12-10T07:58Z", text: "Twice as many photos as on a normal Thursday. They wait in line, and none of them is lost." },
      { at: "2026-12-10T08:45Z", text: "We are adding more room. That takes about an hour." },
      { at: "2026-12-10T09:20Z", text: "Half of the new room is open. A photo now takes four seconds instead of nine." },
    ],
    next: "2026-12-10T10:15Z",
  },
  { title: "Nothing would load", services: ["site", "uploads"], from: "2026-11-24T14:05Z", to: "2026-11-24T16:20Z", kind: "down", what: "We shipped a mistake, and put the old version back." },
  { title: "Emails came late", services: ["mail"], from: "2026-11-02T19:10Z", to: "2026-11-03T06:30Z", kind: "slow", what: "The company that delivers our mail had a long night." },
  { title: "No prints for a day", services: ["prints"], from: "2026-10-12T08:15Z", to: "2026-10-13T11:00Z", kind: "down", what: "A printer broke down. The new part came the next morning." },
];

// Yours would ask each service for something small, such as fetch("https://uploads.example.com/ping").
const pretend: Record<string, number> = { net: 48, site: 86, uploads: 3900, prints: 140, mail: 112 };
const ask = (service: string | null) => new Promise((done) => setTimeout(done, pretend[service ?? "net"]));

export default function StatusPageDemo(props: Partial<StatusPageProps>) {
  return (
    <StatusPage
      brand="Pinhole"
      home="#"
      services={services}
      incidents={incidents}
      checked="2026-12-10T09:30Z"
      moment={Date.parse("2026-12-10T09:32Z")}
      ask={ask}
      report="help@example.com"
      onFollow={() => new Promise((done) => setTimeout(done, 600))}
      {...props}
    />
  );
}
