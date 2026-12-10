import { createFileRoute } from "@tanstack/react-router";
import { TourDetails } from "@/app/tour/components/tour-details";
import { Container } from "@/components/ui/container/container";
import { Page } from "@/components/ui/page/page";
import { getGetTourQueryOptions } from "@/lib/api/__generated__";

export const Route = createFileRoute("/tours/$id")({
  head: () => ({ meta: [{ title: "Tour | alpinarc" }] }),
  // prefetchQuery never throws: on an error the details show their error state.
  loader: ({ context, params }) =>
    context.queryClient.prefetchQuery(getGetTourQueryOptions(params.id)),
  component: TourPage,
});

function TourPage() {
  const params = Route.useParams();
  const routeContext = Route.useRouteContext();

  return (
    <Page>
      <Container>
        <TourDetails id={params.id} isAdmin={!!routeContext.user?.isAdmin} />
      </Container>
    </Page>
  );
}
