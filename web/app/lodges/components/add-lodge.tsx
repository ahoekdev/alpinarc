"use client";

import { Button } from "@/components/ui/button/button";
import { Dialog } from "@/components/ui/dialog/dialog";
import { LodgeForm } from "./lodge-form";

/** The "Add lodge" button and its dialog, only for admins. */
export function AddLodge({ isAdmin }: { isAdmin: boolean }) {
  return isAdmin ? (
    <Dialog trigger={<Button>Add lodge</Button>} title="Add lodge">
      {(close) => <LodgeForm onSuccess={close} />}
    </Dialog>
  ) : null;
}
