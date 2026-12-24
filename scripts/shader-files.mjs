// Khuôn của từng file shader. Phần lớn dùng `plainFile`, vài shader có việc riêng nên có khuôn riêng.
const ART = "https://raw.githubusercontent.com/hoanghuilinh/healing-kit/main/public";
export const online = (src) => `${ART}${src}`;

const imports = (names) => [...names].sort((a, b) => a.localeCompare(b)).join(", ");
const frame = (bg) => (bg ? `{cn("${bg}", className)}` : "{className}");
const cn = (bg) => (bg ? 'import { cn } from "@/lib/utils";\n' : "");
const small = (poster) => `/** What is there before the shader is. */\nconst poster = "${poster ?? ""}";\n`;
const last = (own) => `// For React.lazy and next/dynamic, which load the shader engine after the page.\nexport default ${own};\n`;
const FRAME = `Pick<ShaderStageProps, "ref" | "className" | "children" | "paused">`;

export function plainFile({ name, own, look, drawn, poster }) {
  const { src, bg } = look;
  const names = ["ref", "className", "children", "paused", ...(src ? ["src = photo", "alt"] : []), "...look"];
  const props = ["ref={ref}", `className=${frame(bg)}`, "paused={paused}", ...(look.warmup ? [`warmup={${look.warmup}}`] : []), src ? "poster={src}" : "poster={poster}", ...(src ? ["alt={alt}"] : [])];
  return `"use client";

import type { ComponentProps } from "react";
import { ${imports(drawn.used)} } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
${cn(bg)}
${src ? `const photo = "${online(src)}";\n` : small(poster)}
type Look = Omit<ComponentProps<typeof ${name}>, "ref" | "children">;

export interface ${own}Props extends Look, ${FRAME} {${
    src
      ? `
  /** The picture it works on. */
  src?: string;
  /** What the picture shows, if it is more than decoration. */
  alt?: string;
`
      : ""
  }}

/** ${look.about} */
export function ${own}({ ${names.join(", ")} }: ${own}Props) {
  return (
    <ShaderStage
${props.map((p) => `      ${p}`).join("\n")}
      layers={
${drawn.code}
      }
    >
      {children}
    </ShaderStage>
  );
}

${last(own)}`;
}

