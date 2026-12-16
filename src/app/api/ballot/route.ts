import { FieldPath, FieldValue } from "firebase-admin/firestore";
import { connection } from "next/server";
import { BallotError, validateBallot } from "@/lib/awards";
import { errorResponse, HttpError, requireParticipant } from "@/lib/auth-server";
import { adminDb, awardsRef } from "@/lib/firebase-admin";
import { readAwardsState } from "@/lib/status";

/** My votes (or null if I haven't voted yet) and whether voting is open. */
export async function GET(request: Request) {
  await connection();
  try {
    const me = await requireParticipant(request);
    const { open, ballots } = await readAwardsState();
    return Response.json({ ballot: ballots[me.id] ?? null, open });
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * Save (or change) my votes while voting is open. Runs in a transaction so a vote can't
 * slip in after the organizer closes voting. Only my own ballot is replaced; others are never touched.
 */
export async function POST(request: Request) {
  try {
    const me = await requireParticipant(request);
    const body = (await request.json().catch(() => null)) as { ballot?: unknown } | null;
    const ballot = validateBallot(body?.ballot, me.id);
    const ref = awardsRef();
    await adminDb().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.data()?.open === false) {
        throw new HttpError(409, "Voting is closed. Winners will be revealed at the party.");
      }
      // mergeFields replaces my whole ballot, so a reason I cleared doesn't linger.
      tx.set(
        ref,
        { ballots: { [me.id]: ballot }, updatedAt: FieldValue.serverTimestamp() },
        { mergeFields: [new FieldPath("ballots", me.id), "updatedAt"] },
      );
    });
    return Response.json({ ballot, open: true });
  } catch (error) {
    if (error instanceof BallotError) return Response.json({ error: error.message }, { status: 400 });
    return errorResponse(error);
  }
}
