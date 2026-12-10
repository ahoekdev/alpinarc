import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button/button";
import { useLogout } from "@/lib/api/__generated__";
import { isProtectedPath } from "@/lib/auth/paths";

type LogoutButtonProps = {
  variant?: "primary" | "link";
};

/**
 * Logs out and resets the query cache. On a public page you stay where you
 * are; from `/account` you go to `/`.
 */
export function LogoutButton({ variant }: LogoutButtonProps) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const logout = useLogout({
    mutation: {
      onSuccess: async () => {
        // Also forgets the user, so the navigation reads it again.
        await queryClient.resetQueries();
        if (isProtectedPath(window.location.pathname)) {
          await router.navigate({ to: "/" });
        } else {
          await router.invalidate();
        }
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
