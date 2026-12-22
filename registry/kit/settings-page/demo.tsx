"use client";

import { SettingsPage, type SettingsPageProps } from "@/components/ui/settings-page";

export default function SettingsPageDemo(props: Partial<SettingsPageProps>) {
  return (
    <SettingsPage
      account="Mai Trần, mai@example.com"
      onSave={() => new Promise((ready) => setTimeout(ready, 900))}
      groups={[
        {
          id: "profile",
          title: "Profile",
          text: "What guests see when they open your listing.",
          fields: [
            { id: "name", label: "Name", type: "text", value: "Mai Trần", autoComplete: "name" },
            { id: "address", label: "Page address", type: "text", prefix: "stay.example/", value: "plum-house" },
            { id: "about", label: "About you", text: "Two or three sentences do more than ten.", type: "long", max: 160, value: "I grew up in this house. Ask me where to swim." },
          ],
        },
        {
          id: "visits",
          title: "Visits",
          fields: [
            { id: "pace", label: "Shortest stay", type: "choice", options: ["1 night", "2 nights", "A week"], value: "2 nights" },
            { id: "answer", label: "Book without asking me", text: "Guests with good reviews get in right away.", type: "switch", value: false },
            { id: "pets", label: "Pets are welcome", type: "switch", value: true },
          ],
        },
        {
          id: "mail",
          title: "Mail from us",
          text: "We always write about bookings and payments.",
          fields: [
            { id: "weekly", label: "Monday summary", text: "Who arrives, who leaves, what to buy.", type: "switch", value: true },
            { id: "tips", label: "Tips from other hosts", type: "switch", value: false },
            { id: "hours", label: "Quiet hours", type: "choice", options: ["Never", "At night", "Weekends"], value: "At night" },
          ],
        },
      ]}
      danger={{ title: "Close the house", text: "Your listing goes offline and four future bookings are refunded. Guests are told today.", label: "Hold to close", onConfirm: () => {} }}
      {...props}
    />
  );
}
