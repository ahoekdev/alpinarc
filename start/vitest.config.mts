import { defineConfig } from "vitest/config";

export default defineConfig({
  // The @/ imports, from tsconfig.json.
  resolve: { tsconfigPaths: true },
});
