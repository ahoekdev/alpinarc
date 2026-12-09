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
  const resend = useResendConfirmation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(ResendConfirmationBody),
    defaultValues: { email },
  });

  if (resend.isSuccess) {
    return (
      <p role="status">
        If that address has an account that still needs confirming, we&apos;ve
        sent a new email.
      </p>
    );
  }

  function onSubmit(data: EmailRequest) {
    resend.mutate(
      { data },
      { onError: (error) => applyServerErrors(error, setError, ["email"]) },
    );
  }

  return (
    <Form
      onSubmit={handleSubmit(onSubmit)}
      error={errors.root?.server?.message}
    >
      <Field label="Email" error={errors.email?.message}>
        <Input
          type="email"
          autoComplete="email"
          maxLength={resendConfirmationBodyEmailMax}
          required
          {...register("email")}
        />
      </Field>
      <Button type="submit" disabled={resend.isPending}>
        Send a new confirmation email
      </Button>
    </Form>
  );
}
