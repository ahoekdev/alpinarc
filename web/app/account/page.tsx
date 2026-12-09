import type { Metadata } from "next";
import { TitledPage } from "@/components/titled-page/titled-page";
import { AccountDetails } from "./account-details";

export const metadata: Metadata = {
  title: "Account | alpinarc",
};

// Signed-in users only: proxy.ts sends everyone else to the login page.
export default function AccountPage() {
  return (
    <TitledPage title="Account">
      <AccountDetails />
    </TitledPage>
  );
}
