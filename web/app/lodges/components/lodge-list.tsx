"use client";

import { useQueryClient } from "@tanstack/react-query";
import { EmptyState } from "@/components/ui/state/empty-state";
import { ErrorState } from "@/components/ui/state/error-state";
import {
  List,
  ListItem,
  ListItemContent,
  ListItemMeta,
} from "@/components/ui/list/list";
import { LoadingState } from "@/components/ui/state/loading-state";
import { DeleteButton } from "@/components/delete-button/delete-button";
import { FavoriteButton } from "@/components/favorite-button/favorite-button";
import {
  getListFavoriteLodgesQueryKey,
  getListLodgesQueryKey,
  useAddFavoriteLodge,
  useDeleteLodge,
  useListFavoriteLodges,
  useListLodges,
  useRemoveFavoriteLodge,
} from "@/lib/api/__generated__";
import { useSession } from "@/lib/auth/session";

const entityName = "lodges";

export function LodgeList() {
  const listLodges = useListLodges();
  const session = useSession();
  const queryClient = useQueryClient();
  const deleteLodge = useDeleteLodge({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getListLodgesQueryKey() }),
    },
  });
  // Only signed in and with lodges to show; the list works without the IDs:
  // hearts show once they have loaded.
  const listFavoriteLodges = useListFavoriteLodges({
    query: {
      enabled: !!session.data && !!listLodges.data?.length,
      select: (ids) => new Set(ids),
    },
  });

  if (listLodges.isError) {
    return <ErrorState entityName={entityName} />;
  }

  if (listLodges.isPending) {
    return <LoadingState entityName={entityName} />;
  }

  if (listLodges.data.length === 0) {
    return <EmptyState entityName={entityName} />;
  }

  return (
    <List>
      {listLodges.data.map((lodge) => (
        <ListItem key={lodge.id}>
          <ListItemContent>{lodge.name}</ListItemContent>
          <ListItemMeta>
            <time dateTime={lodge.createdAt}>
              {new Date(lodge.createdAt).toLocaleDateString()}
            </time>
            {listFavoriteLodges.data && (
              <FavoriteLodgeButton
                id={lodge.id}
                name={lodge.name}
                pressed={listFavoriteLodges.data.has(lodge.id)}
              />
            )}
            {session.data?.isAdmin && (
              <DeleteButton
                name={lodge.name}
                dialogTitle={`Delete lodge '${lodge.name}'?`}
                successMessage={`Lodge '${lodge.name}' deleted`}
                onDelete={() => deleteLodge.mutateAsync({ id: lodge.id })}
              />
            )}
          </ListItemMeta>
        </ListItem>
      ))}
    </List>
  );
}

function FavoriteLodgeButton({
  id,
  name,
  pressed,
}: {
  id: string;
  name: string;
  pressed: boolean;
}) {
  const queryClient = useQueryClient();
  const queryKey = getListFavoriteLodgesQueryKey();

  // The heart changes at once and rolls back if the request fails.
  // Same scope per lodge, so its requests run in click order.
  const mutation = (favorite: boolean) => ({
    scope: { id },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<string[]>(queryKey) ?? [];
      queryClient.setQueryData(
        queryKey,
        favorite ? [...previous, id] : previous.filter((i) => i !== id),
      );
      return previous;
    },
    onError: (_error: unknown, _variables: unknown, previous?: string[]) =>
      queryClient.setQueryData(queryKey, previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
  const addFavoriteLodge = useAddFavoriteLodge({ mutation: mutation(true) });
  const removeFavoriteLodge = useRemoveFavoriteLodge({
    mutation: mutation(false),
  });

  return (
    <FavoriteButton
      name={name}
      pressed={pressed}
      onClick={() =>
        (pressed ? removeFavoriteLodge : addFavoriteLodge).mutate({ id })
      }
    />
  );
}
