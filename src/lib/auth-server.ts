import "server-only";
import { adminAuth } from "./firebase-admin";
import { ADMIN_NAMES, getParticipant, idFromEmail, isAdminId, type Participant } from "./participants";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Verifies the Firebase ID token in the Authorization header and returns the participant.
 * checkRevoked = true also rejects sessions whose login was deleted ("Reset login"),
 * so a reset takes effect immediately rather than when the token expires.
 */
export async function requireParticipant(request: Request): Promise<Participant> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "Please log in first.");

  let email: string | undefined;
  try {
    email = (await adminAuth().verifyIdToken(token, true)).email;
  } catch {
    throw new HttpError(401, "Your session has expired. Please log in again.");
  }

  const id = idFromEmail(email);
  const participant = id ? getParticipant(id) : undefined;
  if (!participant) throw new HttpError(403, "This account is not on the End of Year Awards list.");
  return participant;
}

/** Only the organizers (see ADMIN_IDS) may use the admin API. */
export async function requireAdmin(request: Request): Promise<Participant> {
  const participant = await requireParticipant(request);
  if (!isAdminId(participant.id)) {
    throw new HttpError(403, `Only ${ADMIN_NAMES} can open the organizer page.`);
  }
  return participant;
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
