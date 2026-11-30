/**
 * Admin sessions.
 *
 * Login creates a random 32-byte token. The browser keeps the token in an
 * httpOnly cookie; the database keeps only its SHA-256 hash in `sessions`,
 * with an expiry. A request is an admin request only if its cookie hashes to
 * a live session (and, for database admins, the user is still an active
 * admin). A hand-made cookie, or the old "admin-session=true" cookie, matches
 * nothing and is rejected.
 */

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { COLLECTIONS, DB_NAME, type SessionDocument, type UserDocument } from "@/lib/db/schema";

export const ADMIN_COOKIE = "admin-session";
const SESSION_SECONDS = 60 * 60 * 24; // 1 day

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function collections() {
  const db = (await clientPromise).db(DB_NAME);
  return {
    sessions: db.collection<SessionDocument>(COLLECTIONS.sessions),
    users: db.collection<UserDocument>(COLLECTIONS.users),
  };
}

/**
 * Starts an admin session and sets the cookie.
 * `userId` is the admin's user record, or null for the admin configured in
 * ADMIN_USERNAME / ADMIN_PASSWORD.
 */
export async function createAdminSession(userId: ObjectId | null) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);

  const { sessions } = await collections();
  await sessions.insertOne({
    userId,
    role: "admin",
    tokenHash: hashToken(token),
    expiresAt,
    createdAt: new Date(),
  });

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

/** The live admin session for this request, or null. */
export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!token || token.length < 32) return null;

  const { sessions, users } = await collections();
  const session = await sessions.findOne({
    tokenHash: hashToken(token),
    role: "admin",
    expiresAt: { $gt: new Date() },
  });
  if (!session) return null;

  // A database admin who has been disabled or demoted loses access at once.
  if (session.userId) {
    const user = await users.findOne(
      { _id: session.userId, role: "admin", status: "active" },
      { projection: { _id: 1 } }
    );
    if (!user) return null;
  }

  return session;
}

/**
 * Use at the top of every admin API route:
 *   const denied = await requireAdmin();
 *   if (denied) return denied;
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  try {
    if (await getAdminSession()) return null;
  } catch (error) {
    console.error("Error checking admin session:", error);
    return NextResponse.json({ error: "Could not check your login" }, { status: 500 });
  }
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

/** Ends the current session (if any) and clears the cookie. */
export async function destroyAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (token) {
    const { sessions } = await collections();
    await sessions.deleteOne({ tokenHash: hashToken(token) });
  }
  cookieStore.delete(ADMIN_COOKIE);
}
