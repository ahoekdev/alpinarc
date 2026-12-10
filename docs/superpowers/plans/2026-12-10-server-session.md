# Server-side session and list prefetching Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Read the session and the page's data on the server behind `<Suspense>`, so the header, the Add buttons, the list rows, hearts and trash buttons arrive in the server HTML, while each page keeps a prerendered static shell.

**Architecture:** One server-side `getCurrentUser()` (React `cache()`, cookie → the API's `/account/me`) feeds async server components behind one `<Suspense>` boundary per page. Those components also prefetch the page's TanStack queries into a request-scoped `QueryClient` and hand them to the browser with `<HydrationBoundary>`; the user goes down as props. The browser's session query (`useSession()`) is removed; login, logout, account deletion and the 401 handler call `router.refresh()`.

**Tech Stack:** Next.js 16.4 (App Router, `cacheComponents: true`), React 19.3, TanStack Query 5, Orval 8.47 (fetch client), Vitest.

**Spec:** GitHub issue ahoekdev/alpinarc#52 (body updated with the decisions below). Read `web/node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md` before Task 1.

## Global Constraints

- Follow `AGENTS.md` (repo root) and `web/AGENTS.md`: hook results kept whole (`const listLodges = useListLodges()`), no destructuring; `useState`/`useRef` named for their value.
- Commit messages end with the session's attribution trailer lines (`Co-Authored-By: …`, `Claude-Session: …`) given by the orchestrator.
- No server-side caching of API data: no `'use cache'`, no `'use cache: private'`. Deduplicate the session read per request with React `cache()` only.
- The browser calls the API through `/api` (the rewrite); the server calls `API_URL` directly. Done with Orval `baseUrl.runtime`, not a custom mutator.
- `getCurrentUser()` returns `CurrentUserResponse` (signed in), `null` (signed out, or no cookie) or `undefined` (API unreachable / non-401 error).
- When the user is `undefined`, the header shows exactly: `Sign-in is unavailable right now` (in place of Log in / Sign up). The page renders as signed out.
- Server prefetch: lodges list + favorite lodges (only when signed in) on `/lodges`; stages on `/stages`; tours on `/tours`; the tour on `/tours/[id]`. Dialog dropdowns (lodges in the stage form, stages in the tour form) stay browser-only.
- Server `QueryClient` uses `retry: false`, so a failing API doesn't delay the page; failed prefetches aren't dehydrated, and the browser fetches again as today.
- Browser `QueryClient` default `staleTime: 60_000`.
- The lodge list no longer shows the created date (it would cause a hydration mismatch, and isn't wanted).
- Fallbacks: header `AuthNav` → nothing; `/lodges`, `/stages`, `/tours` → `<LoadingState entityName="lodges|stages|tours" />` around the Add button + list; `/tours/[id]` → existing `<LoadingState entityName="tour" />`; `/account` → `<LoadingState entityName="your account" />`.

## Review Focus

- **Hydration mismatches:** anything rendered differently on the server and in the browser (locale, time, `window`) now breaks hydration on list pages; the Task 6 Playwright run fails on any console hydration error.
- **API down or slow during server render:** the page must still render quickly (no retries on the server), with "Sign-in is unavailable right now" in the header and the lists' `ErrorState` after the browser's own attempt (Task 6, step 5).
- **Expired cookie:** a stale `alpinarc.session` cookie makes `/account/me` answer 401 → signed-out UI, and no favorites prefetch (Task 1 test `returns null on 401`; Task 6 curl without a valid cookie).
- **Logout on a public page:** after logging out on `/lodges`, the hearts, trash buttons and Add button disappear without a reload and without a redirect to `/login` (Task 6, Playwright).
- **Login with `returnTo`:** after logging in from `/login?returnTo=/lodges`, the header shows Account / Log out on `/lodges` without a reload (Task 6, Playwright).

---

### Task 1: Server-side API calls and `getCurrentUser()`

**Files:**
- Create: `web/lib/api/base-url.ts`
- Modify: `web/orval.config.ts` (the `api.output.baseUrl` and its comment)
- Create: `web/lib/auth/current-user.ts`
- Create: `web/lib/api/server-query-client.ts`
- Modify: `web/proxy.ts` (drop its `currentUser()`; use `fetchCurrentUser`)
- Test: `web/lib/auth/current-user.test.ts`

**Interfaces:**
- Produces:
  - `apiBaseUrl: string | undefined` in `lib/api/base-url.ts`: `"/api"` in the browser, `process.env.API_URL` on the server (`typeof window === "undefined"`).
  - `type CurrentUser = CurrentUserResponse | null | undefined` in `lib/auth/current-user.ts`.
  - `fetchCurrentUser(cookie: string | null): Promise<CurrentUser>`: `null` without a cookie; calls the generated `getCurrentUser({ headers: { cookie } })`; `null` on 401 (`errorStatus`), `undefined` on any other error.
  - `cookieHeader(): Promise<RequestInit>`: `{ headers: { cookie } }` from `(await headers()).get("cookie")`, for generated calls that need the user (favorites).
  - `getCurrentUser: () => Promise<CurrentUser>`: `cache(async () => fetchCurrentUser((await headers()).get("cookie")))`.
  - `createServerQueryClient(): QueryClient` in `lib/api/server-query-client.ts`: `new QueryClient({ defaultOptions: { queries: { retry: false } } })`, one per server render.

- [ ] **Step 1: Switch Orval to a runtime base URL**

In `orval.config.ts` replace `baseUrl: "/api"` with `baseUrl: { runtime: "apiBaseUrl", imports: [{ name: "apiBaseUrl", importPath: "../../base-url" }] }` and update its comment (browser → `/api` rewrite, server → `API_URL` directly). Create `base-url.ts` as in Interfaces with a one-line why-comment. Run `cd web && npm run generate:api` and check `lib/api/__generated__/lodges/lodges.ts` has `` `${apiBaseUrl}/lodges` `` and imports `apiBaseUrl` from `../../base-url` (adjust `importPath` until it resolves).

- [ ] **Step 2: Write the failing tests** in `lib/auth/current-user.test.ts`, stubbing `fetch` with `vi.stubGlobal`:
  - `returns null without a cookie`: `fetchCurrentUser(null)` → `null`, `fetch` not called.
  - `returns the user and forwards the cookie`: fetch → 200 `{"email":"a@b.c","isAdmin":true}`; result `toEqual({ email: "a@b.c", isAdmin: true })`; the call's URL ends with `/account/me` and its headers contain `cookie: "alpinarc.session=x"`.
  - `returns null on 401`: fetch → 401 → `null`.
  - `returns undefined when the API fails`: fetch → 500 → `undefined`; fetch rejects (`new TypeError("fetch failed")`) → `undefined`.

- [ ] **Step 3: Run** `cd web && npx vitest run lib/auth/current-user.test.ts` — Expected: FAIL (module not found).

- [ ] **Step 4: Implement** `current-user.ts` and `server-query-client.ts` per Interfaces. Move `proxy.ts`'s doc comment for the three outcomes onto `fetchCurrentUser`. In `proxy.ts` call `fetchCurrentUser(request.headers.get("cookie"))` and delete `currentUser()` and its now-unused imports.

- [ ] **Step 5: Run** `npx vitest run` and `npm run typecheck` — Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add web/orval.config.ts web/lib/api/base-url.ts web/lib/api/server-query-client.ts web/lib/auth/current-user.ts web/lib/auth/current-user.test.ts web/proxy.ts
git commit -m "Call the API from the server through the generated client, and read the session there"
```

---

### Task 2: Header and account page read the session on the server; mutations refresh

**Files:**
- Modify: `web/components/site-header/auth-nav.tsx` (server component)
- Modify: `web/components/site-header/site-header.tsx` (`<Suspense>` around `<AuthNav />`)
- Modify: `web/app/account/page.tsx`, `web/app/account/account-details.tsx`
- Modify: `web/app/providers.tsx`, `web/app/login/login-form.tsx`, `web/components/logout-button/logout-button.tsx`, `web/app/account/delete-account-form.tsx`

**Interfaces:**
- Consumes: `getCurrentUser()` (Task 1).
- Produces: `AccountDetails({ email }: { email: string })`. From here on, every place that changes the session calls `router.refresh()`, so server-rendered session UI updates without a reload.

- [ ] **Step 1: `AuthNav`** becomes `export async function AuthNav()` without `"use client"`: `user` → Account link + `<LogoutButton variant="link" />`; `null` → Log in / Sign up; `undefined` → `Sign-in is unavailable right now` inside the same `<nav className={styles.auth} aria-label="Account">`. `SiteHeader` wraps it in `<Suspense>` (no fallback). Update the doc comment.

- [ ] **Step 2: Account page**: an async `Account()` in `app/account/page.tsx` behind `<Suspense fallback={<LoadingState entityName="your account" />}>` renders `<AccountDetails email={user.email} />` when signed in, else `<ErrorState entityName="your account" />`. `AccountDetails` takes `email` and drops `useSession()`.

- [ ] **Step 3: Refresh after session changes** (keep the existing session-query calls for now; Task 5 removes them):
  - `login-form.tsx`: after `router.replace(...)`, call `router.refresh()`.
  - `logout-button.tsx`, `delete-account-form.tsx`: call `router.refresh()` next to `clearSession`.
  - `providers.tsx`: the 401 handler also refreshes. Replace `setRedirectToLogin` with handing the whole router to the client (`setRouter(router)`), so `onError` can call `router.refresh()` and, on a protected path, `router.push(loginUrl(...))`. Set `defaultOptions: { queries: { staleTime: 60_000 } }` with a one-line why-comment (the server's prefetched data isn't refetched right after hydration).

- [ ] **Step 4: Verify** `cd web && npm run lint && npm run typecheck && npm test && npm run build` — Expected: all pass; the build output marks `/account` as partially prerendered (◐) and has no "Uncached data was accessed outside of `<Suspense>`" error.

- [ ] **Step 5: Commit** — `git commit -m "Read the session on the server for the header and the account page"`

---

### Task 3: `/lodges` prefetches lodges and favorites on the server

**Files:**
- Modify: `web/app/lodges/page.tsx`
- Modify: `web/app/lodges/components/add-lodge.tsx`, `web/app/lodges/components/lodge-list.tsx`

**Interfaces:**
- Consumes: `getCurrentUser()`, `cookieHeader()`, `createServerQueryClient()` (Task 1); generated `getListLodgesQueryOptions`, `getListFavoriteLodgesQueryOptions`.
- Produces: `AddLodge({ isAdmin }: { isAdmin: boolean })`; `LodgeList({ signedIn, isAdmin }: { signedIn: boolean; isAdmin: boolean })`.

- [ ] **Step 1: Page**: the title stays outside; an async `Lodges()` in `page.tsx`, behind `<Suspense fallback={<LoadingState entityName="lodges" />}>`, reads the user, prefetches the lodges list and (when signed in) the favorite lodges with `{ fetch: await cookieHeader() }`, and renders `<HydrationBoundary state={dehydrate(queryClient)}>` around `<AddLodge isAdmin={…} />` and `<LodgeList signedIn={…} isAdmin={…} />`. Start the user read and the lodges prefetch together (`Promise.all`); favorites need the user first.

- [ ] **Step 2: Components**: `AddLodge` and `LodgeList` take the props and drop `useSession()`. `LodgeList`'s favorites query is `enabled: signedIn && !!listLodges.data?.length`. Remove the `<time>` with the created date.

- [ ] **Step 3: Verify** `npm run lint && npm run typecheck && npm run build` — Expected: pass, `/lodges` ◐.

- [ ] **Step 4: Commit** — `git commit -m "Render the lodges page's session and data on the server"`

---

### Task 4: `/stages`, `/tours` and `/tours/[id]` prefetch on the server

**Files:**
- Modify: `web/app/stages/page.tsx`, `web/app/stages/components/add-stage.tsx`, `web/app/stages/components/stage-list.tsx`
- Modify: `web/app/tours/page.tsx`, `web/app/tours/components/add-tour.tsx`
- Modify: `web/app/tours/[id]/page.tsx`, `web/app/tours/[id]/components/tour-details.tsx`

**Interfaces:**
- Consumes: as Task 3, plus generated `getListStagesQueryOptions`, `getListToursQueryOptions`, `getGetTourQueryOptions`.
- Produces: `AddStage({ isAdmin })`, `StageList({ isAdmin })`, `AddTour({ isAdmin })` (all `isAdmin: boolean`); `TourDetails({ id, isAdmin }: { id: string; isAdmin: boolean })`.

- [ ] **Step 1: `/stages` and `/tours`**: same shape as Task 3's page (no favorites, no cookie needed for the lists). `TourList` is unchanged.

- [ ] **Step 2: `/tours/[id]`**: inside the existing `<Suspense>`, an async `Tour({ params })` awaits `params`, reads the user, prefetches `getGetTourQueryOptions(id)` and renders `<HydrationBoundary>` around `<TourDetails id={id} isAdmin={…} />`. `TourDetails` drops `use(params)` and `useSession()`. A 404 isn't dehydrated, so the browser fetches and shows "This tour doesn't exist." as today.

- [ ] **Step 3: Verify** `npm run lint && npm run typecheck && npm run build` — Expected: pass, `/stages`, `/tours`, `/tours/[id]` ◐.

- [ ] **Step 4: Commit** — `git commit -m "Render the stages and tours pages' session and data on the server"`

---

### Task 5: Remove the browser's session query

**Files:**
- Delete: `web/lib/auth/session.ts`, `web/lib/auth/session.test.ts`
- Modify: `web/app/providers.tsx`, `web/app/login/login-form.tsx`, `web/components/logout-button/logout-button.tsx`, `web/app/account/delete-account-form.tsx`
- Modify: `README.md` (the "Accounts" section's session bullets)

- [ ] **Step 1:** `grep -rn "lib/auth/session" web --include=*.ts --include=*.tsx` — only the four files above remain.
- [ ] **Step 2:** Login: drop `refreshSession`. Logout and delete account: replace `clearSession(queryClient)` with `router.refresh()` plus `await queryClient.resetQueries()` (user-specific data such as favorites is thrown away). Providers: drop `setSignedOut` and the session-key check in `onError`; update its doc comment (a 401 refreshes the server-rendered session UI). Delete both session files.
- [ ] **Step 3: README**: the session comes from `getCurrentUser()` in `web/lib/auth/current-user.ts`, read on the server behind `<Suspense>` and shared with `proxy.ts`; the 401 handler calls `router.refresh()`.
- [ ] **Step 4: Verify** `just check-web` (or its commands in `web/`) — Expected: all pass, the grep from step 1 finds nothing.
- [ ] **Step 5: Commit** — `git commit -m "Remove the browser's session query"`

---

### Task 6: End-to-end verification

No code unless a check fails. Follow `AGENTS.md` "Running the apps": ports 5033/3000 free first, run everything as tracked background tasks, stop them at the end. Start `dockerd` if `docker info` fails.

- [ ] **Step 1:** `just services`, `just migrate`, start the API (`just api`), `cd web && npm run build && npm start` (needs `API_URL` from `web/.env.local`).
- [ ] **Step 2: Admin:** register `admin@alpinarc.localhost` (password ≥ 12 chars) via `POST /api/account/register`, confirm it through the link in Mailpit (`http://localhost:8025`), log in with `POST /api/account/login`, keep the cookie jar. Add one lodge with `POST /api/lodges` and mark it favorite.
- [ ] **Step 3: Server HTML:** `curl -s -b jar http://localhost:3000/lodges` contains `Add lodge`, the lodge's name, `Delete <name>` and the heart's label, and `Account`; without the cookie it contains `Log in` and the lodge name but no `Add lodge` / `Delete`.
- [ ] **Step 4: Playwright** (headless Chromium, collect console errors): on `/lodges` no hydration error; log in through `/login?returnTo=/lodges` → header shows Account/Log out and "Add lodge" without a reload; log out → Add, trash and hearts disappear, URL stays `/lodges`; log in again, set the browser's `alpinarc.session` cookie to a bogus value, click a heart → the API answers 401 → the header switches to Log in without a reload.
- [ ] **Step 5: API down:** stop the API; `curl -s http://localhost:3000/lodges` returns quickly (< 2 s) and contains `Sign-in is unavailable right now`.
- [ ] **Step 6:** Stop all started processes. Note the results for the PR description.
