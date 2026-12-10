import { defineConfig } from "orval";

const input = { target: "../api/openapi/alpinarc-api.json" };

export default defineConfig({
  api: {
    input,
    output: {
      mode: "tags-split",
      target: "src/lib/api/__generated__",
      client: "react-query",
      httpClient: "fetch",
      clean: true,
      formatter: "prettier",
      // Resolved per call: the browser goes to /api (the server route in src/routes/api/$.ts),
      // the server straight to API_URL.
      baseUrl: {
        runtime: "apiBaseUrl",
        imports: [{ name: "apiBaseUrl", importPath: "../base-url" }],
      },
      override: {
        // Keys must not embed the base URL, which differs between server and browser.
        query: { useOperationIdAsQueryKey: true },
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
      target: "src/lib/api/__generated__",
      client: "zod",
      fileExtension: ".zod.ts",
      formatter: "prettier",
    },
  },
});
