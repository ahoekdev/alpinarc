import type { Metadata } from "next";
import { TitledPage } from "@/components/titled-page/titled-page";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Sign up | alpinarc",
};

export default function RegisterPage() {
  return (
    <TitledPage title="Sign up">
      <RegisterForm />
    </TitledPage>
  );
}
