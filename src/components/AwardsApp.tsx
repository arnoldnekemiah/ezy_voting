"use client";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchStatus, type ParticipantStatus } from "@/lib/api-client";
import { AWARDS, SINGLE_AWARD } from "@/lib/awards";
import { clientAuth } from "@/lib/firebase-client";
import { getParticipant, idFromEmail, isAdminId, PARTICIPANTS } from "@/lib/participants";
import { AwardIcon } from "./AwardIcon";
import { Ballot } from "./Ballot";
import { LogOutIcon, SpinnerIcon } from "./icons";
import { NamePicker } from "./NamePicker";
import { PasswordForm } from "./PasswordForm";

export function AwardsApp() {
  /** undefined = still checking for a saved session */
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [participants, setParticipants] = useState<ParticipantStatus[] | null>(null);
  const [open, setOpen] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [picked, setPicked] = useState<ParticipantStatus | null>(null);

  const loadStatus = useCallback(
    () =>
      fetchStatus().then(
        (status) => {
          setParticipants(status.participants);
          setOpen(status.open);
          setListError(null);
        },
        (err: unknown) => setListError(err instanceof Error ? err.message : "Couldn't load the names."),
      ),
    [],
  );

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(
    () =>
      onAuthStateChanged(clientAuth(), (next) => {
        setUser(next);
        if (next) void loadStatus();
      }),
    [loadStatus],
  );

  async function logOut() {
    await signOut(clientAuth());
    setPicked(null);
  }

  const me = user ? getParticipant(idFromEmail(user.email) ?? "") : undefined;
  const votedCount = participants?.filter((p) => p.hasVoted).length ?? 0;

  let content: React.ReactNode;
  if (user === undefined) {
    content = (
      <div className="flex justify-center py-16">
        <SpinnerIcon className="h-10 w-10 text-pine-600" />
      </div>
    );
  } else if (!user) {
    content = picked ? (
      <PasswordForm key={picked.id} participant={picked} onBack={() => setPicked(null)} onStatusChanged={loadStatus} />
    ) : (
      <>
        {!open && (
          <p className="mb-5 rounded-2xl bg-gold-100 p-4 font-semibold text-ink">
            Voting is closed. Winners will be revealed at the party.
          </p>
        )}
        <NamePicker participants={participants} error={listError} onPick={setPicked} onRetry={loadStatus} />
      </>
    );
  } else {
    content = (
      <section className="animate-fade-up">
        <div className="mb-6 flex items-center justify-between gap-3">
          <p className="text-ink-muted">
            Hi <span className="font-display text-xl font-semibold text-ink">{me?.name ?? "there"}</span>
          </p>
          <button
            type="button"
            onClick={logOut}
            className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3 font-bold text-pine-700 transition-colors duration-200 hover:bg-pine-50 focus-visible:outline-3 focus-visible:outline-gold-500"
          >
            <LogOutIcon className="h-4 w-4" /> Log out
          </button>
        </div>

        {me ? (
          <Ballot key={user.uid} user={user} me={me} onSaved={loadStatus} />
        ) : (
          <p role="alert" className="rounded-2xl bg-cranberry-50 p-4 text-cranberry-700">
            This account isn&apos;t on the End of Year Awards list. Please log out and pick your name.
          </p>
        )}

        {me && isAdminId(me.id) && (
          <Link
            href="/admin"
            className="mt-6 flex min-h-11 items-center justify-center rounded-xl font-bold text-pine-700 underline underline-offset-2 transition-colors duration-200 hover:bg-pine-50 focus-visible:outline-3 focus-visible:outline-gold-500"
          >
            Open organizer page
          </Link>
        )}
      </section>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pb-10 pt-8 sm:pt-14">
      <header className="text-center">
        <p className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-sm font-bold uppercase tracking-widest text-pine-100 ring-1 ring-white/15">
          EzyAgric · 2026
        </p>
        <h1 className="mt-3 font-display text-5xl font-bold text-gold-400 drop-shadow-sm sm:text-6xl">
          End of Year Awards
        </h1>
        <p className="mt-2 text-lg text-pine-100">
          {SINGLE_AWARD
            ? "Vote for the colleague who made this year special for everyone."
            : "Vote for the colleagues who made this year special."}
        </p>
        <ul aria-label={SINGLE_AWARD ? "The award" : "The awards"} className="mt-4 flex flex-wrap justify-center gap-2">
          {AWARDS.map((award) => (
            <li
              key={award.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-gold-100 ring-1 ring-white/15"
            >
              <AwardIcon icon={award.icon} className="h-4 w-4 text-gold-400" />
              {award.name.replace(/^The | Award$/g, "")}
            </li>
          ))}
        </ul>
      </header>

      <div className="mt-8 rounded-[28px] bg-cream p-5 shadow-clay sm:p-7">{content}</div>

      <footer className="mt-6 space-y-1 text-center text-sm text-pine-100/90">
        {participants && (
          <p className="font-bold">
            {votedCount} of {PARTICIPANTS.length} have voted
          </p>
        )}
        <p>{SINGLE_AWARD ? "One vote each." : "One vote per award."} You can&apos;t vote for yourself. Every vote is secret.</p>
      </footer>
    </main>
  );
}
