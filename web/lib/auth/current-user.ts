import { cache } from "react";
import { headers } from "next/headers";
import { getCurrentUser as getCurrentUserFromApi } from "@/lib/api/__generated__";
import type { CurrentUserResponse } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import { errorStatus } from "@/lib/api/problem-details";

export type CurrentUser = CurrentUserResponse | null | undefined;

/**
 * `GET /account/me` on the API, over the private network, with the browser's
 * cookie if it has one. Always asks, even without a cookie, so an unreachable
 * API shows. `null` when signed out (401); `undefined` when the API can't
 * answer, in which case the page renders and the API decides on each request.
 */
export async function fetchCurrentUser(
  cookie: string | null,
): Promise<CurrentUser> {
  try {
    return await getCurrentUserFromApi(cookie ? { headers: { cookie } } : {});
  } catch (error) {
    return errorStatus(error) === 401 ? null : undefined;
  }
}

/** The request's cookie, for generated calls that need the signed-in user. */
export async function cookieHeader(): Promise<RequestInit> {
  const cookie = (await headers()).get("cookie");
  return cookie ? { headers: { cookie } } : {};
}

/** The signed-in user for this request, read once per render. */
export const getCurrentUser = cache(async () =>
  fetchCurrentUser((await headers()).get("cookie")),
);
