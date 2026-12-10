import { createFileRoute } from "@tanstack/react-router";

// Hop-by-hop headers belong to one connection, so they aren't forwarded.
const hopByHop = [
  "connection",
  "keep-alive",
  "proxy-connection",
  "transfer-encoding",
  "upgrade",
  "te",
  "trailer",
];

/**
 * Forwards /api/* to the API (API_URL) without the /api prefix, like the
 * rewrite in web/next.config.ts: the cookie and X-Forwarded-For go along
 * unchanged, and every Set-Cookie comes back. See API-PROXY.md.
 */
async function proxy({
  request,
  params,
}: {
  request: Request;
  params: { _splat?: string };
}) {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    throw new Error("API_URL isn't set. See start/.env.example.");
  }
  const { search } = new URL(request.url);
  const target = `${apiUrl}/${params._splat ?? ""}${search}`;

  const headers = new Headers(request.headers);
  headers.delete("host");
  // Uncompressed from the API, so the body can be passed on as it is.
  headers.delete("accept-encoding");
  for (const name of hopByHop) headers.delete(name);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const response = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    // @ts-expect-error Node's fetch needs this to stream a request body.
    duplex: hasBody ? "half" : undefined,
    redirect: "manual",
  });

  const responseHeaders = new Headers(response.headers);
  for (const name of [...hopByHop, "content-encoding", "content-length"]) {
    responseHeaders.delete(name);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}

export const Route = createFileRoute("/api/$")({
  server: { handlers: { ANY: proxy } },
});
