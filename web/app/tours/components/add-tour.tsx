"use client";

import { Button } from "@/components/ui/button/button";
import { Dialog } from "@/components/ui/dialog/dialog";
import { TourForm } from "./tour-form";

/** The "Add tour" button and its dialog, only for admins. */
export function AddTour({ isAdmin }: { isAdmin: boolean }) {
  return isAdmin ? (
    <Dialog trigger={<Button>Add tour</Button>} title="Add tour">
      {(close) => <TourForm onSuccess={close} />}
    </Dialog>
  ) : null;
}
