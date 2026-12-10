import type { Metadata } from "next";
import { AddTour } from "./components/add-tour";
import { Container } from "@/components/ui/container/container";
import { Page } from "@/components/ui/page/page";
import { PageTitle } from "@/components/ui/page-title/page-title";
import { Stack } from "@/components/ui/stack/stack";
import { TourList } from "./components/tour-list";

export const metadata: Metadata = {
  title: "Tours | alpinarc",
};

export default function ToursPage() {
  return (
    <Page>
      <Container>
        <Stack>
          <PageTitle>Tours</PageTitle>
          <AddTour />
          <TourList />
        </Stack>
      </Container>
    </Page>
  );
}
