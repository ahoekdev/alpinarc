import type { Metadata } from "next";
import { Suspense } from "react";
import { TitledPage } from "@/components/titled-page/titled-page";
import { ErrorState } from "@/components/ui/state/error-state";
import { LoadingState } from "@/components/ui/state/loading-state";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AccountDetails } from "./account-details";

export const metadata: Metadata = {
  title: "Account | alpinarc",
};

// Signed-in users only: proxy.ts sends everyone else to the login page.
export default function AccountPage() {
  return (
    <TitledPage title="Account">
      <Suspense fallback={<LoadingState entityName="your account" />}>
        <Account />
      </Suspense>
    </TitledPage>
  );
}

async function Account() {
  const user = await getCurrentUser();

  return user ? (
    <AccountDetails email={user.email} />
  ) : (
    <ErrorState entityName="your account" />
  );
}
