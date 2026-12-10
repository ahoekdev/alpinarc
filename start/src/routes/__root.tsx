import { useEffect, type ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  redirect,
  Scripts,
} from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header/site-header";
import { ToastProvider } from "@/components/ui/toast/toast";
import { getCurrentUser } from "@/lib/api/__generated__";
import { sessionQueryOptions } from "@/lib/auth/current-user";
import {
  isProtectedPath,
  isSignedOutPath,
  loginUrl,
  safeReturnTo,
} from "@/lib/auth/paths";
import "@/styles.css";

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "alpinarc" },
      { name: "description", content: "alpinarc" },
    ],
    links: [{ rel: "icon", href: "/favicon.ico" }],
  }),
  /**
   * The signed-in user, for every route's context. The same optimistic check
   * as `proxy.ts` in web/: signed in on `/login` or `/register` goes on to
   * `returnTo` (or `/`); signed out on a protected page goes to the login page.
   * The API's `[Authorize]` stays the real protection.
   */
  beforeLoad: async ({ context, location }) => {
    // fetchQuery, not ensureQueryData: it asks again once the session is
    // stale or invalidated (after logging in or out, or a 401).
    const { user } = await context.queryClient.fetchQuery(sessionQueryOptions);

    if (isSignedOutPath(location.pathname) && user) {
      const returnTo = new URLSearchParams(location.searchStr).get("returnTo");
      // Only the path is kept, so any origin works as the base.
      throw redirect({ href: safeReturnTo(returnTo, "http://localhost") });
    }
    if (isProtectedPath(location.pathname) && user === null) {
      throw redirect({
        href: loginUrl(location.pathname + location.searchStr),
      });
    }
    return { user };
  },
  component: RootComponent,
  shellComponent: RootDocument,
});

function RootComponent() {
  // Renews the sliding session cookie, which only a browser request gets back.
  useEffect(() => {
    getCurrentUser().catch(() => {});
  }, []);

  return (
    <ToastProvider>
      <SiteHeader />
      <main>
        <Outlet />
      </main>
    </ToastProvider>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <div id="root">{children}</div>
        <Scripts />
      </body>
    </html>
  );
}
