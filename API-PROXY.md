# The API proxy and the client IP

How the browser reaches the API through the web app, why, and how the API finds out who the client is. This covers the work from [#24](https://github.com/ahoekdev/alpinarc/issues/24) (proxy `/api` through Next to a private API) to [#30](https://github.com/ahoekdev/alpinarc/issues/30) (read the client IP from the first `X-Forwarded-For` entry). The [README](README.md) has the short version and the Railway settings.

## Contents

- [Overview](#overview)
- [Why a same-origin proxy](#why-a-same-origin-proxy)
- [The web side: Next rewrites `/api`](#the-web-side-next-rewrites-api)
- [The API side: private, no CORS](#the-api-side-private-no-cors)
- [The client IP](#the-client-ip)
- [How it was checked](#how-it-was-checked)
- [Local development](#local-development)
- [Troubleshooting](#troubleshooting)
- [History](#history)

## Overview

```
browser ──HTTPS──► Railway edge ──► web (Next, :3000) ──private network──► api (:8080) ──► Postgres
                   │                │
                   │                └─ rewrites /api/:path* to API_URL/:path*
                   └─ terminates HTTPS, sets X-Forwarded-For and X-Forwarded-Proto
```

- The browser only talks to the web app's origin (`https://alpine-arc.eu`, or `http://localhost:3000` locally).
- Every API call goes to `/api/...` on that origin. Next forwards it to the API and drops the `/api` prefix, so `/api/lodges` is the API's `/lodges`.
- The API has no public domain. On Railway it's only reachable over the private network, from the web service.
- The API reads the real client IP from the forwarded headers, but only when the request comes from a private address.

## Why a same-origin proxy

Before #24, the browser called the API on its own public domain. That had two problems.

**CORS.** A page may only read responses from its own origin (scheme, host and port), unless the other server allows it with CORS headers such as `Access-Control-Allow-Origin`. So the API needed a CORS policy listing the web app's origin. That's a browser rule only: curl, Postman and other servers ignore it, so CORS never protected the API itself.

**Cookies.** Authentication ([#25](https://github.com/ahoekdev/alpinarc/issues/25)) uses an HttpOnly session cookie. The two `*.up.railway.app` domains count as separate sites, so a cookie set by the API's domain would be a third-party cookie, and browsers don't send those.

With the proxy, the browser only ever talks to one origin. So:

- no CORS is needed, and the API's CORS code is gone
- the session cookie is first-party
- the API can be private, which removes a public attack surface

The proxy doesn't decide who may call the API. The web app's `/api` routes are public, so curl can call them too. Authentication and authorization still happen in the API.

## The web side: Next rewrites `/api`

### The rewrite

`web/next.config.ts`:

```ts
return [{ source: "/api/:path*", destination: `${apiUrl}/:path*` }];
```

- `API_URL` is server-only. It's never sent to the browser.
  - Locally: `http://localhost:5033`, in `web/.env.local`.
  - On Railway: `http://${{api.RAILWAY_PRIVATE_DOMAIN}}:8080`, the API's private address.
- If `API_URL` is missing, `rewrites()` throws `API_URL isn't set. See web/.env.example.` `next typegen` calls `rewrites()` too, so the web CI job sets `API_URL` for all its steps.

### `API_URL` is fixed into the build

Next writes rewrite destinations into `routes-manifest.json` when it builds. It doesn't read `API_URL` again when the server starts. That was checked by building with one URL and starting the standalone server with another: it still called the first.

So:

- `API_URL` is a build `ARG` in `web/Dockerfile`. Railway only passes a service variable to the build when it's declared as an `ARG`.
- **Changing `API_URL` on Railway needs a redeploy (a new build), not a restart.**
- The build doesn't call the API, so the private network not being available during builds doesn't matter.

### The generated client calls `/api`

`web/orval.config.ts` sets `baseUrl: "/api"`, a relative URL. Every generated call goes to the web app's own origin, and the rewrite takes it from there. Every query runs in a client component (`useQuery`), so a relative URL always works; no server-side fetch needs an absolute one.

The generated client (`web/lib/api/__generated__`) is gitignored, so every checkout generates its own. After a change to `orval.config.ts` or the API, regenerate it with `just generate-api`.

## The API side: private, no CORS

- **CORS is removed:** `WebCorsExtensions`, `WebCorsOptions`, `CorsTests` and the `Cors` configuration section.
- **No public domain.** `api` and `Postgres` are only reachable over Railway's private network. Only `web` has a domain.
- **The healthcheck still works.** Railway calls `/health/ready` during a deploy over its own internal network. It arrives from `100.64.0.1`.
- **`Location` headers** after a create name the API's own (private) host, not a URL the browser can use. Nothing in the web app reads them.

## The client IP

### Why it matters

The API only sees the connection from the web service, never the browser's. Without the forwarded headers, every request would seem to come from the web service's private address.

Nothing uses the client IP yet: the only rate limit, `RateLimitPolicies.Writes`, is one shared bucket. The auth endpoints in #25 get per-IP rate limits (login, register, password reset), and those need the real client IP. With a wrong IP:

- many users would share one limit, so one attacker could lock others out
- one user could spread over several addresses and get more attempts than intended

### The forwarded headers

Proxies pass on what they know about the original request in headers:

| Header | Meaning |
|---|---|
| `X-Forwarded-For` | The client IP, followed by any proxies the request passed through |
| `X-Forwarded-Proto` | The scheme the client used (`https`) |

A client can send these headers itself, so the API must only believe them when they come from a proxy it trusts, and must know which entry a trusted proxy wrote.

### What arrives at the API

Measured on production (see [How it was checked](#how-it-was-checked)):

```
X-Forwarded-For: 62.251.56.8, 79.127.224.66
                 └ client     └ Railway edge address, changes per request
X-Forwarded-Proto: https
sender: fd12:1435:…   (the web service, on the private network)
```

- **Railway's edge replaces** any `X-Forwarded-For` the client sends with `client IP, edge address`. A spoofed header never reaches the API.
- **Railway's edge overwrites** `X-Forwarded-Proto` with `https`.
- **Next's rewrite passes both on unchanged.** It doesn't add a hop.

So the client IP is the **first** entry.

### What the API does

`UseRailwayForwardedHeaders` in `api/src/Alpinarc.Api/Setup/ForwardedHeadersExtensions.cs` is a small middleware that runs first in the pipeline. Only when the direct sender is in a private range, it:

- sets `Connection.RemoteIpAddress` to the first `X-Forwarded-For` entry, if it parses as an IP address (an optional port is accepted); otherwise it leaves the address alone
- sets `Request.Scheme` from the first `X-Forwarded-Proto` entry, `http` or `https` only. That makes generated URLs, such as `Location` headers, use `https`.

From any other sender, it ignores both headers. A request with no connection address at all isn't trusted either; Kestrel always sets one.

The trusted private ranges:

| Range | Why |
|---|---|
| `127.0.0.0/8`, `::1/128` | Loopback, for local development |
| `fd00::/8` | IPv6 private range; Railway's private network uses it |
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | The standard private IPv4 ranges (RFC 1918) |
| `100.64.0.0/10` | Shared address space (RFC 6598); Railway's healthcheck comes from `100.64.0.1` |

Railway gives newer environments an IPv4 private network but doesn't document its range, so the list covers every standard private range. IPv4-mapped IPv6 addresses (`::ffff:10.1.2.3`) are matched as IPv4.

### Why not ASP.NET's `UseForwardedHeaders`

The built-in middleware reads `X-Forwarded-For` from the right and only steps past an entry when the address it came from is a known proxy. To reach the first entry, it would have to trust the edge addresses. Those are public and change per request, so in practice it would mean trusting every address (`0.0.0.0/0`), which also removes the check that the request comes from the private network.

The first version (#24) used the built-in middleware with `ForwardLimit = 1`, reading only the last entry. That rested on the assumption that the edge adds the client IP as the last entry. Production showed otherwise: the API took the edge address as the client. #30 replaced it with the middleware above.

### What this relies on

**Railway's edge replacing a client's `X-Forwarded-For`.** If Railway ever starts appending to it instead, a client could put any address first and choose its own rate-limit bucket. Last checked: 2026-12-06. To check again, see the next section.

## How it was checked

### Next passes the headers on unchanged

- **Source** (Next 16.4.6):
  - The rewrite proxy (`next/dist/server/lib/router-utils/proxy-request.js`) doesn't turn on the proxy library's `xfwd` option, which would append the connecting address.
  - The only place Next sets `x-forwarded-for` (`next/dist/server/base-server.js`) uses `??=`, so it only fills in a missing header.
- **A local run:** a small echo server stood in for the API, and Next's rewrite pointed at it. With `next dev` and with the standalone production build:

  | Sent to Next | Arrived at the echo server |
  |---|---|
  | no header | no `X-Forwarded-For` |
  | `X-Forwarded-For: 6.6.6.6, 203.0.113.7`, `X-Forwarded-Proto: https` | exactly the same |

To repeat it: run a Node HTTP server on a spare port that answers with the headers it got, start Next with `API_URL` pointing at it, and send requests with curl:

```bash
API_URL=http://localhost:5099 npx next dev -p 3100
```

```bash
curl -H "X-Forwarded-For: 6.6.6.6, 203.0.113.7" http://localhost:3100/api/lodges
```

### Railway's edge, on production

A temporary middleware, `ForwardedHeadersCheck`, logged each request's sender, raw `X-Forwarded-For` and `X-Forwarded-Proto`, and the client IP and scheme the API ended up with. Railway's `http` logs for `web` show the address that actually connected (`srcIp`), to compare with.

Requests sent on 2026-12-06 to `https://alpine-arc.eu/api/lodges`, from `62.251.56.8`:

| Sent | `X-Forwarded-For` at the API |
|---|---|
| no extra headers | `62.251.56.8, 152.233.12.241` |
| `X-Forwarded-For: 6.6.6.6` | `62.251.56.8, 79.127.224.65` |
| `X-Forwarded-For: 6.6.6.6, 7.7.7.7` and `X-Forwarded-Proto: http` | `62.251.56.8, 152.233.13.164` |

All three arrived with `X-Forwarded-Proto: https`.

After the #30 fix was deployed, the same logs showed the API taking the first entry as the client IP (`62.251.56.8`, checked on 2026-12-07), and `ForwardedHeadersCheck` was removed. To check again later:

1. Restore it from commit `22be390` (`api/src/Alpinarc.Api/Setup/ForwardedHeadersCheck.cs` and its line in `Program.cs`, `app.UseForwardedHeadersCheck();` before `app.UseRailwayForwardedHeaders();`), and deploy.
2. Send a request with a spoofed header from a machine whose public IP you know:

   ```bash
   curl -H "X-Forwarded-For: 6.6.6.6" https://alpine-arc.eu/api/lodges
   ```

3. In the `api` logs, `client IP` must be that machine's IP, and `6.6.6.6` must not appear.
4. Remove the logging again.

### Tests

`api/tests/Alpinarc.Api.Tests/ForwardedHeadersTests.cs` covers:

- Railway's two-entry shape (IPv4 and IPv6 clients, with and without spaces, with a port) → the first entry
- no header, an empty header, or an unparseable first entry → the sender's address
- trusted from the private ranges, including `100.64.0.1` and IPv4-mapped addresses
- both headers ignored from a public sender
- the `Location` header's scheme follows `X-Forwarded-Proto` only from a private sender

The test server has no connection address, so the tests set one with an `IStartupFilter` (`ClientIpProbe`) and read back the address the app resolved.

The API tests start Postgres with Testcontainers, so they need Docker. In a cloud session the daemon isn't running; start `dockerd` first (see `AGENTS.md`).

## Local development

- **One origin:** open `http://localhost:3000`. The browser calls `http://localhost:3000/api/...`, and Next forwards to `API_URL` (`http://localhost:5033`).
- **No forwarded headers:** nothing sits in front of Next locally, so the API sees the client as `127.0.0.1` (or `::1`). That's expected.
- **`.env.local` isn't updated for you.** `just setup` only creates env files that don't exist (`[ -f web/.env.local ] || cp …`), so your values are never overwritten. When `.env.example` changes, update `.env.local` by hand. #24 renamed `NEXT_PUBLIC_API_URL` to `API_URL`.
- **Regenerate the client** after pulling changes to `orval.config.ts` or the API: `just generate-api`.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Next logs `GET /undefined/lodges 404` | The generated client is older than #24 and still reads `process.env.NEXT_PUBLIC_API_URL`, which is gone | `just generate-api`, then restart `just web` |
| `API_URL isn't set. See web/.env.example.` on start or build | `API_URL` is missing from `web/.env.local` (or from the build on Railway) | Add `API_URL=http://localhost:5033` |
| On Railway, `/api` calls go to an old address after changing `API_URL` | The rewrite destination is fixed at build time | Redeploy `web` (a new build), not just restart |
| The API sees the web service's address as the client on Railway | The sender isn't in the private ranges, so the headers were ignored | Check the sender in the logs and add its range to `_privateNetworks` |
| The API sees a Railway edge address as the client | The edge's header format changed | Re-run the production check above |
| API tests fail with `DockerUnavailableException` | The Docker daemon isn't running | Start Docker (`dockerd` in a cloud session) |

## History

| When | What |
|---|---|
| [#24](https://github.com/ahoekdev/alpinarc/issues/24) | Plan: proxy `/api` through Next to a private API |
| [#28](https://github.com/ahoekdev/alpinarc/pull/28) | The rewrite, the relative client, CORS removed, the client IP from the last `X-Forwarded-For` entry (`ForwardLimit = 1`), plus the temporary `ForwardedHeadersCheck` logging |
| Railway | `API_URL` on `web` |
| 2026-12-06 | The production logs showed the client IP is the first entry, not the last, and that Railway's edge replaces a client's `X-Forwarded-For` |
| [#30](https://github.com/ahoekdev/alpinarc/issues/30) | Plan: read the client IP from the first entry |
| [#31](https://github.com/ahoekdev/alpinarc/pull/31) | `UseRailwayForwardedHeaders` replaces the built-in middleware |
| 2026-12-06 | Railway: the `api` public domain and the `Cors__AllowedOrigins__*` variables removed (both left over from #24) |
| 2026-12-07 | The production logs confirmed the client IP after #31; the temporary `ForwardedHeadersCheck` removed |
