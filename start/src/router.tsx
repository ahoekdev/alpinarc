import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { errorStatus } from "@/lib/api/problem-details";
import { forgetCurrentUser } from "@/lib/auth/current-user";
import { isProtectedPath, loginUrl } from "@/lib/auth/paths";
import { routeTree } from "./routeTree.gen";

/** One per request on the server, so no data leaks between requests. */
export function getRouter() {
  // A 401 means the session is gone: re-render signed out, and leave protected pages.
  async function onError(error: unknown) {
    if (typeof window === "undefined" || errorStatus(error) !== 401) return;

    await forgetCurrentUser(queryClient);
    const { pathname, search } = window.location;
    if (isProtectedPath(pathname)) {
      await router.navigate({ href: loginUrl(pathname + search) });
    } else {
      await router.invalidate();
    }
  }

  const queryClient = new QueryClient({
    // Don't refetch the loaders' data right after hydration or on a quick way back.
    defaultOptions: { queries: { staleTime: 60_000, retry: false } },
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
  });

  const router = createRouter({
    routeTree,
    context: { queryClient, user: undefined },
    defaultPreload: "intent",
    // The query cache decides when data is stale, not the router.
    defaultPreloadStaleTime: 0,
    scrollRestoration: true,
  });

  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
