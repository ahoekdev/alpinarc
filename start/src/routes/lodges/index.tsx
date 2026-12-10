import { createFileRoute } from "@tanstack/react-router";
import { TitledPage } from "@/components/titled-page/titled-page";
import {
  getListFavoriteLodgesQueryOptions,
  getListLodgesQueryOptions,
} from "@/lib/api/__generated__";
import { cookieHeader } from "@/lib/auth/current-user";
import { AddLodge } from "./-components/add-lodge";
import { LodgeList } from "./-components/lodge-list";

export const Route = createFileRoute("/lodges/")({
  head: () => ({ meta: [{ title: "Lodges | alpinarc" }] }),
  // Errors are left to the list, which shows its error state, like web/.
  loader: ({ context }) =>
    Promise.all([
      context.queryClient
        .ensureQueryData(getListLodgesQueryOptions())
        .catch(() => {}),
      // Favorites are per user, so this call needs the browser's cookie.
      context.user &&
        context.queryClient
          .ensureQueryData(
            getListFavoriteLodgesQueryOptions({ fetch: cookieHeader() }),
          )
          .catch(() => {}),
    ]),
  component: LodgesPage,
});

function LodgesPage() {
  const user = Route.useRouteContext({ select: (c) => c.user });

  return (
    <TitledPage title="Lodges">
      {user?.isAdmin && <AddLodge />}
      <LodgeList signedIn={!!user} isAdmin={!!user?.isAdmin} />
    </TitledPage>
  );
}
