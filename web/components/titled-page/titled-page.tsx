import type { ReactNode } from "react";
import { Container } from "@/components/ui/container/container";
import { Page } from "@/components/ui/page/page";
import { PageTitle } from "@/components/ui/page-title/page-title";
import { Stack } from "@/components/ui/stack/stack";

/** A page with a title and its content stacked below, e.g. the account pages. */
export function TitledPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Page>
      <Container>
        <Stack>
          <PageTitle>{title}</PageTitle>
          {children}
        </Stack>
      </Container>
    </Page>
  );
}
