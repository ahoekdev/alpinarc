/** The admin-only pages. `proxy.ts` answers them with a 404 for other users. */
export const adminPaths = ["/lodges/add", "/stages/add", "/tours/add"] as const;

/**
 * The pages only signed-in users can open. `proxy.ts` guards them on the
 * server, and the global 401 handler in `app/providers.tsx` sends you to the
 * login page from them.
 */
export const protectedPaths = ["/account", ...adminPaths] as const;

/**
 * The pages for signed-out users. `proxy.ts` sends a signed-in user on to
 * `returnTo` from them.
 */
export const signedOutPaths = ["/login", "/register"] as const;

export function isProtectedPath(pathname: string): boolean {
  return (protectedPaths as readonly string[]).includes(pathname);
}

export function isAdminPath(pathname: string): boolean {
  return (adminPaths as readonly string[]).includes(pathname);
}

export function isSignedOutPath(pathname: string): boolean {
  return (signedOutPaths as readonly string[]).includes(pathname);
}

/** A stand-in origin: `returnTo` is resolved against it to see where it leads. */
const ownOrigin = "https://returnto.invalid";

/**
 * Where to go after logging in. Only a path on this site counts, so the
 * parameter can't be used as an open redirect. It is resolved as the browser
 * would resolve it: a string check alone misses values such as `/\t/evil.com`,
 * because URL parsing drops tabs and newlines and reads `//evil.com`.
 */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value) {
    return "/";
  }
  try {
    const url = new URL(value, ownOrigin);
    if (url.origin !== ownOrigin) {
      return "/";
    }
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

/** The login page, with a way back to `path`. */
export function loginUrl(path: string): string {
  return `/login?${new URLSearchParams({ returnTo: path })}`;
}
