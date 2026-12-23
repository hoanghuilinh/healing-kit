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

${effects.join("\n\n")}
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
