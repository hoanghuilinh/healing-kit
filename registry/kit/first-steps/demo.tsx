import { FirstSteps, type FirstStepsProps } from "@/components/ui/first-steps";

const link = "inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50";

export default function FirstStepsDemo(props: Partial<FirstStepsProps>) {
  return (
    <div className="flex min-h-svh items-start justify-center p-6 pt-[max(1.5rem,10svh)]">
      <FirstSteps
        title="Open your stall"
        defaultDone={["name"]}
        steps={[
          { id: "name", title: "Name the stall", text: "People see this on the map and on the receipt." },
          {
            id: "photo",
            title: "Add a photo of the table",
            time: "1 min",
            text: "Daylight, from the front, with something on it.",
            action: (
              <a href="#photo" className={link}>
                Add a photo
              </a>
            ),
          },
          {
            id: "price",
            title: "Price three things",
            time: "3 min",
            text: "Three is enough for the first Saturday. You can change them on the day.",
            action: (
              <a href="#prices" className={link}>
                Set prices
              </a>
            ),
          },
          {
            id: "day",
            title: "Pick a Saturday",
            time: "1 min",
            text: "Corner spots go first.",
            action: (
              <a href="#days" className={link}>
                See free days
              </a>
            ),
          },
        ]}
        {...props}
      />
    </div>
  );
}
