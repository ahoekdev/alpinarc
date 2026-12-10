"use client";

import { Button } from "@/components/ui/button/button";
import { Dialog } from "@/components/ui/dialog/dialog";
import { StageForm } from "./stage-form";

/** The "Add stage" button and its dialog. Show it only to admins. */
export function AddStage() {
  return (
    <Dialog trigger={<Button>Add stage</Button>} title="Add stage">
      {(close) => <StageForm onSuccess={close} />}
    </Dialog>
  );
}
