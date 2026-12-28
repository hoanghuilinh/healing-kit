import type { Metadata } from "next";
import Link from "next/link";

import { CopyButton } from "@/components/site/copy-button";
import { InstallLine } from "@/components/site/install-line";
import { share } from "@/lib/seo";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "How to install",
  description: "Copy a component into your project or install it with the shadcn CLI. What you need, what each file does, and what the license allows.",
  ...share("/docs"),
};

const UTILS = `import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}`;

const section = "scroll-mt-8 border-t py-10 md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:gap-x-10";
const heading = "text-lead font-medium max-md:mb-4";
const body = "max-w-2xl space-y-4 text-body text-pretty";
const code = "font-mono text-label";
const link = "underline underline-offset-4";

function Snippet({ name, text }: { name: string; text: string }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-card shadow-work">
      <div className="flex h-12 items-center border-b pr-1.5 pl-5">
        <span className="truncate font-mono text-label text-muted-foreground">{name}</span>
        <CopyButton text={text} label="Copy" className="ml-auto h-11 rounded-full px-4 text-label hover:bg-secondary" />
      </div>
      <pre tabIndex={0} role="region" aria-label={name} className="overflow-x-auto p-5 font-mono text-label leading-relaxed">{text}</pre>
    </div>
  );
}

export default function DocsPage() {
  return (
    <main id="main" className="mx-auto max-w-[96rem] px-5 pt-4 md:px-10 md:pt-8">
      <h1 className="text-title font-medium">How to install</h1>
      <p className="mt-4 mb-12 max-w-2xl text-lead text-pretty text-muted-foreground">Each component is one file that you own, and there is nothing to sign up for.</p>

      <section aria-labelledby="cli" className={section}>
        <h2 id="cli" className={heading}>With the shadcn CLI</h2>
        <div className={body}>
          <p>In a project that already uses shadcn, run one command. The CLI puts the file in <code className={code}>components/ui</code> and installs what it needs.</p>
          <InstallLine slug="hold-to-confirm" />
          <p>
            No shadcn in the project yet? Run <code className={code}>npx shadcn@latest init</code> first. It works with Next.js, Vite, React Router, TanStack Start and Astro.
          </p>
          <p>Settings you changed on a component page are not part of the command. Use Copy code to take those with you.</p>
        </div>
      </section>

      <section aria-labelledby="copy" className={section}>
        <h2 id="copy" className={heading}>By copying the code</h2>
        <div className={body}>
          <p>
            Open a component, press Copy code, and paste it into <code className={code}>components/ui</code> under the file name shown above the code. If it needs a package, the install command is next to the button.
          </p>
          <p>Components share one small helper. If your project has shadcn, you already have it. If not, install <code className={code}>clsx</code> and <code className={code}>tailwind-merge</code>, then add this file:</p>
          <Snippet name="lib/utils.ts" text={UTILS} />
        </div>
      </section>

      <section aria-labelledby="needs" className={section}>
        <h2 id="needs" className={heading}>What your project needs</h2>
        <div className={body}>
          <p>React 19, Tailwind CSS v4 and TypeScript. The <code className={code}>@/</code> path has to point at the root of your source code, as shadcn sets it up.</p>
          <p>Colors come from the standard shadcn tokens, such as <code className={code}>background</code>, <code className={code}>primary</code> and <code className={code}>muted</code>. Your theme applies as soon as you paste, in light and in dark.</p>
        </div>
      </section>

      <section aria-labelledby="shaders" className={section}>
        <h2 id="shaders" className={heading}>Shaders</h2>
        <div className={body}>
          <p>
            <Link href="/shaders" className={link}>Shaders</Link> install the same way. Each one is a short file that draws with the <a href="https://github.com/shader-effects-inc/shaders" className={link}>shaders</a> package by Shader Effects Inc., inside a small frame called Shader Stage that the command brings along.
          </p>
          <InstallLine slug="mesh-gradient-shader" />
          <p>
            The package is about 300 KB, so load the shader after the rest of your page. The Usage tab of every shader shows how with <code className={code}>React.lazy</code>, and <code className={code}>next/dynamic</code> does the same in Next.js. Give it a height, because a shader has no size of its own.
          </p>
          <p>
            Shaders need WebGPU. Current versions of Chrome, Edge and Safari have it, except on some Linux and older Android devices. Firefox has it on Windows and on Macs with Apple silicon. The WebGPU group keeps <a href="https://github.com/gpuweb/gpuweb/wiki/Implementation-Status" className={link}>the full list</a>. Where it is missing, the picture in <code className={code}>poster</code> stays in place and nothing on your page breaks.
          </p>
          <p>
            Most numbers can move by themselves or follow the pointer, and so can a position. Press the small mark next to a setting and choose how. In your file the number then reads like this:
          </p>
          <Snippet name="A radius that breathes" text={`radius={{\n  type: "auto-animate",\n  mode: "ping-pong",\n  outputMin: 0.4,\n  outputMax: 0.8,\n}}`} />
          <p>
            Sizes and positions follow the frame, so a shader looks alike on a phone and on a wide screen. When something has to stay the same instead, press the ruler next to it. The file then says <code className={code}>{`radius="120px"`}</code>, and a position becomes the distance from the edge or corner named in <code className={code}>origin</code>.
          </p>
          <p>
            The materials, such as <Link href="/shaders/glass" className={link}>Glass</Link> and <Link href="/shaders/chrome" className={link}>Chrome</Link>, can take a shape of yours: a logo as an SVG, or a 3D model as a <code className={code}>.glb</code> file. Drop it on the picture to see it. For your page, put the file where your images are and write its address in the code.
          </p>
          <p>
            To put several on top of each other, open the <Link href="/shaders/mix" className={link}>Shader Mixer</Link>. It gives you the whole stack as one file. Inside it is one Shader Stage with the shaders as <code className={code}>layers</code>, the lowest one first, and an effect such as Halftone or Twirl works on everything before it. Pick a layer to move, scale and turn it right on the picture, let one layer mask another, or put an effect around a few layers so it leaves the rest alone.
          </p>
          <p>
            To write a shader of your own, begin with one of the <Link href="/shaders?group=starters" className={link}>Starters</Link>. All of their shader code is in the file, short enough to read in one sitting. Press Edit the code and the picture follows what you type. When something does not compile, the page says what is wrong and in which line, and if there is only one way to put it right, Fix it does that for you.
          </p>
          <p>Shader Stage also holds the shader still for people who ask for less motion, stops it when it leaves the screen, and turns off the usage data that the package sends by default.</p>
        </div>
      </section>

      <section aria-labelledby="motion" className={section}>
        <h2 id="motion" className={heading}>Motion and accessibility</h2>
        <div className={body}>
          <p>Every component with motion has a still version for people who ask their system for less of it, and stops when it leaves the screen. Anything you can click also works from the keyboard and by touch.</p>
          <p>
            Found one that does not? <a href={`${REPO_URL}/issues/new`} className={link}>Report it on GitHub</a> with the name of the component and your browser.
          </p>
        </div>
      </section>

      <section aria-labelledby="license" className={section}>
        <h2 id="license" className={heading}>License</h2>
        <div className={body}>
          <p>MIT. Use the components in personal, client and commercial work, change them as you like, and credit us only if you want to.</p>
          <p>
            Some components began with an idea from another library. Each page says which one, the shaders are the work of Shader Effects Inc., and code we adapted is listed in the <a href={`${REPO_URL}/blob/main/THIRD_PARTY_NOTICES.md`} className={link}>third-party notices</a>.
          </p>
          <p>
            Need plain buttons, inputs and a full design system? That is <a href="https://healing-ui.vercel.app" className={link}>Healing UI</a>. Ready to look around? <Link href="/components" className={link}>Browse the components</Link>.
          </p>
        </div>
      </section>
    </main>
  );
}
