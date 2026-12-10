import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { Container } from "@/components/ui/container/container";
import { Page } from "@/components/ui/page/page";
import { LoadingState } from "@/components/ui/state/loading-state";
import { getGetTourQueryOptions } from "@/lib/api/__generated__";
import { createServerQueryClient } from "@/lib/api/server-query-client";
import { getCurrentUser } from "@/lib/auth/current-user";
import { TourDetails } from "./components/tour-details";

export const metadata: Metadata = {
  title: "Tour | alpinarc",
};

export default function TourPage({ params }: PageProps<"/tours/[id]">) {
  // The id is only known at request time, so the rest of the page is
  // prerendered and the details stream in behind the fallback.
  return (
    <Page>
      <Container>
        <Suspense fallback={<LoadingState entityName="tour" />}>
          <Tour params={params} />
        </Suspense>
      </Container>
    </Page>
  );
}

async function Tour({ params }: Pick<PageProps<"/tours/[id]">, "params">) {
  const { id } = await params;
  const queryClient = createServerQueryClient();
  const [user] = await Promise.all([
    getCurrentUser(),
    queryClient.query(getGetTourQueryOptions(id)).catch(() => {}),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TourDetails id={id} isAdmin={!!user?.isAdmin} />
    </HydrationBoundary>
  );
}
