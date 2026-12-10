"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button/button";
import { Dialog } from "@/components/ui/dialog/dialog";
import { useToastManager } from "@/components/ui/toast/toast";
import { problemMessage } from "@/lib/api/problem-details";
import { useSession } from "@/lib/auth/session";

type DeleteButtonProps = {
  kind: "Lodge" | "Stage" | "Tour";
  name: string;
  onDelete: () => Promise<unknown>;
};

/** A trash button that asks to confirm, deletes `name` and toasts the result, only for admins. */
export function DeleteButton({ kind, name, onDelete }: DeleteButtonProps) {
  const session = useSession();
  const toastManager = useToastManager();
  const [pending, setPending] = useState(false);

  if (!session.data?.isAdmin) return null;

  async function handleDelete() {
    setPending(true);
    try {
      await onDelete();
      toastManager.add({
        title: `${kind} '${name}' deleted`,
        type: "success",
      });
    } catch (error) {
      toastManager.add({ title: problemMessage(error), type: "warning" });
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      trigger={
        <IconButton label={`Delete ${name}`} disabled={pending}>
          <Trash2 aria-hidden="true" />
        </IconButton>
      }
      title={`Delete ${kind.toLowerCase()} '${name}'?`}
    >
      {(close) => (
        <Button
          onClick={() => {
            close();
            void handleDelete();
          }}
        >
          Delete
        </Button>
      )}
    </Dialog>
  );
}
