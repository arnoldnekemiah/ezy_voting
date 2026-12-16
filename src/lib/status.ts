import "server-only";
import type { Ballot } from "./awards";
import { adminAuth, awardsRef } from "./firebase-admin";
import { emailFor, PARTICIPANTS } from "./participants";

export type ParticipantStatus = {
  id: string;
  name: string;
  registered: boolean;
  hasVoted: boolean;
};

export type AwardsState = {
  /** Voting is open until an organizer closes it. A missing doc means open. */
  open: boolean;
  ballots: Record<string, Ballot>;
};

export async function readAwardsState(): Promise<AwardsState> {
  const data = (await awardsRef().get()).data();
  return {
    open: data?.open !== false,
    ballots: (data?.ballots as Record<string, Ballot> | undefined) ?? {},
  };
}

/** Who has a login and who has voted, plus whether voting is open. Never includes who voted for whom. */
export async function getStatus(): Promise<{ open: boolean; participants: ParticipantStatus[] }> {
  const [users, { open, ballots }] = await Promise.all([
    adminAuth().getUsers(PARTICIPANTS.map((p) => ({ email: emailFor(p.id) }))),
    readAwardsState(),
  ]);
  const registeredEmails = new Set(users.users.map((u) => u.email?.toLowerCase()));
  return {
    open,
    participants: PARTICIPANTS.map((p) => ({
      id: p.id,
      name: p.name,
      registered: registeredEmails.has(emailFor(p.id)),
      hasVoted: !!ballots[p.id] && Object.keys(ballots[p.id]).length > 0,
    })),
  };
}
