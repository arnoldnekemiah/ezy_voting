"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchResults, type Results } from "@/lib/api-client";
import { clientAuth } from "@/lib/firebase-client";
import { ADMIN_NAMES, idFromEmail, isAdminId } from "@/lib/participants";
import { AwardIcon } from "./AwardIcon";
import { Confetti } from "./Confetti";
import { ArrowLeftIcon, ArrowRightIcon, LockIcon, SpinnerIcon, TrophyIcon } from "./icons";

const MAX_REASONS = 3;

const bigButton =
  "flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 font-display text-xl font-semibold shadow-button transition-colors duration-200 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40";

function Message({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-10 text-center">
      <div className="w-full rounded-[28px] bg-cream p-6 shadow-clay sm:p-8">{children}</div>
    </main>
  );
}

/**
 * Full-screen awards reveal for the projector. For each award: title and description,
 * then "And the winner is…", then the winner with confetti. Arrow keys, Space or Enter move on.
 */
export function RevealShow() {
  /** undefined = still checking for a saved session */
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** award index × 2 + (0 = award intro, 1 = winner); with several awards, the last step is the summary */
  const [step, setStep] = useState(0);

  const load = useCallback((u: User) => {
    setError(null);
    return fetchResults(u).then(setResults, (err: Error) => setError(err.message));
  }, []);

  useEffect(
    () =>
      onAuthStateChanged(clientAuth(), (next) => {
        setUser(next);
        setResults(null);
        if (next && isAdminId(idFromEmail(next.email))) void load(next);
      }),
    [load],
  );

  const awardCount = results?.awards.length ?? 0;
  /** With one award the winner is the finale; with several, a summary of all winners follows. */
  const hasSummary = awardCount > 1;
  const lastStep = hasSummary ? awardCount * 2 : awardCount * 2 - 1;
  const ready = !!results && !results.open;

  const go = useCallback(
    (delta: number) => setStep((s) => Math.min(lastStep, Math.max(0, s + delta))),
    [lastStep],
  );

  useEffect(() => {
    if (!ready) return;
    function onKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest("a, button")) {
        if (event.key === "Enter" || event.key === " ") return; // let the focused control handle it
      }
      if (["ArrowRight", "PageDown", " ", "Enter"].includes(event.key)) {
        event.preventDefault();
        go(1);
      } else if (["ArrowLeft", "PageUp"].includes(event.key)) {
        event.preventDefault();
        go(-1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, go]);

  if (user === undefined || (user && isAdminId(idFromEmail(user.email)) && !results && !error)) {
    return (
      <Message>
        <div className="flex justify-center py-8">
          <SpinnerIcon className="h-10 w-10 text-pine-600" />
        </div>
      </Message>
    );
  }

  if (!user || !isAdminId(idFromEmail(user.email))) {
    return (
      <Message>
        <h1 className="font-display text-3xl font-semibold text-ink">Organizers only</h1>
        <p className="mt-2 text-ink-muted">
          Only {ADMIN_NAMES} can open the reveal. Log in on the organizer page first, then come back.
        </p>
        <Link href="/admin" className="mt-5 inline-flex min-h-11 items-center font-bold text-pine-700 underline underline-offset-2">
          Go to the organizer page
        </Link>
      </Message>
    );
  }

  if (error || !results) {
    return (
      <Message>
        <p role="alert" className="rounded-2xl bg-cranberry-50 p-4 font-semibold text-cranberry-700">
          {error}
        </p>
        <button
          type="button"
          onClick={() => void load(user)}
          className="mt-4 min-h-11 cursor-pointer font-bold text-pine-700 underline underline-offset-2"
        >
          Try again
        </button>
      </Message>
    );
  }

  if (results.open) {
    return (
      <Message>
        <LockIcon className="mx-auto h-10 w-10 text-cranberry-600" />
        <h1 className="mt-3 font-display text-3xl font-semibold text-ink">Close voting first</h1>
        <p className="mt-2 text-ink-muted">
          Voting is still open ({results.voters} of {results.totalPeople} have voted). Close it on the organizer page so
          nobody can change their votes during the reveal.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/admin" className={`${bigButton} bg-pine-700 text-white hover:bg-pine-800`}>
            Organizer page
          </Link>
          <button type="button" onClick={() => void load(user)} className={`${bigButton} bg-white text-pine-700 ring-2 ring-pine-700`}>
            I&apos;ve closed it
          </button>
        </div>
      </Message>
    );
  }

  const summary = hasSummary && step >= lastStep;
  const atEnd = step >= lastStep;
  const award = summary ? null : results.awards[Math.floor(step / 2)];
  const showWinner = step % 2 === 1;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-1 flex-col px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex items-center justify-between gap-3 text-pine-100">
        <p className="font-display text-lg font-semibold tracking-wide sm:text-2xl">
          EzyAgric End of Year Awards <span className="text-gold-400">2026</span>
        </p>
        {hasSummary && (
          <nav aria-label="Progress" className="flex items-center gap-2">
            {results.awards.map((a, i) => {
              const current = !summary && Math.floor(step / 2) === i;
              const done = summary || Math.floor(step / 2) > i;
              return (
                <span
                  key={a.id}
                  aria-current={current ? "step" : undefined}
                  className={`h-3 rounded-full transition-all duration-300 ${current ? "w-8 bg-gold-400" : done ? "w-3 bg-gold-400/70" : "w-3 bg-white/25"}`}
                >
                  <span className="sr-only">{a.name}</span>
                </span>
              );
            })}
          </nav>
        )}
      </header>

      <section aria-live="polite" className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        {summary ? (
          <div key="summary" className="w-full animate-pop">
            <Confetti />
            <TrophyIcon className="mx-auto h-16 w-16 text-gold-400 sm:h-20 sm:w-20" />
            <h1 className="mt-4 font-display text-5xl font-bold text-gold-400 sm:text-7xl">Congratulations!</h1>
            <ul className="mx-auto mt-10 grid max-w-5xl gap-4 sm:grid-cols-3">
              {results.awards.map((a) => (
                <li key={a.id} className="rounded-[28px] bg-cream p-6 shadow-clay">
                  <AwardIcon icon={a.icon} className="mx-auto h-10 w-10 text-gold-500" />
                  <p className="mt-2 text-sm font-bold uppercase tracking-widest text-cranberry-600">
                    {a.name.replace(/^The /, "")}
                  </p>
                  <p className="mt-1 break-words font-display text-3xl font-semibold text-pine-800">
                    {a.winners.length ? a.winners.map((w) => w.name).join(" & ") : "—"}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : award && !showWinner ? (
          <div key={`intro-${award.id}`} className="w-full max-w-4xl animate-fade-up">
            <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gold-100 text-gold-500 shadow-clay sm:h-28 sm:w-28">
              <AwardIcon icon={award.icon} className="h-12 w-12 sm:h-14 sm:w-14" />
            </span>
            <p className="mt-6 text-lg font-bold uppercase tracking-[0.3em] text-pine-100">
              {hasSummary ? `Award ${Math.floor(step / 2) + 1} of ${awardCount}` : "This year's award"}
            </p>
            <h1 className="mt-2 font-display text-5xl font-bold text-gold-400 sm:text-7xl">{award.name}</h1>
            <p className="mx-auto mt-5 max-w-3xl text-xl text-pine-100 sm:text-2xl">{award.description}</p>
            <button type="button" onClick={() => go(1)} className={`${bigButton} mx-auto mt-10 bg-cranberry-600 text-white hover:bg-cranberry-700 sm:text-2xl`}>
              And the winner is…
            </button>
          </div>
        ) : award ? (
          <div key={`winner-${award.id}`} className="w-full max-w-4xl">
            {award.winners.length > 0 && <Confetti />}
            <p className="flex items-center justify-center gap-2 text-lg font-bold uppercase tracking-[0.2em] text-gold-100">
              <AwardIcon icon={award.icon} className="h-6 w-6 text-gold-400" />
              {award.name}
            </p>
            {award.winners.length === 0 ? (
              <p className="mt-6 font-display text-5xl font-semibold text-pine-100">No votes for this award</p>
            ) : (
              <>
                {award.tiedForFirst && (
                  <p className="mt-6 font-display text-2xl font-semibold text-gold-400">It&apos;s a tie! Joint winners:</p>
                )}
                <h1 className="mt-4 animate-pop break-words font-display text-7xl font-bold leading-none text-white drop-shadow-lg sm:text-8xl lg:text-9xl">
                  {award.winners.map((w) => w.name).join(" & ")}
                </h1>
                <p className="mt-5 text-xl font-bold text-pine-100">
                  {award.results[0].votes} {award.results[0].votes === 1 ? "vote" : "votes"}
                  {award.tiedForFirst ? " each" : ""}
                </p>
                <Reasons
                  reasons={award.results
                    .filter((r) => award.winners.some((w) => w.id === r.id))
                    .flatMap((r) => r.reasons)
                    .slice(0, MAX_REASONS)}
                />
              </>
            )}
          </div>
        ) : null}
      </section>

      <footer className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={step === 0}
          className={`${bigButton} bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20`}
        >
          <ArrowLeftIcon className="h-5 w-5" /> Back
        </button>
        <Link href="/admin" className="text-sm font-bold text-pine-100/70 underline underline-offset-2 hover:text-pine-100">
          Exit
        </Link>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={atEnd}
          aria-hidden={atEnd || undefined}
          className={`${bigButton} bg-gold-400 text-ink hover:bg-gold-500 ${atEnd ? "invisible" : ""}`}
        >
          {showWinner ? (step + 1 >= lastStep ? "All winners" : "Next award") : "Reveal"} <ArrowRightIcon className="h-5 w-5" />
        </button>
      </footer>
    </main>
  );
}

function Reasons({ reasons }: { reasons: string[] }) {
  if (!reasons.length) return null;
  return (
    <ul className="mx-auto mt-8 max-w-3xl space-y-3">
      {reasons.map((reason, i) => (
        <li
          key={i}
          className="animate-fade-up break-words rounded-2xl bg-white/10 px-5 py-3 text-lg italic text-pine-50 ring-1 ring-white/15 sm:text-xl"
          style={{ animationDelay: `${600 + i * 250}ms` }}
        >
          &ldquo;{reason}&rdquo;
        </li>
      ))}
    </ul>
  );
}
