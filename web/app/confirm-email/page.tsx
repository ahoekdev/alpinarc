import type { Metadata } from "next";
import { Suspense } from "react";
import { TitledPage } from "@/components/titled-page/titled-page";
import { LoadingState } from "@/components/ui/state/loading-state";
import { ConfirmEmail } from "./confirm-email";

export const metadata: Metadata = {
  title: "Confirm your email | alpinarc",
};

export default function ConfirmEmailPage() {
  return (
    <TitledPage title="Confirm your email">
      {/* The link's userId and code are only known per request. */}
      <Suspense fallback={<LoadingState entityName="your account" />}>
        <ConfirmEmail />
      </Suspense>
    </TitledPage>
  );
}
