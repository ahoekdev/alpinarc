"use client";

import { LogoutButton } from "@/components/logout-button/logout-button";
import { DeleteAccountForm } from "./delete-account-form";

export function AccountDetails({ email }: { email: string }) {
  return (
    <>
      <p>
        Signed in as <strong>{email}</strong>
      </p>
      <div>
        <LogoutButton />
      </div>
      <h2>Delete account</h2>
      <DeleteAccountForm />
    </>
  );
}
