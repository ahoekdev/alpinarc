"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button/button";
import { Field } from "@/components/ui/field/field";
import { Form } from "@/components/ui/form/form";
import { Input } from "@/components/ui/input/input";
import { useResetPassword } from "@/lib/api/__generated__";
import {
  ResetPasswordBody,
  resetPasswordBodyNewPasswordMax,
  resetPasswordBodyNewPasswordMin,
} from "@/lib/api/__generated__/index.zod";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";

// The user ID and code come from the link, so the form only has the password.
const ResetPasswordFormValues = ResetPasswordBody.pick({ newPassword: true });
type ResetPasswordFormValues = z.infer<typeof ResetPasswordFormValues>;

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const resetPassword = useResetPassword();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(ResetPasswordFormValues),
    defaultValues: { newPassword: "" },
  });

  const link = ResetPasswordBody.pick({ userId: true, code: true }).safeParse({
    userId: searchParams.get("userId"),
    code: searchParams.get("code"),
  });

  if (!link.success) {
    return <InvalidLink />;
  }

  if (resetPassword.isSuccess) {
    return (
      <p role="status">
        Your password is changed. You can now <Link href="/login">log in</Link>{" "}
        with it.
      </p>
    );
  }

  function onSubmit({ newPassword }: ResetPasswordFormValues) {
    if (!link.success) return;
    resetPassword.mutate(
      { data: { ...link.data, newPassword } },
      // An invalid or expired code is reported under "code", which isn't a
      // field here, so it shows as the form's error.
      {
        onError: (error) => applyServerErrors(error, setError, ["newPassword"]),
      },
    );
  }

  return (
    <>
      <Form
        onSubmit={handleSubmit(onSubmit)}
        error={errors.root?.server?.message}
      >
        <Field
          label={`New password (at least ${resetPasswordBodyNewPasswordMin} characters)`}
          error={errors.newPassword?.message}
        >
          <Input
            type="password"
            autoComplete="new-password"
            minLength={resetPasswordBodyNewPasswordMin}
            maxLength={resetPasswordBodyNewPasswordMax}
            required
            {...register("newPassword")}
          />
        </Field>
        <Button type="submit" disabled={resetPassword.isPending}>
          Set new password
        </Button>
      </Form>
      {errors.root?.server && (
        <p>
          <Link href="/forgot-password">Ask for a new reset link</Link>
        </p>
      )}
    </>
  );
}

function InvalidLink() {
  return (
    <p role="alert">
      This link is invalid or has expired.{" "}
      <Link href="/forgot-password">Ask for a new one</Link>.
    </p>
  );
}
