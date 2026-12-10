"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useState, type ReactNode } from "react";
import { Button } from "../button/button";
import styles from "./dialog.module.css";

type DialogProps = {
  /** The label of the button that opens the dialog. */
  trigger: ReactNode;
  title: ReactNode;
  /** Content, or a function that gets `close`, e.g. to close after a form saves. */
  children: ReactNode | ((close: () => void) => ReactNode);
};

export function Dialog({ trigger, title, children }: DialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <BaseDialog.Root open={open} onOpenChange={setOpen}>
      <BaseDialog.Trigger render={<Button />}>{trigger}</BaseDialog.Trigger>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.backdrop} />
        <BaseDialog.Popup className={styles.popup}>
          <BaseDialog.Title>{title}</BaseDialog.Title>
          {typeof children === "function"
            ? children(() => setOpen(false))
            : children}
          <BaseDialog.Close render={<Button variant="secondary" />}>
            Close
          </BaseDialog.Close>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
