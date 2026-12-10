import { queryOptions } from "@tanstack/react-query";
import { createIsomorphicFn, createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { getCurrentUser as getCurrentUserFromApi } from "@/lib/api/__generated__";
import type { CurrentUserResponse } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import { errorStatus } from "@/lib/api/problem-details";

export type CurrentUser = CurrentUserResponse | null | undefined;

/**
 * `GET /account/me` on the API, with the browser's cookie if it has one.
 * `null` when signed out (401); `undefined` when the API can't answer, in which
 * case the page renders and the API decides on each request.
 */
export async function fetchCurrentUser(
  cookie: string | undefined,
): Promise<CurrentUser> {
  try {
    return await getCurrentUserFromApi(cookie ? { headers: { cookie } } : {});
  } catch (error) {
    return errorStatus(error) === 401 ? null : undefined;
  }
}

/**
 * Runs on the server, also when called from the browser, like `proxy.ts` and
 * the server components in web/. The renewed sliding session cookie doesn't
 * reach the browser from here; the root route asks `/api` for that.
 */
const readSession = createServerFn().handler(async () => {
  const user = await fetchCurrentUser(getRequestHeader("cookie"));
  // Query data can't be undefined, so the user goes in an object.
  return { user };
});

/**
 * The signed-in user, cached in the query cache so a client-side navigation
 * doesn't ask the server again within the stale time. Invalidate it after
 * logging in or out.
 */
export const sessionQueryOptions = queryOptions({
  queryKey: ["session"],
  queryFn: () => readSession(),
});

/** The request's cookie on the server, for generated calls that need the signed-in user; the browser sends its own. */
export const cookieHeader = createIsomorphicFn()
  .server((): RequestInit => {
    const cookie = getRequestHeader("cookie");
    return cookie ? { headers: { cookie } } : {};
  })
  .client((): RequestInit => ({}));
