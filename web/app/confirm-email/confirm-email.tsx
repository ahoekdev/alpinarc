"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { ResendConfirmation } from "@/components/resend-confirmation/resend-confirmation";
import { LoadingState } from "@/components/ui/state/loading-state";
import { useConfirmEmail } from "@/lib/api/__generated__";
import { ConfirmEmailBody } from "@/lib/api/__generated__/index.zod";

/**
 * Confirms the account from the emailed link's `userId` and `code` as soon as
 * the page opens. Opening a page changes nothing on the API by itself: the
 * page POSTs, which a link in another site can't do.
 */
export function ConfirmEmail() {
  const searchParams = useSearchParams();
  const confirmEmail = useConfirmEmail();
  const sent = useRef(false);

  const link = ConfirmEmailBody.safeParse({
    userId: searchParams.get("userId"),
    code: searchParams.get("code"),
  });

  useEffect(() => {
    // Once only, also when development mode runs effects twice.
    if (sent.current || !link.success) return;
    sent.current = true;
    confirmEmail.mutate({ data: link.data });
  }, [confirmEmail, link.success, link.data]);

  if (confirmEmail.isSuccess) {
    return (
      <p role="status">
        Your email address is confirmed. You can now{" "}
        <Link href="/login">log in</Link>.
      </p>
    );
  }

  if (!link.success || confirmEmail.isError) {
    return (
      <>
        <p role="alert">
          This link is invalid or has expired. Ask for a new one below.
        </p>
        <ResendConfirmation />
      </>
    );
  }

  return <LoadingState entityName="your account" />;
}
