import type { Metadata } from "next";
import { Suspense } from "react";
import { TitledPage } from "@/components/titled-page/titled-page";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Reset your password | alpinarc",
};

export default function ResetPasswordPage() {
  return (
    <TitledPage title="Reset your password">
      {/* The link's userId and code are only known per request. */}
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </TitledPage>
  );
}
