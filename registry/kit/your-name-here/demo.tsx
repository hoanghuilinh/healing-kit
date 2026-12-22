import { Blanks, YourNameHere, type YourNameHereProps } from "@/components/ui/your-name-here";

const slug = (text: string) => text.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
const blanks = {
  folder: { label: "project name", value: "paper-planes", tidy: slug },
  town: { label: "your address", tidy: slug },
};

export default function YourNameHereDemo(props: Partial<YourNameHereProps>) {
  return (
    <Blanks blanks={blanks} tab="pnpm">
      <div className="mx-auto grid min-h-svh max-w-2xl grid-cols-[minmax(0,1fr)] content-center gap-8 p-5 sm:p-10">
        <div>
          <h2 className="mb-3 text-lg font-semibold tracking-tight">Make a project</h2>
          <YourNameHere
            code={{
              pnpm: "pnpm create breadbin {{folder}}\ncd {{folder}}\npnpm dev",
              npm: "npm create breadbin@latest {{folder}}\ncd {{folder}}\nnpm run dev",
              yarn: "yarn create breadbin {{folder}}\ncd {{folder}}\nyarn dev",
              bun: "bun create breadbin {{folder}}\ncd {{folder}}\nbun dev",
            }}
            {...props}
          />
        </div>
        <div>
          <h2 className="mb-3 text-lg font-semibold tracking-tight">Give it an address</h2>
          <YourNameHere code={'// breadbin.config.js\nexport default {\n  title: "{{folder}}",\n  address: "https://{{town}}.example.com",\n};'} />
        </div>
      </div>
    </Blanks>
  );
}
