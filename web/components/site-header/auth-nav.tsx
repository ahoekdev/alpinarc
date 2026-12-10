import Link from "next/link";
import { LogoutButton } from "@/components/logout-button/logout-button";
import { getCurrentUser } from "@/lib/auth/current-user";
import styles from "./site-header.module.css";

/**
 * "Log in" and "Sign up" when signed out, "Account" and "Log out" when signed
 * in, and a notice when the API can't say. Read on the server for each request;
 * the header streams it in behind `<Suspense>` without a fallback.
 */
export async function AuthNav() {
  const user = await getCurrentUser();

  return (
    <nav className={styles.auth} aria-label="Account">
      {user ? (
        <>
          <Link href="/account">Account</Link>
          <LogoutButton variant="link" />
        </>
      ) : user === null ? (
        <>
          <Link href="/login">Log in</Link>
          <Link href="/register">Sign up</Link>
        </>
      ) : (
        "Sign-in is unavailable right now"
      )}
    </nav>
  );
}
