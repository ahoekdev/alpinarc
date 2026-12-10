import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordForm } from "@/app/forgot-password/forgot-password-form";
import { TitledPage } from "@/components/titled-page/titled-page";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Forgot your password | alpinarc" }] }),
  component: () => (
    <TitledPage title="Forgot your password">
      <ForgotPasswordForm />
    </TitledPage>
  ),
});
