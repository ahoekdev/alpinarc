"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Form } from "@/components/ui/form/form";
import { Button } from "@/components/ui/button/button";
import { DialogActions, DialogClose } from "@/components/ui/dialog/dialog";
import { Field } from "@/components/ui/field/field";
import { Input } from "@/components/ui/input/input";
import { getListLodgesQueryKey, useCreateLodge } from "@/lib/api/__generated__";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import type { CreateLodgeRequest } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import {
  CreateLodgeBody,
  createLodgeBodyNameMax,
} from "@/lib/api/__generated__/index.zod";

export function LodgeForm({ onSuccess }: { onSuccess: () => void }) {
  const queryClient = useQueryClient();

  const createLodge = useCreateLodge({
    mutation: {
      // Refresh the list, which loads the new item, then close the dialog.
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: getListLodgesQueryKey(),
        });
        onSuccess();
      },
    },
  });

  const form = useForm({
    resolver: zodResolver(CreateLodgeBody),
    defaultValues: { name: "" },
  });

  function onSubmit(data: CreateLodgeRequest) {
    createLodge.mutate(
      { data },
      {
        // The API's message goes on the field, e.g. when the name is taken.
        // React Hook Form clears it again once the name is edited.
        onError: (error) =>
          applyServerErrors(
            error,
            form.setError,
            ["name"],
            "There was a problem saving the lodge.",
          ),
      },
    );
  }

  return (
    <Form
      onSubmit={form.handleSubmit(onSubmit)}
      error={form.formState.errors.root?.server?.message}
    >
      <Field label="Lodge name" error={form.formState.errors.name?.message}>
        <Input
          maxLength={createLodgeBodyNameMax}
          required
          {...form.register("name")}
        />
      </Field>
      <DialogActions>
        <Button type="submit" disabled={createLodge.isPending}>
          Add lodge
        </Button>
        <DialogClose />
      </DialogActions>
    </Form>
  );
}
