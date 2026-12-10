import { createFileRoute } from "@tanstack/react-router";
import { LoginForm } from "@/app/login/login-form";
import { TitledPage } from "@/components/titled-page/titled-page";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Log in | alpinarc" }] }),
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
  }),
  component: () => (
    <TitledPage title="Log in">
      <LoginForm />
    </TitledPage>
  ),
});
