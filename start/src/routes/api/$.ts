import { createFileRoute } from "@tanstack/react-router";

/**
 * The browser only talks to this origin: `/api/*` is forwarded to the API
 * without the `/api` prefix, like the rewrite in web/next.config.ts. See
 * API-PROXY.md. Unlike that rewrite, API_URL is read on each request, not
 * fixed into the build.
 */
async function forward({
  request,
  params,
}: {
  request: Request;
  params: { _splat?: string };
}): Promise<Response> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    throw new Error("API_URL isn't set. See start/.env.example.");
  }
  const target = `${apiUrl}/${params._splat ?? ""}${new URL(request.url).search}`;

  // Everything is passed on as sent, cookies and X-Forwarded-For included:
  // like Next's rewrite, this adds no hop, so the API's client IP check sees
  // the same headers. Only what describes this connection is dropped, and
  // Accept-Encoding, because fetch would decompress the body but keep the
  // Content-Encoding header.
  const headers = new Headers(request.headers);
  for (const name of [
    "host",
    "connection",
    "keep-alive",
    "transfer-encoding",
    "accept-encoding",
  ]) {
    headers.delete(name);
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const response = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    // Needed by Node's fetch to stream a request body.
    ...(hasBody && { duplex: "half" }),
    // The browser follows the API's redirects itself, as with the rewrite.
    redirect: "manual",
  } as RequestInit);

  // A fresh Response, since fetch's headers are immutable. Copying Headers
  // keeps every Set-Cookie separate.
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: new Headers(response.headers),
  });
}

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      GET: forward,
      HEAD: forward,
      POST: forward,
      PUT: forward,
      PATCH: forward,
      DELETE: forward,
      OPTIONS: forward,
    },
  },
});
