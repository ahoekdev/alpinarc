"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button/button";
import {
  Dialog,
  DialogActions,
  DialogClose,
} from "@/components/ui/dialog/dialog";
import { useToastManager } from "@/components/ui/toast/toast";
import { problemMessage } from "@/lib/api/problem-details";

type DeleteButtonProps = {
  /** What gets deleted, for the button's accessible name: "Delete {name}". */
  name: string;
  dialogTitle: string;
  successMessage: string;
  onDelete: () => Promise<unknown>;
};

/** A trash button that asks to confirm, deletes and toasts the result. Show it only to admins. */
export function DeleteButton({
  name,
  dialogTitle,
  successMessage,
  onDelete,
}: DeleteButtonProps) {
  const toastManager = useToastManager();
  const [pending, setPending] = useState(false);

  async function handleDelete() {
    setPending(true);
    try {
      await onDelete();
      toastManager.add({ title: successMessage, type: "success" });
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
      title={dialogTitle}
    >
      {(close) => (
        <DialogActions>
          <Button
            onClick={() => {
              close();
              void handleDelete();
            }}
          >
            Delete
          </Button>
          <DialogClose />
        </DialogActions>
      )}
    </Dialog>
  );
}
