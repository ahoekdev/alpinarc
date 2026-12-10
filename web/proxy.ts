import { NextResponse, type NextRequest } from "next/server";
import { fetchCurrentUser } from "@/lib/auth/current-user";
import {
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

  const user = await fetchCurrentUser(request.headers.get("cookie"));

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
