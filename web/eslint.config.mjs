import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  // Base UI is only used inside the generic components in components/ui/;
  // the rest of the app uses those components.
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx}"],
    ignores: ["components/ui/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@base-ui/react", "@base-ui/react/*"],
              message: "Import the wrappers from @/components/ui instead.",
            },
          ],
        },
      ],
    },
  },
  // A hook's result stays whole (const listLodges = useListLodges(), then listLodges.data), so fields
  // like isPending can't be mistaken for another hook's and are never renamed.
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "VariableDeclarator[id.type='ObjectPattern'] > CallExpression.init[callee.name=/^use[A-Z]/]",
          message:
            "Keep a hook's result whole: const listLodges = useListLodges(), then listLodges.data.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Orval output
    "lib/api/__generated__/**",
  ]),
]);

export default eslintConfig;
