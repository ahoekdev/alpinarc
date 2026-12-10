"use client";

import { Button } from "@/components/ui/button/button";
import { Dialog } from "@/components/ui/dialog/dialog";
import { LodgeForm } from "./lodge-form";

/** The "Add lodge" button and its dialog. Show it only to admins. */
export function AddLodge() {
  return (
    <Dialog trigger={<Button>Add lodge</Button>} title="Add lodge">
      {(close) => <LodgeForm onSuccess={close} />}
    </Dialog>
  );
}
