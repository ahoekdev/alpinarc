import { describe, expect, it } from "vitest";
import { problemMessage } from "./problem-details";

/** An error as the generated client throws it: the body in `info`. */
function apiError(status: number, info: unknown) {
  return Object.assign(new Error(), { status, info });
}

describe("problemMessage", () => {
  it("prefers the detail", () => {
    const error = apiError(409, {
      title: "Conflict",
      detail: "Used by 2 stages",
    });
    expect(problemMessage(error)).toBe("Used by 2 stages");
  });

  it("falls back to the title when there is no detail", () => {
    expect(problemMessage(apiError(404, { title: "Not Found" }))).toBe(
      "Not Found",
    );
  });

  it("returns the fallback for a 5xx", () => {
    const error = apiError(500, { title: "Boom", detail: "secret" });
    expect(problemMessage(error, "Oops")).toBe("Oops");
  });

  it("returns the fallback for a network error", () => {
    expect(problemMessage(new Error("fetch failed"))).toBe(
      "Something went wrong. Please try again.",
    );
  });
});
