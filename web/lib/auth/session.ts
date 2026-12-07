"use client";

import { useQuery, type QueryClient } from "@tanstack/react-query";
import {
  getCurrentUser,
  getGetCurrentUserQueryKey,
} from "@/lib/api/__generated__";
import type { CurrentUserResponse } from "@/lib/api/__generated__/alpinarcApiV1.schemas";

/** The key of the generated `GET /api/account/me` query, which holds the session. */
export const sessionQueryKey = getGetCurrentUserQueryKey();

/** The status code the generated client put on the error it threw. */
export function errorStatus(error: unknown): number | undefined {
  return error instanceof Error && "status" in error
    ? (error.status as number | undefined)
    : undefined;
}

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

export type Session = {
  /** The signed-in user, or `null` when signed out (or still loading). */
  user: CurrentUserResponse | null;
  isAdmin: boolean;
  /** True until the first answer from `me`: show nothing auth-related yet. */
  isPending: boolean;
};

export function useSession(): Session {
  const { data, isPending } = useQuery({
    queryKey: sessionQueryKey,
    queryFn: fetchSession,
    // A 4xx won't change by asking again.
    retry: (failureCount, error) => {
      const status = errorStatus(error);
      return !(status && status >= 400 && status < 500) && failureCount < 3;
    },
  });

  return {
    user: data ?? null,
    isAdmin: data?.isAdmin ?? false,
    isPending,
  };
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
