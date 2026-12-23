import { ResumePage, type ResumePageProps } from "@/components/ui/resume-page";

export default function ResumePageDemo(props: Partial<ResumePageProps>) {
  return (
    <ResumePage
      name="Ida Moreau"
      role="Lighting designer for stage and opera"
      intro="I make light for rooms where people sit in the dark together. Most of my work starts with taking lamps away, until the ones that are left have something to say."
      contacts={[{ label: "ida@example.com", href: "mailto:ida@example.com" }, { label: "idamoreau.example", href: "#site" }, { label: "Ghent, Belgium" }]}
      work={[
        {
          from: "2021-06",
          title: "Lighting designer",
          place: "Own studio, Ghent",
          text: "Eleven productions so far, from a puppet play for forty people to an opera for two thousand.",
          points: ["Lit The Keeper of the Tide with nine lamps and one mirror.", "Moved three touring shows to LED, which took a whole van off the road.", "Draw every plan so that a house crew can hang it without me."],
          skills: ["Light plots", "Moving lights", "Drawing", "Budgets"],
        },
        {
          from: "2018-10",
          title: "Teacher, evening class",
          place: "School of Stage Arts, Ghent",
          text: "One evening a week, twelve people, one dark room.",
          points: ["Built a desk out of kitchen dimmers, so nobody is afraid of the real one."],
          skills: ["Teaching", "Light plots", "Lighting desks"],
        },
        {
          from: "2016-09",
          to: "2021-05",
          title: "Head of lighting",
          place: "Halm Theatre, Ghent",
          text: "Ran a team of six, and the light for about thirty shows a year.",
          points: ["Replaced 240 halogen lamps in one summer, without cancelling a show.", "Started the Monday hour in which actors run the desk."],
          skills: ["Light plots", "Moving lights", "Leading a team", "Electrical safety", "Budgets"],
        },
        {
          from: "2013-08",
          to: "2016-08",
          title: "Lighting technician",
          place: "Small Stage, Utrecht",
          text: "Hung, focused and repaired everything that shines.",
          points: ["Wrote the checklist the house still uses before it lets people in."],
          skills: ["Lighting desks", "Moving lights", "Electrical safety"],
        },
      ]}
      studies={[
        { from: "2011-09", to: "2013-07", title: "Master in scenography", place: "Academy of Stage and Space, Utrecht", text: "Final work: a play lit only by what the actors carry.", skills: ["Drawing", "Light plots"] },
        { from: "2007-09", to: "2010-07", title: "Bachelor in architecture", place: "College of Building Arts, Ghent", text: "Learned that a window is a lamp with opinions.", skills: ["Drawing"] },
      ]}
      lists={[
        { title: "Languages", lines: [{ label: "French", text: "first language" }, { label: "Dutch", text: "fluent" }, { label: "English", text: "fluent" }, { label: "German", text: "enough for a rehearsal" }] },
        { title: "Prizes", lines: [{ label: "Young Light", text: "Low Countries Festival, 2019" }, { label: "Best design", text: "Harbour Stage Awards, 2024" }] },
      ]}
      {...props}
    />
  );
}
