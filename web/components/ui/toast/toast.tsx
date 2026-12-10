"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Toast } from "@base-ui/react/toast";
import styles from "./toast.module.css";

/** Adds toasts: `toastManager.add({ title, type })`, with `type` "success" or "warning" for its color. */
export const useToastManager = Toast.useToastManager;

/**
 * Shows toasts at the bottom right of the screen. Mount it once, then call
 * `useToastManager` anywhere below it.
 *
 * @example
 * const toastManager = useToastManager();
 * toastManager.add({ title: "Lodge deleted", type: "success" });
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider>
      {children}
      <Toast.Portal>
        <Toast.Viewport className={styles.viewport}>
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList() {
  const toastManager = useToastManager();

  return toastManager.toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} className={styles.toast}>
      <div className={styles.text}>
        <Toast.Title className={styles.title} />
        <Toast.Description className={styles.description} />
      </div>
      <Toast.Close className={styles.close} aria-label="Close">
        <X aria-hidden="true" />
      </Toast.Close>
    </Toast.Root>
  ));
}
