import { connection } from "next/server";
import { errorResponse } from "@/lib/auth-server";
import { getStatus } from "@/lib/status";

/** Public: the name list with registered / voted flags and whether voting is open (never any votes). */
export async function GET() {
  await connection();
  try {
    return Response.json(await getStatus());
  } catch (error) {
    return errorResponse(error);
  }
}
