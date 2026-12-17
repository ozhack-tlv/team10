import "server-only";
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import type { Account, Role } from "@/lib/ozchat/types";

const SESSION_COOKIE = "ozchat_session";
const SESSION_DAYS = 30;

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Only a hash of the moderator permission code lives in the code, never the code itself.
// OZCHAT_MOD_CODE_SHA256 (optional env var) replaces it if the team picks a new code.
const MOD_CODE_SHA256 =
  process.env.OZCHAT_MOD_CODE_SHA256 ?? "5063f6c8dd69ae6622a55f94da8bd7de0a1be94293c2efbacbcf4f6b99fccf97";

/** true when the typed code is the moderator permission code (exact, case-sensitive) */
export function isModeratorCode(code: unknown): boolean {
  if (typeof code !== "string" || !code) return false;
  const actual = createHash("sha256").update(code.slice(0, 200)).digest();
  const expected = Buffer.from(MOD_CODE_SHA256, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** the browser's view of a user row */
export function toAccount(row: Record<string, unknown>): Account {
  const role = row.role as Role;
  return {
    id: row.id as string,
    name: row.name as string,
    role,
    isModerator: role === "teacher" || row.is_moderator === true,
  };
}

/** passwords are never stored: only a salted scrypt hash, as "scrypt:<salt>:<hash>" */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** logs the user in: stores a hash of a random token in the database and gives the browser the token */
export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${hashToken(token)}, ${userId}, now() + make_interval(days => ${SESSION_DAYS}))
  `;
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await sql`delete from sessions where token_hash = ${hashToken(token)}`;
  store.delete(SESSION_COOKIE);
}

/** the logged-in user for this request, or null */
export async function getSessionUser(): Promise<Account | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await sql`
    select u.id, u.name, u.role, u.is_moderator
    from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${hashToken(token)} and s.expires_at > now()
  `;
  const row = rows[0];
  return row ? toAccount(row) : null;
}
