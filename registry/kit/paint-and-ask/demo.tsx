"use client";

import { PaintAndAsk, type PaintRequest, type PaintAndAskProps } from "@/components/ui/paint-and-ask";

const inks = { blue: [47, 111, 224], yellow: [250, 190, 20], red: [224, 57, 43], green: [47, 160, 95], pink: [240, 110, 165], purple: [122, 79, 208], orange: [240, 122, 30], black: [44, 42, 40], white: [246, 242, 234] };

/** There is no model behind this page. It dyes the painted part in the color you name, and keeps light and shadow. Your own server goes here. */
async function dye({ prompt, image, mask }: PaintRequest) {
  const [picture, shape] = await Promise.all([fetch(image).then((answer) => answer.blob()).then(createImageBitmap), createImageBitmap(mask), new Promise((done) => setTimeout(done, 1600))]);
  const [page, over] = [picture, shape].map((one) => {
    const pen = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height }).getContext("2d")!;
    pen.drawImage(one, 0, 0);
    return pen;
  });
  const [dots, cover] = [page, over].map((pen) => pen.getImageData(0, 0, picture.width, picture.height));
  const ink = Object.entries(inks).find(([name]) => prompt.toLowerCase().includes(name))?.[1] ?? inks.blue;
  const painted = Array.from({ length: picture.width * picture.height }, (_, i) => i * 4).filter((i) => cover.data[i + 3]);
  const light = (i: number) => dots.data[i] * 0.3 + dots.data[i + 1] * 0.59 + dots.data[i + 2] * 0.11 + 8;
  const usual = painted.reduce((sum, i) => sum + light(i), 0) / painted.length;
  for (const i of painted) {
    const shade = light(i) / usual;
    const much = cover.data[i + 3] / 255;
    ink.forEach((one, c) => {
      const dyed = shade < 1 ? one * shade : 255 - (255 - one) * Math.max(0, 1.5 - shade * 0.5);
      dots.data[i + c] += (dyed - dots.data[i + c]) * much;
    });
  }
  page.putImageData(dots, 0, 0);
  return new Promise<string>((done) => page.canvas.toBlob((blob) => done(URL.createObjectURL(blob!)), "image/webp", 0.92));
}

export default function PaintAndAskDemo(props: Partial<PaintAndAskProps>) {
  return (
    <div className="mx-auto grid min-h-svh max-w-4xl content-center gap-4 p-5 sm:p-8">
      <h2 className="sr-only">Change a picture</h2>
      <PaintAndAsk src="/art/blocks.webp" alt="Wooden blocks in a pile" onAsk={dye} ideas={["Make it blue", "Yellow", "Pink"]} {...props} />
      <p className="text-sm text-muted-foreground">Tap a thing, or paint over a part of it. This page only knows how to change colors, right in your browser.</p>
    </div>
  );
}
