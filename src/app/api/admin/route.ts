import { FieldValue } from "firebase-admin/firestore";
import { connection } from "next/server";
import { errorResponse, HttpError, requireAdmin } from "@/lib/auth-server";
import { adminAuth, awardsRef } from "@/lib/firebase-admin";
import { emailFor, getParticipant } from "@/lib/participants";
import { getStatus } from "@/lib/status";

/** Organizer status: who has a login and who has voted (never for whom), and whether voting is open. */
export async function GET(request: Request) {
  await connection();
  try {
    await requireAdmin(request);
    return Response.json(await getStatus());
  } catch (error) {
    return errorResponse(error);
  }
}

type AdminAction =
  | { action: "resetLogin"; id: string }
  | { action: "setOpen"; open: boolean }
  | { action: "clearVotes" };

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin(request);
    const body = (await request.json().catch(() => null)) as AdminAction | null;

    switch (body?.action) {
      case "resetLogin": {
        // Deletes the login only (shared with Secret Santa). Their votes are kept.
        const participant = getParticipant(body.id);
        if (!participant) throw new HttpError(400, "Unknown participant.");
        if (participant.id === admin.id) {
          throw new HttpError(400, "You can't reset your own login. Ask Arnold to reset it on the Secret Santa organizer page.");
        }
        const { users } = await adminAuth().getUsers([{ email: emailFor(participant.id) }]);
        if (users.length) await adminAuth().deleteUsers(users.map((u) => u.uid));
        return Response.json({ ok: true, message: `${participant.name} can now set a new password.` });
      }
      case "setOpen": {
        if (typeof body.open !== "boolean") throw new HttpError(400, "Unknown action.");
        await awardsRef().set({ open: body.open, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        return Response.json({
          ok: true,
          message: body.open ? "Voting is open again." : "Voting is closed. Nobody can change their votes now.",
        });
      }
      case "clearVotes": {
        await awardsRef().set(
          { ballots: {}, updatedAt: FieldValue.serverTimestamp() },
          { mergeFields: ["ballots", "updatedAt"] },
        );
        return Response.json({ ok: true, message: "All votes cleared. Logins kept." });
      }
      default:
        throw new HttpError(400, "Unknown action.");
    }
  } catch (error) {
    return errorResponse(error);
  }
}
