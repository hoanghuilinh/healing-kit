import { OutOfStep, type OutOfStepProps } from "@/components/ui/out-of-step";

const pictures = [
  ["ridges", "Hills in the mist, one behind the other"],
  ["cup", "A cup of coffee on an orange saucer"],
  ["arches", "Sunlight through an arched door"],
  ["tide", "The sea at dusk"],
  ["vase", "A green vase with one branch"],
  ["dunes", "Sand dunes with sharp shadows"],
  ["petals", "A red flower from above"],
  ["night", "City windows in the evening"],
  ["stones", "Five stones in a stack"],
  ["blocks", "A cone, a ball and a cube"],
  ["meadow", "The moon over a dark field"],
  ["silk", "Red silk, very close"],
  ["dunes", "The same dunes, further on", "80% 30%"],
  ["ridges", "The last ridge before the sea", "10% 50%"],
  ["meadow", "The same field, without the moon", "8% 90%"],
  ["arches", "Shade on a hot wall", "95% 50%"],
].map(([name, alt, focus]) => ({ src: `/art/${name}.webp`, alt, focus }));

export default function OutOfStepDemo(props: Partial<OutOfStepProps>) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-24">
      <h2 className="max-w-2xl text-5xl font-semibold tracking-tight text-balance sm:text-7xl">Sixteen days with one lens</h2>
      <p className="mt-5 mb-14 max-w-md text-lg text-muted-foreground">Scroll fast and the columns lose each other. Stop, and they line up again.</p>
      <OutOfStep pictures={pictures} {...props} />
      <p className="mt-16 text-lg text-muted-foreground">Shot in March, in and around Lisbon.</p>
    </div>
  );
}
