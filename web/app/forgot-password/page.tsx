import type { Metadata } from "next";
import { TitledPage } from "@/components/titled-page/titled-page";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot your password | alpinarc",
};

export default function ForgotPasswordPage() {
  return (
    <TitledPage title="Forgot your password">
      <ForgotPasswordForm />
    </TitledPage>
  );
}
