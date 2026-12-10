"use client";

import { Button } from "@/components/ui/button/button";
import { Dialog } from "@/components/ui/dialog/dialog";
import { TourForm } from "./tour-form";

/** The "Add tour" button and its dialog. Show it only to admins. */
export function AddTour() {
  return (
    <Dialog trigger={<Button>Add tour</Button>} title="Add tour">
      {(close) => <TourForm onSuccess={close} />}
    </Dialog>
  );
}
