"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Form } from "@/components/ui/form/form";
import { Button } from "@/components/ui/button/button";
import { Field } from "@/components/ui/field/field";
import { Input } from "@/components/ui/input/input";
import { getListLodgesQueryKey, useCreateLodge } from "@/lib/api/__generated__";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import type { CreateLodgeRequest } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import {
  CreateLodgeBody,
  createLodgeBodyNameMax,
} from "@/lib/api/__generated__/index.zod";

export function LodgeForm() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const createLodge = useCreateLodge({
    mutation: {
      // Back to the list, which loads the new item.
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: getListLodgesQueryKey(),
        });
        router.push("/lodges");
      },
    },
  });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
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
            setError,
            ["name"],
            "There was a problem saving the lodge.",
          ),
      },
    );
  }

  return (
    <Form
      onSubmit={handleSubmit(onSubmit)}
      error={errors.root?.server?.message}
    >
      <Field label="Lodge name" error={errors.name?.message}>
        <Input
          maxLength={createLodgeBodyNameMax}
          required
          {...register("name")}
        />
      </Field>
      <Button type="submit" disabled={createLodge.isPending}>
        Add lodge
      </Button>
    </Form>
  );
}
