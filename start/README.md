# start

A trial of [TanStack Start](https://tanstack.com/start) next to the Next.js app in `web/`, for local testing only ([#58](https://github.com/ahoekdev/alpinarc/issues/58)). Nothing here is built, deployed or checked in CI, and `web/` is unchanged.

## Run it

With the API running (`just api`, see the main README):

```bash
cp .env.example .env.local   # once
npm install
npm run generate:api         # the client from ../api/openapi, as in web/
npm run dev                  # http://localhost:3001
```

It runs on port 3001, so `web/` can keep 3000. The API's emails link to `Web:BaseUrl` (port 3000), so confirm and reset links open `web/`.

## What's ported

- The header, `/`, `/lodges` and `/login`. The other links go to pages that don't exist here yet.
- `/api/*` is forwarded to `API_URL` by `src/routes/api/$.ts`, which passes cookies, `Set-Cookie` and `X-Forwarded-For` on as sent.

## How it maps to web/

| web/ (Next.js)                                   | start/                                                                                                                           |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Server component prefetch + `HydrationBoundary`  | Route `loader` with `queryClient.ensureQueryData`; the SSR query integration dehydrates the cache                                |
| `getCurrentUser` (React `cache` per request)     | `readSession` server function, in the query cache as `["session"]`, read by the root route's `beforeLoad` into the route context |
| `proxy.ts`                                       | The same checks in the root route's `beforeLoad`                                                                                 |
| `router.refresh()` after login, logout and a 401 | Invalidate `["session"]`, then `router.invalidate()`                                                                             |
| `/api` rewrite in `next.config.ts`               | `src/routes/api/$.ts`                                                                                                            |
