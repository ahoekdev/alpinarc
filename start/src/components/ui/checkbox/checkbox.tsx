import type { ComponentProps, ReactNode } from "react";
import styles from "./checkbox.module.css";

type CheckboxProps = Omit<ComponentProps<"input">, "type" | "className"> & {
  label: ReactNode;
  error?: string;
};

/** A checkbox with its label beside it. Passes `ref` through for React Hook Form. */
export function Checkbox({ label, error, ...props }: CheckboxProps) {
  return (
    <div className={styles.checkbox}>
      <label className={styles.label}>
        <input
          type="checkbox"
          aria-invalid={error ? true : undefined}
          {...props}
        />
        {label}
      </label>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
