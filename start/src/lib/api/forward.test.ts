import { afterEach, describe, expect, it, vi } from "vitest";
import { forward } from "./forward";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
vi.stubEnv("API_URL", "http://api.test");

afterEach(() => fetchMock.mockReset());

describe("forward", () => {
  it("drops /api, keeps the query, cookie and forwarded headers", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await forward({
      request: new Request("http://localhost:3001/api/lodges?x=1", {
        headers: {
          cookie: "alpinarc.session=s",
          "x-forwarded-for": "6.6.6.6, 203.0.113.7",
          "x-forwarded-proto": "https",
          "accept-encoding": "gzip",
        },
      }),
      params: { _splat: "lodges" },
    });

    const [url, init] = fetchMock.mock.calls[0];
    const headers = new Headers(init.headers);
    expect(url).toBe("http://api.test/lodges?x=1");
    expect(headers.get("cookie")).toBe("alpinarc.session=s");
    expect(headers.get("x-forwarded-for")).toBe("6.6.6.6, 203.0.113.7");
    expect(headers.get("x-forwarded-proto")).toBe("https");
    expect(headers.has("accept-encoding")).toBe(false);
    expect(init.redirect).toBe("manual");
  });

  it("passes every Set-Cookie and the status back", async () => {
    const headers = new Headers();
    headers.append("set-cookie", "a=1; path=/");
    headers.append("set-cookie", "b=2; path=/");
    fetchMock.mockResolvedValue(new Response("{}", { status: 401, headers }));

    const response = await forward({
      request: new Request("http://localhost:3001/api/account/login", {
        method: "POST",
        body: "{}",
      }),
      params: { _splat: "account/login" },
    });

    expect(response.status).toBe(401);
    expect(response.headers.getSetCookie()).toEqual([
      "a=1; path=/",
      "b=2; path=/",
    ]);
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
  });
});
