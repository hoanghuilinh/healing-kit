import { DocsPage, type DocsPageProps } from "@/components/ui/docs-page";
import { Fill, YourNameHere } from "@/components/ui/your-name-here";

const slug = (text: string) => text.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

export default function DocsPageDemo(props: Partial<DocsPageProps>) {
  return (
    <DocsPage
      brand="Breadbin"
      here="#first-page"
      tab="pnpm"
      chapters={[
        {
          title: "Start here",
          pages: [
            { title: "What Breadbin does", href: "#what-it-does" },
            { title: "Put your first page online", href: "#first-page", words: ["install", "setup", "get started"] },
            { title: "Words we use", href: "#words" },
          ],
        },
        {
          title: "Write",
          pages: [
            { title: "Pages and folders", href: "#pages", words: ["markdown", "structure"] },
            { title: "Pictures", href: "#pictures", words: ["images"] },
            { title: "Drafts", href: "#drafts", words: ["unpublished"] },
            { title: "Lists that sort themselves", href: "#lists", words: ["collections", "blog"] },
          ],
        },
        {
          title: "Share",
          pages: [
            { title: "Your own address", href: "#address", words: ["domain", "dns"] },
            { title: "A page for a few people", href: "#private", words: ["password", "private"] },
            { title: "On paper", href: "#paper", words: ["print", "pdf"] },
          ],
        },
        {
          title: "When something is off",
          pages: [
            { title: "Messages and what they mean", href: "#messages", words: ["errors"] },
            { title: "Ask a person", href: "#ask", words: ["support", "help"] },
          ],
        },
      ]}
      title="Put your first page online"
      lead={<p>From an empty folder to a page you can send to a friend. There are four steps, and it still works if you stop after three.</p>}
      blanks={{
        folder: { label: "folder name", value: "kitchen-notes", tidy: slug },
        greeting: { label: "a title", value: "Hello from the kitchen" },
        address: { label: "your address", tidy: slug },
      }}
      parts={[
        {
          id: "need",
          title: "What you need",
          content: (
            <>
              <p>
                Node 22 or newer, and a text editor you like. Not sure what you have? This prints the number:
              </p>
              <YourNameHere code="node --version" />
            </>
          ),
        },
        {
          id: "folder",
          title: "Make the folder",
          step: true,
          content: (
            <>
              <p>Pick a name. Write over the yellow one below, and every command on this page changes with it.</p>
              <YourNameHere
                code={{
                  pnpm: "pnpm create breadbin {{folder}}\ncd {{folder}}\npnpm install",
                  npm: "npm create breadbin@latest {{folder}}\ncd {{folder}}\nnpm install",
                  yarn: "yarn create breadbin {{folder}}\ncd {{folder}}\nyarn install",
                  bun: "bun create breadbin {{folder}}\ncd {{folder}}\nbun install",
                }}
              />
              <p>
                It asks one question: whether you want an example to look at. Say yes the first time.
              </p>
            </>
          ),
        },
        {
          id: "write",
          title: "Write something",
          step: true,
          content: (
            <>
              <p>
                Open <code>pages/index.md</code> in your editor and replace what is there. The part between the lines is for the browser tab. The rest is your page.
              </p>
              <YourNameHere code={"---\ntitle: {{greeting}}\n---\n\nThe kettle is on. Come in."} />
            </>
          ),
        },
        {
          id: "see",
          title: "See it",
          step: true,
          content: (
            <>
              <YourNameHere code={{ pnpm: "pnpm dev", npm: "npm run dev", yarn: "yarn dev", bun: "bun dev" }} />
              <p>
                Now <code>localhost:4321</code> shows your page. Save the file and the page follows, so keep the two next to each other. Only you can see it so far.
              </p>
            </>
          ),
        },
        {
          id: "online",
          title: "Put it online",
          step: true,
          content: (
            <>
              <p>
                Choose an address. <Fill name="address" /> is free if nobody took it before you, and you can bring <a href="#address">your own</a> later.
              </p>
              <YourNameHere
                code={{
                  pnpm: "pnpm breadbin publish --to {{address}}\n# https://{{address}}.example.com",
                  npm: "npx breadbin publish --to {{address}}\n# https://{{address}}.example.com",
                  yarn: "yarn breadbin publish --to {{address}}\n# https://{{address}}.example.com",
                  bun: "bunx breadbin publish --to {{address}}\n# https://{{address}}.example.com",
                }}
              />
              <p>That is all of it. Run the same line again whenever you change something.</p>
            </>
          ),
        },
        {
          id: "off",
          title: "If something is off",
          content: (
            <>
              <p>
                <strong className="font-semibold">Port 4321 is taken.</strong> Another folder is still running. Close that terminal, or add <code>--port 4322</code>.
              </p>
              <p>
                <strong className="font-semibold">The page is empty.</strong> There is usually a line missing under the title. It needs both rows of dashes.
              </p>
            </>
          ),
        },
      ]}
      edited="Last changed on 3 June, after Omar got stuck on step two."
      {...props}
    />
  );
}
