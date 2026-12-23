import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

import lateRef from "./scripts/eslint-late-ref.mjs";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: { "@next/next/no-img-element": "off" } },
  { files: ["**/*.tsx"], plugins: { kit: { rules: { "late-ref": lateRef } } }, rules: { "kit/late-ref": "error" } },
  { files: ["*.mjs", "data/**/*.mjs"], rules: { "import/no-anonymous-default-export": "off" } },
  globalIgnores([".next/**", "out/**", "next-env.d.ts", "lib/generated/**", "components/ui/**", "registry/lib/**", "public/**", "test-results/**", "playwright-report/**"]),
]);
