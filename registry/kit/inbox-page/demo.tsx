import { InboxPage, type InboxPageProps } from "@/components/ui/inbox-page";

const letters = [
  { id: "keys", from: "Hạnh Lê", email: "hanh@example.com", subject: "The keys are under the blue pot", time: "8:40", unread: true, body: ["We left early to miss the traffic, so you will not see us. The keys are under the blue pot, not the green one. The green one is a trap for my brother.", "There is bread, and the good butter is behind the bad butter. Feed the cat once. She will say it was zero times.", "The heating makes a noise like a small ship at about three in the morning. That is normal."] },
  { id: "print", from: "Print Room", email: "hello@print.example", subject: "Your proofs are ready to look at", time: "8:12", unread: true, body: ["The first proofs came off the press this morning. The blue is a little deeper than on your screen, and we like it that way.", "Come by before Thursday, or tell us to go ahead and we will."] },
  { id: "chairs", from: "Tomas Berg", email: "tomas@example.com", subject: "Six chairs, one table", time: "Yesterday", starred: true, body: ["I measured again. Six chairs fit if two of them are friends.", "If you want eight, we could make the table round. Nobody loses a corner that way."] },
  { id: "choir", from: "Tuesday Choir", email: "choir@example.com", subject: "New room, same songs", time: "Yesterday", body: ["The old room has a leak, so we are in the library until March. They asked us to be quiet, which is funny.", "Bring your own cup."] },
  { id: "seeds", from: "Ada Moreau", email: "ada@example.com", subject: "What to plant in a cold spring", time: "Monday", body: ["Peas do not mind. Neither do radishes. Everything else should wait for you to stop wearing a coat.", "I put some seeds in the post. The envelope says beans, but it is not beans."] },
  { id: "bike", from: "Corner Cycles", email: "shop@example.com", subject: "Your bicycle feels better", time: "Monday", body: ["New chain, new brakes, and we found your glove. You can pick it up until six."] },
];

export default function InboxPageDemo(props: Partial<InboxPageProps>) {
  return <InboxPage name="Letters" letters={letters} {...props} />;
}
