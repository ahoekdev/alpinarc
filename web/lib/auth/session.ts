"use client";

import { useSyncExternalStore } from "react";
import {
  useQuery,
  type QueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import {
  getCurrentUser,
  getGetCurrentUserQueryKey,
} from "@/lib/api/__generated__";
import { errorStatus } from "@/lib/api/problem-details";
import type { CurrentUserResponse } from "@/lib/api/__generated__/alpinarcApiV1.schemas";

/** The key of the generated `GET /api/account/me` query, which holds the session. */
export const sessionQueryKey = getGetCurrentUserQueryKey();

/**
 * The generated `me` request, where a 401 means signed out: `null`, not an
 * error. So a 401 from it never reaches the global 401 handler.
 */
async function fetchSession({
  signal,
}: {
  signal: AbortSignal;
}): Promise<CurrentUserResponse | null> {
  try {
    return await getCurrentUser({ signal });
  } catch (error) {
    if (errorStatus(error) === 401) {
      return null;
    }
    throw error;
  }
}

const subscribeToNothing = () => () => {};

/**
 * The session query. `data` is the signed-in user, `null` when signed out, and
 * `undefined` until `me` first answers (show nothing auth-related then).
 *
 * The server renders without a session, so while the page hydrates this
 * reports none either, even when `me` has already answered: otherwise the
 * browser's first render wouldn't match the server's HTML. It reports the
 * session right after hydrating. Only `data` and `isPending` are exposed,
 * since those are what that hydration render can honestly provide.
 */
export function useSession(): Pick<
  UseQueryResult<CurrentUserResponse | null>,
  "data" | "isPending"
> {
  // false on the server and while hydrating, true from then on.
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  const session = useQuery({
    queryKey: sessionQueryKey,
    queryFn: fetchSession,
    // A 4xx won't change by asking again.
    retry: (failureCount, error) => {
      const status = errorStatus(error);
      return !(status && status >= 400 && status < 500) && failureCount < 3;
    },
  });
  return hydrated ? session : { data: undefined, isPending: true };
}

/** Marks the session as signed out, without asking the API. */
export function setSignedOut(queryClient: QueryClient) {
  queryClient.setQueryData(sessionQueryKey, null);
}

/** Asks the API for the session again, e.g. after logging in. */
export function refreshSession(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: sessionQueryKey });
}

/**
 * After logging out or deleting the account: the session becomes signed out
 * and everything else in the cache is thrown away (active queries load again).
 */
export async function clearSession(queryClient: QueryClient) {
  setSignedOut(queryClient);
  await queryClient.resetQueries({
    predicate: (query) => query.queryKey[0] !== sessionQueryKey[0],
  });
}
