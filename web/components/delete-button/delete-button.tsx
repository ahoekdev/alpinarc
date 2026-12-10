"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { IconButton } from "@/components/ui/button/button";
import { useToastManager } from "@/components/ui/toast/toast";
import { problemMessage } from "@/lib/api/problem-details";
import { useSession } from "@/lib/auth/session";

type DeleteButtonProps = {
  kind: "Lodge" | "Stage" | "Tour";
  name: string;
  onDelete: () => Promise<unknown>;
};

/** A trash button that deletes `name` on one click and toasts the result, only for admins. */
export function DeleteButton({ kind, name, onDelete }: DeleteButtonProps) {
  const session = useSession();
  const toastManager = useToastManager();
  const [pending, setPending] = useState(false);

  if (!session.data?.isAdmin) return null;

  async function handleClick() {
    setPending(true);
    try {
      await onDelete();
      toastManager.add({ title: `${kind} '${name}' deleted` });
    } catch (error) {
      toastManager.add({ title: problemMessage(error) });
    } finally {
      setPending(false);
    }
  }

  return (
    <IconButton
      label={`Delete ${name}`}
      disabled={pending}
      onClick={handleClick}
    >
      <Trash2 aria-hidden="true" />
    </IconButton>
  );
}
