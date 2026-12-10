import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { TitledPage } from "@/components/titled-page/titled-page";
import { LoadingState } from "@/components/ui/state/loading-state";
import { getListToursQueryOptions } from "@/lib/api/__generated__";
import { createServerQueryClient } from "@/lib/api/server-query-client";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AddTour } from "./components/add-tour";
import { TourList } from "./components/tour-list";

export const metadata: Metadata = {
  title: "Tours | alpinarc",
};

export default function ToursPage() {
  return (
    <TitledPage title="Tours">
      <Suspense fallback={<LoadingState entityName="tours" />}>
        <Tours />
      </Suspense>
    </TitledPage>
  );
}

async function Tours() {
  const queryClient = createServerQueryClient();
  const [user] = await Promise.all([
    getCurrentUser(),
    queryClient.query(getListToursQueryOptions()).catch(() => {}),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AddTour isAdmin={!!user?.isAdmin} />
      <TourList />
    </HydrationBoundary>
  );
}
