"use client";

import { AdminAddDialog } from "@/components/admin-add-dialog/admin-add-dialog";
import { StageForm } from "./stage-form";

export function AddStage() {
  return (
    <AdminAddDialog title="Add stage">
      {(close) => <StageForm onSuccess={close} />}
    </AdminAddDialog>
  );
}
