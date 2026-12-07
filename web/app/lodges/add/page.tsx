import type { Metadata } from "next";
import { Container } from "@/components/ui/container/container";
import { Page } from "@/components/ui/page/page";
import { PageTitle } from "@/components/ui/page-title/page-title";
import { Stack } from "@/components/ui/stack/stack";
import { LodgeForm } from "./components/lodge-form";

export const metadata: Metadata = {
  title: "Add lodge | alpinarc",
};

// Admins only: proxy.ts guards this page, and the API checks the role.
export default function AddLodgePage() {
  return (
    <Page>
      <Container>
        <Stack>
          <PageTitle>Add lodge</PageTitle>
          <LodgeForm />
        </Stack>
      </Container>
    </Page>
  );
}
