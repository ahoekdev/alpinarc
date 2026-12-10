"use client";

import { Button } from "@/components/ui/button/button";
import { Dialog } from "@/components/ui/dialog/dialog";
import { useSession } from "@/lib/auth/session";
import { StageForm } from "./stage-form";

/** The "Add stage" button and its dialog, only for admins. */
export function AddStage() {
  const session = useSession();
  return session.data?.isAdmin ? (
    <Dialog trigger={<Button>Add stage</Button>} title="Add stage">
      {(close) => <StageForm onSuccess={close} />}
    </Dialog>
  ) : null;
}
