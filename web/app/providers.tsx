"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ToastProvider } from "@/components/ui/toast/toast";
import { isProtectedPath, loginUrl } from "@/lib/auth/paths";
import { errorStatus } from "@/lib/api/problem-details";
import { sessionQueryKey, setSignedOut } from "@/lib/auth/session";

/**
 * One query client per mount: in the browser that is one for the whole visit,
 * on the server one per render, so requests stay isolated.
 *
 * It holds the one global 401 handler. A 401 from any query or mutation means
 * the session is gone (it expired, or the account was deleted elsewhere):
 *
 * - the session flips to signed out, so the header and the Add buttons update
 * - on a protected page (`/account`, the `/add` pages), you go to the login
 *   page, which brings you back afterwards
 * - on a public page you stay, and the failed action shows its error
 *
 * The session query itself turns a 401 into "signed out" instead of throwing,
 * so it never ends up here and can't loop.
 */
export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [{ queryClient, setRedirectToLogin }] = useState(createQueryClient);

  // The client outlives renders, so the redirect, which needs the router, is
  // handed to it from an effect.
  useEffect(() => {
    setRedirectToLogin((path) => router.push(loginUrl(path)));
  }, [setRedirectToLogin, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}

function createQueryClient() {
  let redirectToLogin: (path: string) => void = () => {};

  function onError(error: unknown, queryKey?: readonly unknown[]) {
    if (errorStatus(error) !== 401) return;
    if (queryKey?.[0] === sessionQueryKey[0]) return;

    setSignedOut(queryClient);
    const { pathname, search } = window.location;
    if (isProtectedPath(pathname)) {
      redirectToLogin(pathname + search);
    }
  }

  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => onError(error, query.queryKey),
    }),
    mutationCache: new MutationCache({
      onError: (error) => onError(error),
    }),
  });

  return {
    queryClient,
    setRedirectToLogin: (redirect: (path: string) => void) => {
      redirectToLogin = redirect;
    },
  };
}
