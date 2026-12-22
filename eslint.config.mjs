import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { files: ["registry/**"], rules: { "@next/next/no-img-element": "off" } },
  { files: ["*.mjs"], rules: { "import/no-anonymous-default-export": "off" } },
  globalIgnores([".next/**", "out/**", "next-env.d.ts", "lib/generated/**", "components/ui/**", "registry/lib/**", "public/**", "test-results/**", "playwright-report/**"]),
]);
