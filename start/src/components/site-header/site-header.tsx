import { Link, useRouteContext } from "@tanstack/react-router";
import { LogoutButton } from "@/components/logout-button/logout-button";
import { Container } from "@/components/ui/container/container";
import styles from "./site-header.module.css";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Container>
        <div className={styles.bar}>
          <Link to="/">alpinarc</Link>
          <nav className={styles.nav}>
            <Link to="/lodges">Lodges</Link>
            <a href="/stages">Stages</a>
            <a href="/tours">Tours</a>
          </nav>
          <AuthNav />
        </div>
      </Container>
    </header>
  );
}

/**
 * "Log in" and "Sign up" when signed out, "Account" and "Log out" when signed
 * in, and a notice when the API can't say.
 */
function AuthNav() {
  const user = useRouteContext({ from: "__root__", select: (c) => c.user });

  return (
    <nav className={styles.auth} aria-label="Account">
      {user ? (
        <>
          <a href="/account">Account</a>
          <LogoutButton variant="link" />
        </>
      ) : user === null ? (
        <>
          <Link to="/login">Log in</Link>
          <a href="/register">Sign up</a>
        </>
      ) : (
        "Sign-in is unavailable right now"
      )}
    </nav>
  );
}
