import { defineConfig } from "orval";

const input = { target: "../api/openapi/alpinarc-api.json" };

export default defineConfig({
  api: {
    input,
    output: {
      mode: "tags-split",
      target: "lib/api/__generated__",
      client: "react-query",
      httpClient: "fetch",
      clean: true,
      formatter: "prettier",
      // Relative, so every call goes to this origin and the rewrite in next.config.ts.
      baseUrl: "/api",
      override: {
        fetch: {
          includeHttpResponseReturnType: false,
          forceSuccessResponse: true,
        },
      },
    },
  },
  apiZod: {
    input,
    output: {
      mode: "tags-split",
      target: "lib/api/__generated__",
      client: "zod",
      fileExtension: ".zod.ts",
      formatter: "prettier",
    },
  },
});
