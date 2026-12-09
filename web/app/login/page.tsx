import type { Metadata } from "next";
import { Suspense } from "react";
import { TitledPage } from "@/components/titled-page/titled-page";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Log in | alpinarc",
};

export default function LoginPage() {
  return (
    <TitledPage title="Log in">
      {/* The form reads returnTo from the URL, which is only known per request. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </TitledPage>
  );
}
