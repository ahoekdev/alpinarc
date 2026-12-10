"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button/button";
import { useLogout } from "@/lib/api/__generated__";
import { isProtectedPath } from "@/lib/auth/paths";
import { clearSession } from "@/lib/auth/session";

type LogoutButtonProps = {
  variant?: "primary" | "link";
};

/**
 * Logs out and clears the query cache. On a public page you stay where you
 * are; from `/account` you go to `/`.
 */
export function LogoutButton({ variant }: LogoutButtonProps) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const logout = useLogout({
    mutation: {
      onSuccess: async () => {
        if (isProtectedPath(window.location.pathname)) {
          router.push("/");
        }
        router.refresh();
        await clearSession(queryClient);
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
