/** One still picture in its two sizes. */
export const picture = (folder: string, slug: string, theme: "light" | "dark") => ({
  srcSet: `${folder}/small/${slug}-${theme}.webp 640w, ${folder}/${slug}-${theme}.webp 1000w`,
  src: `${folder}/${slug}-${theme}.webp`,
});

export const shaderPicture = (id: string) => ({
  srcSet: `/shaders/small/${id}.webp 400w, /shaders/${id}.webp 800w`,
  src: `/shaders/${id}.webp`,
});

/** Runs once the main thread is free. Returns a way to call it off. */
export function whenIdle(run: () => void, timeout: number) {
  if (!("requestIdleCallback" in window)) {
    const wait = setTimeout(run, 400);
    return () => clearTimeout(wait);
  }
  const wait = requestIdleCallback(run, { timeout });
  return () => cancelIdleCallback(wait);
}

let stirred = false;
/** Runs after the visitor first touches or scrolls anything on the site. */
export function whenStirred(run: () => void) {
  if (stirred) {
    run();
    return () => {};
  }
  const events = ["scroll", "pointerdown", "keydown"] as const;
  const stop = () => events.forEach((type) => window.removeEventListener(type, go));
  const go = () => {
    stirred = true;
    stop();
    run();
  };
  events.forEach((type) => window.addEventListener(type, go, { passive: true }));
  return stop;
}
