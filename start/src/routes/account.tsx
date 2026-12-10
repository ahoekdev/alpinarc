import { createFileRoute } from "@tanstack/react-router";
import { AccountDetails } from "@/app/account/account-details";
import { TitledPage } from "@/components/titled-page/titled-page";
import { ErrorState } from "@/components/ui/state/error-state";

// Signed-in users only: the root route's beforeLoad sends everyone else to the login page.
export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "Account | alpinarc" }] }),
  component: AccountPage,
});

function AccountPage() {
  const routeContext = Route.useRouteContext();
  const user = routeContext.user;

  return (
    <TitledPage title="Account">
      {user ? (
        <AccountDetails email={user.email} />
      ) : (
        <ErrorState entityName="your account" />
      )}
    </TitledPage>
  );
}
