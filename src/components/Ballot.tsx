"use client";

import type { User } from "firebase/auth";
import { useEffect, useState } from "react";
import { fetchMyBallot, saveMyBallot } from "@/lib/api-client";
import { AWARDS, REASON_MAX, SINGLE_AWARD, type Ballot as BallotData } from "@/lib/awards";
import { getParticipant, PARTICIPANTS, type Participant } from "@/lib/participants";
import { AwardIcon } from "./AwardIcon";
import { CheckIcon, LockIcon, PencilIcon, SpinnerIcon } from "./icons";

type Draft = Record<string, { nominee: string; reason: string }>;

const toDraft = (ballot: BallotData | null): Draft =>
  Object.fromEntries(
    AWARDS.map((a) => [a.id, { nominee: ballot?.[a.id]?.nominee ?? "", reason: ballot?.[a.id]?.reason ?? "" }]),
  );

const fromDraft = (draft: Draft): BallotData =>
  Object.fromEntries(
    AWARDS.map((a) => {
      const reason = draft[a.id].reason.trim();
      return [a.id, reason ? { nominee: draft[a.id].nominee, reason } : { nominee: draft[a.id].nominee }];
    }),
  );

const alertBox = "rounded-2xl bg-cranberry-50 p-3 font-semibold text-cranberry-700";

/** Singular wording when only one award is being voted on. */
const say = (one: string, many: string) => (SINGLE_AWARD ? one : many);

