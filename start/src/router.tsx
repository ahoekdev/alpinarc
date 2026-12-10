import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { errorStatus } from "@/lib/api/problem-details";
import { sessionQueryOptions } from "@/lib/auth/current-user";
import { isProtectedPath, loginUrl } from "@/lib/auth/paths";
import { routeTree } from "./routeTree.gen";

/** A new router and query client per request on the server, so no data leaks between requests. */
export function getRouter() {
  // A 401 means the session is gone: re-render signed out, and leave protected pages.
  // Only in the browser, like web/: on the server the loaders catch their errors.
  async function onError(error: unknown) {
    if (router.isServer || errorStatus(error) !== 401) return;

    await queryClient.invalidateQueries({
      queryKey: sessionQueryOptions.queryKey,
    });
    const { pathname, searchStr } = router.state.location;
    if (isProtectedPath(pathname)) {
      await router.navigate({ href: loginUrl(pathname + searchStr) });
    } else {
      await router.invalidate();
    }
  }

  const queryClient = new QueryClient({
    // Don't refetch the server's data right after hydration.
    defaultOptions: { queries: { staleTime: 60_000 } },
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    // Let the query cache decide when loader data is stale.
    defaultPreloadStaleTime: 0,
  });

  setupRouterSsrQueryIntegration({ router, queryClient });

  return router;
}
