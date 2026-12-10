import { createFileRoute } from "@tanstack/react-router";
import { AddLodge } from "@/app/lodges/components/add-lodge";
import { LodgeList } from "@/app/lodges/components/lodge-list";
import { TitledPage } from "@/components/titled-page/titled-page";
import {
  getListFavoriteLodgesQueryOptions,
  getListLodgesQueryOptions,
} from "@/lib/api/__generated__";
import { cookieHeader } from "@/lib/auth/current-user";

export const Route = createFileRoute("/lodges")({
  head: () => ({ meta: [{ title: "Lodges | alpinarc" }] }),
  // prefetchQuery never throws: on an error the list shows its error state.
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.prefetchQuery(getListLodgesQueryOptions()),
      // Favorites are per user, so on the server this call needs the browser's cookie.
      context.user &&
        context.queryClient.prefetchQuery(
          getListFavoriteLodgesQueryOptions({ fetch: cookieHeader() }),
        ),
    ]),
  component: LodgesPage,
});

function LodgesPage() {
  const routeContext = Route.useRouteContext();
  const user = routeContext.user;

  return (
    <TitledPage title="Lodges">
      {user?.isAdmin && <AddLodge />}
      <LodgeList signedIn={!!user} isAdmin={!!user?.isAdmin} />
    </TitledPage>
  );
}
