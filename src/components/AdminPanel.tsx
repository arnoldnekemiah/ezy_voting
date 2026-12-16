"use client";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  fetchAdminStatus,
  fetchResults,
  fetchStatus,
  runAdminAction,
  type AdminAction,
  type ParticipantStatus,
  type Results,
} from "@/lib/api-client";
import { SINGLE_AWARD } from "@/lib/awards";
import { clientAuth } from "@/lib/firebase-client";
import { ADMIN_NAMES, getParticipant, idFromEmail, isAdminId } from "@/lib/participants";
import { AwardIcon } from "./AwardIcon";
import { CheckIcon, EyeIcon, EyeOffIcon, LockIcon, LogOutIcon, SparkleIcon, SpinnerIcon, TrophyIcon } from "./icons";
import { PasswordForm } from "./PasswordForm";

const alertBox = "rounded-2xl bg-cranberry-50 p-3 font-semibold text-cranberry-700";
const linkButton =
  "flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3 font-bold text-pine-700 transition-colors duration-200 hover:bg-pine-50 focus-visible:outline-3 focus-visible:outline-gold-500";
const primaryButton =
  "flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-pine-700 px-4 font-display text-lg font-semibold text-white shadow-button transition-colors duration-200 hover:bg-pine-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:cursor-not-allowed disabled:opacity-60";
const revealButton = primaryButton.replace("bg-pine-700", "bg-cranberry-600").replace("hover:bg-pine-800", "hover:bg-cranberry-700");

