import { createFileRoute } from "@tanstack/react-router";
import { Container } from "@/components/ui/container/container";
import { Page } from "@/components/ui/page/page";
import { PageTitle } from "@/components/ui/page-title/page-title";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <Page>
      <Container>
        <PageTitle>alpinarc</PageTitle>
      </Container>
    </Page>
  );
}
