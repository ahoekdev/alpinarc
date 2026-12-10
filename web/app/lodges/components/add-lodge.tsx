"use client";

import { Dialog } from "@/components/ui/dialog/dialog";
import { useSession } from "@/lib/auth/session";
import { LodgeForm } from "./lodge-form";

/** The "Add lodge" button and its dialog, only for admins. */
export function AddLodge() {
  const session = useSession();
  return session.data?.isAdmin ? (
    <Dialog trigger="Add lodge" title="Add lodge">
      {(close) => <LodgeForm onSuccess={close} />}
    </Dialog>
  ) : null;
}
