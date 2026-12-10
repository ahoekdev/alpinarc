import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button/button";
import { Checkbox } from "@/components/ui/checkbox/checkbox";
import { Field } from "@/components/ui/field/field";
import { Form } from "@/components/ui/form/form";
import { Input } from "@/components/ui/input/input";
import { useDeleteAccount } from "@/lib/api/__generated__";
import {
  DeleteAccountBody,
  deleteAccountBodyPasswordMax,
} from "@/lib/api/__generated__/index.zod";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";

const DeleteAccountFormValues = DeleteAccountBody.extend({
  confirm: z.literal(true, "Tick the box to confirm."),
});
type DeleteAccountFormValues = z.infer<typeof DeleteAccountFormValues>;

/** Deletes the account after the password and a tick, then goes to `/`. */
export function DeleteAccountForm() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const deleteAccount = useDeleteAccount({
    mutation: {
      onSuccess: async () => {
        // Also forgets the user, so the navigation reads it again.
        await queryClient.resetQueries();
        await router.navigate({ to: "/" });
      },
    },
  });
  const form = useForm({
    resolver: zodResolver(DeleteAccountFormValues),
    defaultValues: { password: "", confirm: false as unknown as true },
  });

  function onSubmit({ password }: DeleteAccountFormValues) {
    deleteAccount.mutate(
      { data: { password } },
      {
        onError: (error) =>
          applyServerErrors(error, form.setError, ["password"]),
      },
    );
  }

  return (
    <Form
      onSubmit={form.handleSubmit(onSubmit)}
      error={form.formState.errors.root?.server?.message}
    >
      <p>This deletes your account for good. It can&apos;t be undone.</p>
      <Field label="Password" error={form.formState.errors.password?.message}>
        <Input
          type="password"
          autoComplete="current-password"
          maxLength={deleteAccountBodyPasswordMax}
          required
          {...form.register("password")}
        />
      </Field>
      <Checkbox
        label="I want to delete my account"
        error={form.formState.errors.confirm?.message}
        {...form.register("confirm")}
      />
      <Button
        type="submit"
        disabled={deleteAccount.isPending || deleteAccount.isSuccess}
      >
        Delete account
      </Button>
    </Form>
  );
}
