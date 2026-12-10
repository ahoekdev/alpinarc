# alpinarc

A web application with a Next.js frontend and a .NET backend.

## Structure

| Folder | Contents |
|--------|----------|
| `web/` | Next.js app (TypeScript, App Router, CSS Modules) |
| `api/` | ASP.NET Core Web API (.NET 10, controllers) |
| `start/` | Experiment: `web/` ported to TanStack Start, local only (see [start/README.md](start/README.md)) |

Local services (Postgres, and Mailpit for email) run through Docker Compose.

## Prerequisites

- .NET SDK 10 (pinned in `api/global.json`)
- Node.js 26 and npm
- Docker
- [just](https://github.com/casey/just) (command runner)

## Getting started

Run these from the repo root:

```bash
just setup     # create .env files, install npm, NuGet packages and .NET tools
just services  # start Postgres and Mailpit
just migrate   # apply database migrations
```

Then run each app in its own terminal:

```bash
just api   # http://localhost:5033
just web   # http://localhost:3000
```

The lodges page (http://localhost:3000/lodges) lists the lodges. The stages page (http://localhost:3000/stages) does the same for stages, the hikes between two lodges. The tours page (http://localhost:3000/tours) lists the tours, which are ordered lists of stages, and links to each tour's stages and totals. Admins also see an "Add" button on each list, which opens a dialog with the form, and a trash button on each lodge and stage in the lists and on a tour's page, which deletes it after asking to confirm (a lodge used by a stage, or a stage used by a tour, can't be deleted). Locally, `admin@alpinarc.localhost` is an admin (`Auth:AdminEmails` in `appsettings.Development.json`): sign up with it at http://localhost:3000/register, confirm it through the email in Mailpit, and log in. To make another address an admin, add it to that list. The web app doesn't show health; check it on the API at `/health/live` and `/health/ready`.

In development the API sends its emails (email confirmation, password reset) to Mailpit, which catches them all: read them at http://localhost:8025. The links in them point to the web app (`Web:BaseUrl`, `http://localhost:3000` in development).

The browser only talks to the web app. Next forwards `/api/*` to the API (`API_URL` in `web/.env.local`) and drops the `/api` prefix, so `http://localhost:3000/api/lodges` is the API's `/lodges`. The API has no CORS, and in production it's only reachable through that `/api`. [API-PROXY.md](API-PROXY.md) explains the proxy and how the API finds the client IP.

## Common tasks

Run `just` to list every recipe.

| Task | Command |
|------|---------|
| Run all CI checks | `just check` (or `just check-api`, `just check-web`) |
| Format API and web code | `just format` |
| Install web packages and generate the API client | `just web-install` |
| Regenerate API client | `just generate-api` |
| Stop Postgres and Mailpit | `just services-down` |
| Apply database migrations | `just migrate` |
| Create a database migration | `just migration NAME` |

Migrations live in `api/src/Alpinarc.Api/Data/Migrations/` and are applied explicitly with `just migrate`, never on API startup. In production they run as Railway's pre-deploy command (see [Migrations](#migrations) under Deployment).

The API tests start their own throwaway Postgres container (Testcontainers), so Docker must be running for `just check` and `just check-api`.

The web app's unit tests use Vitest and sit next to the code they test (`*.test.ts`). Run them with `npm test` in `web/`, or `npx vitest` to rerun on every change.

## Accounts

The API has user accounts (ASP.NET Core Identity), with a session cookie rather than bearer tokens:

- Anyone can sign up with an email address and a password of 12 to 128 characters (no composition rules). The address has to be confirmed through the emailed link before signing in.
- The session cookie, `alpinarc.session`, is HttpOnly, Secure and `SameSite=Lax`, and lasts 14 days, sliding. Browsers and curl keep Secure cookies on `http://localhost` too. A password reset ends the account's other sessions within 30 minutes (when Identity rechecks the security stamp).
- Five wrong passwords lock an account for five minutes. Login, register and the email endpoints are also rate-limited per client IP (`RateLimiting:LoginsPerMinute`, `RateLimiting:AccountEmailsPerMinute`).
- Admins are the addresses in `Auth:AdminEmails`: once confirmed, they get the `Admin` role when they sign in. There are no role tables.
- CSRF protection is the `SameSite=Lax` cookie plus JSON-only endpoints and no GET that changes state. There are no antiforgery tokens.
- The Data Protection keys, which sign the cookies and the emailed codes, are stored in Postgres (`data_protection_keys`), so a deploy doesn't sign everyone out or break the links still in inboxes.

- Only admins can add and delete lodges, stages and tours: those POST and DELETE endpoints need the `Admin` role (401 when signed out, 403 for other users). Reading stays open to everyone.

In the web app, people sign up (`/register`), confirm their address from the emailed link (`/confirm-email`), log in (`/login`), reset a forgotten password (`/forgot-password`, `/reset-password`), and log out or delete their account (`/account`).

- The session comes from `getCurrentUser()` in `web/lib/auth/current-user.ts`, read on the server behind `<Suspense>` and shared with `proxy.ts`. A 401 from `GET /api/account/me` means signed out.
- `web/proxy.ts` checks `/account` on the server before they render, by calling the API's `/account/me` with the browser's cookie: signed out goes to `/login?returnTo=…`. It's an optimistic check: the API's `[Authorize]` is the real protection.
- One 401 handler on the query client (`web/app/providers.tsx`) calls `router.refresh()` when any request gets a 401, so the server-rendered session UI updates. On `/account` it also goes to the login page, which brings you back afterwards.
- `returnTo` only accepts a path on this site (starting with `/`, but not `//`), so it can't be used as an open redirect.

`api/src/Alpinarc.Api/Alpinarc.Api.http` walks through the account endpoints.

Building the API writes its OpenAPI document to `api/openapi/alpinarc-api.json`. Orval reads that file and generates the typed client into `web/lib/api/__generated__/`.

## Deployment

alpinarc runs on [Railway](https://railway.com): one project, `AlpinArc`, with a single `production` environment in EU West (Amsterdam). Every push to `main` deploys automatically once CI has passed.

The repo has no Railway config file, so the settings below are the record of how the project is set up. Change them in Railway and update this section to match.

### Services

| Service | Source | Root directory | Dockerfile path | Watch paths | Pre-deploy command | Healthcheck | Restart |
|---------|--------|----------------|-----------------|-------------|--------------------|-------------|---------|
| `Postgres` | Railway's `postgres` template, image `ghcr.io/railwayapp-templates/postgres-ssl:18` | n/a | n/a | n/a | n/a | n/a | n/a |
| `api` | `ahoekdev/alpinarc`, branch `main` | `/api` | `Dockerfile` | `/api/**` | `/app/efbundle`, timeout 300 s | `/health/ready` | on failure |
| `web` | `ahoekdev/alpinarc`, branch `main` | `/` | `web/Dockerfile` | `/web/**`, `/api/openapi/**` | none | `/` | on failure |

- Postgres must stay on version 18, because the tables use `DEFAULT uuidv7()`. Don't switch the image to `:latest`.
- `Postgres` and `api` have no public domain or TCP proxy and are only reachable over Railway's private network. `web` (target port 3000) has the default `*.up.railway.app` domain.
- The browser reaches the API only through the web app: Next forwards `/api/*` to `API_URL`, the API's private address. So the API needs no CORS.
- The API reads the client IP from the first `X-Forwarded-For` entry, and only trusts the header from private addresses (`UseRailwayForwardedHeaders`). Railway's edge replaces any `X-Forwarded-For` the client sends with "client IP, edge address", and Next's rewrite passes it on unchanged (checked on 2026-12-06). If Railway ever starts appending to the client's header instead, the first entry could be spoofed.
- All three services run in EU West (`europe-west4`).
- Railway only calls the healthcheck while a deploy rolls out, to decide whether to switch traffic to the new version. With `/health/ready`, an API version that can't reach the database never goes live.
- **Wait for CI** is on for `api` and `web` (in the service settings in the Railway dashboard).

### Variables

| Service | Variable | Value |
|---------|----------|-------|
| `api` | `ConnectionStrings__Alpinarc` | `Host=${{Postgres.PGHOST}};Port=${{Postgres.PGPORT}};Database=${{Postgres.PGDATABASE}};Username=${{Postgres.PGUSER}};Password=${{Postgres.PGPASSWORD}};Gss Encryption Mode=Disable` |
| `api` | `ASPNETCORE_ENVIRONMENT` | `Production` |
| `api` | `PORT` | `8080` |
| `api` | `Web__BaseUrl` | `https://${{web.RAILWAY_PUBLIC_DOMAIN}}` |
| `api` | `Auth__AdminEmails__0` | the first admin's address (more as `__1`, `__2`, ...) |
| `api` | `Email__Provider` | `Resend` |
| `api` | `Email__From` | the sender, an address on `alpine-arc.eu`, such as `Alpinarc <noreply@alpine-arc.eu>` |
| `api` | `Email__Resend__ApiKey` | the Resend API key (secret) |
| `web` | `API_URL` | `http://${{api.RAILWAY_PRIVATE_DOMAIN}}:8080` |
| `web` | `PORT` | `3000` |

- The values are Railway reference variables, so the services stay linked without copying values by hand. The database password only exists in Railway.
- `ConnectionStrings__Alpinarc` uses Npgsql's key-value format, because Npgsql doesn't accept the `postgresql://` URL in `DATABASE_URL`. `Gss Encryption Mode=Disable` stops Npgsql from trying Kerberos encryption, which the API image has no library for (it logs a harmless `libgssapi_krb5.so.2` error otherwise).
- `API_URL` is fixed into the build, because Next writes rewrite destinations into it. After changing it, `web` needs a new build (redeploy), not a restart. It's server-only: the browser never sees it, and the build doesn't call it (the private network isn't available during builds).
- `Web__BaseUrl` is where the links in emails point. The API checks `Web__*`, `Auth__*` and `Email__*` at startup, so a deploy with a missing or invalid value fails instead of going live.
- Email goes through [Resend](https://resend.com)'s HTTP API, because Railway blocks outbound SMTP below the Pro plan. Resend's free plan sends 100 emails a day and 3,000 a month.
- `alpine-arc.eu` is a verified domain in Resend, in the EU region (`eu-west-1`), with open and click tracking off. Its DNS has a DKIM `TXT` record on `resend._domainkey` and two SPF `CNAME` records (Resend's Forge) on `send` and `rsend`. The values are on the domain's **Records** tab in Resend.
- `Email__From` has to be an address on `alpine-arc.eu`; Resend refuses any other sender. If those DNS records are removed or changed, Resend stops sending.
- Both images listen on `PORT`. It's set explicitly to match each domain's target port, rather than relying on Railway's port detection.

### Migrations

- The API image contains an EF Core migration bundle, `/app/efbundle`. It runs as the `api` service's pre-deploy command, before the new version starts, with the service's variables and on the private network. Migrations never run on API startup.
- If the bundle fails, or is still running after the 300 s timeout (for example while it waits for the migration lock), the deploy stops and the previous version keeps running.
- During a deploy the previous version is still serving traffic against the migrated database. Every migration therefore has to work with both versions: expand first (add a column or table), and contract (drop the old one) in a later deploy.

### Deploy flow

- Railway deploys a push to `main` only after the CI workflow has succeeded. If CI fails, or hasn't finished within two hours, the deploy is skipped.
- Watch paths decide which services redeploy. A web-only change redeploys only `web`. A change under `api/` redeploys `api`, and also `web` when it touches `api/openapi/`, because the generated client may have changed.
- An empty commit doesn't trigger a deploy. To redeploy without a change, use **Deploy Latest Commit** on the service in Railway.

### Rolling back

Redeploy an earlier deployment from the service's Deployments list in Railway. That doesn't undo migrations: to revert one, add a new migration that reverses it.

### Building the images locally

```bash
docker build -t alpinarc-api api
docker build -f web/Dockerfile --build-arg API_URL=http://host.docker.internal:8080 -t alpinarc-web .
```

To run the API image, pass `ConnectionStrings__Alpinarc` with `-e`. `API_URL` is where the web container forwards `/api/*` to, as seen from inside that container. The API listens on port 8080 and the web app on port 3000. To apply the migrations from the image, run `/app/efbundle` as the container's command.
