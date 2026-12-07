import type { Metadata } from "next";
import { AdminAddLink } from "@/components/admin-add-link/admin-add-link";
import { Container } from "@/components/ui/container/container";
import { Page } from "@/components/ui/page/page";
import { PageTitle } from "@/components/ui/page-title/page-title";
import { Stack } from "@/components/ui/stack/stack";
import { LodgeList } from "./components/lodge-list";

export const metadata: Metadata = {
  title: "Lodges | alpinarc",
};

export default function LodgesPage() {
  return (
    <Page>
      <Container>
        <Stack>
          <PageTitle>Lodges</PageTitle>
          <AdminAddLink href="/lodges/add">Add lodge</AdminAddLink>
          <LodgeList />
        </Stack>
      </Container>
    </Page>
  );
}
