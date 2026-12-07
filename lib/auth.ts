import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Single-owner auth. Set ADMIN_PASSWORD (8+ chars, and optionally ADMIN_SECRET) in the environment.
 * Login sets a signed, httpOnly, 7-day cookie. No ADMIN_PASSWORD = admin is disabled.
 */
export const COOKIE = "vs_admin";
const MAX_AGE = 60 * 60 * 24 * 7;

const password = () => process.env.ADMIN_PASSWORD ?? "";
const secret = () => process.env.ADMIN_SECRET || password();
export const adminEnabled = () => password().length >= 8;

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function safeEq(a: string, b: string) {
  const x = createHmac("sha256", "cmp").update(a).digest();
  const y = createHmac("sha256", "cmp").update(b).digest();
  return timingSafeEqual(x, y);
}

export const checkPassword = (input: string) => adminEnabled() && safeEq(input, password());

export function makeToken() {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${exp}.${sign(exp)}`;
}

function valid(token: string | undefined) {
  if (!token || !adminEnabled()) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !safeEq(sig, sign(exp))) return false;
  return Number(exp) > Date.now();
}

export async function isAdmin() {
  return valid((await cookies()).get(COOKIE)?.value);
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE,
};
