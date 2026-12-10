"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button/button";
import { DialogActions, DialogClose } from "@/components/ui/dialog/dialog";
import { Field } from "@/components/ui/field/field";
import { Form } from "@/components/ui/form/form";
import { Input } from "@/components/ui/input/input";
import { Select } from "@/components/ui/select/select";
import {
  getListToursQueryKey,
  useCreateTour,
  useListStages,
} from "@/lib/api/__generated__";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import {
  CreateTourBody,
  createTourBodyDescriptionMax,
  createTourBodyNameMax,
} from "@/lib/api/__generated__/index.zod";
import { formatStage } from "@/lib/format";
import styles from "./tour-form.module.css";

// React Hook Form's field arrays hold objects, so the form keeps each stage as
// `{ stageId }` and turns them into the API's `stageIds` on submit.
const TourFormValues = z.object({
  name: CreateTourBody.shape.name,
  description: CreateTourBody.shape.description,
  stages: z.array(z.object({ stageId: z.uuid("Choose a stage") })),
});

type TourFormValues = z.infer<typeof TourFormValues>;

export function TourForm({ onSuccess }: { onSuccess: () => void }) {
  const queryClient = useQueryClient();
  const listStages = useListStages();

  const createTour = useCreateTour({
    mutation: {
      // Refresh the list, which loads the new item, then close the dialog.
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: getListToursQueryKey(),
        });
        onSuccess();
      },
    },
  });

  const form = useForm({
    resolver: zodResolver(TourFormValues),
    defaultValues: { name: "", description: "", stages: [] },
  });

  const fieldArray = useFieldArray({ control: form.control, name: "stages" });

  /**
   * The form field for one of the API's error keys: the names match, except
   * `stageIds[i]`, which belongs to `stages.i.stageId`.
   */
  function fieldFor(key: string) {
    if (key === "name" || key === "description") return key;
    const index = Number(/^stageIds\[(\d+)\]$/.exec(key)?.[1]);
    return index < fieldArray.fields.length
      ? (`stages.${index}.stageId` as const)
      : undefined;
  }

  function onSubmit({ name, description, stages }: TourFormValues) {
    createTour.mutate(
      {
        data: {
          name,
          description,
          stageIds: stages.map((stage) => stage.stageId),
        },
      },
      {
        onError: (error) =>
          applyServerErrors(
            error,
            form.setError,
            fieldFor,
            "There was a problem saving the tour.",
          ),
      },
    );
  }

  return (
    <Form
      onSubmit={form.handleSubmit(onSubmit)}
      error={
        listStages.isError
          ? "Could not load stages."
          : form.formState.errors.root?.server?.message
      }
    >
      <Field label="Tour name" error={form.formState.errors.name?.message}>
        <Input
          maxLength={createTourBodyNameMax}
          required
          {...form.register("name")}
        />
      </Field>
      <Field
        label="Description"
        error={form.formState.errors.description?.message}
      >
        <Input
          maxLength={createTourBodyDescriptionMax}
          {...form.register("description")}
        />
      </Field>
      {fieldArray.fields.map((field, index) => (
        <div key={field.id} className={styles.stage}>
          <Field
            label={`Stage ${index + 1}`}
            error={form.formState.errors.stages?.[index]?.stageId?.message}
          >
            <Select required {...form.register(`stages.${index}.stageId`)}>
              <option value="" disabled>
                {listStages.isPending ? "Loading stages…" : "Choose a stage"}
              </option>
              {listStages.data?.map((stage) => (
                <option key={stage.id} value={stage.id}>
                  {formatStage(stage)}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="button" onClick={() => fieldArray.remove(index)}>
            Remove
          </Button>
        </div>
      ))}
      <Button type="button" onClick={() => fieldArray.append({ stageId: "" })}>
        Add stage
      </Button>
      <DialogActions>
        <Button type="submit" disabled={createTour.isPending}>
          Add tour
        </Button>
        <DialogClose />
      </DialogActions>
    </Form>
  );
}
