"use client";

import { useEffect, useRef, useState } from "react";
import type { Edit, NowRole, SiteContent } from "@/lib/content";

type Section = "now" | "edits" | "about" | "experience" | "origin" | "contact" | "extras";
const SECTIONS: { id: Section; label: string; hint: string }[] = [
  { id: "now", label: "Current positions", hint: "Cards in “Now Playing”" },
  { id: "edits", label: "Edits / Work", hint: "Videos, links, thumbnails" },
  { id: "about", label: "Intro & About", hint: "Name, role, bio" },
  { id: "experience", label: "Experience", hint: "The 3 timeline clips" },
  { id: "origin", label: "The Origin", hint: "School story + 4 frames" },
  { id: "contact", label: "Contact", hint: "Email, phone, socials" },
  { id: "extras", label: "Work extras", hint: "Tagline, Drive link, tools log" },
];

/* ---------- small field components ---------- */
function Field({
  label,
  value,
  onChange,
  area,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  area?: boolean;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <label className="adm-field">
      <span>{label}</span>
      {area ? (
        <textarea rows={4} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

/** comma-separated list: keeps what you type, commits the parsed array */
function Tags({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  const [raw, setRaw] = useState(value.join(", "));
  return (
    <label className="adm-field">
      <span>{label}</span>
      <input
        value={raw}
        placeholder="comma, separated"
        onChange={(e) => {
          setRaw(e.target.value);
          onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean));
        }}
      />
    </label>
  );
}

function Colors({ value, onChange }: { value: [string, string]; onChange: (v: [string, string]) => void }) {
  return (
    <div className="adm-field">
      <span>Card colours</span>
      <div className="adm-colors">
        <input type="color" value={value[0]} onChange={(e) => onChange([e.target.value, value[1]])} aria-label="Bright colour" />
        <input type="color" value={value[1]} onChange={(e) => onChange([value[0], e.target.value])} aria-label="Dark colour" />
        <i style={{ background: `linear-gradient(135deg, ${value[0]}, ${value[1]})` }} />
      </div>
    </div>
  );
}

function RowTools({ i, n, move, remove }: { i: number; n: number; move: (d: -1 | 1) => void; remove: () => void }) {
  return (
    <div className="adm-rowtools">
      <button type="button" className="adm-icon" disabled={i === 0} onClick={() => move(-1)} aria-label="Move up">
        ↑
      </button>
      <button type="button" className="adm-icon" disabled={i === n - 1} onClick={() => move(1)} aria-label="Move down">
        ↓
      </button>
      <button
        type="button"
        className="adm-icon is-danger"
        onClick={() => {
          if (confirm("Remove this item? (Takes effect when you press Save.)")) remove();
        }}
        aria-label="Remove"
      >
        ✕
      </button>
    </div>
  );
}

/** URL box + upload button. Upload goes to Vercel Blob (prod) or /public/uploads (local dev). */
function MediaField({
  label,
  value,
  onChange,
  accept,
  blob,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  accept: string;
  blob: boolean;
  hint?: string;
}) {
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);

  async function pick(f: File | undefined) {
    if (!f) return;
    setErr("");
    setBusy(0);
    try {
      if (blob) {
        const { upload } = await import("@vercel/blob/client");
        const r = await upload(`uploads/${f.name}`, f, {
          access: "public",
          handleUploadUrl: "/api/admin/upload",
          multipart: f.size > 8 * 1024 * 1024,
          onUploadProgress: (p) => setBusy(Math.round(p.percentage)),
        });
        onChange(r.url);
      } else {
        const fd = new FormData();
        fd.append("file", f);
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const j = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !j.url) throw new Error(j.error ?? "Upload failed");
        onChange(j.url);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    }
    setBusy(null);
    if (file.current) file.current.value = "";
  }

  return (
    <div className="adm-field">
      <span>{label}</span>
      <div className="adm-media">
        <input value={value} placeholder="Paste a direct link (https://…)" onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="adm-btn" disabled={busy !== null} onClick={() => file.current?.click()}>
          {busy !== null ? `${busy}%` : "Upload"}
        </button>
        {value ? (
          <button type="button" className="adm-btn" onClick={() => onChange("")}>
            Clear
          </button>
        ) : null}
        <input ref={file} type="file" accept={accept} hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {err ? <small className="adm-err">{err}</small> : hint ? <small>{hint}</small> : null}
    </div>
  );
}

/* ---------- main ---------- */
export function AdminApp({ initial, blob }: { initial: SiteContent; blob: boolean }) {
  const [c, setC] = useState<SiteContent>(initial);
  const [section, setSection] = useState<Section>("now");
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);

  /** edit a draft copy, mark dirty */
  const edit = (fn: (d: SiteContent) => void) => {
    setC((prev) => {
      const d = structuredClone(prev);
      fn(d);
      return d;
    });
    setDirty(true);
    setStatus(null);
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    setSaving(true);
    const res = await fetch("/api/admin/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(c),
    }).catch(() => null);
    if (res?.ok) {
      setC((await res.json()) as SiteContent);
      setDirty(false);
      setStatus({ kind: "ok", msg: "Saved. Live site updated." });
    } else if (res?.status === 401) {
      setStatus({ kind: "err", msg: "Session expired. Reload and sign in again (your edits are still on screen)." });
    } else {
      const j = (await res?.json().catch(() => null)) as { error?: string } | null;
      setStatus({ kind: "err", msg: `Save failed: ${j?.error ?? "no response from server"}` });
    }
    setSaving(false);
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    location.reload();
  }

  const move = <T,>(list: T[], i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
  };

  const newEdit = (): Edit => ({
    slug: `edit-${Date.now().toString(36)}`,
    num: "00",
    title: "New edit",
    description: "",
    tools: [],
    link: "",
    grade: ["#3fb6c9", "#08161a"],
  });
  const newRole = (): NowRole => ({ org: "", role: "", grade: ["#ff4d1f", "#2a0d06"] });

  return (
    <div className="adm">
      <header className="adm-top">
        <div>
          <p className="adm-eyebrow">Portfolio admin</p>
          <h1>Edit your site</h1>
        </div>
        <div className="adm-top-actions">
          {status ? <span className={status.kind === "ok" ? "adm-ok" : "adm-err"}>{status.msg}</span> : null}
          {dirty && !status ? <span className="adm-dirty">Unsaved changes</span> : null}
          <a className="adm-btn" href="/" target="_blank" rel="noopener noreferrer">
            View site ↗
          </a>
          <button className="adm-btn" onClick={logout}>
            Log out
          </button>
          <button className="adm-btn is-primary" onClick={save} disabled={saving || !dirty}>
            {saving ? "Saving…" : "Save & publish"}
          </button>
        </div>
      </header>

      <div className="adm-body">
        <nav className="adm-nav" aria-label="Sections">
          {SECTIONS.map((s) => (
            <button key={s.id} className={s.id === section ? "is-on" : ""} onClick={() => setSection(s.id)}>
              <b>{s.label}</b>
              <small>{s.hint}</small>
            </button>
          ))}
        </nav>

        <main className="adm-main">
          {/* ---------------- NOW ---------------- */}
          {section === "now" && (
            <section>
              <h2>Current positions</h2>
              <p className="adm-lead">Shown one by one in “What I’m doing right now”. Add, remove or reorder freely.</p>
              {c.nowRoles.map((r, i) => (
                <div className="adm-item" key={i}>
                  <RowTools
                    i={i}
                    n={c.nowRoles.length}
                    move={(d) => edit((x) => move(x.nowRoles, i, d))}
                    remove={() => edit((x) => void x.nowRoles.splice(i, 1))}
                  />
                  <div className="adm-grid">
                    <Field label="Organisation" value={r.org} onChange={(v) => edit((x) => void (x.nowRoles[i].org = v))} placeholder="ACM" />
                    <Field label="Role" value={r.role} onChange={(v) => edit((x) => void (x.nowRoles[i].role = v))} placeholder="Social Media Lead" />
                    <Colors value={r.grade} onChange={(v) => edit((x) => void (x.nowRoles[i].grade = v))} />
                  </div>
                </div>
              ))}
              {c.nowRoles.length <= 1 ? <p className="adm-note">At least one position is kept on the site.</p> : null}
              <button className="adm-btn is-add" onClick={() => edit((x) => void x.nowRoles.push(newRole()))}>
                + Add position
              </button>
            </section>
          )}

          {/* ---------------- EDITS ---------------- */}
          {section === "edits" && (
            <section>
              <h2>Edits / Work</h2>
              <p className="adm-lead">
                Order here = order on the site (numbers are automatic). “Video” plays as a muted loop preview, so use a direct .mp4/.webm
                link or upload one. “Watch Edit link” is where the button goes (e.g. the Instagram reel).
              </p>
              {c.edits.map((e, i) => (
                <div className="adm-item" key={e.slug}>
                  <RowTools
                    i={i}
                    n={c.edits.length}
                    move={(d) => edit((x) => move(x.edits, i, d))}
                    remove={() => edit((x) => void x.edits.splice(i, 1))}
                  />
                  <p className="adm-item-k">C{String(i + 1).padStart(2, "0")}</p>
                  <div className="adm-grid">
                    <Field label="Title" value={e.title} onChange={(v) => edit((x) => void (x.edits[i].title = v))} />
                    <Field label="Extra line (optional)" value={e.meta ?? ""} onChange={(v) => edit((x) => void (x.edits[i].meta = v))} placeholder="Motion Design · Color Grading" />
                    <div className="adm-span">
                      <Field label="Description" area value={e.description} onChange={(v) => edit((x) => void (x.edits[i].description = v))} />
                    </div>
                    <Tags label="Tools" value={e.tools} onChange={(v) => edit((x) => void (x.edits[i].tools = v))} />
                    <Field label="Watch Edit link" value={e.link} onChange={(v) => edit((x) => void (x.edits[i].link = v))} placeholder="https://www.instagram.com/reel/…" />
                    <div className="adm-span">
                      <MediaField
                        label="Video (preview loop)"
                        value={e.video ?? ""}
                        blob={blob}
                        accept="video/mp4,video/webm"
                        onChange={(v) => edit((x) => void (x.edits[i].video = v))}
                        hint="Short, muted loop works best: 6–12 s, 1280×720, under ~10 MB."
                      />
                      {e.video ? <video className="adm-preview" src={e.video} muted loop playsInline controls preload="metadata" /> : null}
                    </div>
                    <div className="adm-span">
                      <MediaField
                        label="Thumbnail / poster"
                        value={e.poster ?? ""}
                        blob={blob}
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={(v) => edit((x) => void (x.edits[i].poster = v))}
                        hint="Shown until the video loads. 1600×900 is ideal."
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary URL */}
                      {e.poster ? <img className="adm-preview" src={e.poster} alt="" /> : null}
                    </div>
                    <Colors value={e.grade} onChange={(v) => edit((x) => void (x.edits[i].grade = v))} />
                    <label className="adm-check">
                      <input type="checkbox" checked={!!e.featured} onChange={(ev) => edit((x) => void (x.edits[i].featured = ev.target.checked))} />
                      Show “Featured edit” badge
                    </label>
                  </div>
                </div>
              ))}
              {c.edits.length <= 1 ? <p className="adm-note">At least one edit is kept on the site.</p> : null}
              <button className="adm-btn is-add" onClick={() => edit((x) => void x.edits.push(newEdit()))}>
                + Add edit
              </button>
            </section>
          )}

          {/* ---------------- ABOUT ---------------- */}
          {section === "about" && (
            <section>
              <h2>Intro &amp; About</h2>
              <div className="adm-item">
                <div className="adm-grid">
                  <Field label="First name (big)" value={c.profile.first} onChange={(v) => edit((x) => void (x.profile.first = v))} />
                  <Field label="Last name (big)" value={c.profile.last} onChange={(v) => edit((x) => void (x.profile.last = v))} />
                  <Field label="Title under name" value={c.profile.role} onChange={(v) => edit((x) => void (x.profile.role = v))} />
                  <Field label="City" value={c.profile.location} onChange={(v) => edit((x) => void (x.profile.location = v))} />
                </div>
              </div>
              <div className="adm-item">
                <div className="adm-grid">
                  <Field label="Greeting" value={c.about.greeting} onChange={(v) => edit((x) => void (x.about.greeting = v))} />
                  <Field label="Role line" value={c.about.role} onChange={(v) => edit((x) => void (x.about.role = v))} />
                </div>
                {c.about.paragraphs.map((p, i) => (
                  <div className="adm-para" key={i}>
                    <Field label={`Paragraph ${i + 1}`} area value={p} onChange={(v) => edit((x) => void (x.about.paragraphs[i] = v))} />
                    <button className="adm-icon is-danger" onClick={() => edit((x) => void x.about.paragraphs.splice(i, 1))} aria-label="Remove paragraph">
                      ✕
                    </button>
                  </div>
                ))}
                <button className="adm-btn is-add" onClick={() => edit((x) => void x.about.paragraphs.push(""))}>
                  + Add paragraph
                </button>
                <Field label="Closing callout" value={c.about.callout} onChange={(v) => edit((x) => void (x.about.callout = v))} />
              </div>
            </section>
          )}

          {/* ---------------- EXPERIENCE ---------------- */}
          {section === "experience" && (
            <section>
              <h2>Experience</h2>
              <p className="adm-lead">The timeline has three clip slots, so you can edit these three but not add or remove.</p>
              {c.experience.map((e, i) => (
                <div className="adm-item" key={e.id}>
                  <p className="adm-item-k">
                    Clip {i + 1} · track {e.track}
                  </p>
                  <div className="adm-grid">
                    <Field label="Title" value={e.title} onChange={(v) => edit((x) => void (x.experience[i].title = v))} />
                    <Tags label="Tags" value={e.tags ?? []} onChange={(v) => edit((x) => void (x.experience[i].tags = v))} />
                    <div className="adm-span">
                      <Field label="Text" area value={e.body} onChange={(v) => edit((x) => void (x.experience[i].body = v))} />
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* ---------------- ORIGIN ---------------- */}
          {section === "origin" && (
            <section>
              <h2>The Origin</h2>
              <div className="adm-item">
                <div className="adm-grid">
                  <Field label="Heading" value={c.origin.title} onChange={(v) => edit((x) => void (x.origin.title = v))} />
                  <Field label="School" value={c.origin.school} onChange={(v) => edit((x) => void (x.origin.school = v))} />
                  <Field label="Years" value={c.origin.years} onChange={(v) => edit((x) => void (x.origin.years = v))} />
                  <div className="adm-span">
                    <Field label="Intro" area value={c.origin.intro} onChange={(v) => edit((x) => void (x.origin.intro = v))} />
                  </div>
                </div>
              </div>
              {c.origin.frames.map((f, i) => (
                <div className="adm-item" key={i}>
                  <p className="adm-item-k">Frame {i + 1}</p>
                  <div className="adm-grid">
                    <Field label="Label" value={f.label} onChange={(v) => edit((x) => void (x.origin.frames[i].label = v))} />
                    <Field label="Text" value={f.text} onChange={(v) => edit((x) => void (x.origin.frames[i].text = v))} />
                  </div>
                </div>
              ))}
              <div className="adm-item">
                <Field label="Mentor line" area value={c.origin.mentor} onChange={(v) => edit((x) => void (x.origin.mentor = v))} />
                <Field label="Closing line" value={c.origin.closing} onChange={(v) => edit((x) => void (x.origin.closing = v))} />
              </div>
            </section>
          )}

          {/* ---------------- CONTACT ---------------- */}
          {section === "contact" && (
            <section>
              <h2>Contact</h2>
              <div className="adm-item">
                <div className="adm-grid">
                  <Field label="Email" value={c.contact.email} onChange={(v) => edit((x) => void (x.contact.email = v))} />
                  <Field label="Phone" value={c.contact.phone} onChange={(v) => edit((x) => void (x.contact.phone = v))} />
                  <div className="adm-span">
                    <Field label="LinkedIn URL" value={c.contact.linkedin} onChange={(v) => edit((x) => void (x.contact.linkedin = v))} />
                  </div>
                </div>
              </div>
              <h3>Instagram accounts</h3>
              {c.contact.instagram.map((ig, i) => (
                <div className="adm-item" key={i}>
                  <RowTools
                    i={i}
                    n={c.contact.instagram.length}
                    move={(d) => edit((x) => move(x.contact.instagram, i, d))}
                    remove={() => edit((x) => void x.contact.instagram.splice(i, 1))}
                  />
                  <div className="adm-grid">
                    <Field label="Handle" value={ig.handle} onChange={(v) => edit((x) => void (x.contact.instagram[i].handle = v))} placeholder="@handle" />
                    <Field label="Link" value={ig.href} onChange={(v) => edit((x) => void (x.contact.instagram[i].href = v))} />
                  </div>
                </div>
              ))}
              <button className="adm-btn is-add" onClick={() => edit((x) => void x.contact.instagram.push({ handle: "", href: "" }))}>
                + Add Instagram
              </button>
            </section>
          )}

          {/* ---------------- EXTRAS ---------------- */}
          {section === "extras" && (
            <section>
              <h2>Work extras</h2>
              <div className="adm-item">
                <div className="adm-grid">
                  <Field label="Work tagline" value={c.work.tagline} onChange={(v) => edit((x) => void (x.work.tagline = v))} />
                  <Field label="“View all” link (Drive etc.)" value={c.work.viewAll} onChange={(v) => edit((x) => void (x.work.viewAll = v))} />
                </div>
              </div>
              <h3>Tools log (terminal easter egg)</h3>
              {c.renderLog.map((r, i) => (
                <div className="adm-item is-slim" key={i}>
                  <RowTools
                    i={i}
                    n={c.renderLog.length}
                    move={(d) => edit((x) => move(x.renderLog, i, d))}
                    remove={() => edit((x) => void x.renderLog.splice(i, 1))}
                  />
                  <div className="adm-grid">
                    <Field label="Tag" value={r.tag} onChange={(v) => edit((x) => void (x.renderLog[i].tag = v))} placeholder="TOOL" />
                    <Field label="Text" value={r.text} onChange={(v) => edit((x) => void (x.renderLog[i].text = v))} />
                  </div>
                </div>
              ))}
              <button className="adm-btn is-add" onClick={() => edit((x) => void x.renderLog.push({ tag: "TOOL", text: "" }))}>
                + Add line
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
