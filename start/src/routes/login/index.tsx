import { createFileRoute } from "@tanstack/react-router";
import { TitledPage } from "@/components/titled-page/titled-page";
import { LoginForm } from "./-components/login-form";

export const Route = createFileRoute("/login/")({
  head: () => ({ meta: [{ title: "Log in | alpinarc" }] }),
  component: () => (
    <TitledPage title="Log in">
      <LoginForm />
    </TitledPage>
  ),
});
