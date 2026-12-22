import { OpenHours, type OpenHoursProps } from "@/components/ui/open-hours";

const week = [[], ["9:00-13:00", "15:00-19:00"], ["9:00-13:00", "15:00-19:00"], ["9:00-13:00", "15:00-21:00"], ["9:00-13:00", "15:00-19:00"], ["10:00-17:00"], ["10:00-14:00"]];

export default function OpenHoursDemo(props: Partial<OpenHoursProps>) {
  return (
    <div className="mx-auto grid min-h-svh max-w-4xl content-center p-5 sm:p-10">
      <OpenHours week={week} timeZone="Europe/Lisbon" locale="en-GB" except={{ "2026-12-25": { hours: [], note: "Christmas" }, "2027-01-01": { hours: [], note: "New Year" } }} {...props} />
    </div>
  );
}
