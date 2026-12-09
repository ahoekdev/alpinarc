"use client";

import { LogoutButton } from "@/components/logout-button/logout-button";
import { LoadingState } from "@/components/ui/state/loading-state";
import { useSession } from "@/lib/auth/session";
import { DeleteAccountForm } from "./delete-account-form";

export function AccountDetails() {
  const session = useSession();

  // Also after logging out here, while the page moves on to `/`.
  if (!session.data) {
    return <LoadingState entityName="your account" />;
  }

  return (
    <>
      <p>
        Signed in as <strong>{session.data.email}</strong>
      </p>
      <div>
        <LogoutButton />
      </div>
      <h2>Delete account</h2>
      <DeleteAccountForm />
    </>
  );
}
