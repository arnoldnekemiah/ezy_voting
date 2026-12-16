import { getParticipant, PARTICIPANT_IDS, PARTICIPANTS } from "./participants";

export type AwardIcon = "trophy" | "heart" | "star";

export type Award = {
  id: string;
  name: string;
  description: string;
  icon: AwardIcon;
};

/** The EzyAgric End of Year Awards 2026. Everyone votes for one colleague per award. */
export const AWARDS: readonly Award[] = [
  {
    id: "game-changer",
    name: "The Game Changer Award",
    description:
      "For the employee who has delivered exceptional results, shown commitment, taken initiative and made a significant contribution to the company's growth.",
    icon: "trophy",
  },
  {
    id: "peoples-champion",
    name: "The People's Champion Award",
    description:
      "For the employee who consistently supports colleagues, works well with different departments and promotes teamwork and a positive work culture.",
    icon: "heart",
  },
  {
    id: "ezyagric-star",
    name: "The EzyAgric Star Award",
    description:
      "For the employee who embodies EzyAgric's values, demonstrates a positive attitude, takes ownership and inspires others through their conduct.",
    icon: "star",
  },
];

export const AWARD_IDS: readonly string[] = AWARDS.map((a) => a.id);

/** Longest optional reason, in characters. */
export const REASON_MAX = 280;

export type Vote = { nominee: string; reason?: string };

/** One person's votes: award id → vote. */
export type Ballot = Record<string, Vote>;

export class BallotError extends Error {}

/**
 * Accepts a vote for every award: a known colleague who isn't the voter, plus an optional
 * reason of at most REASON_MAX characters. Returns a clean ballot (reasons trimmed, empty ones dropped).
 */
export function validateBallot(input: unknown, voterId: string): Ballot {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new BallotError("Please pick someone for every award.");
  }
  const raw = input as Record<string, unknown>;
  if (Object.keys(raw).some((key) => !AWARD_IDS.includes(key))) throw new BallotError("Unknown award.");

  const ballot: Ballot = {};
  for (const award of AWARDS) {
    const vote = raw[award.id];
    if (!vote || typeof vote !== "object") throw new BallotError(`Please pick someone for ${award.name}.`);
    const { nominee, reason } = vote as { nominee?: unknown; reason?: unknown };
    if (typeof nominee !== "string" || !PARTICIPANT_IDS.includes(nominee)) {
      throw new BallotError(`Please pick someone for ${award.name}.`);
    }
    if (nominee === voterId) throw new BallotError("You can't vote for yourself.");
    if (reason != null && typeof reason !== "string") throw new BallotError("Reasons must be text.");
    const text = (reason ?? "").trim();
    if (text.length > REASON_MAX) {
      throw new BallotError(`Please keep each reason to ${REASON_MAX} characters or fewer.`);
    }
    ballot[award.id] = text ? { nominee, reason: text } : { nominee };
  }
  return ballot;
}

export type NomineeResult = {
  id: string;
  name: string;
  votes: number;
  /** Reasons voters gave, sorted alphabetically so their order says nothing about who wrote them. */
  reasons: string[];
};

export type AwardResult = Award & {
  /** Everyone with at least one vote, most votes first; ties keep the participant list order. */
  results: NomineeResult[];
  /** Everyone sharing the top vote count (empty when nobody has votes). */
  winners: { id: string; name: string }[];
  tiedForFirst: boolean;
};

export type Tally = {
  /** How many people have a ballot with at least one counted vote. */
  voters: number;
  awards: AwardResult[];
};

/**
 * Counts votes per award. Ignores unknown awards, unknown nominees and self-votes,
 * so stray data can never change a result. Never returns who voted for whom.
 */
export function tallyAwards(ballots: Record<string, Partial<Ballot> | null | undefined>): Tally {
  const order = new Map(PARTICIPANTS.map((p, i) => [p.id, i]));
  const counts = new Map(AWARDS.map((a) => [a.id, new Map<string, { votes: number; reasons: string[] }>()]));
  let voters = 0;

  for (const [voterId, ballot] of Object.entries(ballots)) {
    if (!ballot || typeof ballot !== "object") continue;
    let counted = false;
    for (const award of AWARDS) {
      const vote = ballot[award.id];
      const nominee = vote?.nominee;
      if (!nominee || nominee === voterId || !order.has(nominee)) continue;
      const perAward = counts.get(award.id)!;
      const entry = perAward.get(nominee) ?? { votes: 0, reasons: [] };
      entry.votes++;
      const reason = typeof vote.reason === "string" ? vote.reason.trim() : "";
      if (reason) entry.reasons.push(reason);
      perAward.set(nominee, entry);
      counted = true;
    }
    if (counted) voters++;
  }

  const awards = AWARDS.map((award) => {
    const results = [...counts.get(award.id)!.entries()]
      .map(([id, { votes, reasons }]) => ({
        id,
        name: getParticipant(id)!.name,
        votes,
        reasons: [...reasons].sort((a, b) => a.localeCompare(b)),
      }))
      .sort((a, b) => b.votes - a.votes || order.get(a.id)! - order.get(b.id)!);
    const top = results[0]?.votes ?? 0;
    const winners = top > 0 ? results.filter((r) => r.votes === top).map(({ id, name }) => ({ id, name })) : [];
    return { ...award, results, winners, tiedForFirst: winners.length > 1 };
  });

  return { voters, awards };
}
