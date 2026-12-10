import { createFileRoute } from "@tanstack/react-router";
import { AddTour } from "@/app/tours/components/add-tour";
import { TourList } from "@/app/tours/components/tour-list";
import { TitledPage } from "@/components/titled-page/titled-page";
import { getListToursQueryOptions } from "@/lib/api/__generated__";

export const Route = createFileRoute("/tours/")({
  head: () => ({ meta: [{ title: "Tours | alpinarc" }] }),
  // prefetchQuery never throws: on an error the list shows its error state.
  loader: ({ context }) =>
    context.queryClient.prefetchQuery(getListToursQueryOptions()),
  component: ToursPage,
});

function ToursPage() {
  const routeContext = Route.useRouteContext();

  return (
    <TitledPage title="Tours">
      {routeContext.user?.isAdmin && <AddTour />}
      <TourList />
    </TitledPage>
  );
}