export function AdminPanel() {
  /** undefined = still checking for a saved session */
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [organizers, setOrganizers] = useState<ParticipantStatus[] | null>(null);
  const [picked, setPicked] = useState<ParticipantStatus | null>(null);
  const [rows, setRows] = useState<ParticipantStatus[] | null>(null);
  const [open, setOpen] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmingToggle, setConfirmingToggle] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  /** null = hidden; the organizer shows the totals on purpose */
  const [results, setResults] = useState<Results | null>(null);
  const [loadingResults, setLoadingResults] = useState(false);

  const loadOrganizers = useCallback(
    () =>
      fetchStatus().then(
        (status) => setOrganizers(status.participants.filter((p) => isAdminId(p.id))),
        (err: Error) => setError(err.message),
      ),
    [],
  );

  const loadRows = useCallback(
    (u: User) =>
      fetchAdminStatus(u).then(
        (status) => {
          setRows(status.participants);
          setOpen(status.open);
        },
        (err: Error) => setError(err.message),
      ),
    [],
  );

  useEffect(() => {
    void loadOrganizers();
  }, [loadOrganizers]);

  useEffect(
    () =>
      onAuthStateChanged(clientAuth(), (next) => {
        setUser(next);
        setRows(null);
        setOpen(null);
        setMessage(null);
        setError(null);
        setPicked(null);
        setResults(null);
        if (next && isAdminId(idFromEmail(next.email))) void loadRows(next);
        if (!next) void loadOrganizers();
      }),
    [loadRows, loadOrganizers],
  );

  async function run(action: AdminAction, busyId: string) {
    if (!user) return;
    setBusy(busyId);
    setMessage(null);
    setError(null);
    try {
      setMessage(await runAdminAction(user, action));
      await loadRows(user);
      if (results) setResults(await fetchResults(user)); // keep visible totals in step
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
      setConfirmingToggle(false);
      setConfirmingClear(false);
      setConfirmText("");
    }
  }

  async function showResults() {
    if (!user) return;
    setLoadingResults(true);
    setError(null);
    try {
      setResults(await fetchResults(user));
      await loadRows(user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingResults(false);
    }
  }

  // Still restoring a saved session
  if (user === undefined) {
    return (
      <div className="flex justify-center py-12">
        <SpinnerIcon className="h-10 w-10 text-pine-600" />
      </div>
    );
  }

  // Not logged in: organizers log in with their normal (Secret Santa) login
  if (!user) {
    if (picked) {
      return (
        <PasswordForm key={picked.id} participant={picked} onBack={() => setPicked(null)} onStatusChanged={loadOrganizers} />
      );
    }
    return (
      <section className="animate-fade-up">
        <h2 className="font-display text-2xl font-semibold text-ink">Organizer login</h2>
        <p className="mt-1 text-ink-muted">
          Only {ADMIN_NAMES} can open this page. Use your Secret Santa password.
        </p>
        {error && (
          <p role="alert" className={`mt-4 ${alertBox}`}>
            {error}
          </p>
        )}
        <ul className="mt-5 grid grid-cols-2 gap-3">
          {organizers === null && !error
            ? [0].map((i) => <li key={i} className="h-16 animate-pulse rounded-2xl bg-pine-100/70" />)
            : organizers?.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setPicked(p)}
                    className="flex min-h-16 w-full cursor-pointer flex-col items-start justify-center rounded-2xl border-2 border-pine-100 bg-white px-4 py-2.5 text-left shadow-button transition-colors duration-200 hover:border-pine-500 hover:bg-pine-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500 active:translate-y-0.5 active:shadow-none"
                  >
                    <span className="font-display text-lg font-semibold text-ink">{p.name}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-xs font-bold text-ink-muted">
                      {p.registered ? (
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

  const me = getParticipant(idFromEmail(user.email) ?? "");

  // Logged in, but not an organizer
  if (!me || !isAdminId(me.id)) {
    return (
      <section className="space-y-4">
        <p role="alert" className={alertBox}>
          Only {ADMIN_NAMES} can open the organizer page. You&apos;re logged in as {me?.name ?? "someone else"}.
        </p>
        <button type="button" onClick={() => signOut(clientAuth())} className={linkButton}>
          <LogOutIcon className="h-4 w-4" /> Log out
        </button>
      </section>
    );
  }

  const registered = rows?.filter((r) => r.registered).length ?? 0;
  const voted = rows?.filter((r) => r.hasVoted).length ?? 0;
  const notVoted = rows?.filter((r) => !r.hasVoted).map((r) => r.name) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-ink-muted">
          Organizer: <span className="font-display text-xl font-semibold text-ink">{me.name}</span>
        </p>
        <button type="button" onClick={() => signOut(clientAuth())} className={linkButton}>
          <LogOutIcon className="h-4 w-4" /> Log out
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {(
          [
            ["People", rows?.length ?? 0],
            ["Have a login", registered],
            ["Voted", voted],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-pine-50 p-3">
            <p className="font-display text-3xl font-semibold text-pine-800">{rows ? value : "–"}</p>
            <p className="text-sm font-bold text-ink-muted">{label}</p>
          </div>
        ))}
      </div>

      {/* Open / close voting */}
      <section
        aria-labelledby="voting-heading"
        className={`space-y-3 rounded-2xl border-2 p-4 ${open === false ? "border-gold-500 bg-gold-100" : "border-pine-100"}`}
      >
        <h2 id="voting-heading" className="font-display text-lg font-semibold text-pine-800">
          Voting is{" "}
          <span className={open === false ? "text-cranberry-700" : "text-pine-600"}>
            {open === null ? "…" : open ? "open" : "closed"}
          </span>
        </h2>
        <p className="text-sm text-ink-muted">
          {open === false
            ? "Nobody can vote or change their votes. Reopen if someone still needs to vote."
            : "People can vote and change their votes. Close voting before the reveal."}
        </p>
        {open !== null &&
          (confirmingToggle ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-3">
              <p className="w-full text-sm font-semibold text-ink">
                {open
                  ? `Close voting now? ${notVoted.length ? `${notVoted.length} people haven't voted yet.` : "Everyone has voted."}`
                  : "Reopen voting? People will be able to change their votes again."}
              </p>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void run({ action: "setOpen", open: !open }, "toggle")}
                className="inline-flex h-11 cursor-pointer items-center gap-1 rounded-xl bg-cranberry-600 px-4 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy === "toggle" && <SpinnerIcon className="h-4 w-4" />}
                {open ? "Yes, close voting" : "Yes, reopen"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingToggle(false)}
                className="h-11 cursor-pointer rounded-xl px-3 font-bold text-ink-muted hover:bg-pine-50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmingToggle(true)} className={primaryButton}>
              <LockIcon className="h-5 w-5" /> {open ? "Close voting" : "Reopen voting"}
            </button>
          ))}
      </section>

      {message && (
        <p role="status" className="rounded-2xl bg-pine-100 p-3 font-semibold text-pine-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className={alertBox}>
          {error}
        </p>
      )}

      {/* Turnout: who has voted, never for whom */}
      <div className="overflow-x-auto">
        {!rows && !error && (
          <div className="flex justify-center py-8">
            <SpinnerIcon className="h-8 w-8 text-pine-600" />
          </div>
        )}
        {rows && (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-pine-100 text-sm text-ink-muted">
                <th className="py-2 pr-2 font-bold">Name</th>
                <th className="py-2 pr-2 font-bold">Login</th>
                <th className="py-2 pr-2 font-bold">Voted</th>
                <th className="py-2 font-bold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-pine-100/70">
                  <td className="py-2 pr-2 font-semibold">
                    <span className="block">{r.name}</span>
                    {isAdminId(r.id) && (
                      <span className="mt-0.5 inline-block rounded-full bg-gold-100 px-2 py-0.5 text-xs font-bold text-ink">
                        Organizer
                      </span>
                    )}
                  </td>
                  {[r.registered, r.hasVoted].map((yes, i) => (
                    <td key={i} className="py-2 pr-2">
                      {yes ? (
                        <>
                          <CheckIcon className="h-5 w-5 text-pine-600" />
                          <span className="sr-only">Yes</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                  ))}
                  <td className="py-2 text-right">
                    {r.registered && r.id !== me.id && (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void run({ action: "resetLogin", id: r.id }, r.id)}
                        className="inline-flex min-h-10 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-2 text-sm font-bold text-cranberry-700 transition-colors duration-200 hover:bg-cranberry-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {busy === r.id && <SpinnerIcon className="h-4 w-4" />}
                        Reset<span className="sr-only"> login for {r.name}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-2 text-sm text-ink-muted">
          &quot;Reset&quot; clears someone&apos;s password so they can set a new one (forgot it, or someone else took
          their name). It&apos;s the same login as Secret Santa, so it logs them out of both. Their votes are kept.
        </p>
      </div>

      {/* Totals: hidden until shown on purpose */}
      <section aria-labelledby="results-heading" className="space-y-4 rounded-2xl border-2 border-pine-100 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="results-heading" className="font-display text-lg font-semibold text-pine-800">
            Totals
          </h2>
          {results && (
            <div className="flex gap-1">
              <button
                type="button"
                onClick={showResults}
                disabled={loadingResults}
                className={`${linkButton} disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {loadingResults && <SpinnerIcon className="h-4 w-4" />}
                Refresh
              </button>
              <button type="button" onClick={() => setResults(null)} className={linkButton}>
                <EyeOffIcon className="h-4 w-4" /> Hide
              </button>
            </div>
          )}
        </div>

        {!results ? (
          <>
            <p className="text-sm text-ink-muted">
              Hidden so nobody sees the winners over your shoulder. Totals never show who voted for whom.
            </p>
            <button type="button" onClick={showResults} disabled={loadingResults} className={primaryButton}>
              {loadingResults ? <SpinnerIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
              Show totals
            </button>
          </>
        ) : (
          <>
            <p className="text-sm font-bold text-ink-muted">
              {results.voters} of {results.totalPeople} have voted
            </p>
            {results.awards.map((award) => (
              <div key={award.id} className="space-y-2">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                  <AwardIcon icon={award.icon} className="h-5 w-5 shrink-0 text-gold-500" />
                  {award.name}
                </h3>
                {award.tiedForFirst && (
                  <p className="rounded-xl bg-cranberry-50 p-2 text-sm font-semibold text-cranberry-700">
                    Tie for first: {award.winners.map((w) => w.name).join(" and ")}. The reveal shows them as joint
                    winners.
                  </p>
                )}
                {award.results.length === 0 ? (
                  <p className="text-sm text-ink-muted">No votes yet.</p>
                ) : (
                  <ol className="space-y-2">
                    {award.results.map((nominee) => {
                      const winner = award.winners.some((w) => w.id === nominee.id);
                      const width = results.voters ? Math.round((nominee.votes / results.voters) * 100) : 0;
                      return (
                        <li key={nominee.id} className={`rounded-xl p-2.5 ${winner ? "bg-gold-100" : "bg-pine-50"}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                              {winner && <TrophyIcon className="h-4 w-4 shrink-0 text-gold-500" />}
                              <span className="truncate">{nominee.name}</span>
                            </span>
                            <span className="shrink-0 font-display font-semibold text-pine-800">
                              {nominee.votes} {nominee.votes === 1 ? "vote" : "votes"}
                            </span>
                          </div>
                          <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-white">
                            <div className="h-full rounded-full bg-pine-600" style={{ width: `${width}%` }} />
                          </div>
                          {nominee.reasons.length > 0 && (
                            <details className="mt-2">
                              <summary className="cursor-pointer text-sm font-bold text-pine-700">
                                {nominee.reasons.length} {nominee.reasons.length === 1 ? "reason" : "reasons"}
                              </summary>
                              <ul className="mt-1 space-y-1">
                                {nominee.reasons.map((reason, i) => (
                                  <li key={i} className="break-words text-sm italic text-ink-muted">
                                    &ldquo;{reason}&rdquo;
                                  </li>
                                ))}
                              </ul>
                            </details>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            ))}
          </>
        )}
      </section>

      {/* Reveal */}
      <section aria-labelledby="reveal-heading" className="space-y-3 rounded-2xl border-2 border-gold-500 bg-gold-100 p-4">
        <h2 id="reveal-heading" className="font-display text-lg font-semibold text-ink">
          Reveal at the party
        </h2>
        <p className="text-sm text-ink">
          {SINGLE_AWARD
            ? "A full-screen page for the projector that reveals the winner."
            : "A full-screen page for the projector that reveals the winners one award at a time."}
          {open !== false && " Close voting first."}
        </p>
        <Link href="/reveal" className={revealButton}>
          <TrophyIcon className="h-5 w-5" /> Open the reveal screen
        </Link>
      </section>

      {/* Danger zone */}
      <div className="space-y-3 rounded-2xl border-2 border-cranberry-50 p-4">
        <h2 className="font-display text-lg font-semibold text-cranberry-700">Danger zone</h2>
        {confirmingClear ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (confirmText === "RESET") void run({ action: "clearVotes" }, "clearVotes");
            }}
            className="space-y-2 rounded-xl bg-cranberry-50 p-3"
          >
            <label htmlFor="confirm-clear" className="block text-sm font-semibold text-cranberry-700">
              Deletes every vote and reason. Logins are kept. Type RESET to confirm.
            </label>
            <div className="flex gap-2">
              <input
                id="confirm-clear"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoFocus
                autoComplete="off"
                className="h-11 min-w-0 flex-1 rounded-xl border-2 border-cranberry-500/40 bg-white px-3 outline-none focus:border-cranberry-600"
              />
              <button
                type="submit"
                disabled={confirmText !== "RESET" || busy !== null}
                className="inline-flex h-11 cursor-pointer items-center gap-1 rounded-xl bg-cranberry-600 px-4 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy === "clearVotes" && <SpinnerIcon className="h-4 w-4" />}
                Confirm
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingClear(false);
                  setConfirmText("");
                }}
                className="h-11 cursor-pointer rounded-xl px-3 font-bold text-ink-muted hover:bg-white"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">Deletes every vote and reason. Use after testing, before sharing the link.</p>
            <button
              type="button"
              onClick={() => {
                setConfirmingClear(true);
                setConfirmText("");
              }}
              className="min-h-11 shrink-0 cursor-pointer rounded-xl border-2 border-cranberry-600 px-3 text-sm font-bold text-cranberry-700 transition-colors duration-200 hover:bg-cranberry-50"
            >
              Clear all votes
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
