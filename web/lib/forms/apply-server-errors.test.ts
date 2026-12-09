import { describe, expect, it, vi } from "vitest";
import { applyServerErrors } from "./apply-server-errors";

type Form = {
  name: string;
  email: string;
  stages: { stageId: string }[];
};

/** An error as the generated client throws it: the body in `info`. */
function apiError(status: number, info: unknown) {
  return Object.assign(new Error(), { status, info });
}

function setErrorSpy() {
  return vi.fn<Parameters<typeof applyServerErrors<Form>>[1]>();
}

describe("applyServerErrors", () => {
  it("puts a validation message on the field with the same name", () => {
    const setError = setErrorSpy();
    const error = apiError(400, {
      title: "One or more validation errors occurred.",
      errors: { name: ["Name is required."] },
    });

    applyServerErrors<Form>(error, setError, ["name", "email"]);

    expect(setError.mock.calls).toEqual([
      ["name", { type: "server", message: "Name is required." }],
    ]);
  });

  it("shows only the first message of a field", () => {
    const setError = setErrorSpy();
    const error = apiError(400, {
      errors: { email: ["Email is taken.", "Email is too long."] },
    });

    applyServerErrors<Form>(error, setError, ["email"]);

    expect(setError).toHaveBeenCalledWith("email", {
      type: "server",
      message: "Email is taken.",
    });
  });

  it("maps an API key to a form field through a function", () => {
    const setError = setErrorSpy();
    const error = apiError(400, {
      errors: { "stageIds[1]": ["Stage not found."] },
    });

    applyServerErrors<Form>(error, setError, (key) =>
      key === "stageIds[1]" ? "stages.1.stageId" : undefined,
    );

    expect(setError.mock.calls).toEqual([
      ["stages.1.stageId", { type: "server", message: "Stage not found." }],
    ]);
  });

  it("collects messages for unknown fields on the form", () => {
    const setError = setErrorSpy();
    const error = apiError(400, {
      errors: {
        name: ["Name is required."],
        "": ["The stages don't connect."],
        Other: ["Something else."],
      },
    });

    applyServerErrors<Form>(error, setError, ["name"]);

    expect(setError.mock.calls).toEqual([
      ["name", { type: "server", message: "Name is required." }],
      [
        "root.server",
        {
          type: "server",
          message: "The stages don't connect. Something else.",
        },
      ],
    ]);
  });

  it("shows the problem's title when there are no field errors", () => {
    const setError = setErrorSpy();
    const error = apiError(401, { title: "Invalid email or password." });

    applyServerErrors<Form>(error, setError, ["email"]);

    expect(setError.mock.calls).toEqual([
      [
        "root.server",
        { type: "server", message: "Invalid email or password." },
      ],
    ]);
  });

  it("shows the fallback for a server error, not its title", () => {
    const setError = setErrorSpy();
    const error = apiError(500, { title: "An error occurred." });

    applyServerErrors<Form>(
      error,
      setError,
      ["email"],
      "Could not save the lodge.",
    );

    expect(setError.mock.calls).toEqual([
      ["root.server", { type: "server", message: "Could not save the lodge." }],
    ]);
  });

  it("shows the default fallback for a network error", () => {
    const setError = setErrorSpy();

    applyServerErrors<Form>(new TypeError("Failed to fetch"), setError, [
      "email",
    ]);

    expect(setError.mock.calls).toEqual([
      [
        "root.server",
        { type: "server", message: "Something went wrong. Please try again." },
      ],
    ]);
  });
});
