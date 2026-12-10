"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useState, type ReactElement, type ReactNode } from "react";
import { Button } from "../button/button";
import styles from "./dialog.module.css";

type DialogProps = {
  /** The button that opens the dialog, e.g. `<Button>Add lodge</Button>`. */
  trigger: ReactElement;
  title: ReactNode;
  /**
   * The content. It gets `close`, e.g. to close the dialog after a form saves.
   * End it with a `DialogActions` that holds its buttons and a `DialogClose`.
   */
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
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

/** The dialog's buttons, side by side: e.g. a form's submit button and `DialogClose`. */
export function DialogActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}

/** The button that closes the dialog it's in. */
export function DialogClose() {
  return (
    <BaseDialog.Close render={<Button variant="secondary" />}>
      Close
    </BaseDialog.Close>
  );
}
