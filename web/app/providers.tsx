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
import { getGetCurrentUserUrl } from "@/lib/api/__generated__";
import { errorStatus } from "@/lib/api/problem-details";

/**
 * One query client per mount: in the browser that is one for the whole visit,
 * on the server one per render, so requests stay isolated.
 *
 * It holds the one global 401 handler. A 401 from any query or mutation means
 * the session is gone (it expired, or the account was deleted elsewhere):
 *
 * - the server components refresh, so the header and the Add buttons show the
 *   signed-out state
 * - on a protected page (`/account`), you go to the login
 *   page, which brings you back afterwards
 * - on a public page you stay, and the failed action shows its error
 */
export function Providers({ children }: { children: ReactNode }) {
  const appQueryClient = useAppQueryClient();

  // The session cookie slides: only a request from the browser gets the
  // renewed cookie back, and the server reads the session itself, so ask once
  // per visit. The answer doesn't matter.
  useEffect(() => {
    fetch(getGetCurrentUserUrl()).catch(() => {});
  }, []);

  return (
    <QueryClientProvider client={appQueryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}

/**
 * Creates the app's query client once per mount. Not TanStack's
 * `useQueryClient()`, which reads the client from context.
 */
function useAppQueryClient() {
  const router = useRouter();

  // The router's methods are the same on every render, so the first one does.
  const [queryClient] = useState(() => {
    function onError(error: unknown) {
      if (errorStatus(error) !== 401) return;

      router.refresh();
      const { pathname, search } = window.location;
      if (isProtectedPath(pathname)) {
        router.push(loginUrl(pathname + search));
      }
    }

    return new QueryClient({
      // The server's prefetched data shouldn't be refetched right after hydration.
      defaultOptions: { queries: { staleTime: 60_000 } },
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
    });
  });

  return queryClient;
}
