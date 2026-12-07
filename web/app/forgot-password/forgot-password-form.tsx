"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button/button";
import { Field } from "@/components/ui/field/field";
import { Form } from "@/components/ui/form/form";
import { Input } from "@/components/ui/input/input";
import { useForgotPassword } from "@/lib/api/__generated__";
import type { EmailRequest } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import {
  ForgotPasswordBody,
  forgotPasswordBodyEmailMax,
} from "@/lib/api/__generated__/index.zod";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";

export function ForgotPasswordForm() {
  const forgotPassword = useForgotPassword();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(ForgotPasswordBody),
    defaultValues: { email: "" },
  });

  // The API answers the same whether or not the address has an account.
  if (forgotPassword.isSuccess) {
    return (
      <p role="status">
        If that address has an account, we&apos;ve sent an email with a link to
        reset your password.
      </p>
    );
  }

  function onSubmit(data: EmailRequest) {
    forgotPassword.mutate(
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
          maxLength={forgotPasswordBodyEmailMax}
          required
          {...register("email")}
        />
      </Field>
      <Button type="submit" disabled={forgotPassword.isPending}>
        Send reset link
      </Button>
    </Form>
  );
}
