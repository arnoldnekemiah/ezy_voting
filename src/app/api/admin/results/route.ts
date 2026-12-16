import { connection } from "next/server";
import { tallyAwards } from "@/lib/awards";
import { errorResponse, requireAdmin } from "@/lib/auth-server";
import { PARTICIPANTS } from "@/lib/participants";
import { readAwardsState } from "@/lib/status";

/** Award totals with anonymous reasons. Organizers only; never says who voted for whom. */
export async function GET(request: Request) {
  await connection();
  try {
    await requireAdmin(request);
    const { open, ballots } = await readAwardsState();
    return Response.json({ open, totalPeople: PARTICIPANTS.length, ...tallyAwards(ballots) });
  } catch (error) {
    return errorResponse(error);
  }
}
