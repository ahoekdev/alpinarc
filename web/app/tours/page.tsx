import type { Metadata } from "next";
import { AdminAddLink } from "@/components/admin-add-link/admin-add-link";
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
          <AdminAddLink href="/tours/add">Add tour</AdminAddLink>
          <TourList />
        </Stack>
      </Container>
    </Page>
  );
}
