import type { Metadata } from "next";
import { TitledPage } from "@/components/titled-page/titled-page";
import { TourForm } from "./components/tour-form";

export const metadata: Metadata = {
  title: "Add tour | alpinarc",
};

// Admins only: proxy.ts guards this page, and the API checks the role.
export default function AddTourPage() {
  return (
    <TitledPage title="Add tour">
      <TourForm />
    </TitledPage>
  );
}
