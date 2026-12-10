import { Button as BaseButton } from "@base-ui/react/button";
import { Link, type LinkComponentProps } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import styles from "./button.module.css";

type Variant = "primary" | "secondary" | "link";

type ButtonProps = Omit<ComponentProps<typeof BaseButton>, "className"> & {
  /**
   * `secondary` is the white version of `primary`, e.g. "Close" in a dialog.
   * `link` looks like a link, e.g. "Log out" in the header.
   */
  variant?: Variant;
};

export function Button({ variant = "primary", ...props }: ButtonProps) {
  return <BaseButton className={styles[variant]} {...props} />;
}

type IconButtonProps = Omit<
  ComponentProps<typeof BaseButton>,
  "className" | "aria-label"
> & {
  /** The accessible name: an icon has no text for screen readers to read. */
  label: string;
};

/** A button that shows only an icon, e.g. the favorite heart. */
export function IconButton({ label, ...props }: IconButtonProps) {
  return <BaseButton className={styles.icon} aria-label={label} {...props} />;
}

type ButtonLinkProps = Omit<LinkComponentProps, "className">;

/** A link that looks like a primary button, e.g. "Add lodge". */
export function ButtonLink(props: ButtonLinkProps) {
  return <Link className={styles.primary} {...props} />;
}
