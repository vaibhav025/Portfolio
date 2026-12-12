"use client";

import { useEffect, useRef, useState } from "react";

export function Login() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // focus the box on desktop only: on a phone it opens the keyboard before the page is even seen
  useEffect(() => {
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) input.current?.focus();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    }).catch(() => null);
    if (res?.ok) {
      location.reload();
      return;
    }
    setErr(res ? ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Login failed." : "Network error.");
    setBusy(false);
  }

  return (
    <main className="adm-center">
      <form className="adm-card" onSubmit={submit}>
        <p className="adm-eyebrow">Portfolio admin</p>
        <h1>Sign in</h1>
        <label className="adm-field">
          <span>Password</span>
          <input ref={input} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" enterKeyHint="go" />
        </label>
        {err ? <p className="adm-err">{err}</p> : null}
        <button className="adm-btn is-primary" disabled={busy || !pw}>
          {busy ? "Checking…" : "Enter"}
        </button>
      </form>
    </main>
  );
}
