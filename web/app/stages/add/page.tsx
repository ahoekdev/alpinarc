import type { Metadata } from "next";
import { Container } from "@/components/ui/container/container";
import { Page } from "@/components/ui/page/page";
import { PageTitle } from "@/components/ui/page-title/page-title";
import { Stack } from "@/components/ui/stack/stack";
import { StageForm } from "./components/stage-form";

export const metadata: Metadata = {
  title: "Add stage | alpinarc",
};

// Admins only: proxy.ts guards this page, and the API checks the role.
export default function AddStagePage() {
  return (
    <Page>
      <Container>
        <Stack>
          <PageTitle>Add stage</PageTitle>
          <StageForm />
        </Stack>
      </Container>
    </Page>
  );
}
