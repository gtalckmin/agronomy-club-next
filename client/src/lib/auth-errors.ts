type AuthError = {
  code?: string;
};

export function signInErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? (error as AuthError).code
      : undefined;

  if (code === "auth/popup-closed-by-user") {
    return "Google sign-in was cancelled.";
  }
  if (code === "auth/account-exists-with-different-credential") {
    return "An account already exists with this email. Sign in with email and password instead.";
  }
  return "We could not sign you in. Check your details and try again.";
}
