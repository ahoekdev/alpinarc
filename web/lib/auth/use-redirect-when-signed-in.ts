"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeReturnTo } from "./paths";
import { useSession } from "./session";

/**
 * For `/login` and `/register`: a signed-in user goes on to `returnTo`, or to
 * `/`. That also covers a successful login, once the session refreshes.
 * Returns the safe `returnTo`.
 */
export function useRedirectWhenSignedIn(): string {
  const { data: user } = useSession();
  const router = useRouter();
  const returnTo = safeReturnTo(useSearchParams().get("returnTo"));

  useEffect(() => {
    if (user) {
      router.replace(returnTo);
    }
  }, [user, returnTo, router]);

  return returnTo;
}
