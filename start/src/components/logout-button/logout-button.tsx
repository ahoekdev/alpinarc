import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button/button";
import { useLogout } from "@/lib/api/__generated__";
import { sessionQueryOptions } from "@/lib/auth/current-user";
import { isProtectedPath } from "@/lib/auth/paths";

type LogoutButtonProps = {
  variant?: "primary" | "link";
};

/**
 * Logs out and resets the query cache, the session included. On a public page
 * you stay where you are; from `/account` you go to `/`.
 */
export function LogoutButton({ variant }: LogoutButtonProps) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const logout = useLogout({
    mutation: {
      onSuccess: async () => {
        // Signed out first, so the page stops asking for per-user data, then
        // reset the rest of the cache.
        queryClient.removeQueries({ queryKey: sessionQueryOptions.queryKey });
        if (isProtectedPath(router.state.location.pathname)) {
          await router.navigate({ to: "/" });
        } else {
          await router.invalidate();
        }
        await queryClient.resetQueries();
      },
    },
  });

  return (
    <Button
      type="button"
      variant={variant}
      disabled={logout.isPending}
      onClick={() => logout.mutate()}
    >
      Log out
    </Button>
  );
}
