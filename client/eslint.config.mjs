import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    rules: {
      // Disable false-positive rule: standard async data-fetching in useEffect
      // calls setState in .then/.finally callbacks, which is correct and expected.
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;

