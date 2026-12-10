"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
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
 * - the session flips to signed out, and the server components refresh, so the
 *   header and the Add buttons update
 * - on a protected page (`/account`), you go to the login
 *   page, which brings you back afterwards
 * - on a public page you stay, and the failed action shows its error
 *
 * The session query itself turns a 401 into "signed out" instead of throwing,
 * so it never ends up here and can't loop.
 */
export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [{ queryClient, setRouter }] = useState(createQueryClient);

  // The client outlives renders, so the router is handed to it from an effect.
  useEffect(() => {
    setRouter(router);
  }, [setRouter, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}

function createQueryClient() {
  let router: AppRouterInstance | undefined;

  function onError(error: unknown, queryKey?: readonly unknown[]) {
    if (errorStatus(error) !== 401) return;
    if (queryKey?.[0] === sessionQueryKey[0]) return;

    setSignedOut(queryClient);
    router?.refresh();
    const { pathname, search } = window.location;
    if (isProtectedPath(pathname)) {
      router?.push(loginUrl(pathname + search));
    }
  }

  const queryClient: QueryClient = new QueryClient({
    // The server's prefetched data shouldn't be refetched right after hydration.
    defaultOptions: { queries: { staleTime: 60_000 } },
    queryCache: new QueryCache({
      onError: (error, query) => onError(error, query.queryKey),
    }),
    mutationCache: new MutationCache({
      onError: (error) => onError(error),
    }),
  });

  return {
    queryClient,
    setRouter: (appRouter: AppRouterInstance) => {
      router = appRouter;
    },
  };
}
