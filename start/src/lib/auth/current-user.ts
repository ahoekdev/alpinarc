import type { QueryClient } from "@tanstack/react-query";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { getCurrentUser as getCurrentUserFromApi } from "@/lib/api/__generated__";
import type { CurrentUserResponse } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import { errorStatus } from "@/lib/api/problem-details";

export type CurrentUser = CurrentUserResponse | null | undefined;

/**
 * The browser's cookie, for generated calls that need the signed-in user. On
 * the server (SSR) it's copied from the incoming request; in the browser the
 * call goes through /api, which sends the cookie by itself.
 */
export const cookieHeader = createIsomorphicFn()
  .server((): RequestInit => {
    const cookie = getRequestHeader("cookie");
    return cookie ? { headers: { cookie } } : {};
  })
  .client((): RequestInit => ({}));

/**
 * `GET /account/me` on the API, with the browser's cookie if it has one. `null`
 * when signed out (401); `undefined` when the API can't answer, in which case
 * the page renders and the API decides on each request.
 */
export async function fetchCurrentUser(): Promise<CurrentUser> {
  try {
    return await getCurrentUserFromApi(cookieHeader());
  } catch (error) {
    return errorStatus(error) === 401 ? null : undefined;
  }
}

const sessionQueryKey = ["session"] as const;

/**
 * The signed-in user, read once and kept in the query cache, so a navigation
 * doesn't ask the API again. Wrapped, because a query can't hold `undefined`.
 */
export async function loadCurrentUser(
  queryClient: QueryClient,
): Promise<CurrentUser> {
  const session = await queryClient.fetchQuery({
    queryKey: sessionQueryKey,
    queryFn: async () => ({ user: await fetchCurrentUser() }),
    staleTime: Infinity,
  });
  return session.user;
}

/** Forget the cached user, e.g. after logging in or out or a 401. */
export function forgetCurrentUser(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: sessionQueryKey });
}