/** The awards ballot: one colleague per award, an optional reason, changeable until voting closes. */
export function Ballot({ user, me, onSaved }: { user: User; me: Participant; onSaved: () => void }) {
  /** undefined = loading, null = not voted yet */
  const [saved, setSaved] = useState<BallotData | null | undefined>(undefined);
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState<Draft>(() => toDraft(null));
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchMyBallot(user).then(
      ({ ballot, open }) => {
        if (cancelled) return;
        setSaved(ballot);
        setOpen(open);
        setDraft(toDraft(ballot));
        setEditing(!ballot && open);
        setLoadError(null);
      },
      (err: Error) => {
        if (cancelled) return;
        setLoadError(err.message);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [user, attempt]);

  const colleagues = PARTICIPANTS.filter((p) => p.id !== me.id);
  const picked = AWARDS.filter((a) => draft[a.id].nominee).length;
  const complete = picked === AWARDS.length;

  function update(awardId: string, change: Partial<Draft[string]>) {
    setError(null);
    setJustSaved(false);
    setDraft((current) => ({ ...current, [awardId]: { ...current[awardId], ...change } }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!complete) {
      setError(say("Please pick a colleague.", "Please pick someone for every award."));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await saveMyBallot(user, fromDraft(draft));
      setSaved(result);
      setDraft(toDraft(result));
      setEditing(false);
      setJustSaved(true);
      onSaved();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
      // Voting may have just closed: refresh so the page shows that.
      fetchMyBallot(user).then(
        ({ open }) => {
          setOpen(open);
          if (!open) setEditing(false);
        },
        () => {},
      );
    } finally {
      setBusy(false);
    }
  }

  if (loadError && saved === undefined) {
    return (
      <div role="alert" className={alertBox}>
        <p>{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoadError(null);
            setAttempt((n) => n + 1);
          }}
          className="mt-2 cursor-pointer font-bold underline underline-offset-2"
        >
          Try again
        </button>
      </div>
    );
  }

  if (saved === undefined) {
    return (
      <div className="flex justify-center py-12">
        <SpinnerIcon className="h-10 w-10 text-pine-600" />
      </div>
    );
  }

  // Summary: after voting, or when voting is closed
  if (!editing) {
    return (
      <section aria-labelledby="my-votes-heading" className="animate-fade-up">
        {!open && (
          <p role="status" className="mb-5 flex items-start gap-2 rounded-2xl bg-gold-100 p-4 font-semibold text-ink">
            <LockIcon className="mt-0.5 h-5 w-5 shrink-0" />
            Voting is closed. Winners will be revealed at the party.
          </p>
        )}
        {justSaved && open && (
          <p role="status" className="mb-5 flex items-start gap-2 rounded-2xl bg-pine-100 p-4 font-semibold text-pine-800">
            <CheckIcon className="mt-0.5 h-5 w-5 shrink-0" />
            {say(
              "Thank you! Your vote is in. You can change it until voting closes.",
              "Thank you! Your votes are in. You can change them until voting closes.",
            )}
          </p>
        )}
        {error && (
          <p role="alert" className={`mb-5 ${alertBox}`}>
            {error}
          </p>
        )}

        {saved ? (
          <>
            <h2 id="my-votes-heading" className="font-display text-2xl font-semibold text-ink">
              {say("Your vote", "Your votes")}
            </h2>
            <p className="mt-1 text-ink-muted">
              {say("Only you can see this.", "Only you can see these.")} Nobody is told who you voted for.
            </p>
            <ul className="mt-4 space-y-3">
              {AWARDS.map((award) => {
                const vote = saved[award.id];
                return (
                  <li key={award.id} className="flex gap-3 rounded-2xl border-2 border-pine-100 bg-white p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-500">
                      <AwardIcon icon={award.icon} className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink-muted">{award.name}</p>
                      <p className="font-display text-xl font-semibold text-pine-800">
                        {vote ? (getParticipant(vote.nominee)?.name ?? vote.nominee) : "—"}
                      </p>
                      {vote?.reason && <p className="mt-1 break-words italic text-ink-muted">&ldquo;{vote.reason}&rdquo;</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p id="my-votes-heading" className="text-ink-muted">
            You didn&apos;t vote this time.
          </p>
        )}

        {open && saved && (
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setJustSaved(false);
              setError(null);
            }}
            className="mt-5 flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-pine-700 bg-white font-display text-lg font-semibold text-pine-700 transition-colors duration-200 hover:bg-pine-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
          >
            <PencilIcon className="h-5 w-5" /> {say("Change my vote", "Change my votes")}
          </button>
        )}
      </section>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="animate-fade-up">
      <h2 className="font-display text-2xl font-semibold text-ink">{say("Cast your vote", "Cast your votes")}</h2>
      <p className="mt-1 text-ink-muted">
        {say(
          "Pick the colleague you think deserves this award most. You can't vote for yourself, and nobody is told who you voted for.",
          "Pick one colleague for each award. You can't vote for yourself, but you can pick the same person more than once. Nobody is told who you voted for.",
        )}
      </p>

      <div className="mt-6 space-y-6">
        {AWARDS.map((award, index) => {
          const vote = draft[award.id];
          const reasonId = `reason-${award.id}`;
          return (
            <fieldset key={award.id} className="rounded-3xl border-2 border-pine-100 bg-white p-3 sm:p-5">
              <legend className="sr-only">
                {SINGLE_AWARD ? award.name : `Award ${index + 1} of ${AWARDS.length}: ${award.name}`}
              </legend>
              <div className="flex gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-500">
                  <AwardIcon icon={award.icon} className="h-7 w-7" />
                </span>
                <div className="min-w-0">
                  {!SINGLE_AWARD && (
                    <p className="text-xs font-bold uppercase tracking-widest text-cranberry-600">
                      Award {index + 1} of {AWARDS.length}
                    </p>
                  )}
                  <h3 className="font-display text-xl font-semibold leading-tight text-ink">{award.name}</h3>
                </div>
              </div>
              <p className="mt-2 text-ink-muted">{award.description}</p>

              <div role="radiogroup" aria-label={`Who should win ${award.name}?`} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {colleagues.map((p) => {
                  const on = vote.nominee === p.id;
                  return (
                    <label
                      key={p.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border-2 px-2 py-2 sm:gap-2 sm:px-3 transition-colors duration-200 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-500 ${
                        on ? "border-pine-600 bg-pine-50" : "border-pine-100 bg-white hover:border-pine-500"
                      } ${busy ? "cursor-not-allowed opacity-60" : ""}`}
                    >
                      <input
                        type="radio"
                        name={`award-${award.id}`}
                        value={p.id}
                        checked={on}
                        disabled={busy}
                        onChange={() => update(award.id, { nominee: p.id })}
                        className="sr-only"
                      />
                      <span
                        aria-hidden
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 sm:h-5 sm:w-5 ${
                          on ? "border-pine-600 bg-pine-600 text-white" : "border-pine-100 bg-white"
                        }`}
                      >
                        {on && <CheckIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
                      </span>
                      <span title={p.name} className="min-w-0 truncate text-[15px] font-semibold text-ink sm:text-base">
                        {p.name}
                      </span>
                    </label>
                  );
                })}
              </div>

              <label htmlFor={reasonId} className="mt-4 block font-bold text-ink">
                Why? <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <textarea
                id={reasonId}
                rows={2}
                maxLength={REASON_MAX}
                value={vote.reason}
                disabled={busy}
                onChange={(e) => update(award.id, { reason: e.target.value })}
                placeholder="A line or two for the organizer"
                className="mt-1.5 block w-full resize-y rounded-2xl border-2 border-pine-100 bg-white px-4 py-3 text-base text-ink outline-none transition-colors duration-200 placeholder:text-ink-muted/60 focus:border-pine-500"
              />
              <p className="mt-1 text-right text-xs font-bold text-ink-muted">
                {vote.reason.length}/{REASON_MAX}
              </p>
            </fieldset>
          );
        })}
      </div>

      {!SINGLE_AWARD && (
        <p aria-live="polite" className="mt-5 text-sm font-bold text-ink-muted">
          {picked} of {AWARDS.length} awards picked
        </p>
      )}

      {error && (
        <p role="alert" className={`mt-3 ${alertBox}`}>
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || !complete}
        className="mt-4 flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-cranberry-600 font-display text-lg font-semibold text-white shadow-button transition-colors duration-200 hover:bg-cranberry-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy && <SpinnerIcon className="h-5 w-5" />}
        {saved ? say("Save my new vote", "Save my new votes") : say("Submit my vote", "Submit my votes")}
      </button>

      {saved && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setDraft(toDraft(saved));
            setEditing(false);
            setError(null);
          }}
          className="mt-2 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl font-bold text-pine-700 transition-colors duration-200 hover:bg-pine-50 focus-visible:outline-3 focus-visible:outline-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {say("Keep my saved vote", "Keep my saved votes")}
        </button>
      )}
    </form>
  );
}
