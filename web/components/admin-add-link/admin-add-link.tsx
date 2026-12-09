"use client";

import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button/button";
import { useSession } from "@/lib/auth/session";

type AdminAddLinkProps = {
  href: "/lodges/add" | "/stages/add" | "/tours/add";
  children: ReactNode;
};

/** The "Add …" button on a list page, only for admins. */
export function AdminAddLink({ href, children }: AdminAddLinkProps) {
  const session = useSession();
  return session.data?.isAdmin ? (
    <ButtonLink href={href}>{children}</ButtonLink>
  ) : null;
}
