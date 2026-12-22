import dynamic from "next/dynamic";

export const demos = {
  "dock": dynamic(() => import("@/registry/kit/dock/demo")),
  "hold-to-confirm": dynamic(() => import("@/registry/kit/hold-to-confirm/demo")),
  "marquee": dynamic(() => import("@/registry/kit/marquee/demo")),
  "mesh-drift": dynamic(() => import("@/registry/kit/mesh-drift/demo")),
  "morph-dialog": dynamic(() => import("@/registry/kit/morph-dialog/demo")),
  "number-roll": dynamic(() => import("@/registry/kit/number-roll/demo")),
  "tilt-card": dynamic(() => import("@/registry/kit/tilt-card/demo")),
  "word-reveal": dynamic(() => import("@/registry/kit/word-reveal/demo")),
};
