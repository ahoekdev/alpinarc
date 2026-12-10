import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { TitledPage } from "@/components/titled-page/titled-page";
import { LoadingState } from "@/components/ui/state/loading-state";
import { getListStagesQueryOptions } from "@/lib/api/__generated__";
import { createServerQueryClient } from "@/lib/api/server-query-client";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AddStage } from "./components/add-stage";
import { StageList } from "./components/stage-list";

export const metadata: Metadata = {
  title: "Stages | alpinarc",
};

export default function StagesPage() {
  return (
    <TitledPage title="Stages">
      <Suspense fallback={<LoadingState entityName="stages" />}>
        <Stages />
      </Suspense>
    </TitledPage>
  );
}

async function Stages() {
  const queryClient = createServerQueryClient();
  const [user] = await Promise.all([
    getCurrentUser(),
    queryClient.query(getListStagesQueryOptions()).catch(() => {}),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AddStage isAdmin={!!user?.isAdmin} />
      <StageList isAdmin={!!user?.isAdmin} />
    </HydrationBoundary>
  );
}
