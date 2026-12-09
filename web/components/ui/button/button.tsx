import { Button as BaseButton } from "@base-ui/react/button";
import Link from "next/link";
import type { ComponentProps } from "react";
import styles from "./button.module.css";

type Variant = "primary" | "text" | "icon";

type ButtonProps = Omit<ComponentProps<typeof BaseButton>, "className"> & {
  /**
   * `text` looks like a link, e.g. "Log out" in the header. `icon` shows only its
   * icon child, so give it an `aria-label`.
   */
  variant?: Variant;
};

export function Button({ variant = "primary", ...props }: ButtonProps) {
  return <BaseButton className={styles[variant]} {...props} />;
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className">;

/** A link that looks like a primary button, e.g. "Add lodge". */
export function ButtonLink(props: ButtonLinkProps) {
  return <Link className={styles.primary} {...props} />;
}
