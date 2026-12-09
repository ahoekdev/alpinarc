# AGENTS.md

## Git

- On the user's own machine, never commit changes unless the user explicitly asks you to.
- In a cloud session (Claude Code on the web), commit and push your work to the session's branch: the container is thrown away, and uncommitted changes with it.
- Pull requests target `develop`, the default branch. `main` is only for releases: Railway deploys every push to `main`, so a merge into `develop` deploys nothing.

## C# style

- Use modern C# syntax (the API targets .NET 10 with `LangVersion` latest) and follow the IDE's style suggestions.

## API endpoints

- Never change state in a GET endpoint. The session cookie is `SameSite=Lax`, which browsers still send on cross-site GET navigations, so the CSRF protection relies on every state change being a POST, PUT, PATCH or DELETE that only accepts JSON. A PUT or DELETE without a body is fine too, because browsers can't send a cross-site PUT or DELETE without a CORS preflight.

## Data access

- Use EF Core (LINQ, `Add` + `SaveChangesAsync`, `ExecuteUpdateAsync`/`ExecuteDeleteAsync`), not raw SQL. Handle constraint violations by catching `DbUpdateException` with an inner `PostgresException`, like `LodgesController.Create` does. Raw SQL only when EF can't express it, with a one-line comment saying why.

## Web code style

- Keep a hook's result whole, in a const named after the hook without `use`, and read it with dot access: `const listLodges = useListLodges()`, then `listLodges.data` and `listLodges.isPending`; `const addFavoriteLodge = useAddFavoriteLodge()`, then `addFavoriteLodge.mutate(...)`; `const session = useSession()`; `const form = useForm(...)`, then `form.register`. No destructuring, so fields are never renamed and never mistaken for another hook's; ESLint enforces that part. React's `useState` and `useRef` are named for the value they hold.

## Running the apps

- The API runs on http://localhost:5033 and the web app on http://localhost:3000. See the README for the start commands.
- When you start either app to check something, run it as a process you can stop again (a tracked background task, not a bare `&` in a shell command), and stop it before you finish. Check that ports 5033 and 3000 are free before starting, so you don't run on top of an app the user already has running.
- The API tests need Docker (Testcontainers starts Postgres). In a cloud session, Docker is installed but its daemon isn't running: if `docker info` fails, start `dockerd` as a tracked background task before running the tests.
