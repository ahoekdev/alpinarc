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
import { FavoriteButton } from "@/components/ui/favorite-button/favorite-button";
import {
  getListFavoriteLodgesQueryKey,
  useAddFavoriteLodge,
  useListFavoriteLodges,
  useListLodges,
  useRemoveFavoriteLodge,
} from "@/lib/api/__generated__";
import { useSession } from "@/lib/auth/session";

const entityName = "lodges";

export function LodgeList() {
  const { data: lodges, isPending, isError } = useListLodges();
  const { data: user } = useSession();
  // The list works without the IDs: hearts show once they have loaded.
  const { data: favoriteIds } = useListFavoriteLodges({
    query: { enabled: !!user },
  });

  if (isError) {
    return <ErrorState entityName={entityName} />;
  }

  if (isPending) {
    return <LoadingState entityName={entityName} />;
  }

  if (lodges.length === 0) {
    return <EmptyState entityName={entityName} />;
  }

  return (
    <List>
      {lodges.map((lodge) => (
        <ListItem key={lodge.id}>
          <ListItemContent>{lodge.name}</ListItemContent>
          <ListItemMeta>
            <time dateTime={lodge.createdAt}>
              {new Date(lodge.createdAt).toLocaleDateString()}
            </time>
            {favoriteIds && (
              <FavoriteLodgeButton
                id={lodge.id}
                name={lodge.name}
                pressed={favoriteIds.includes(lodge.id)}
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

  // Same scope per lodge, so its requests run in click order.
  const mutation = (setFavorite: boolean) => ({
    scope: { id },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<string[]>(queryKey);
      queryClient.setQueryData<string[]>(queryKey, (ids = []) =>
        setFavorite
          ? [...ids.filter((i) => i !== id), id]
          : ids.filter((i) => i !== id),
      );
      return { previous };
    },
    onError: (
      _error: unknown,
      _variables: unknown,
      context?: { previous?: string[] },
    ) => queryClient.setQueryData(queryKey, context?.previous),
    // Refetch only after this lodge's last queued request, so the heart doesn't blink back.
    onSettled: () => {
      const pending = queryClient.isMutating({
        predicate: (m) => m.options.scope?.id === id,
      });
      if (pending === 1) return queryClient.invalidateQueries({ queryKey });
    },
  });
  const add = useAddFavoriteLodge({ mutation: mutation(true) });
  const remove = useRemoveFavoriteLodge({ mutation: mutation(false) });

  return (
    <FavoriteButton
      name={name}
      pressed={pressed}
      onClick={() => (pressed ? remove : add).mutate({ id })}
    />
  );
}
