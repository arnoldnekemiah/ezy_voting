"use client";

import type { ParticipantStatus } from "@/lib/api-client";
import { CheckIcon, LockIcon, SparkleIcon } from "./icons";

type Props = {
  participants: ParticipantStatus[] | null;
  error: string | null;
  onPick: (participant: ParticipantStatus) => void;
  onRetry: () => void;
};

export function NamePicker({ participants, error, onPick, onRetry }: Props) {
  return (
    <section className="animate-fade-up">
      <h2 className="font-display text-2xl font-semibold text-ink">Who are you?</h2>
      <p className="mt-1 text-ink-muted">Tap your name to get started.</p>

      {error && (
        <div role="alert" className="mt-4 rounded-2xl bg-cranberry-50 p-4 text-cranberry-700">
          <p>{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 cursor-pointer font-bold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {participants === null && !error
          ? Array.from({ length: 12 }, (_, i) => (
              <li key={i} className="h-16 animate-pulse rounded-2xl bg-pine-100/70" />
            ))
          : participants?.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onPick(p)}
                  className="group flex min-h-16 w-full cursor-pointer flex-col items-start justify-center rounded-2xl border-2 border-pine-100 bg-white px-4 py-2.5 text-left shadow-button transition-colors duration-200 hover:border-pine-500 hover:bg-pine-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500 active:translate-y-0.5 active:shadow-none"
                >
                  <span className="font-display text-lg font-semibold leading-tight text-ink">
                    {p.name}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-xs font-bold text-ink-muted">
                    {p.hasVoted ? (
                      <>
                        <CheckIcon className="h-3.5 w-3.5 text-pine-600" /> Voted
                      </>
                    ) : p.registered ? (
                      <>
                        <LockIcon className="h-3.5 w-3.5" /> Registered
                      </>
                    ) : (
                      <>
                        <SparkleIcon className="h-3.5 w-3.5 text-gold-500" /> New
                      </>
                    )}
                  </span>
                </button>
              </li>
            ))}
      </ul>
    </section>
  );
}
