"use client";

import { Dialog } from "@/components/ui/dialog/dialog";
import { useSession } from "@/lib/auth/session";
import { TourForm } from "./tour-form";

/** The "Add tour" button and its dialog, only for admins. */
export function AddTour() {
  const session = useSession();
  return session.data?.isAdmin ? (
    <Dialog trigger="Add tour" title="Add tour">
      {(close) => <TourForm onSuccess={close} />}
    </Dialog>
  ) : null;
}
