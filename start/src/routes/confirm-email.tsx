import { createFileRoute } from "@tanstack/react-router";
import { ConfirmEmail } from "@/app/confirm-email/confirm-email";
import { TitledPage } from "@/components/titled-page/titled-page";

export const Route = createFileRoute("/confirm-email")({
  head: () => ({ meta: [{ title: "Confirm your email | alpinarc" }] }),
  // The emailed link's userId and code.
  validateSearch: (
    search: Record<string, unknown>,
  ): { userId?: string; code?: string } => ({
    userId: typeof search.userId === "string" ? search.userId : undefined,
    code: typeof search.code === "string" ? search.code : undefined,
  }),
  component: () => (
    <TitledPage title="Confirm your email">
      <ConfirmEmail />
    </TitledPage>
  ),
});
