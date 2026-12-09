"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth/session";
import { LogoutButton } from "@/components/logout-button/logout-button";
import styles from "./site-header.module.css";

/**
 * "Log in" and "Sign up" when signed out, "Account" and "Log out" when signed
 * in. Nothing while the session loads, so the header doesn't flicker.
 */
export function AuthNav() {
  const { data: user, isPending } = useSession();

  if (isPending) {
    return null;
  }

  return (
    <nav className={styles.auth} aria-label="Account">
      {user ? (
        <>
          <Link href="/account">Account</Link>
          <LogoutButton variant="link" />
        </>
      ) : (
        <>
          <Link href="/login">Log in</Link>
          <Link href="/register">Sign up</Link>
        </>
      )}
    </nav>
  );
}
