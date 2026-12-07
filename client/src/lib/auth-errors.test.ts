import { describe, expect, it } from "vitest";

import { signInErrorMessage } from "./auth-errors";

describe("signInErrorMessage", () => {
  it("explains when a Google popup is cancelled", () => {
    expect(signInErrorMessage({ code: "auth/popup-closed-by-user" })).toBe(
      "Google sign-in was cancelled.",
    );
  });

  it("guides users whose email already uses password sign-in", () => {
    expect(
      signInErrorMessage({
        code: "auth/account-exists-with-different-credential",
      }),
    ).toContain("email and password");
  });

  it("uses a generic message for other authentication failures", () => {
    expect(signInErrorMessage(new Error("unexpected"))).toBe(
      "We could not sign you in. Check your details and try again.",
    );
  });
});
