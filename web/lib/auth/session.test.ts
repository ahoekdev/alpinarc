import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { sessionQueryKey, useSession } from "./session";

function SessionState() {
  const session = useSession();
  return `${session.isPending}:${session.data?.email ?? "none"}`;
}

describe("useSession", () => {
  // renderToString uses the same "server" value React uses for the first
  // render while hydrating, so this is what the hydration render sees.
  it("reports no session while rendering on the server or hydrating, even when it is cached", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(sessionQueryKey, {
      email: "admin@example.com",
      isAdmin: true,
    });

    const html = renderToString(
      createElement(
        QueryClientProvider,
        { client: queryClient },
        createElement(SessionState),
      ),
    );

    expect(html).toBe("true:none");
  });
});
