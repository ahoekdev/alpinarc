import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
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
import { sessionQueryOptions } from "@/lib/auth/current-user";
import { safeReturnTo } from "@/lib/auth/paths";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";

export function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(LoginBody),
    defaultValues: { email: "", password: "" },
  });

  const login = useLogin({
    mutation: {
      onSuccess: async () => {
        // Don't leave the password in the form.
        form.reset();
        // The next beforeLoad reads the new session; a signed-in user never
        // sees this page again.
        await queryClient.invalidateQueries({
          queryKey: sessionQueryOptions.queryKey,
        });
        const returnTo = new URLSearchParams(window.location.search).get(
          "returnTo",
        );
        await router.navigate({
          href: safeReturnTo(returnTo, window.location.origin),
          replace: true,
        });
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
        <a href="/forgot-password">Forgot your password?</a>
      </p>
      <p>
        No account yet? <a href="/register">Sign up</a>
      </p>
    </>
  );
}
