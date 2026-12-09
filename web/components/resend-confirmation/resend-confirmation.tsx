"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button/button";
import { Field } from "@/components/ui/field/field";
import { Form } from "@/components/ui/form/form";
import { Input } from "@/components/ui/input/input";
import { useResendConfirmation } from "@/lib/api/__generated__";
import type { EmailRequest } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import {
  ResendConfirmationBody,
  resendConfirmationBodyEmailMax,
} from "@/lib/api/__generated__/index.zod";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";

/**
 * Asks for a new confirmation email. The API answers the same whether or not
 * the address has an unconfirmed account, and so does this.
 */
export function ResendConfirmation({ email = "" }: { email?: string }) {
  const resendConfirmation = useResendConfirmation();
  const form = useForm({
    resolver: zodResolver(ResendConfirmationBody),
    defaultValues: { email },
  });

  if (resendConfirmation.isSuccess) {
    return (
      <p role="status">
        If that address has an account that still needs confirming, we&apos;ve
        sent a new email.
      </p>
    );
  }

  function onSubmit(data: EmailRequest) {
    resendConfirmation.mutate(
      { data },
      {
        onError: (error) => applyServerErrors(error, form.setError, ["email"]),
      },
    );
  }

  return (
    <Form
      onSubmit={form.handleSubmit(onSubmit)}
      error={form.formState.errors.root?.server?.message}
    >
      <Field label="Email" error={form.formState.errors.email?.message}>
        <Input
          type="email"
          autoComplete="email"
          maxLength={resendConfirmationBodyEmailMax}
          required
          {...form.register("email")}
        />
      </Field>
      <Button type="submit" disabled={resendConfirmation.isPending}>
        Send a new confirmation email
      </Button>
    </Form>
  );
}
