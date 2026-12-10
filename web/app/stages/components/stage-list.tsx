"use client";

import { useQueryClient } from "@tanstack/react-query";
import { DeleteButton } from "@/components/delete-button/delete-button";
import { EmptyState } from "@/components/ui/state/empty-state";
import { ErrorState } from "@/components/ui/state/error-state";
import {
  List,
  ListItem,
  ListItemContent,
  ListItemMeta,
} from "@/components/ui/list/list";
import { LoadingState } from "@/components/ui/state/loading-state";
import {
  getListStagesQueryKey,
  useDeleteStage,
  useListStages,
} from "@/lib/api/__generated__";
import { useSession } from "@/lib/auth/session";
import { formatStage } from "@/lib/format";

const entityName = "stages";

export function StageList() {
  const listStages = useListStages();
  const session = useSession();
  const queryClient = useQueryClient();
  const deleteStage = useDeleteStage({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getListStagesQueryKey() }),
    },
  });

  if (listStages.isError) {
    return <ErrorState entityName={entityName} />;
  }

  if (listStages.isPending) {
    return <LoadingState entityName={entityName} />;
  }

  if (listStages.data.length === 0) {
    return <EmptyState entityName={entityName} />;
  }

  return (
    <List>
      {listStages.data.map((stage) => (
        <ListItem key={stage.id}>
          <ListItemContent>{formatStage(stage)}</ListItemContent>
          {session.data?.isAdmin && (
            <ListItemMeta>
              <DeleteButton
                name={formatStage(stage)}
                dialogTitle={`Delete stage '${formatStage(stage)}'?`}
                successMessage={`Stage '${formatStage(stage)}' deleted`}
                onDelete={() => deleteStage.mutateAsync({ id: stage.id })}
              />
            </ListItemMeta>
          )}
        </ListItem>
      ))}
    </List>
  );
}
