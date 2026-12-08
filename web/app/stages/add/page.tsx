import type { Metadata } from "next";
import { TitledPage } from "@/components/titled-page/titled-page";
import { StageForm } from "./components/stage-form";

export const metadata: Metadata = {
  title: "Add stage | alpinarc",
};

// Admins only: proxy.ts guards this page, and the API checks the role.
export default function AddStagePage() {
  return (
    <TitledPage title="Add stage">
      <StageForm />
    </TitledPage>
  );
}
