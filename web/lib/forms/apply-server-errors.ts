import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ProblemDetails } from "@/lib/api/__generated__/alpinarcApiV1.schemas";

type Problem = ProblemDetails & {
  errors?: Record<string, string[] | undefined>;
};

/**
 * Shows an error the generated client threw on the form.
 *
 * - Validation messages keyed by one of `fields` go on that field.
 * - Every other message, or the problem's title when there are no field
 *   errors, goes to `root.server`. For a 5xx or a network error that is
 *   `fallback`.
 *
 * Show `errors.root?.server?.message` as the form's error.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
  fallback = "Something went wrong. Please try again.",
) {
  const problem =
    error instanceof Error && "info" in error
      ? (error.info as Problem | undefined)
      : undefined;
  const status =
    error instanceof Error && "status" in error
      ? (error.status as number | undefined)
      : undefined;

  const other: string[] = [];
  for (const [key, messages] of Object.entries(problem?.errors ?? {})) {
    const message = messages?.[0];
    if (!message) continue;
    if ((fields as readonly string[]).includes(key)) {
      setError(key as Path<T>, { type: "server", message });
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
