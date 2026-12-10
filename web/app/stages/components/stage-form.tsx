"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button/button";
import { DialogActions, DialogClose } from "@/components/ui/dialog/dialog";
import { Field } from "@/components/ui/field/field";
import { Form } from "@/components/ui/form/form";
import { Input } from "@/components/ui/input/input";
import { Select } from "@/components/ui/select/select";
import {
  getListStagesQueryKey,
  useCreateStage,
  useListLodges,
} from "@/lib/api/__generated__";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import type { CreateStageRequest } from "@/lib/api/__generated__/alpinarcApiV1.schemas";
import {
  CreateStageBody,
  createStageBodyAscentMetersMax,
  createStageBodyAscentMetersMin,
  createStageBodyDescentMetersMax,
  createStageBodyDescentMetersMin,
  createStageBodyDistanceMetersMax,
  createStageBodyDurationMinutesMax,
} from "@/lib/api/__generated__/index.zod";
import { LodgeOptions } from "./lodge-options";

/** The fields the API can report an error on, by JSON property name. */
const fields = [
  "fromLodgeId",
  "toLodgeId",
  "distanceMeters",
  "ascentMeters",
  "descentMeters",
  "durationMinutes",
] as const satisfies readonly (keyof CreateStageRequest)[];

export function StageForm({ onSuccess }: { onSuccess: () => void }) {
  const queryClient = useQueryClient();
  const listLodges = useListLodges();

  const createStage = useCreateStage({
    mutation: {
      // Refresh the list, which loads the new item, then close the dialog.
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: getListStagesQueryKey(),
        });
        onSuccess();
      },
    },
  });

  const form = useForm({
    resolver: zodResolver(CreateStageBody),
    defaultValues: { fromLodgeId: "", toLodgeId: "" },
  });

  function onSubmit(data: CreateStageRequest) {
    createStage.mutate(
      { data },
      {
        // The API's messages go on their fields, e.g. when both lodges are the same.
        onError: (error) =>
          applyServerErrors(
            error,
            form.setError,
            fields,
            "There was a problem saving the stage.",
          ),
      },
    );
  }

  // valueAsNumber: the inputs hold text, the API takes numbers. An empty input
  // becomes NaN, which the Zod schema rejects.
  return (
    <Form
      onSubmit={form.handleSubmit(onSubmit)}
      error={
        listLodges.isError
          ? "Could not load lodges."
          : form.formState.errors.root?.server?.message
      }
    >
      <Field
        label="From lodge"
        error={form.formState.errors.fromLodgeId?.message}
      >
        <Select required {...form.register("fromLodgeId")}>
          <LodgeOptions
            lodges={listLodges.data}
            isPending={listLodges.isPending}
          />
        </Select>
      </Field>
      <Field label="To lodge" error={form.formState.errors.toLodgeId?.message}>
        <Select required {...form.register("toLodgeId")}>
          <LodgeOptions
            lodges={listLodges.data}
            isPending={listLodges.isPending}
          />
        </Select>
      </Field>
      <Field
        label="Distance (m)"
        error={form.formState.errors.distanceMeters?.message}
      >
        <Input
          type="number"
          min={1}
          max={createStageBodyDistanceMetersMax}
          required
          {...form.register("distanceMeters", { valueAsNumber: true })}
        />
      </Field>
      <Field
        label="Ascent (m)"
        error={form.formState.errors.ascentMeters?.message}
      >
        <Input
          type="number"
          min={createStageBodyAscentMetersMin}
          max={createStageBodyAscentMetersMax}
          required
          {...form.register("ascentMeters", { valueAsNumber: true })}
        />
      </Field>
      <Field
        label="Descent (m)"
        error={form.formState.errors.descentMeters?.message}
      >
        <Input
          type="number"
          min={createStageBodyDescentMetersMin}
          max={createStageBodyDescentMetersMax}
          required
          {...form.register("descentMeters", { valueAsNumber: true })}
        />
      </Field>
      <Field
        label="Hiking time (min)"
        error={form.formState.errors.durationMinutes?.message}
      >
        <Input
          type="number"
          min={1}
          max={createStageBodyDurationMinutesMax}
          required
          {...form.register("durationMinutes", { valueAsNumber: true })}
        />
      </Field>
      <DialogActions>
        <Button type="submit" disabled={createStage.isPending}>
          Add stage
        </Button>
        <DialogClose />
      </DialogActions>
    </Form>
  );
}
