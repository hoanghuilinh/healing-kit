import { SaveTheDate, type SaveTheDateProps } from "@/components/ui/save-the-date";

export default function SaveTheDateDemo(props: Partial<SaveTheDateProps>) {
  return (
    <div className="grid min-h-svh place-items-center bg-[#efe8dc] p-5 dark:bg-[#1c1a17]">
      <div className="grid w-full max-w-3xl overflow-hidden rounded-[2rem] bg-card text-card-foreground shadow-sm sm:grid-cols-[2fr_3fr]">
        <img src="/art/arches.webp" alt="White arches with the sky behind them" className="h-52 w-full object-cover sm:h-full" />
        <div className="flex flex-col items-start p-7 sm:px-10 sm:py-14">
          <h2 className="text-5xl leading-[0.95] font-semibold tracking-tight">
            Ines
            <br />
            and Theo
          </h2>
          <p className="mt-6 max-w-xs text-pretty text-muted-foreground">We are getting married, and we would like you to be there. The long invitation comes in spring.</p>
          <p className="mt-6 mb-8 font-medium">
            June 17, 2028
            <br />
            Quinta da Amoreira, Sintra
          </p>
          <SaveTheDate
            event={{
              name: "The wedding of Ines and Theo",
              start: "2028-06-17T16:00:00+01:00",
              end: "2028-06-17T23:30:00+01:00",
              zone: "Europe/Lisbon",
              place: "Quinta da Amoreira, Sintra",
              details: "Come at four, dinner is at seven. There is a bus back to Lisbon at midnight.",
            }}
            {...props}
          />
        </div>
      </div>
    </div>
  );
}
