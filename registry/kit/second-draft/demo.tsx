import { SecondDraft, type SecondDraftProps } from "@/components/ui/second-draft";

const drafts = ["Dear neighbour, your rooster is too loud.", "Dear neighbour, your rooster is very punctual.", "Dear neighbour, your rooster is very punctual. Coffee?"];

export default function SecondDraftDemo(props: Partial<SecondDraftProps>) {
  return (
    <div className="grid min-h-svh place-items-center p-6">
      <div className="w-full max-w-3xl">
        <h2 className="text-[clamp(2.25rem,6.4vw,4.5rem)] leading-[1.08] font-semibold tracking-[-0.035em]">
          <SecondDraft drafts={drafts} {...props} />
        </h2>
        <p className="mt-8 max-w-[44ch] text-lg leading-7 text-muted-foreground">Notes keeps every version, so the first one never has to be sent.</p>
      </div>
    </div>
  );
}
