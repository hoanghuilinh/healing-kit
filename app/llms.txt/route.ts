import { catalog, categories, type Category } from "@/lib/catalog";
import { sets } from "@/lib/sets";
import { groupKeys, shaderGroups, shaders } from "@/lib/shaders";
import { command, REPO_URL, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** Mục lục cho trợ lý AI viết code: có gì, dùng khi nào, cài bằng lệnh nào. */
export function GET() {
  const groups = (Object.keys(categories) as Category[]).map((key) => {
    const list = catalog.filter((entry) => entry.category === key).map(({ slug, title, kind, description }) => `- [${title}](${SITE_URL}/components/${slug}): ${kind}. ${description} Install: \`${slug}\``);
    return `## ${categories[key]}\n\n${list.join("\n")}`;
  });
  const effects = groupKeys.map((key) => {
    const list = shaders.filter((shader) => shader.group === key).map(({ id, slug, title, kind, description }) => `- [${title}](${SITE_URL}/shaders/${id}): ${kind}. ${description} Install: \`${slug}\``);
    return `### ${shaderGroups[key].title}: ${shaderGroups[key].line}\n\n${list.join("\n")}`;
  });
  const text = `# Healing Kit

> Free, open source React components for Tailwind CSS v4 and shadcn projects. MIT license.

Install any component by its name: \`${command("<name>")}\`. The file lands in \`components/ui\` and belongs to the project from then on. Components use the standard shadcn color tokens, so they follow the project's theme.

- Source and demo of one component: ${REPO_URL}/tree/main/registry/kit/<name>
- Component code as JSON: ${SITE_URL}/r/<name>.json
- How to install: ${SITE_URL}/docs

## Sets, by what is being made

${sets.map(({ title, items }) => `- ${title}: \`${items.map(({ entry }) => entry.slug).join(" ")}\``).join("\n")}

${groups.join("\n\n")}

## Shaders

They run on WebGPU through the \`shaders\` package (MIT, Shader Effects Inc.), about 300 KB, so import them with \`React.lazy\` or \`next/dynamic\`. Give the component a height, for example \`className="h-96"\`. Without WebGPU the \`poster\` stays in place. Text and other content go in as children, on top.

To combine several, link to the Shader Mixer: \`${SITE_URL}/shaders/mix?mix=aurora.fluted-glass.film-grain&3.strength=0.2&bg=070a1c\`. \`mix\` holds the names from the lowest layer up, \`3.strength\` sets a prop of the third one, colors have no \`#\`, and \`bg\` is the color behind them. The page writes the stack out as one React component.

Any layer can be moved, scaled and turned: \`2.place=0.3+0.5&2.grow=1.5&2.turn=20\`. One layer can mask another: \`2.mask=3&3.off=1\` shows the second one only inside the third, and \`2.maskType\` takes \`alphaInverted\`, \`luminance\` or \`luminanceInverted\`.

Most numbers can move, in a link (on the page of one shader too, without the number of the layer) and in code:

- Back and forth: \`strength=swing+0.2+0.6\`, in code \`strength={{ type: "auto-animate", mode: "ping-pong", outputMin: 0.2, outputMax: 0.6 }}\`
- Around and around: \`angle=loop+0+360+0.25+linear\`, in code \`{{ type: "auto-animate", mode: "loop", outputMin: 0, outputMax: 360, speed: 0.25, easing: "linear" }}\`. At \`speed\` 1 a round takes 5 seconds
- With the pointer: \`strength=x+0.2+0.6\` from left to right, or \`y\` from top to bottom, in code \`{{ type: "mouse", axis: "x", outputMin: 0.2, outputMax: 0.6 }}\`
- A position that follows the pointer: \`center=follow+0.5+0.5\`, in code \`{{ type: "mouse-position" }}\`

${effects.join("\n\n")}
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
