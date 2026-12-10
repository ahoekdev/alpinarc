import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn() }));

import { fetchCurrentUser } from "./current-user";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

afterEach(() => fetchMock.mockReset());

describe("fetchCurrentUser", () => {
  it("asks the API without a cookie header when there is no cookie", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));
    expect(await fetchCurrentUser(null)).toBeNull();
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init.headers).has("cookie")).toBe(false);
  });

  it("returns undefined without a cookie when the API is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect(await fetchCurrentUser(null)).toBeUndefined();
  });

  it("returns the user and forwards the cookie", async () => {
    fetchMock.mockResolvedValue(
      new Response('{"email":"a@b.c","isAdmin":true}', { status: 200 }),
    );
    expect(await fetchCurrentUser("alpinarc.session=x")).toEqual({
      email: "a@b.c",
      isAdmin: true,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/account\/me$/);
    expect(new Headers(init.headers).get("cookie")).toBe("alpinarc.session=x");
  });

  it("returns null on 401", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));
    expect(await fetchCurrentUser("alpinarc.session=x")).toBeNull();
  });

  it("returns undefined when the API fails", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    expect(await fetchCurrentUser("alpinarc.session=x")).toBeUndefined();
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect(await fetchCurrentUser("alpinarc.session=x")).toBeUndefined();
  });
});
