/** The status code the generated client put on the error it threw. */
export function errorStatus(error: unknown): number | undefined {
  return error instanceof Error && "status" in error
    ? (error.status as number | undefined)
    : undefined;
}

/** The message to show for an error the generated client threw: the problem's `detail` or `title`, or `fallback` for a 5xx or a network error. */
export function problemMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  const status = errorStatus(error);
  const problem =
    error instanceof Error && "info" in error
      ? (error.info as { detail?: string; title?: string } | undefined)
      : undefined;
  return status !== undefined && status < 500
    ? (problem?.detail ?? problem?.title ?? fallback)
    : fallback;
}
