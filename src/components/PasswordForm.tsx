"use client";

import { FirebaseError } from "firebase/app";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { useId, useState } from "react";
import type { ParticipantStatus } from "@/lib/api-client";
import { clientAuth } from "@/lib/firebase-client";
import { emailFor } from "@/lib/participants";
import { ArrowLeftIcon, EyeIcon, EyeOffIcon, SpinnerIcon } from "./icons";

type Props = {
  participant: ParticipantStatus;
  onBack: () => void;
  /** Called when the name turned out to be registered already (or not), so the list can refresh. */
  onStatusChanged: () => void;
};

const MIN_LENGTH = 6;

function friendlyError(error: unknown, creating: boolean): string {
  const code = error instanceof FirebaseError ? error.code : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "That password isn't right. It's the same one you use for Secret Santa. Forgot it? Ask Juliet to reset your login.";
    case "auth/email-already-in-use":
      return "This name is already registered. Enter your Secret Santa password below. If it wasn't you, ask Juliet to reset it.";
    case "auth/weak-password":
      return `Please use at least ${MIN_LENGTH} characters.`;
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a minute and try again.";
    case "auth/network-request-failed":
      return "No internet connection. Check your network and try again.";
    case "auth/operation-not-allowed":
      return "Sign-in isn't switched on yet. Please tell Juliet.";
    default:
      return creating
        ? "Couldn't create your password. Please try again."
        : "Couldn't log you in. Please try again.";
  }
}

export function PasswordForm({ participant, onBack, onStatusChanged }: Props) {
  const [creating, setCreating] = useState(!participant.registered);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const hintId = useId();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (creating && password.length < MIN_LENGTH) {
      setError(`Please use at least ${MIN_LENGTH} characters.`);
      return;
    }
    setBusy(true);
    setError(null);
    const email = emailFor(participant.id);
    try {
      if (creating) {
        await createUserWithEmailAndPassword(clientAuth(), email, password);
      } else {
        await signInWithEmailAndPassword(clientAuth(), email, password);
      }
      // onAuthStateChanged in the parent takes over from here.
    } catch (err) {
      const code = err instanceof FirebaseError ? err.code : "";
      if (creating && code === "auth/email-already-in-use") {
        setCreating(false);
        setPassword("");
        onStatusChanged();
      }
      setError(friendlyError(err, creating));
      setBusy(false);
    }
  }

  return (
    <section className="animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-2 font-bold text-pine-700 transition-colors duration-200 hover:bg-pine-50 focus-visible:outline-3 focus-visible:outline-gold-500"
      >
        <ArrowLeftIcon className="h-5 w-5" /> Not {participant.name}? Pick another name
      </button>

      <h2 className="mt-3 font-display text-2xl font-semibold text-ink">
        {creating ? `Hi ${participant.name}!` : `Welcome back, ${participant.name}`}
      </h2>
      <p className="mt-1 text-ink-muted">
        {creating
          ? "Create a password so only you can vote as you. You can use it for Secret Santa too."
          : "Log in with your Secret Santa password to cast your votes."}
      </p>

      <form onSubmit={handleSubmit} className="mt-5" noValidate>
        <label htmlFor={inputId} className="block font-bold text-ink">
          {creating ? "Create a password" : "Password"}
        </label>
        <div className="relative mt-1.5">
          <input
            id={inputId}
            type={visible ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={creating ? "new-password" : "current-password"}
            autoFocus
            aria-describedby={hintId}
            aria-invalid={error ? true : undefined}
            className="h-14 w-full rounded-2xl border-2 border-pine-100 bg-white px-4 pr-14 text-lg text-ink outline-none transition-colors duration-200 placeholder:text-ink-muted/60 focus:border-pine-500"
            placeholder={creating ? `At least ${MIN_LENGTH} characters` : "Your password"}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-1.5 my-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-ink-muted transition-colors duration-200 hover:bg-pine-50 hover:text-ink focus-visible:outline-3 focus-visible:outline-gold-500"
          >
            {visible ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
          </button>
        </div>
        <p id={hintId} className="mt-1.5 text-sm text-ink-muted">
          {creating
            ? "Pick something you'll remember. You'll use it to log in again."
            : "Same password as Secret Santa. Forgot it? Juliet can reset your login, and your votes stay saved."}
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-2xl bg-cranberry-50 p-3 font-semibold text-cranberry-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || password.length === 0}
          className="mt-5 flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-cranberry-600 font-display text-lg font-semibold text-white shadow-button transition-colors duration-200 hover:bg-cranberry-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy && <SpinnerIcon className="h-5 w-5" />}
          {creating ? "Save password & continue" : "Log in"}
        </button>
      </form>
    </section>
  );
}
