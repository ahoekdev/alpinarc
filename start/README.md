# start

The `web/` app ported to [TanStack Start](https://tanstack.com/start), to try it out locally. Nothing deploys it: it has no Dockerfile, no CI job and no Railway service, and `web/` is unchanged.

It runs on http://localhost:3001, so it can run next to `web/` on 3000.

## Running it

With the API running (see the root [README](../README.md): `just services`, `just migrate`, `just api`):

```bash
cd start
cp .env.example .env   # API_URL=http://localhost:5033
npm install
npm run generate:api   # the Orval client, from api/openapi/alpinarc-api.json
npm run dev            # http://localhost:3001
```

`npm run build` and then `npm run preview` run the production build on the same port.

Emails from the API link to `Web:BaseUrl`, which is `http://localhost:3000` in development. To open a confirmation or reset link in this app, change the port in the link to 3001.

Other scripts: `npm run typecheck`, `npm test` (the unit tests copied from `web/`), `npm run format`.

## How it maps to web/

| web/ (Next)                                                                                   | start/ (TanStack Start)                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/**/page.tsx`, server components that prefetch into a `QueryClient` + `HydrationBoundary` | `src/routes/*.tsx`, a `loader` that calls `queryClient.prefetchQuery`. The Query SSR integration (`src/router.tsx`) sends the cache to the browser, so the components' `useQuery` has the data on the first render. On a client navigation the same loader runs in the browser.                                                               |
| `getCurrentUser()` with `next/headers` and React `cache`                                      | `loadCurrentUser()` in the root route's `beforeLoad`, put in the router context. It's kept in the query cache (`["session"]`, never stale), so navigating doesn't ask the API again; logging in or out, and any 401, forget it.                                                                                                               |
| `proxy.ts` redirects                                                                          | The same checks in the root route's `beforeLoad`, still driven by `protectedPaths` and `signedOutPaths` in `src/lib/auth/paths.ts`.                                                                                                                                                                                                           |
| `router.refresh()`                                                                            | `router.invalidate()` (or a navigation), after forgetting the cached user.                                                                                                                                                                                                                                                                    |
| `cookieHeader()`                                                                              | The same name, now `createIsomorphicFn`: on the server it copies the request's cookie, in the browser it sends nothing extra (the browser sends the cookie to `/api` itself).                                                                                                                                                                 |
| The `/api/:path*` rewrite in `next.config.ts`                                                 | `src/routes/api/$.ts`, a server route that forwards every method to `API_URL` without the `/api` prefix. Cookies, `X-Forwarded-For` and `X-Forwarded-Proto` go along unchanged and every `Set-Cookie` comes back, as [API-PROXY.md](../API-PROXY.md) describes for Next. `API_URL` is read when a request comes in, not fixed into the build. |
| `metadata`                                                                                    | `head()` on each route.                                                                                                                                                                                                                                                                                                                       |
| `next/link`, `useRouter`, `useSearchParams`                                                   | `Link` (`to` instead of `href`), `useRouter`, `useSearch` with the route's `validateSearch`.                                                                                                                                                                                                                                                  |

The components under `src/components` and `src/app` are copies of `web/`'s, with only those changes. The Orval config is `web/`'s with another output folder, so both apps generate the same client.

## Not ported

- ESLint (and its hook-result rule): `web/`'s config is Next's.
- `web/lib/auth/current-user.test.ts`: `fetchCurrentUser` now reads the cookie itself.
- A Dockerfile, CI and deployment.
