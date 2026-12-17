import { connection } from "next/server";
import { getSessionUser } from "@/lib/server/auth";
import { loadSnapshot } from "@/lib/server/ozchat";

// The browser asks for this on load and every few seconds,
// so changes made by other people show up without refreshing.
export async function GET() {
  // always answer at request time: this depends on the logged-in user and on live data
  await connection();
  try {
    const me = await getSessionUser();
    const snapshot = await loadSnapshot(me);
    return Response.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("OzChat state failed:", error);
    return Response.json({ error: "server" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
