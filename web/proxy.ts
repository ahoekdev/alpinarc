import { NextResponse, type NextRequest } from "next/server";
import { getGetCurrentUserUrl } from "@/lib/api/__generated__";
import type { CurrentUserResponse } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import {
  isAdminPath,
  isProtectedPath,
  isSignedOutPath,
  loginUrl,
  safeReturnTo,
} from "@/lib/auth/paths";

/**
 * An optimistic check, on the server, before a page renders. It asks the API
 * who the session cookie belongs to:
 *
 * - signed in, on `/login` or `/register`: on to `returnTo`, or to `/`
 * - signed out, on a protected page: to the login page, which brings you back
 *   afterwards
 * - signed in, but not an admin, on an `/add` page: a 404, so the admin pages
 *   aren't revealed
 *
 * Which pages those are is up to `protectedPaths` and `signedOutPaths` in
 * `lib/auth/paths.ts`; every other page goes straight through. The API's
 * `[Authorize]` stays the real protection.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams, origin } = request.nextUrl;
  if (!isProtectedPath(pathname) && !isSignedOutPath(pathname)) {
    return NextResponse.next();
  }

  const user = await currentUser(request);

  if (isSignedOutPath(pathname)) {
    if (user) {
      const returnTo = safeReturnTo(searchParams.get("returnTo"), origin);
      return NextResponse.redirect(new URL(returnTo, request.url));
    }
    return NextResponse.next();
  }
  if (user === null) {
    return NextResponse.redirect(
      new URL(loginUrl(pathname + search), request.url),
    );
  }
  if (user && isAdminPath(pathname) && !user.isAdmin) {
    // A path no page matches, so Next renders its not-found page with a 404.
    return NextResponse.rewrite(new URL("/_not-found", request.url), {
      status: 404,
    });
  }
  return NextResponse.next();
}

export const config = {
  // Every page, so the list of guarded pages lives only in paths.ts. Not the
  // /api rewrite, build assets or metadata files (the pattern from the Next
  // docs).
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};

/**
 * `GET /account/me` on the API, over the private network, with the browser's
 * cookie. `null` when signed out; `undefined` when the API can't answer, in
 * which case the page renders and the API decides on each request.
 */
async function currentUser(
  request: NextRequest,
): Promise<CurrentUserResponse | null | undefined> {
  const cookie = request.headers.get("cookie");
  if (!cookie) {
    return null;
  }

  try {
    // The generated getCurrentUser() fetches a relative /api URL, which only
    // works in the browser. Here the API is called directly, so its generated
    // path loses the /api prefix, as the rewrite in next.config.ts does.
    const path = getGetCurrentUserUrl().replace(/^\/api/, "");
    const response = await fetch(`${process.env.API_URL}${path}`, {
      headers: { cookie },
      cache: "no-store",
    });
    if (response.status === 401) {
      return null;
    }
    if (!response.ok) {
      return undefined;
    }
    return (await response.json()) as CurrentUserResponse;
  } catch {
    return undefined;
  }
}
