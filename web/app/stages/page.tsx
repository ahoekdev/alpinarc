import type { Metadata } from "next";
import { AddStage } from "./components/add-stage";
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
          <AddStage />
          <StageList />
        </Stack>
      </Container>
    </Page>
  );
}
