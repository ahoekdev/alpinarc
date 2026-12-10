import { Link } from "@tanstack/react-router";
import { Container } from "@/components/ui/container/container";
import { AuthNav } from "./auth-nav";
import styles from "./site-header.module.css";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Container>
        <div className={styles.bar}>
          <Link to="/">alpinarc</Link>
          <nav className={styles.nav}>
            <Link to="/lodges">Lodges</Link>
            <Link to="/stages">Stages</Link>
            <Link to="/tours">Tours</Link>
          </nav>
          <AuthNav />
        </div>
      </Container>
    </header>
  );
}
