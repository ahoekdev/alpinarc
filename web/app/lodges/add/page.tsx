import type { Metadata } from "next";
import { TitledPage } from "@/components/titled-page/titled-page";
import { LodgeForm } from "./components/lodge-form";

export const metadata: Metadata = {
  title: "Add lodge | alpinarc",
};

// Admins only: proxy.ts guards this page, and the API checks the role.
export default function AddLodgePage() {
  return (
    <TitledPage title="Add lodge">
      <LodgeForm />
    </TitledPage>
  );
}
