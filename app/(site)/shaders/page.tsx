import type { Metadata } from "next";

import { ShaderBrowser } from "@/components/site/shader-browser";
import { share } from "@/lib/seo";
import { shaderEntry, shaders } from "@/lib/shaders";

export const metadata: Metadata = {
  title: `${shaders.length} free WebGPU shaders for React`,
  description: "Free shaders for React: moving backgrounds, glass and chrome, print looks, distortions, blurs and transitions. Try one on your own picture, tune it, then copy the code.",
  ...share("/shaders", "shaders", "A wall of framed shaders"),
};

export default function ShadersPage() {
  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pt-4 md:px-10 md:pt-8">
      <h1 className="text-title font-medium">Shaders</h1>
      <p className="mt-3 max-w-2xl text-body text-pretty text-muted-foreground">
        {shaders.length} effects that run on the graphics card. Open one, try it on your own picture, tune it and take the code. Drawn by <a href="https://github.com/shader-effects-inc/shaders" className="text-foreground underline underline-offset-4">Shaders</a> from Shader Effects Inc.
      </p>
      <ShaderBrowser entries={shaders.map(shaderEntry)} />
    </main>
  );
}
