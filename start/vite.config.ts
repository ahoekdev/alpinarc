import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // 3001, so it runs next to the Next app on 3000.
  server: { port: 3001, strictPort: true },
  preview: { port: 3001, strictPort: true },
  resolve: { tsconfigPaths: true },
  // The Start plugin has to come before the React plugin.
  plugins: [tanstackStart(), viteReact()],
});
