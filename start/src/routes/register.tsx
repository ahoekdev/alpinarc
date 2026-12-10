import { createFileRoute } from "@tanstack/react-router";
import { RegisterForm } from "@/app/register/register-form";
import { TitledPage } from "@/components/titled-page/titled-page";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Sign up | alpinarc" }] }),
  component: () => (
    <TitledPage title="Sign up">
      <RegisterForm />
    </TitledPage>
  ),
});
