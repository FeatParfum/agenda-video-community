import { cookies } from "next/headers";
import { getSessionMember } from "./db";
import { SESSION_COOKIE } from "./constants";
import { digestSessionToken, isSessionToken } from "./auth-crypto";

export async function getCurrentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !isSessionToken(token)) return null;
  return (await getSessionMember(digestSessionToken(token))) ?? null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("NOT_AUTHENTICATED");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new Error("NOT_ADMIN");
  return user;
}

export async function requireOwner() {
  const user = await requireAdmin();
  if (user.is_owner !== 1) throw new Error("NOT_OWNER");
  return user;
}

