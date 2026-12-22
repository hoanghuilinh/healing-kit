export const REPO = "hoanghuilinh/healing-kit";
export const REPO_URL = `https://github.com/${REPO}`;
/** Vercel tự điền địa chỉ thật lúc build. */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3100";

export const RUNNERS = { npm: "npx shadcn@latest add", pnpm: "pnpm dlx shadcn@latest add", bun: "bunx --bun shadcn@latest add", yarn: "yarn dlx shadcn@latest add" };
export type Runner = keyof typeof RUNNERS;
export const command = (slug: string | string[], runner: Runner = "npm") => [RUNNERS[runner], ...[slug].flat().map((name) => `${REPO}/${name}`)].join(" ");
