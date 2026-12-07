import type { Metadata } from "next";
import { Suspense } from "react";
import { TitledPage } from "@/components/titled-page/titled-page";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Sign up | alpinarc",
};

export default function RegisterPage() {
  return (
    <TitledPage title="Sign up">
      {/* The form reads returnTo from the URL, which is only known per request. */}
      <Suspense>
        <RegisterForm />
      </Suspense>
    </TitledPage>
  );
}
