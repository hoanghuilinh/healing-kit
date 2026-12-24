import dynamic from "next/dynamic";

export const liveViews = {
  "break-and-mend": dynamic(() => import("./live/break-and-mend")),
  "click-ripples": dynamic(() => import("./live/click-ripples")),
  "cursor-heat": dynamic(() => import("./live/cursor-heat")),
  "curtain": dynamic(() => import("./live/curtain")),
  "dreamy-focus": dynamic(() => import("./live/dreamy-focus")),
  "fireflies": dynamic(() => import("./live/fireflies")),
  "galaxy-drift": dynamic(() => import("./live/galaxy-drift")),
  "glow-title": dynamic(() => import("./live/glow-title")),
  "ink-fall": dynamic(() => import("./live/ink-fall")),
  "ink-trail": dynamic(() => import("./live/ink-trail")),
  "logo-swarm": dynamic(() => import("./live/logo-swarm")),
  "pill": dynamic(() => import("./live/pill")),
  "pond-ripples": dynamic(() => import("./live/pond-ripples")),
  "ripple-warp": dynamic(() => import("./live/ripple-warp")),
  "soft-gel": dynamic(() => import("./live/soft-gel")),
};
