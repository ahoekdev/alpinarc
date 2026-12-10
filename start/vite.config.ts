import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";

export default defineConfig({
  // 3001, so it runs next to web/ on 3000.
  server: { port: 3001, strictPort: true },
  resolve: { tsconfigPaths: true },
  // React's plugin must come after Start's.
  plugins: [tanstackStart(), viteReact()],
});
