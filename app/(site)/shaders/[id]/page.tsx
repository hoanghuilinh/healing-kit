import type { Metadata } from "next";
import Link from "next/link";

import { PropsTable } from "@/components/site/props-table";
import { ShaderBench, StarterBench } from "@/components/site/shader-bench";
import { ShaderCard } from "@/components/site/shader-card";
import { StructuredData } from "@/components/site/structured-data";
import { catalog } from "@/lib/catalog";
import type { Control } from "@/lib/controls";
import { highlight } from "@/lib/highlight";
import { shaderData, share } from "@/lib/seo";
import { originalOf, shaderDetail, shaderEntry, shaderGroups, shaders, shaderSize } from "@/lib/shaders";

export const dynamicParams = false;
export const generateStaticParams = () => shaders.map(({ id }) => ({ id }));

type Props = PageProps<"/shaders/[id]">;
const find = (id: string) => shaders.find((shader) => shader.id === id)!;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const shader = find((await params).id);
  return { title: `${shader.title} shader for React`, description: `${shader.description} Tune it, then copy the code or install it with the shadcn CLI.`, ...share(`/shaders/${shader.id}`, `shader-${shader.id}`, `${shader.title}, ${shader.kind}`) };
}

export default async function ShaderPage({ params }: Props) {
  const shader = find((await params).id);
  const { uses, controls, spots, tag, props, code, usage, usageTag, mix, live } = shaderDetail(shader.id);
  const [codeHtml, usageHtml] = await Promise.all([highlight(code, spots, tag, live?.parts), highlight(usage, {}, usageTag)]);
  const Bench = live ? StarterBench : ShaderBench;
  const group = shaderGroups[shader.group];
  const same = shaders.filter((other) => other.group === shader.group && other.id !== shader.id);
  const common = (other: (typeof shaders)[number]) => other.tags.filter((word) => shader.tags.includes(word)).length;
  const related = [...same].sort((a, b) => common(b) - common(a)).slice(0, 4);

  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pb-32 md:px-10 lg:pt-8">
      <StructuredData data={shaderData(shader)} />
      <Bench
        data={{
          entry: { ...shaderEntry(shader), slug: shader.slug, description: shader.description, groupTitle: group.title },
          facts: `WebGPU, ${shaderSize(shader.id)} plus an engine of about 300 KB that loads after the page`,
          src: shader.src,
          film: shader.film,
          turns: shader.scene === "cut",
          hint: shader.scene === "press" ? "Press anywhere on it." : shader.pointer || shader.scene === "pointer" ? "Move your pointer over it." : undefined,
          controls,
          code,
          codeHtml,
          spots,
          tag,
          usage,
          usageHtml,
          usageTag,
          parts: uses.map((slug) => ({ slug, title: catalog.find((entry) => entry.slug === slug)!.title })),
          mix,
          live,
        }}
      >
        <div className="space-y-6">
          <PropsTable name={`${shader.own}Props`} props={props} />
          <Moving controls={controls} />
        </div>
      </Bench>

      <p className="mt-6 max-w-2xl text-label text-muted-foreground">
        {shader.origin ? (
          <>All of this shader is in the file, so any line of it is yours to change, here or in your project. It grew out of <a href={originalOf(shader)} className="text-foreground underline underline-offset-4">{shader.origin}</a>, an example that Shader Effects Inc. wrote for their Shaders library. Both are MIT licensed.</>
        ) : (
          <>The shader itself is <a href={originalOf(shader)} className="text-foreground underline underline-offset-4">{shader.own.replace(/Shader$/, "")}</a> from the Shaders library by Shader Effects Inc. The file around it, the pictures and the settings were made for this kit. Both are MIT licensed.</>
        )}
      </p>

      {related.length > 0 && (
        <section aria-labelledby="related" className="relative mt-24">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <h2 id="related" className="text-title font-medium">More in {group.title}</h2>
            <Link href={`/shaders?group=${shader.group}`} className="inline-flex min-h-11 items-center text-body underline-offset-4 hover:underline">
              All {same.length + 1} in {group.title}
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 sm:gap-x-8 lg:grid-cols-4">
            {related.map((other) => (
              <ShaderCard key={other.id} entry={shaderEntry(other)} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

const CODE = "font-mono text-foreground";
/** What else a number or a place can be. The settings next to the picture write all of this by themselves. */
function Moving({ controls }: { controls: Control[] }) {
  const movable = (type: Control["type"]) => controls.some((c) => c.type === type && !c.still && !c.preview);
  const [numbers, places] = [movable("range"), movable("point")];
  if (!numbers && !places) return null;
  return (
    <p className="max-w-3xl text-label text-muted-foreground">
      {numbers && (
        <>
          A number can move by itself, <code className={CODE}>{'{ type: "auto-animate", mode: "ping-pong", outputMin: 0, outputMax: 1 }'}</code>, or with the pointer, <code className={CODE}>{'{ type: "mouse", axis: "x", outputMin: 0, outputMax: 1 }'}</code>.{" "}
        </>
      )}
      {places && <>A place can follow the pointer: <code className={CODE}>{'{ type: "mouse-position" }'}</code>. </>}
      The marks next to the settings write this for you.
    </p>
  );
}
