import type { ReactNode } from "react";
import { useEffect } from "react";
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
import { type CurrentUser, loadCurrentUser } from "@/lib/auth/current-user";
import {
  isProtectedPath,
  isSignedOutPath,
  loginUrl,
  safeReturnTo,
} from "@/lib/auth/paths";
import globalsCss from "@/app/globals.css?url";

export interface RouterContext {
  queryClient: QueryClient;
  user: CurrentUser;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  /**
   * Every route reads the user from the context; the query cache keeps it
   * between navigations. Like web/proxy.ts, an optimistic check before a page
   * loads, on the server and on each navigation:
   *
   * - signed in, on `/login` or `/register`: on to `returnTo`, or to `/`
   * - signed out, on a protected page: to the login page, which brings you
   *   back afterwards
   *
   * The API's `[Authorize]` stays the real protection.
   */
  beforeLoad: async ({ context, location }) => {
    const user = await loadCurrentUser(context.queryClient);

    if (user && isSignedOutPath(location.pathname)) {
      const { returnTo } = location.search as { returnTo?: string };
      // Any origin will do: only the path, search and hash are kept.
      throw redirect({ href: safeReturnTo(returnTo, "http://localhost") });
    }
    if (user === null && isProtectedPath(location.pathname)) {
      throw redirect({ href: loginUrl(location.href) });
    }
    return { user };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "alpinarc" },
      { name: "description", content: "alpinarc" },
    ],
    links: [
      { rel: "stylesheet", href: globalsCss },
      { rel: "icon", href: "/favicon.ico" },
    ],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
});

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
