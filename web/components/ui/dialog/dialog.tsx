"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useState, type ReactElement, type ReactNode } from "react";
import { Button } from "../button/button";
import styles from "./dialog.module.css";

type DialogProps = {
  /** The button that opens the dialog, e.g. `<Button>Add lodge</Button>`. */
  trigger: ReactElement;
  title: ReactNode;
  /** The content. It gets `close`, e.g. to close the dialog after a form saves. */
  children: (close: () => void) => ReactNode;
};

export function Dialog({ trigger, title, children }: DialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <BaseDialog.Root open={open} onOpenChange={setOpen}>
      <BaseDialog.Trigger render={trigger} />
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.backdrop} />
        <BaseDialog.Popup className={styles.popup}>
          <BaseDialog.Title>{title}</BaseDialog.Title>
          {children(() => setOpen(false))}
          <BaseDialog.Close render={<Button variant="secondary" />}>
            Close
          </BaseDialog.Close>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
