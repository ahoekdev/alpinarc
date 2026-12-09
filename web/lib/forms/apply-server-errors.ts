import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { errorStatus } from "@/lib/api/problem-details";
import type { ProblemDetails } from "@/lib/api/__generated__/alpinarcApiV1.schemas";

type Problem = ProblemDetails & {
  errors?: Record<string, string[] | undefined>;
};

/**
 * Shows an error the generated client threw on the form.
 *
 * - Validation messages go on a form field: the one with the same name, when
 *   `fields` lists it, or the one `fields` returns for the API's key, when
 *   the names differ (e.g. `stageIds[0]` → `stages.0.stageId`).
 * - Every other message, or the problem's title when there are no field
 *   errors, goes to `root.server`. For a 5xx or a network error that is
 *   `fallback`.
 *
 * Show `errors.root?.server?.message` as the form's error.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[] | ((key: string) => Path<T> | undefined),
  fallback = "Something went wrong. Please try again.",
) {
  const problem =
    error instanceof Error && "info" in error
      ? (error.info as Problem | undefined)
      : undefined;
  const status = errorStatus(error);

  const fieldFor =
    typeof fields === "function"
      ? fields
      : (key: string) =>
          (fields as readonly string[]).includes(key)
            ? (key as Path<T>)
            : undefined;

  const other: string[] = [];
  for (const [key, messages] of Object.entries(problem?.errors ?? {})) {
    const message = messages?.[0];
    if (!message) continue;
    const field = fieldFor(key);
    if (field) {
      setError(field, { type: "server", message });
    } else {
      other.push(message);
    }
  }

  if (!problem?.errors) {
    other.push(
      problem?.title && status !== undefined && status < 500
        ? problem.title
        : fallback,
    );
  }

  if (other.length > 0) {
    setError("root.server", { type: "server", message: other.join(" ") });
  }
}
