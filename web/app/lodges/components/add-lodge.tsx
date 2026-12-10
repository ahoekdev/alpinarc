"use client";

import { AdminAddDialog } from "@/components/admin-add-dialog/admin-add-dialog";
import { LodgeForm } from "./lodge-form";

export function AddLodge() {
  return (
    <AdminAddDialog title="Add lodge">
      {(close) => <LodgeForm onSuccess={close} />}
    </AdminAddDialog>
  );
}
