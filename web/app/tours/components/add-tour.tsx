"use client";

import { AdminAddDialog } from "@/components/admin-add-dialog/admin-add-dialog";
import { TourForm } from "./tour-form";

export function AddTour() {
  return (
    <AdminAddDialog title="Add tour">
      {(close) => <TourForm onSuccess={close} />}
    </AdminAddDialog>
  );
}
