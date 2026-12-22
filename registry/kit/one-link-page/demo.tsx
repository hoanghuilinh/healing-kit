import { CalendarIcon, EnvelopeIcon, LocationIcon, MusicNoteIcon, PaperPlaneIcon } from "@healing-icons/react";

import { OneLinkPage, type LinkTile, type OneLinkPageProps } from "@/components/ui/one-link-page";

const tiles: LinkTile[] = [
  { title: "The green one is back", note: "Twelve of them, no two alike", href: "#shop", image: "/art/vase.webp", color: "#e8b98a", size: "big" },
  { title: "Saturday class", note: "At ten, clay included", href: "#class", icon: <CalendarIcon />, color: "#ee7a52", ink: "#1c1917" },
  { title: "Quay 4", note: "Tuesday to Saturday", href: "#visit", icon: <LocationIcon />, color: "#f3d08a", ink: "#1c1917" },
  { title: "What plays while we work", note: "41 songs, in no order", href: "#music", icon: <MusicNoteIcon />, color: "#0f4a49", ink: "#ffffff", size: "wide" },
  { title: "Cups", note: "They fit your hand", href: "#cups", image: "/art/cup.webp", color: "#4f8b8d" },
  { title: "A letter, four times a year", href: "#letter", icon: <EnvelopeIcon />, color: "#cfdcd3", ink: "#1c1917" },
  { title: "Two hundred ways to be red", note: "Our glaze tests, all of them", href: "#glaze", image: "/art/silk.webp", color: "#c4543c", size: "wide" },
  { title: "Shapes for small hands", note: "Classes from age six", href: "#kids", image: "/art/blocks.webp", color: "#2b5c93", size: "wide" },
  { title: "Write to us", note: "Somebody reads it", href: "#write", icon: <PaperPlaneIcon />, color: "#23284a", ink: "#ffffff" },
];

export default function OneLinkPageDemo(props: Partial<OneLinkPageProps>) {
  return <OneLinkPage name="Halfday Pottery" line="Two people, one kiln, and a shop by the water." face="/art/stones.webp" address="https://halfday.example" tiles={tiles} {...props} />;
}
