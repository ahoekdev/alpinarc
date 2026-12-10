import { Link, useRouteContext } from "@tanstack/react-router";
import { LogoutButton } from "@/components/logout-button/logout-button";
import styles from "./site-header.module.css";

/**
 * "Log in" and "Sign up" when signed out, "Account" and "Log out" when signed
 * in, and a notice when the API can't say. The user comes from the root
 * route's context.
 */
export function AuthNav() {
  const routeContext = useRouteContext({ from: "__root__" });
  const user = routeContext.user;

  return (
    <nav className={styles.auth} aria-label="Account">
      {user ? (
        <>
          <Link to="/account">Account</Link>
          <LogoutButton variant="link" />
        </>
      ) : user === null ? (
        <>
          <Link to="/login">Log in</Link>
          <Link to="/register">Sign up</Link>
        </>
      ) : (
        "Sign-in is unavailable right now"
      )}
    </nav>
  );
}
