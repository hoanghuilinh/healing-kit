import { ArrowRotateAnticlockwiseIcon, ShieldCheckIcon, WrenchIcon } from "@healing-icons/react";

import { ProductPage, type ProductPageProps } from "@/components/ui/product-page";

const pictures = (color: string, name: string) => [
  { src: `/art/radio-${color}.webp`, alt: `The ${name} radio from the front, a little from the left` },
  { src: `/art/radio-${color}-dial.webp`, alt: `The big dial of the ${name} radio up close` },
  { src: `/art/radio-${color}-back.webp`, alt: `The back of the ${name} radio, with the door for the batteries` },
];

export default function ProductPageDemo(props: Partial<ProductPageProps>) {
  return (
    <ProductPage
      brand="Tern"
      links={[
        { label: "Radios", href: "#radios" },
        { label: "Speakers", href: "#speakers" },
        { label: "Repairs", href: "#repairs" },
      ]}
      name="The Kitchen Radio"
      line="One dial finds the station, one sets how loud. You can work both with flour on your hands."
      price={129}
      colors={[
        { id: "terracotta", name: "Terracotta", tone: "#d4532f", pictures: pictures("terracotta", "red"), cut: "/art/radio-terracotta-cut.webp" },
        { id: "sage", name: "Sage", tone: "#93b096", pictures: pictures("sage", "green"), cut: "/art/radio-sage-cut.webp", stock: 3 },
        { id: "chalk", name: "Chalk", tone: "#efe6d3", pictures: pictures("chalk", "white"), cut: "/art/radio-chalk-cut.webp", stock: 0, back: "in the middle of January" },
      ]}
      delivery={{ cutoff: 16, days: 2, zone: "Europe/Lisbon", closed: ["12-25", "01-01"] }}
      promises={[
        { icon: <ArrowRotateAnticlockwiseIcon />, text: "Thirty days to change your mind. We pay the way back." },
        { icon: <ShieldCheckIcon />, text: "Two years of guarantee." },
        { icon: <WrenchIcon />, text: "Four screws, no glue. We sell every part." },
      ]}
      details={[
        { title: "In the box", text: "The radio with its strap, two AA batteries, and a USB-C cable of 1.5 m." },
        { title: "What it plays", text: "FM, DAB+, and anything your phone sends over Bluetooth. Headphones go in the side." },
        { title: "Size and weight", text: "13.6 cm wide, 8.4 cm tall and 4.2 cm deep, without the strap. It weighs 410 g with batteries." },
      ]}
      around={{
        title: "Turn it around",
        text: "The back is part of it too. This one is Terracotta. The others only differ in color.",
        src: [
          { src: "/art/radio.webm", type: 'video/webm; codecs="vp9"' },
          { src: "/art/radio.mp4", type: "video/mp4" },
        ],
        poster: "/art/radio.webp",
        stops: [
          { at: 0, label: "Front", text: "One dial to find something, one for how loud.", pin: [65.5, 46.5] },
          { at: 60, label: "Strap", text: "Harness leather, sewn by hand.", pin: [34.4, 33] },
          { at: 180, label: "Back", text: "Two AA batteries, behind a door that any coin opens.", pin: [50, 57] },
          { at: 290, label: "Plugs", text: "Headphones, and USB-C for the days you stay in.", pin: [59.5, 64] },
        ],
      }}
      size={{ title: "Is there room next to the kettle?", text: "This is as big as it really is. Put something next to it that you know, or hold your bank card against the screen to make it exact.", width: 144.6, height: 105.2 }}
      ratings={[41, 14, 5, 3, 1]}
      reviews={[
        { name: "Amara O.", stars: 5, date: "2026-11-18", color: "Sage", title: "There is no manual, and nobody missed it", text: "My grandmother had it playing before I found the batteries. She turns the big one, it finds a voice, she stops. That was all the teaching it took." },
        { name: "Jonas B.", stars: 4, date: "2026-11-02", color: "Terracotta", title: "Warm, not loud", text: "Voices sound like people in the room. It will not fill a party, and I do not think it wants to." },
        { name: "Pete L.", stars: 2, date: "2026-10-21", color: "Terracotta", title: "The saw wins", text: "A lovely thing, but too quiet for a workshop. They took it back without a single question, so two stars and no hard feelings." },
        { name: "Priya N.", stars: 5, date: "2026-10-09", color: "Chalk", title: "A knob, finally", text: "I bake. My phone and I have been through a lot. Now I turn the volume with the back of my hand." },
        { name: "Elif K.", stars: 4, date: "2026-09-27", color: "Sage", title: "Three weeks of breakfasts on one set of batteries", text: "I would have liked a small light on the dial for the winter mornings. Everything else is right." },
      ]}
      checkout="#checkout"
      {...props}
    />
  );
}
