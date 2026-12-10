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

export function Providers({ children }: { children: ReactNode }) {
  const appQueryClient = useAppQueryClient();

  // Renews the sliding session cookie, which only a browser request gets back.
  useEffect(() => {
    fetch(getGetCurrentUserUrl()).catch(() => {});
  }, []);

  return (
    <QueryClientProvider client={appQueryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}

function useAppQueryClient() {
  const router = useRouter();

  const [queryClient] = useState(() => {
    // A 401 means the session is gone: re-render signed out, and leave protected pages.
    function onError(error: unknown) {
      if (errorStatus(error) !== 401) return;

      router.refresh();
      const { pathname, search } = window.location;
      if (isProtectedPath(pathname)) {
        router.push(loginUrl(pathname + search));
      }
    }

    return new QueryClient({
      // Don't refetch the server's prefetched data right after hydration.
      defaultOptions: { queries: { staleTime: 60_000 } },
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
    });
  });

  return queryClient;
}
