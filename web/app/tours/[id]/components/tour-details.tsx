"use client";

import { use } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { DeleteButton } from "@/components/delete-button/delete-button";
import { PageTitle } from "@/components/ui/page-title/page-title";
import {
  List,
  ListItem,
  ListItemContent,
  ListItemMeta,
} from "@/components/ui/list/list";
import { Stack } from "@/components/ui/stack/stack";
import { ErrorState } from "@/components/ui/state/error-state";
import { LoadingState } from "@/components/ui/state/loading-state";
import {
  getListToursQueryKey,
  useDeleteTour,
  useGetTour,
} from "@/lib/api/__generated__";
import { useSession } from "@/lib/auth/session";
import { formatNumbers, formatStageRoute } from "@/lib/format";

type TourDetailsProps = {
  params: Promise<{ id: string }>;
};

export function TourDetails({ params }: TourDetailsProps) {
  const { id } = use(params);
  const getTour = useGetTour(id, {
    // A 404 won't change on a retry.
    query: { retry: (count, error) => error.status !== 404 && count < 3 },
  });

  const session = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const deleteTour = useDeleteTour({
    mutation: {
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: getListToursQueryKey(),
        });
        router.push("/tours");
      },
    },
  });

  if (getTour.error?.status === 404) {
    return <p>This tour doesn&apos;t exist.</p>;
  }

  if (getTour.error) {
    return <ErrorState entityName="tour" />;
  }

  if (getTour.isPending) {
    return <LoadingState entityName="tour" />;
  }

  return (
    <Stack>
      <PageTitle>{getTour.data.name}</PageTitle>
      {session.data?.isAdmin && (
        <DeleteButton
          name={getTour.data.name}
          dialogTitle={`Delete tour '${getTour.data.name}'?`}
          successMessage={`Tour '${getTour.data.name}' deleted`}
          onDelete={() => deleteTour.mutateAsync({ id })}
        />
      )}
      {getTour.data.description && <p>{getTour.data.description}</p>}
      {getTour.data.stages.length === 0 ? (
        <p>No stages yet.</p>
      ) : (
        <List>
          {getTour.data.stages.map(({ position, stage }) => (
            <ListItem key={position}>
              <ListItemContent>
                {position}. {formatStageRoute(stage)}
              </ListItemContent>
              <ListItemMeta>{formatNumbers(stage)}</ListItemMeta>
            </ListItem>
          ))}
        </List>
      )}
      <p>Total: {formatNumbers(getTour.data.totals)}</p>
    </Stack>
  );
}
