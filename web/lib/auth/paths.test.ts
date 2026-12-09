import { describe, expect, it } from "vitest";
import {
  isAdminPath,
  isProtectedPath,
  isSignedOutPath,
  loginUrl,
  safeReturnTo,
} from "./paths";

const origin = "https://alpine-arc.eu";

describe("safeReturnTo", () => {
  it.each([
    "/",
    "/account",
    "/lodges/add?x=1#h",
    "/tours/0198c2d4-1f2a-7c3b-9d4e-5f6a7b8c9d0e",
  ])("keeps the path %s on this site", (value) => {
    expect(safeReturnTo(value, origin)).toBe(value);
  });

  it("keeps an absolute URL on this site, as a path", () => {
    expect(safeReturnTo(`${origin}/stages?page=2`, origin)).toBe(
      "/stages?page=2",
    );
  });

  it.each([null, undefined, ""])("falls back to / for %s", (value) => {
    expect(safeReturnTo(value, origin)).toBe("/");
  });

  // Each of these leads to another site once the browser resolves it.
  it.each([
    "//evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r/evil.com",
    "\\/evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "https://evil.com/account",
    "http://alpine-arc.eu/account",
    "https://alpine-arc.eu.evil.com/",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
  ])("rejects %j", (value) => {
    expect(safeReturnTo(value, origin)).toBe("/");
  });

  it("takes the origin from a full URL", () => {
    expect(safeReturnTo("/account", `${origin}/login?returnTo=x`)).toBe(
      "/account",
    );
  });
});

describe("path checks", () => {
  it.each(["/account", "/lodges/add", "/stages/add", "/tours/add"])(
    "%s is protected",
    (path) => expect(isProtectedPath(path)).toBe(true),
  );

  it.each(["/", "/lodges", "/tours/123", "/login", "/account/extra"])(
    "%s is not protected",
    (path) => expect(isProtectedPath(path)).toBe(false),
  );

  it("only the /add pages are admin pages", () => {
    expect(isAdminPath("/lodges/add")).toBe(true);
    expect(isAdminPath("/account")).toBe(false);
    expect(isAdminPath("/lodges")).toBe(false);
  });

  it("login and register are the signed-out pages", () => {
    expect(isSignedOutPath("/login")).toBe(true);
    expect(isSignedOutPath("/register")).toBe(true);
    expect(isSignedOutPath("/account")).toBe(false);
  });
});

describe("loginUrl", () => {
  it("encodes the way back", () => {
    expect(loginUrl("/lodges/add?x=1&y=2")).toBe(
      "/login?returnTo=%2Flodges%2Fadd%3Fx%3D1%26y%3D2",
    );
  });
});
