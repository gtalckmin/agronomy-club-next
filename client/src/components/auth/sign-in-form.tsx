"use client";

import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { signInErrorMessage } from "@/lib/auth-errors";
import { getFirebaseAuth } from "@/lib/firebase";

export default function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const completeSignIn = async (auth: ReturnType<typeof getFirebaseAuth>) => {
    await auth.currentUser?.reload();
    if (!auth.currentUser?.emailVerified) {
      await signOut(auth);
      setMessage("Verify your email before signing in to the member area.");
      return;
    }
    router.replace("/member");
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    try {
      const auth = getFirebaseAuth();
      await signInWithEmailAndPassword(auth, email.trim(), password);
      await completeSignIn(auth);
    } catch (error) {
      setMessage(signInErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const signInWithGoogle = async () => {
    setIsSubmitting(true);
    setMessage("");
    try {
      const auth = getFirebaseAuth();
      await signInWithPopup(auth, new GoogleAuthProvider());
      await completeSignIn(auth);
    } catch (error) {
      setMessage(signInErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <label htmlFor="email" className="block font-medium text-brand-text-dark">
        Email
      </label>
      <input
        id="email"
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        className={inputClass}
      />
      <label
        htmlFor="password"
        className="mt-5 block font-medium text-brand-text-dark"
      >
        Password
      </label>
      <input
        id="password"
        type="password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        className={inputClass}
      />
      <p className="mt-4 text-right text-sm">
        <Link
          href="/reset-password"
          className="underline hover:text-brand-green"
        >
          Forgot password?
        </Link>
      </p>
      {message ? (
        <p className="mt-5 text-center text-sm text-red-700">{message}</p>
      ) : null}
      <Button
        type="submit"
        disabled={isSubmitting}
        className="mt-8 w-full bg-brand-green text-brand-surface hover:bg-brand-yellow hover:text-brand-brown disabled:opacity-60"
      >
        {isSubmitting ? "Signing in..." : "Sign in"}
      </Button>
      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-brand-text-light">
        <span className="h-px flex-1 bg-brand-green-light" />
        <span>or</span>
        <span className="h-px flex-1 bg-brand-green-light" />
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={isSubmitting}
        onClick={signInWithGoogle}
        className="w-full border-brand-green-light text-brand-text-dark hover:bg-brand-surface disabled:opacity-60"
      >
        <GoogleMark />
        Continue with Google
      </Button>
    </form>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
      <path
        fill="#4285F4"
        d="M21.35 12.23c0-.75-.07-1.47-.22-2.16H12v4.09h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.32Z"
      />
      <path
        fill="#34A853"
        d="M12 21.6c2.63 0 4.84-.87 6.45-2.35l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.53A9.74 9.74 0 0 0 12 21.6Z"
      />
      <path
        fill="#FBBC05"
        d="M6.54 13.69A5.86 5.86 0 0 1 6.24 12c0-.59.1-1.17.3-1.69V7.78H3.3A9.6 9.6 0 0 0 2.25 12c0 1.53.37 2.97 1.05 4.22l3.24-2.53Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.28c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.84 3.4 14.63 2.4 12 2.4a9.74 9.74 0 0 0-8.7 5.38l3.24 2.53c.77-2.31 2.92-4.03 5.46-4.03Z"
      />
    </svg>
  );
}

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-green-light px-4 py-3 text-sm text-brand-text-dark focus:border-brand-green focus:outline-none";
