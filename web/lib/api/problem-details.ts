/** The status code the generated client put on the error it threw. */
export function errorStatus(error: unknown): number | undefined {
  return error instanceof Error && "status" in error
    ? (error.status as number | undefined)
    : undefined;
}
