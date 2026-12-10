"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { ResendConfirmation } from "@/components/resend-confirmation/resend-confirmation";
import { Button } from "@/components/ui/button/button";
import { Field } from "@/components/ui/field/field";
import { Form } from "@/components/ui/form/form";
import { Input } from "@/components/ui/input/input";
import { useLogin } from "@/lib/api/__generated__";
import type { LoginRequest } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import {
  LoginBody,
  loginBodyEmailMax,
  loginBodyPasswordMax,
} from "@/lib/api/__generated__/index.zod";
import { errorStatus } from "@/lib/api/problem-details";
import { safeReturnTo } from "@/lib/auth/paths";
import { refreshSession } from "@/lib/auth/session";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";

export function LoginForm() {
  const queryClient = useQueryClient();
  const router = useRouter();
  // A signed-in user never sees this page: proxy.ts sends them on.
  const searchParams = useSearchParams();

  const form = useForm({
    resolver: zodResolver(LoginBody),
    defaultValues: { email: "", password: "" },
  });

  const login = useLogin({
    mutation: {
      onSuccess: async () => {
        // Next keeps a visited page's state around for when you come back,
        // so don't leave the password in it.
        form.reset();
        await refreshSession(queryClient);
        router.replace(
          safeReturnTo(searchParams.get("returnTo"), window.location.origin),
        );
        router.refresh();
      },
    },
  });

  function onSubmit(data: LoginRequest) {
    login.mutate(
      { data },
      {
        // 401: "Invalid email or password.", 403: confirm your email first,
        // 423: locked out. Each comes as the problem's title.
        onError: (error) =>
          applyServerErrors(error, form.setError, ["email", "password"]),
      },
    );
  }

  const needsConfirmation = errorStatus(login.error) === 403;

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
            maxLength={loginBodyEmailMax}
            required
            {...form.register("email")}
          />
        </Field>
        <Field label="Password" error={form.formState.errors.password?.message}>
          <Input
            type="password"
            autoComplete="current-password"
            maxLength={loginBodyPasswordMax}
            required
            {...form.register("password")}
          />
        </Field>
        <Button type="submit" disabled={login.isPending}>
          Log in
        </Button>
      </Form>
      {needsConfirmation && (
        <ResendConfirmation email={form.getValues("email")} />
      )}
      <p>
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
      <p>
        No account yet? <Link href="/register">Sign up</Link>
      </p>
    </>
  );
}
