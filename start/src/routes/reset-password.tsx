import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordForm } from "@/app/reset-password/reset-password-form";
import { TitledPage } from "@/components/titled-page/titled-page";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Reset your password | alpinarc" }] }),
  // The emailed link's userId and code.
  validateSearch: (
    search: Record<string, unknown>,
  ): { userId?: string; code?: string } => ({
    userId: typeof search.userId === "string" ? search.userId : undefined,
    code: typeof search.code === "string" ? search.code : undefined,
  }),
  component: () => (
    <TitledPage title="Reset your password">
      <ResetPasswordForm />
    </TitledPage>
  ),
});
