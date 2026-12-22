import { ChangelogPage, type ChangelogPageProps } from "@/components/ui/changelog-page";

const releases = [
  {
    version: "3.1",
    date: "2026-06-03",
    title: "Drafts you can send around",
    lead: "A draft now has an address of its own. Send it to two people, get it back with notes, and nobody else finds it.",
    added: [
      <>
        <code>breadbin share</code> gives you the link. It stops working after a week, or when you publish.
      </>,
      "Notes from readers show up next to the line they are about.",
    ],
    better: ["Folders with thousands of pages open right away. The rest is read while you look around."],
    fixed: ["A date in the future no longer pushes a page to the top of every list.", "Two pictures with the same name in different folders stay two pictures."],
  },
  {
    version: "3.0",
    date: "2026-04-14",
    title: "One file for all settings",
    lead: "Settings lived in three places. Now they live in one. It is the only big move this year.",
    act: [
      <>
        Run <code>breadbin tidy</code>. It puts your settings in <code>breadbin.config.js</code> and shows you what it moved.
      </>,
      "Get Node 22 or newer. Version 20 is no longer enough.",
    ],
    added: ["A page can ask for a password."],
    better: ["Messages say which line is wrong, and what would be right."],
    fixed: ["Folders may start with a number again."],
  },
  {
    version: "2.7",
    date: "2026-02-27",
    title: "A version for paper",
    lead: "Every page prints well now: no menus, links written out, and no picture cut in half.",
    added: [
      <>
        <code>breadbin print</code> makes a PDF of one page or of the whole folder.
      </>,
    ],
    fixed: ["The search finds words with accents when you type them without.", "Wide tables scroll on a phone."],
  },
  {
    version: "2.6",
    date: "2026-01-20",
    title: "Pictures look after themselves",
    lead: "Drop in a picture of any size. The page gets the right one for each screen.",
    picture: { src: "/art/stones.webp", alt: "Smooth stones stacked on a beach" },
    act: [
      <>
        Rename the folder <code>static</code> to <code>public</code>.
      </>,
    ],
    added: ["Descriptions for people who cannot see the picture, asked for once and kept with the file."],
    fixed: ["Photos from a phone are no longer on their side."],
  },
  {
    version: "2.5",
    date: "2025-12-02",
    title: "Lists that sort themselves",
    lead: "Give a folder an order, by date, by name or by hand, and its list follows.",
    added: ["Lists by date, by name or by hand.", "Next and previous at the end of a page, in the same order."],
    fixed: ["An empty folder no longer stops everything."],
  },
  {
    version: "2.4",
    date: "2025-10-17",
    title: "A quieter start",
    better: ["The first run asks one question instead of six."],
    fixed: ["The clock in the corner no longer goes backwards in October."],
  },
];

export default function ChangelogPageDemo(props: Partial<ChangelogPageProps>) {
  return (
    <ChangelogPage
      brand="Breadbin"
      links={[
        { label: "Docs", href: "#docs" },
        { label: "By email", href: "#email" },
      ]}
      releases={releases}
      since="2.6"
      upgrade={(version) => `pnpm add breadbin@${version}`}
      {...props}
    />
  );
}
