import type { Metadata } from "next";
import { AdminAddLink } from "@/components/admin-add-link/admin-add-link";
import { Container } from "@/components/ui/container/container";
import { Page } from "@/components/ui/page/page";
import { PageTitle } from "@/components/ui/page-title/page-title";
import { Stack } from "@/components/ui/stack/stack";
import { StageList } from "./components/stage-list";

export const metadata: Metadata = {
  title: "Stages | alpinarc",
};

export default function StagesPage() {
  return (
    <Page>
      <Container>
        <Stack>
          <PageTitle>Stages</PageTitle>
          <AdminAddLink href="/stages/add">Add stage</AdminAddLink>
          <StageList />
        </Stack>
      </Container>
    </Page>
  );
}
