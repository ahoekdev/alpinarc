/**
 * The pages only signed-in users can open: `/account`, and the admin-only `/add`
 * pages. `proxy.ts` guards them on the server, and the global 401 handler in
 * `app/providers.tsx` sends you to the login page from them.
 */
export const protectedPaths = [
  "/account",
  "/lodges/add",
  "/stages/add",
  "/tours/add",
] as const;

export function isProtectedPath(pathname: string): boolean {
  return (protectedPaths as readonly string[]).includes(pathname);
}

export function isAdminPath(pathname: string): boolean {
  return pathname.endsWith("/add") && isProtectedPath(pathname);
}

/**
 * Where to go after logging in. Only a relative path on this site counts
 * (it starts with `/`, but not `//` or `/\`, which browsers read as another
 * host), so the parameter can't be used as an open redirect.
 */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || /^\/[/\\]/.test(value)) {
    return "/";
  }
  return value;
}

/** The login page, with a way back to `path`. */
export function loginUrl(path: string): string {
  return `/login?${new URLSearchParams({ returnTo: path })}`;
}
