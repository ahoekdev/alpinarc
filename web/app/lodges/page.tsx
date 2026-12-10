import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { TitledPage } from "@/components/titled-page/titled-page";
import { LoadingState } from "@/components/ui/state/loading-state";
import {
  getListFavoriteLodgesQueryOptions,
  getListLodgesQueryOptions,
} from "@/lib/api/__generated__";
import { createServerQueryClient } from "@/lib/api/server-query-client";
import { cookieHeader, getCurrentUser } from "@/lib/auth/current-user";
import { AddLodge } from "./components/add-lodge";
import { LodgeList } from "./components/lodge-list";

export const metadata: Metadata = {
  title: "Lodges | alpinarc",
};

export default function LodgesPage() {
  return (
    <TitledPage title="Lodges">
      <Suspense fallback={<LoadingState entityName="lodges" />}>
        <Lodges />
      </Suspense>
    </TitledPage>
  );
}

async function Lodges() {
  const queryClient = createServerQueryClient();
  const fetch = await cookieHeader();
  const [user] = await Promise.all([
    getCurrentUser(),
    queryClient.query(getListLodgesQueryOptions({ fetch })).catch(() => {}),
  ]);
  if (user) {
    await queryClient
      .query(getListFavoriteLodgesQueryOptions({ fetch }))
      .catch(() => {});
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AddLodge isAdmin={!!user?.isAdmin} />
      <LodgeList signedIn={!!user} isAdmin={!!user?.isAdmin} />
    </HydrationBoundary>
  );
}
