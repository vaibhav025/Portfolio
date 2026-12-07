import { NextResponse } from "next/server";
import { adminEnabled, checkPassword, COOKIE, cookieOptions, makeToken } from "@/lib/auth";

export async function POST(req: Request) {
  if (!adminEnabled()) return NextResponse.json({ error: "Admin disabled: set ADMIN_PASSWORD (8+ chars)." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { password?: string };
  if (!checkPassword(String(body.password ?? ""))) {
    await new Promise((r) => setTimeout(r, 900)); // slow down guessing
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, makeToken(), cookieOptions);
  return res;
}
