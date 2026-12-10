import { createFileRoute } from "@tanstack/react-router";
import { AddStage } from "@/app/stages/components/add-stage";
import { StageList } from "@/app/stages/components/stage-list";
import { TitledPage } from "@/components/titled-page/titled-page";
import { getListStagesQueryOptions } from "@/lib/api/__generated__";

export const Route = createFileRoute("/stages")({
  head: () => ({ meta: [{ title: "Stages | alpinarc" }] }),
  // prefetchQuery never throws: on an error the list shows its error state.
  loader: ({ context }) =>
    context.queryClient.prefetchQuery(getListStagesQueryOptions()),
  component: StagesPage,
});

function StagesPage() {
  const routeContext = Route.useRouteContext();
  const isAdmin = !!routeContext.user?.isAdmin;

  return (
    <TitledPage title="Stages">
      {isAdmin && <AddStage />}
      <StageList isAdmin={isAdmin} />
    </TitledPage>
  );
}
