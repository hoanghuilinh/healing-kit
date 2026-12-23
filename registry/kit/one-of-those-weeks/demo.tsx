"use client";

import { OneOfThoseWeeks, type CalendarEvent, type OneOfThoseWeeksProps } from "@/components/ui/one-of-those-weeks";

const [STUDIO, FAIR, HOME, MONEY] = ["#2f9183", "#e0785c", "#5d82c9", "#d29b33"];

const EVENTS: CalendarEvent[] = [
  { id: "rent", title: "Rent", day: "2027-03-01", color: MONEY },
  { id: "clay", title: "Clay delivery", day: "2027-03-02", time: "09:00", color: STUDIO },
  { id: "teeth", title: "Dentist", day: "2027-03-03", time: "08:30", color: HOME },
  { id: "firing", title: "Big firing", day: "2027-03-03", until: "2027-03-05", color: STUDIO },
  { id: "ama", title: "Drinks with Ama", day: "2027-03-05", time: "19:00", color: HOME },
  { id: "glaze", title: "Glaze tests", day: "2027-03-08", time: "10:00", color: STUDIO },
  { id: "gallery", title: "Call the gallery", day: "2027-03-09", time: "15:00", color: FAIR },
  { id: "photos", title: "Shop photos", day: "2027-03-10", time: "11:00", color: STUDIO },
  { id: "haircut", title: "Haircut", day: "2027-03-10", time: "17:30", color: HOME },
  { id: "van", title: "Book the van", day: "2027-03-12", color: FAIR },
  { id: "kiln", title: "Kiln check", day: "2027-03-15", time: "09:00", color: STUDIO },
  { id: "labels", title: "Price labels", day: "2027-03-15", time: "13:00", color: FAIR },
  { id: "print", title: "Catalog to print", day: "2027-03-15", time: "16:00", color: FAIR },
  { id: "stand", title: "Build the stand", day: "2027-03-16", time: "08:00", color: FAIR },
  { id: "radio", title: "Radio interview", day: "2027-03-16", time: "14:15", color: FAIR },
  { id: "fair", title: "Spring fair", day: "2027-03-17", until: "2027-03-20", color: FAIR },
  { id: "school", title: "School visit", day: "2027-03-17", time: "10:00", color: STUDIO },
  { id: "jury", title: "Dinner, jury", day: "2027-03-17", time: "19:30", color: FAIR },
  { id: "talk", title: "Talk on mending", day: "2027-03-18", time: "13:00", color: FAIR },
  { id: "orders", title: "Pack orders", day: "2027-03-18", time: "18:00", color: STUDIO },
  { id: "one", title: "Workshop one", day: "2027-03-19", time: "10:00", color: STUDIO },
  { id: "two", title: "Workshop two", day: "2027-03-19", time: "14:00", color: STUDIO },
  { id: "leo", title: "Meet Leo", day: "2027-03-19", time: "17:00", color: STUDIO },
  { id: "play", title: "School play", day: "2027-03-19", time: "19:00", color: HOME },
  { id: "down", title: "Take it all down", day: "2027-03-20", time: "18:00", color: FAIR },
  { id: "nothing", title: "Nothing, on purpose", day: "2027-03-22", until: "2027-03-26", color: HOME },
  { id: "glazes", title: "New glazes arrive", day: "2027-03-30", time: "10:00", color: STUDIO },
  { id: "april", title: "Rent", day: "2027-04-01", color: MONEY },
];

export default function OneOfThoseWeeksDemo(props: Partial<OneOfThoseWeeksProps>) {
  return (
    <div className="grid min-h-svh content-center bg-background p-4 sm:px-8 sm:py-6">
      <OneOfThoseWeeks aria-label="Studio calendar" today="2027-03-10" defaultValue={EVENTS} {...props} />
    </div>
  );
}