/** Shader có cả mã trong file: định nghĩa ở trên, một lớp dùng được như mọi lớp của gói shaders, rồi cái khung như mọi file khác. */
export function starterFile({ name, own, look, drawn, starter, poster }) {
  const { src, bg, says } = look;
  const at = name[0].toLowerCase() + name.slice(1);
  const [, notes, imports, body] = /^((?:\/\/.*\n)+)((?:import .*\n)+)\n([^]+)$/.exec(starter.code);
  const { lent, clock } = starter;
  const taken = [...[...drawn.used].filter((tag) => tag !== name), "CustomShader", "type CustomShaderProps", "type ShaderDefinition", ...(lent ? [`type ${lent.from}`] : [])];
  const bare = (text) => text.replace("type ", "");
  const names = ["ref", "className", "children", "paused", ...(says ? [`${says} = ${JSON.stringify(starter.word)}`] : []), ...(src ? ["src = photo", "alt"] : []), "...look"];
  const props = ["ref={ref}", `className=${frame(bg)}`, "paused={paused}", ...(look.warmup ? [`warmup={${look.warmup}}`] : []), src ? "poster={src}" : "poster={poster}", ...(src ? ["alt={alt}"] : [])];
  const fields = [
    ...(says ? ["  /** What it says. A new line is \\n. */", `  ${says}?: string;`] : []),
    ...(src ? [`  /** The picture ${look.under ?? "it works on"}. */`, "  src?: string;", "  /** What the picture shows, if it is more than decoration. */", "  alt?: string;"] : []),
  ];
  return `"use client";

${lent ? 'import type { ComponentProps } from "react";\n' : ""}import { ${taken.sort((a, b) => bare(a).localeCompare(bare(b))).join(", ")} } from "shaders/react";
${imports}
import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
${cn(bg)}
${src ? `const photo = "${online(src)}";\n` : small(poster)}
// Adapted from ${look.origin ?? name}, an example for Shaders: https://github.com/shader-effects-inc/shaders
// Copyright (c) 2026 Shader Effects Inc., MIT license.
//
${notes}${body.replace("export default defineShader(", `const ${at} = defineShader(`)}
/** The props of the shader above${clock ? ", and the speed of its clock" : ""}. Add one up there and it is here too. */
type Settings = typeof ${at} extends ShaderDefinition<infer Props> ? Props${clock ? " & { speed: number }" : ""} : never;
type Look = Omit<CustomShaderProps<Settings>, "src">${lent ? ` &\n  Pick<ComponentProps<typeof ${lent.from}>, ${lent.props.map((prop) => `"${prop}"`).join(" | ")}>` : ""};

/** The shader by itself, to stack with other layers from shaders/react. */
export function ${name}(props: Look) {
  return <CustomShader src={${at}} {...props} />;
}

export interface ${own}Props extends Omit<Look, "children"${says ? ` | "${says}"` : ""}>, ${FRAME} {${fields.length ? `\n${fields.join("\n")}\n` : ""}}

/** ${look.about} */
export function ${own}({ ${names.join(", ")} }: ${own}Props) {
  return (
    <ShaderStage
${props.map((p) => `      ${p}`).join("\n")}
      layers={
${drawn.code}
      }
    >
${says ? `      <span className="sr-only">{${says}}</span>\n` : ""}      {children}
    </ShaderStage>
  );
}

${last(own)}`;
}

/** Chữ vẽ bằng shader không ai đọc được ngoài mắt, nên để thêm một bản cho trình đọc màn hình. */
export function textFile({ name, own, look, drawn, poster }) {
  return `"use client";

import type { ComponentProps } from "react";
import { ${imports(drawn.used)} } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

${small(poster)}
type Look = Omit<ComponentProps<typeof ${name}>, "ref" | "children" | "text" | "color">;

export interface ${own}Props extends Look, ${FRAME} {
  /** What it says. A new line is \\n. */
  text?: string;
}

/** ${look.about} */
export function ${own}({ ref, className, children, paused, text = "Stay\\ngolden", ...look }: ${own}Props) {
  return (
    <ShaderStage
      ref={ref}
      className={cn("${look.bg}", className)}
      paused={paused}
      poster={poster}
      layers={
${drawn.code}
      }
    >
      <span className="sr-only">{text}</span>
      {children}
    </ShaderStage>
  );
}

${last(own)}`;
}

export function videoFile({ name, own, look, drawn }) {
  return `"use client";

import type { ComponentProps } from "react";
import { ${imports(drawn.used)} } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

const film = "${online("/art/one-day-out.webm")}";
const still = "${online("/art/one-day-out.webp")}";

type Look = Omit<ComponentProps<typeof ${name}>, "ref" | "children" | "url">;

export interface ${own}Props extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused" | "poster" | "alt"> {
  /** The video. It plays without sound. */
  src?: string;
}

/** ${look.about} */
export function ${own}({ ref, className, children, paused, src = film, poster = still, alt, ...look }: ${own}Props) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      alt={alt}
      layers={
${drawn.code}
      }
    >
      {children}
    </ShaderStage>
  );
}

${last(own)}`;
}

/** Trình duyệt hỏi quyền camera ngay khi lớp này được gắn vào, nên phải có người bấm nút trước. */
export function webcamFile({ name, own, look, drawn, poster }) {
  return `"use client";

import * as React from "react";
import { ${imports(drawn.used)} } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";
import { cn } from "@/lib/utils";

${small(poster)}
type Look = Omit<React.ComponentProps<typeof ${name}>, "ref" | "children">;

export interface ${own}Props extends Look, ${FRAME} {}

/** ${look.about} */
export function ${own}({ ref, className, children, paused, ...look }: ${own}Props) {
  const [camera, setCamera] = React.useState<"off" | "asking" | "on" | "blocked">("off");
  const button = "h-10 rounded-full bg-white px-5 text-sm font-medium text-black outline-none hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:opacity-60";

  // The browser asks for permission here, after a press, and not when the page opens.
  const turnOn = async () => {
    setCamera("asking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      for (const track of stream.getTracks()) track.stop();
      setCamera("on");
    } catch {
      setCamera("blocked");
    }
  };

  return (
    <ShaderStage
      ref={ref}
      className={cn("${look.bg}", className)}
      paused={paused}
      poster={poster}
      layers={
        camera === "on" && (
${drawn.code.replace(/^/gm, "  ")}
        )
      }
    >
      {camera === "on" ? (
        <button type="button" onClick={() => setCamera("off")} className={cn(button, "absolute right-4 bottom-4")}>
          Turn off the camera
        </button>
      ) : (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 p-6 text-center">
          <button type="button" onClick={turnOn} disabled={camera === "asking"} className={button}>
            Turn on the camera
          </button>
          <p role="status" className="max-w-64 text-sm text-white">
            {camera === "blocked" ? "The browser said no. Allow the camera in the address bar, then try again." : "The picture never leaves this browser."}
          </p>
        </div>
      )}
      {children}
    </ShaderStage>
  );
}

${last(own)}`;
}

/** Lớp này chứa HTML thật, phải bấm và đọc được, nên không đi qua khung ẩn khỏi trình đọc màn hình của Shader Stage. */
export function htmlFile({ name, own, look, drawn }) {
  return `"use client";

import * as React from "react";
import { ${imports([...drawn.used, "Shader"])} } from "shaders/react";

import { cn } from "@/lib/utils";

type Look = Omit<React.ComponentProps<typeof ${name}>, "ref" | "children">;

export interface ${own}Props extends Look, Pick<React.ComponentProps<"div">, "ref" | "className" | "children"> {}

/** ${look.about} */
export function ${own}({ ref, className, children, ...look }: ${own}Props) {
  return (
    <div ref={ref} className={cn("relative isolate overflow-hidden ${look.bg}", className)}>
      <Shader disableTelemetry colorSpace="srgb" className="size-full">
${drawn.code.replace(/^\s*<>\n|\n\s*<\/>$/g, "").replace(/^ {2}/gm, "")}
      </Shader>
    </div>
  );
}

${last(own)}`;
}

/** Chuyển cảnh: ảnh trên cùng nằm trong shader, tiến độ do Shader Cut đưa xuống. */
export function cutFile({ name, own, look, drawn }) {
  const drive = look.drive ?? "progress";
  const both = !look.drive && name !== "SliceWipe";
  return `"use client";

import type { ComponentProps } from "react";
import { ${name} } from "shaders/react";

import { ShaderCut, type ShaderCutProps } from "@/components/ui/shader-cut";

const photo = "${online(look.src)}";

type Look = Omit<ComponentProps<typeof ${name}>, "ref" | "children" | "${drive}"${both ? ' | "invert"' : ""}>;

export interface ${own}Props extends Look, Omit<ShaderCutProps, "cut" | "src"> {
  /** The picture to show. Change it and the old one gives way to the new one. */
  src?: string;${both ? "\n  /** Runs the change the other way round. */\n  invert?: boolean;" : ""}
}

/** ${look.about} */
export function ${own}({ ref, className, children, paused, src = photo, to, progress, duration, alt, ${both ? "invert = false, " : ""}...look }: ${own}Props) {
  return (
    <ShaderCut
      ref={ref}
      className={className}
      paused={paused}
      src={src}
      to={to}
      progress={progress}
      duration={duration}
      alt={alt}
      cut={(top, gone${both ? ", back" : ""}) => (
        <${[name, ...drawn.main.attributes.map((a) => a.text(8)), `${drive}={gone}`, ...(both ? ["invert={back !== invert}"] : [])].join(" ")}>
          {top}
        </${name}>
      )}
    >
      {children}
    </ShaderCut>
  );
}

${last(own)}`;
}
