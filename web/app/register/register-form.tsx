"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button/button";
import { Field } from "@/components/ui/field/field";
import { Form } from "@/components/ui/form/form";
import { Input } from "@/components/ui/input/input";
import { useRegister } from "@/lib/api/__generated__";
import type { RegisterRequest } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import {
  RegisterBody,
  registerBodyEmailMax,
  registerBodyPasswordMax,
  registerBodyPasswordMin,
} from "@/lib/api/__generated__/index.zod";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";

export function RegisterForm() {
  const registerAccount = useRegister();
  const form = useForm({
    resolver: zodResolver(RegisterBody),
    defaultValues: { email: "", password: "" },
  });

  if (registerAccount.isSuccess) {
    return (
      <p role="status">
        Check your inbox to confirm your account. The email has a link to click.
      </p>
    );
  }

  function onSubmit(data: RegisterRequest) {
    registerAccount.mutate(
      { data },
      {
        onError: (error) =>
          applyServerErrors(error, form.setError, ["email", "password"]),
      },
    );
  }

  return (
    <>
      <Form
        onSubmit={form.handleSubmit(onSubmit)}
        error={form.formState.errors.root?.server?.message}
      >
        <Field label="Email" error={form.formState.errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            maxLength={registerBodyEmailMax}
            required
            {...form.register("email")}
          />
        </Field>
        <Field
          label={`Password (at least ${registerBodyPasswordMin} characters)`}
          error={form.formState.errors.password?.message}
        >
          <Input
            type="password"
            autoComplete="new-password"
            minLength={registerBodyPasswordMin}
            maxLength={registerBodyPasswordMax}
            required
            {...form.register("password")}
          />
        </Field>
        <Button type="submit" disabled={registerAccount.isPending}>
          Sign up
        </Button>
      </Form>
      <p>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </>
  );
}
