import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bundles a minimal server (server.js) into .next/standalone for the Docker image.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // Reuse a page's server render for 60 s when navigating back, like the
  // browser's query staleTime; router.refresh() after login/logout clears it.
  experimental: { staleTimes: { dynamic: 60 } },
  // The browser only talks to this origin: /api/* is forwarded to the API, without the
  // /api prefix (the API's routes are /lodges, /stages, /tours). On Railway, API_URL is
  // the API's private address, so the API needs no public domain and no CORS.
  async rewrites() {
    // The destination is fixed into the build (routes-manifest.json), so API_URL has to
    // be set when building, not only when the server starts.
    const apiUrl = process.env.API_URL;
    if (!apiUrl) {
      throw new Error("API_URL isn't set. See web/.env.example.");
    }
    return [{ source: "/api/:path*", destination: `${apiUrl}/:path*` }];
  },
};

export default nextConfig;
