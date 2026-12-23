import { EventPage, type EventPageProps } from "@/components/ui/event-page";

const SCOPE = { title: "A first look through a telescope", text: "Craters, mountains and the long shadows between them. Children go first.", with: "Tomas Brandt", place: "The field" };

export default function EventPageDemo(props: Partial<EventPageProps>) {
  return (
    <EventPage
      name="One Bright Night"
      line="Talks, walks and telescopes in a meadow, from sunset until half past midnight."
      date="2027-07-17"
      zone="America/New_York"
      address="Harrow Meadow, Vermont"
      picture={<img src="/art/meadow.webp" alt="" className="size-full object-cover object-[65%_100%] lg:object-[50%_45%]" />}
      photo="/art/meadow.webp"
      ticket={{ label: "Get a ticket, $18", href: "#ticket", note: "Children under 12 come in free. If you cannot make it, your ticket works next year." }}
      places={["The barn", "The field", "The lane"]}
      marks={[
        { at: 20.52, label: "Sunset" },
        { at: 22.55, label: "Fully dark" },
      ]}
      sessions={[
        { id: "supper", title: "Supper on the grass", text: "Soup, bread and plum cake. Bring your own bowl.", place: "The field", from: 19, to: 20 },
        { id: "maps", title: "Reading the Moon", text: "The dark patches have names. Learn six of them before it rises.", with: "Marit Olsen", place: "The barn", from: 19.25, to: 20.25 },
        { id: "bats", title: "Bats leaving home", text: "About two hundred of them fly out at dusk. Stand still and they pass at arm's length.", with: "Ruth Adeyemi", place: "The lane", from: 20.25, to: 21.25 },
        { ...SCOPE, id: "scope", from: 20.5, to: 21.5 },
        { id: "owls", title: "How an owl stays quiet", text: "What a feather does to the air, with real feathers to try.", with: "Jonah Feld", place: "The barn", from: 20.75, to: 21.5 },
        { id: "walk", title: "A walk without a light", text: "Your eyes need twenty minutes. After that you can see the path.", with: "Ruth Adeyemi", place: "The lane", from: 21.75, to: 22.75 },
        { id: "paint", title: "Painting in the dark", text: "Blue is not the color you think it is. Paper and paint are there.", with: "Imani Cole", place: "The barn", from: 21.75, to: 23 },
        { id: "moths", title: "Moths at the sheet", text: "A lamp, a white sheet, and whoever turns up.", with: "Jonah Feld", place: "The field", from: 22, to: 22.75 },
        { ...SCOPE, id: "scope-late", from: 23, to: 24 },
        { id: "call", title: "Calling the owls", text: "We call twice. Then we wait, and mostly they answer.", with: "Marit Olsen", place: "The lane", from: 23, to: 23.75 },
        { id: "stories", title: "Stories for the way home", text: "Three old ones about the Moon, told by the stove.", with: "Tomas Brandt", place: "The barn", from: 23.5, to: 24.5 },
      ]}
      notes={[
        { title: "Getting there", text: "A bus leaves Millbrook station at 6 PM and goes back at 1 AM. If you drive, park at the church and walk the last ten minutes." },
        { title: "What to bring", text: "A warm layer, shoes that can get wet, and a bowl for the soup. Leave the bright flashlight at home, we hand out red ones." },
        { title: "If it rains", text: "The barn holds everybody, and the telescope moves under the porch. We only cancel for thunder, and then we write to you by noon." },
        { title: "Getting around", text: "The barn, the field and the toilets are step free. The lane is gravel. Tell us what you need and somebody will walk with you." },
      ]}
      defaultPicked={["maps", "bats"]}
      {...props}
    />
  );
}
