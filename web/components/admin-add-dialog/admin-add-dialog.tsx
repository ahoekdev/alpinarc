"use client";

import type { ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog/dialog";
import { useSession } from "@/lib/auth/session";

type AdminAddDialogProps = {
  title: string;
  children: (close: () => void) => ReactNode;
};

/** The "Add …" button on a list page, only for admins: opens `children` in a dialog. */
export function AdminAddDialog({ title, children }: AdminAddDialogProps) {
  const session = useSession();
  return session.data?.isAdmin ? (
    <Dialog trigger={title} title={title}>
      {children}
    </Dialog>
  ) : null;
}
