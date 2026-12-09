"use client";

import { EmptyState } from "@/components/ui/state/empty-state";
import { ErrorState } from "@/components/ui/state/error-state";
import { List, ListItem, ListItemContent } from "@/components/ui/list/list";
import { LoadingState } from "@/components/ui/state/loading-state";
import { useListStages } from "@/lib/api/__generated__";
import { formatStage } from "@/lib/format";

const entityName = "stages";

export function StageList() {
  const stages = useListStages();

  if (stages.isError) {
    return <ErrorState entityName={entityName} />;
  }

  if (stages.isPending) {
    return <LoadingState entityName={entityName} />;
  }

  if (stages.data.length === 0) {
    return <EmptyState entityName={entityName} />;
  }

  return (
    <List>
      {stages.data.map((stage) => (
        <ListItem key={stage.id}>
          <ListItemContent>{formatStage(stage)}</ListItemContent>
        </ListItem>
      ))}
    </List>
  );
}
