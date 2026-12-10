import { QueryClient } from "@tanstack/react-query";

/** One per server render, so no data leaks between requests. */
export function createServerQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}
