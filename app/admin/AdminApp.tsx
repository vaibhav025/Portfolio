"use client";

import { useEffect, useRef, useState } from "react";
import { driveEmbed, driveId, embedId } from "@/lib/drive";
import { SECTION_KEYS, sectionLabels, TRACKS, trackLabels, type Edit, type NowRole, type SiteContent, type SocialPage, type Voice } from "@/lib/content";
import type { ResumeEntry, ResumeGroup } from "@/lib/resume";

type Section = "showreel" | "breakdown" | "social" | "voices" | "now" | "edits" | "about" | "experience" | "origin" | "contact" | "extras" | "resume" | "settings";
const SECTIONS: { id: Section; label: string; hint: string }[] = [
  { id: "showreel", label: "Showreel", hint: "One big reel at the top" },
  { id: "breakdown", label: "How I made this", hint: "Raw vs final + steps" },
  { id: "social", label: "Social media work", hint: "Pages, roles, real numbers" },
  { id: "voices", label: "Kind words", hint: "Quotes from people" },
  { id: "now", label: "Current positions", hint: "Cards in “Now Playing”" },
  { id: "edits", label: "Edits / Work", hint: "Videos, links, thumbnails" },
  { id: "about", label: "Intro & About", hint: "Name, role, bio" },
  { id: "experience", label: "Experience", hint: "The 3 timeline clips" },
  { id: "origin", label: "The Origin", hint: "School story + 4 frames" },
  { id: "contact", label: "Contact", hint: "Email, phone, socials" },
  { id: "extras", label: "Work extras", hint: "Tagline, Drive link, tools log" },
  { id: "resume", label: "Résumé", hint: "Full resume + PDF" },
  { id: "settings", label: "Site settings", hint: "Preloader, show / hide sections" },
];

/** videos bigger than this are compressed in the browser before upload */
const COMPRESS_OVER = 100 * 1024 * 1024;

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

/** Upload one file: Vercel Blob in production, /public/uploads in local dev. Returns the public URL. */
async function uploadFile(f: File, blob: boolean, onProgress?: (pct: number) => void): Promise<string> {
  if (blob) {
    const { upload } = await import("@vercel/blob/client");
    const r = await upload(`uploads/${f.name}`, f, {
      access: "public",
      handleUploadUrl: "/api/admin/upload",
      multipart: f.size > 8 * 1024 * 1024,
      onUploadProgress: (p) => onProgress?.(Math.round(p.percentage)),
    });
    return r.url;
  }
  const fd = new FormData();
  fd.append("file", f);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const j = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !j.url) throw new Error(j.error ?? "Upload failed");
  return j.url;
}

/** URL box + upload button. Upload goes to Vercel Blob (prod) or /public/uploads (local dev). */
function MediaField({
  label,
  value,
  onChange,
  accept,
  blob,
  hint,
  drive = false,
}: {
  drive?: boolean;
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
  const [driveUrl, setDriveUrl] = useState("");
  const [driveBusy, setDriveBusy] = useState(false);

  async function importDrive() {
    setErr("");
    setDriveBusy(true);
    try {
      const res = await fetch("/api/admin/import-drive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: driveUrl }),
      });
      const j = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !j.url) throw new Error(j.error ?? `Import failed (${res.status}). The video may be too big for one go; use “Use Drive player”.`);
      onChange(j.url);
      setDriveUrl("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Import failed");
    }
    setDriveBusy(false);
  }

  const [stage, setStage] = useState("");

  async function pick(f0: File | undefined) {
    if (!f0) return;
    let f = f0;
    setErr("");
    setBusy(0);
    try {
      // big videos are shrunk in this browser first (no server / Vercel limit involved)
      if (f.type.startsWith("video/") && f.size > COMPRESS_OVER) {
        const { compressVideo } = await import("@/lib/compress");
        f = await compressVideo(f, (pct, s) => {
          setStage(s);
          setBusy(pct);
        });
        setStage("Uploading…");
        setBusy(0);
      }
      onChange(await uploadFile(f, blob, setBusy));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    }
    setBusy(null);
    setStage("");
    if (file.current) file.current.value = "";
  }

  return (
    <div className="adm-field">
      <span>{label}</span>
      <div className="adm-media">
        <input value={value} placeholder="Paste a direct link (https://…)" onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="adm-btn" disabled={busy !== null} onClick={() => file.current?.click()}>
          {busy !== null ? `${stage ? stage + " " : ""}${busy}%` : "Upload"}
        </button>
        {value ? (
          <button type="button" className="adm-btn" onClick={() => onChange("")}>
            Clear
          </button>
        ) : null}
        <input ref={file} type="file" accept={accept} hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {drive ? (
        <div className="adm-media">
          <input value={driveUrl} placeholder="…or paste a Google Drive link (shared as “Anyone with the link”)" onChange={(e) => setDriveUrl(e.target.value)} />
          <button type="button" className="adm-btn" disabled={driveBusy || !driveId(driveUrl)} onClick={importDrive}>
            {driveBusy ? "Fetching… (can take a minute)" : "Import from Drive"}
          </button>
          <button
            type="button"
            className="adm-btn"
            disabled={driveBusy || !driveId(driveUrl)}
            title="Plays Google's own player inside the site. Nothing is copied; no loop preview."
            onClick={() => {
              onChange(driveEmbed(driveId(driveUrl)!));
              setDriveUrl("");
            }}
          >
            Use Drive player
          </button>
        </div>
      ) : null}
      {err ? <small className="adm-err">{err}</small> : hint ? <small>{hint}</small> : null}
    </div>
  );
}

/** one bullet per line. Controlled (no local copy), so it stays right when rows move. */
function Lines({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <label className="adm-field">
      <span>{label}</span>
      <textarea rows={Math.max(2, value.length + 1)} value={value.join("\n")} placeholder="One per line" onChange={(e) => onChange(e.target.value.split("\n"))} />
    </label>
  );
}

/** Pick which part of the video previews on the site: scrub, then mark start / end. */
function ClipPicker({
  src,
  start,
  end,
  onChange,
  blob,
  onThumb,
}: {
  src: string;
  start?: number;
  end?: number;
  onChange: (start: number | undefined, end: number | undefined) => void;
  blob: boolean;
  onThumb: (url: string) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [thumbBusy, setThumbBusy] = useState(false);
  const [thumbErr, setThumbErr] = useState("");

  /** freeze the frame under the playhead and use it as the thumbnail */
  async function grabThumb() {
    const at = ref.current?.currentTime ?? 0;
    setThumbErr("");
    setThumbBusy(true);
    try {
      // a separate element with CORS on, so the preview player above is never affected
      const v = document.createElement("video");
      v.crossOrigin = "anonymous";
      v.muted = true;
      v.preload = "auto";
      v.src = src.split("#")[0];
      await new Promise<void>((ok, bad) => {
        v.onloadedmetadata = () => {
          v.onseeked = () => ok();
          v.currentTime = at;
        };
        v.onerror = () => bad(new Error("This video's host blocks frame capture. Upload a thumbnail image instead."));
      });
      const scale = Math.min(1, 1280 / v.videoWidth);
      const cv = document.createElement("canvas");
      cv.width = Math.round(v.videoWidth * scale);
      cv.height = Math.round(v.videoHeight * scale);
      cv.getContext("2d")!.drawImage(v, 0, 0, cv.width, cv.height);
      const b = await new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/jpeg", 0.85));
      if (!b) throw new Error("Could not read the frame.");
      onThumb(await uploadFile(new File([b], `thumb-${Date.now()}.jpg`, { type: "image/jpeg" }), blob));
    } catch (e) {
      setThumbErr(e instanceof Error ? e.message : "Could not make a thumbnail.");
    }
    setThumbBusy(false);
  }
  const t = () => Math.round((ref.current?.currentTime ?? 0) * 10) / 10;
  const num = (v: string) => (v.trim() === "" || isNaN(Number(v)) ? undefined : Math.max(0, Number(v)));
  const len = start !== undefined && end !== undefined ? end - start : undefined;

  function playClip() {
    const v = ref.current;
    if (!v) return;
    v.currentTime = start ?? 0;
    v.play().catch(() => {});
  }

  return (
    <div className="adm-field">
      <span>Preview clip: which part plays on the site</span>
      {thumbErr ? <small className="adm-err">{thumbErr}</small> : null}
      <video
        ref={ref}
        className="adm-preview"
        src={src}
        muted
        playsInline
        controls
        preload="metadata"
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (end !== undefined && !v.paused && v.currentTime >= end) v.currentTime = start ?? 0;
        }}
      />
      <div className="adm-media">
        <button type="button" className="adm-btn" onClick={() => onChange(t(), end !== undefined && end <= t() ? undefined : end)}>
          Set start here
        </button>
        <button type="button" className="adm-btn" onClick={() => onChange(start, t() > (start ?? 0) ? t() : undefined)}>
          Set end here
        </button>
        <button type="button" className="adm-btn" onClick={playClip}>
          ▶ Play clip
        </button>
        <button type="button" className="adm-btn" disabled={thumbBusy} onClick={grabThumb} title="Pause on the frame you like, then press this">
          {thumbBusy ? "Saving…" : "📷 Use this frame as thumbnail"}
        </button>
        {start !== undefined || end !== undefined ? (
          <button type="button" className="adm-btn" onClick={() => onChange(undefined, undefined)}>
            Reset
          </button>
        ) : null}
      </div>
      <div className="adm-media">
        <input type="number" min="0" step="0.1" placeholder="Start (s)" value={start ?? ""} onChange={(e) => onChange(num(e.target.value), end)} />
        <input type="number" min="0" step="0.1" placeholder="End (s)" value={end ?? ""} onChange={(e) => onChange(start, num(e.target.value))} />
      </div>
      <small>
        {len !== undefined ? `Plays ${len.toFixed(1)} s on a loop. ` : ""}
        Scrub the player, press “Set start here” then “Set end here”. Empty = whole video from the start.
      </small>
    </div>
  );
}

/* ---------- main ---------- */
export function AdminApp({ initial, blob }: { initial: SiteContent; blob: boolean }) {
  const [c, setC] = useState<SiteContent>(initial);
  const [section, setSection] = useState<Section>("showreel");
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
          <button className="adm-btn is-primary adm-save-top" onClick={save} disabled={saving || !dirty}>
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
          {/* ---------------- SHOWREEL ---------------- */}
          {section === "showreel" && (
            <section>
              <h2>Showreel</h2>
              <p className="adm-lead">
                One 30–60 second reel of your best work, shown big at the top of the Video &amp; Social view. It appears only once a video is added. Visitors press play, so it never slows the page.
              </p>
              <div className="adm-item">
                <div className="adm-grid">
                  <Field label="Title" value={c.showreel.title} onChange={(v) => edit((x) => void (x.showreel.title = v))} />
                  <Field label="One line under the video (optional)" value={c.showreel.caption} onChange={(v) => edit((x) => void (x.showreel.caption = v))} placeholder="2025 reel · event promos, UGC ads, short-form" />
                  <div className="adm-span">
                    <MediaField label="Reel video" value={c.showreel.video} blob={blob} drive accept="video/mp4,video/webm" onChange={(v) => edit((x) => void (x.showreel.video = v))} hint="1080p H.264 .mp4, 30–60 s." />
                  </div>
                  <div className="adm-span">
                    <MediaField label="Cover image (optional)" value={c.showreel.poster} blob={blob} accept="image/jpeg,image/png,image/webp,image/avif" onChange={(v) => edit((x) => void (x.showreel.poster = v))} hint="Empty = the video's first frame." />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ---------------- BREAKDOWN ---------------- */}
          {section === "breakdown" && (
            <section>
              <h2>How I made this</h2>
              <p className="adm-lead">
                Take one edit apart: the raw footage next to the final cut, and a few steps on what you changed and why. Shows how you work, not just the result. Appears once a video or a step is added.
              </p>
              <div className="adm-item">
                <div className="adm-grid">
                  <Field label="Section title" value={c.breakdown.title} onChange={(v) => edit((x) => void (x.breakdown.title = v))} />
                  <Field label="Which edit is this?" value={c.breakdown.edit} onChange={(v) => edit((x) => void (x.breakdown.edit = v))} placeholder="Fest Team Reveal" />
                  <div className="adm-span">
                    <Field label="Short intro (optional)" area value={c.breakdown.intro} onChange={(v) => edit((x) => void (x.breakdown.intro = v))} placeholder="The brief, the footage I was given, and the goal." />
                  </div>
                  <div className="adm-span">
                    <MediaField label="Raw footage (before)" value={c.breakdown.raw} blob={blob} drive accept="video/mp4,video/webm" onChange={(v) => edit((x) => void (x.breakdown.raw = v))} hint="A short raw clip, 10–20 s." />
                  </div>
                  <div className="adm-span">
                    <MediaField label="Final cut (after)" value={c.breakdown.final} blob={blob} drive accept="video/mp4,video/webm" onChange={(v) => edit((x) => void (x.breakdown.final = v))} hint="The same moment, finished." />
                  </div>
                  <div className="adm-span">
                    <MediaField label="Final cut cover (optional)" value={c.breakdown.poster} blob={blob} accept="image/jpeg,image/png,image/webp,image/avif" onChange={(v) => edit((x) => void (x.breakdown.poster = v))} />
                  </div>
                  <div className="adm-span">
                    <Lines label="What I changed, step by step (one per line)" value={c.breakdown.steps} onChange={(v) => edit((x) => void (x.breakdown.steps = v))} />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ---------------- SOCIAL ---------------- */}
          {section === "social" && (
            <section>
              <h2>Social media work</h2>
              <p className="adm-lead">
                The pages you run and what you do on each. Add real numbers under each one (followers gained, reach, posts per week, best post). Only add numbers that are true.
              </p>
              <div className="adm-item">
                <Field label="Intro line" value={c.social.intro} onChange={(v) => edit((x) => void (x.social.intro = v))} />
              </div>
              {c.social.pages.map((p, i) => (
                <div className="adm-item" key={i}>
                  <RowTools
                    i={i}
                    n={c.social.pages.length}
                    move={(d) => edit((x) => move(x.social.pages, i, d))}
                    remove={() => edit((x) => void x.social.pages.splice(i, 1))}
                  />
                  <div className="adm-grid">
                    <Field label="Page / organisation" value={p.name} onChange={(v) => edit((x) => void (x.social.pages[i].name = v))} placeholder="ACM" />
                    <Field label="My role" value={p.role} onChange={(v) => edit((x) => void (x.social.pages[i].role = v))} placeholder="Social Media Lead" />
                    <Field label="When" value={p.period} onChange={(v) => edit((x) => void (x.social.pages[i].period = v))} placeholder="2026 – Present" />
                    <Field label="Link to the page (optional)" value={p.link} onChange={(v) => edit((x) => void (x.social.pages[i].link = v))} placeholder="https://www.instagram.com/…" />
                    <div className="adm-span">
                      <Field label="What I do there" area value={p.note} onChange={(v) => edit((x) => void (x.social.pages[i].note = v))} />
                    </div>
                    <div className="adm-span">
                      <p className="adm-item-k">Numbers (optional)</p>
                      {p.stats.map((st, k) => (
                        <div className="adm-media" key={k}>
                          <input value={st.value} placeholder="6k" onChange={(ev) => edit((x) => void (x.social.pages[i].stats[k].value = ev.target.value))} />
                          <input value={st.label} placeholder="followers gained" onChange={(ev) => edit((x) => void (x.social.pages[i].stats[k].label = ev.target.value))} />
                          <button type="button" className="adm-btn" onClick={() => edit((x) => void x.social.pages[i].stats.splice(k, 1))}>
                            Remove
                          </button>
                        </div>
                      ))}
                      <button type="button" className="adm-btn is-add" onClick={() => edit((x) => void x.social.pages[i].stats.push({ value: "", label: "" }))}>
                        + Add a number
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <button
                className="adm-btn is-add"
                onClick={() => edit((x) => void x.social.pages.push({ name: "", role: "", period: "", note: "", link: "", stats: [] } satisfies SocialPage))}
              >
                + Add page
              </button>
            </section>
          )}

          {/* ---------------- VOICES ---------------- */}
          {section === "voices" && (
            <section>
              <h2>Kind words</h2>
              <p className="adm-lead">Short quotes from a club lead, faculty member or client. Ask permission first. The section appears once there is at least one.</p>
              {c.voices.map((v, i) => (
                <div className="adm-item" key={i}>
                  <RowTools
                    i={i}
                    n={c.voices.length}
                    move={(d) => edit((x) => move(x.voices, i, d))}
                    remove={() => edit((x) => void x.voices.splice(i, 1))}
                  />
                  <div className="adm-grid">
                    <div className="adm-span">
                      <Field label="Quote" area value={v.quote} onChange={(val) => edit((x) => void (x.voices[i].quote = val))} />
                    </div>
                    <Field label="Name" value={v.name} onChange={(val) => edit((x) => void (x.voices[i].name = val))} />
                    <Field label="Role / organisation" value={v.role} onChange={(val) => edit((x) => void (x.voices[i].role = val))} placeholder="Faculty coordinator, ACM" />
                  </div>
                </div>
              ))}
              <button className="adm-btn is-add" onClick={() => edit((x) => void x.voices.push({ quote: "", name: "", role: "" } satisfies Voice))}>
                + Add quote
              </button>
            </section>
          )}

          {/* ---------------- NOW ---------------- */}
          {section === "now" && (
            <section>
              <h2>Current positions</h2>
              <p className="adm-lead">Shown one by one in “What I’m doing right now”. Add one measurable “Result” per role (followers, reach, posts per week), only numbers that are true.</p>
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
                    <div className="adm-span">
                      <Field label="Result (optional)" value={r.result ?? ""} onChange={(v) => edit((x) => void (x.nowRoles[i].result = v))} placeholder="Grew the page from 2k to 6k followers in 3 months" />
                    </div>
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
                Order here = order on the site (numbers are automatic). “Video” is the full edit: a short part of it loops as the preview, and visitors can press “Watch Edit” to play the whole thing on the site (use a direct .mp4/.webm link or upload one). “Watch Edit link” is where the button goes (e.g. the Instagram reel).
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
                    <Field label="My role (optional)" value={e.role ?? ""} onChange={(v) => edit((x) => void (x.edits[i].role = v))} placeholder="Edited, colour graded, sound design" />
                    <Field label="Result (optional)" value={e.result ?? ""} onChange={(v) => edit((x) => void (x.edits[i].result = v))} placeholder="12k views · posted within 48 h of the shoot" />
                    <Tags label="Tools" value={e.tools} onChange={(v) => edit((x) => void (x.edits[i].tools = v))} />
                    <Field label="Watch Edit link" value={e.link} onChange={(v) => edit((x) => void (x.edits[i].link = v))} placeholder="https://www.instagram.com/reel/…" />
                    <div className="adm-span">
                      <MediaField
                        label="Video (full edit)"
                        drive
                        value={e.video ?? ""}
                        blob={blob}
                        accept="video/mp4,video/webm"
                        onChange={(v) => edit((x) => void (x.edits[i].video = v))}
                        hint="Export 1080p or 720p H.264 .mp4 (≈ 4–8 Mbps, “fast start”). Only loaded when a visitor presses play, so the site stays fast. Videos over 100 MB are compressed automatically in your browser before upload (can take several minutes). Max 200 MB after that."
                      />
                      {e.video && !embedId(e.video) ? (
                        <ClipPicker
                          src={e.video}
                          start={e.clipStart}
                          end={e.clipEnd}
                          blob={blob}
                          onThumb={(url) => edit((x) => void (x.edits[i].poster = url))}
                          onChange={(s, en) =>
                            edit((x) => {
                              x.edits[i].clipStart = s;
                              x.edits[i].clipEnd = en;
                            })
                          }
                        />
                      ) : null}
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

          {/* ---------------- RESUME ---------------- */}
          {section === "resume" && (
            <section>
              <h2>Résumé</h2>
              <p className="adm-lead">Shown at the end of the site and on /resume. Press Save to publish.</p>

              <div className="adm-item">
                <div className="adm-grid">
                  <Field label="Name" value={c.resume.name} onChange={(v) => edit((x) => void (x.resume.name = v))} />
                  <Field label="Location" value={c.resume.location} onChange={(v) => edit((x) => void (x.resume.location = v))} />
                  <div className="adm-span">
                    <Field label="Summary" area value={c.resume.summary} onChange={(v) => edit((x) => void (x.resume.summary = v))} />
                  </div>
                  <div className="adm-span">
                    <MediaField
                      label="PDF for the Download button"
                      value={c.resume.pdf}
                      blob={blob}
                      accept="application/pdf"
                      onChange={(v) => edit((x) => void (x.resume.pdf = v))}
                      hint="Upload your resume PDF or paste a link. Empty hides the Download button."
                    />
                  </div>
                  <div className="adm-span">
                    <Tags label="Core competencies" value={c.resume.competencies} onChange={(v) => edit((x) => void (x.resume.competencies = v))} />
                  </div>
                </div>
              </div>

              <h3>Contact links</h3>
              {c.resume.links.map((l, i) => (
                <div className="adm-item is-slim" key={i}>
                  <RowTools
                    i={i}
                    n={c.resume.links.length}
                    move={(d) => edit((x) => move(x.resume.links, i, d))}
                    remove={() => edit((x) => void x.resume.links.splice(i, 1))}
                  />
                  <div className="adm-grid">
                    <Field label="Label" value={l.label} onChange={(v) => edit((x) => void (x.resume.links[i].label = v))} placeholder="LinkedIn" />
                    <Field label="Link" value={l.href} onChange={(v) => edit((x) => void (x.resume.links[i].href = v))} placeholder="https://…  mailto:…  tel:…" />
                  </div>
                </div>
              ))}
              <button className="adm-btn is-add" onClick={() => edit((x) => void x.resume.links.push({ label: "", href: "" }))}>
                + Add link
              </button>

              <h3>Experience sections</h3>
              {c.resume.groups.map((g: ResumeGroup, gi) => (
                <div className="adm-item" key={gi}>
                  <RowTools
                    i={gi}
                    n={c.resume.groups.length}
                    move={(d) => edit((x) => move(x.resume.groups, gi, d))}
                    remove={() => edit((x) => void x.resume.groups.splice(gi, 1))}
                  />
                  <Field label="Section title" value={g.title} onChange={(v) => edit((x) => void (x.resume.groups[gi].title = v))} placeholder="Media & video production" />
                  {g.entries.map((e: ResumeEntry, ei) => (
                    <div className="adm-item is-slim" key={ei}>
                      <RowTools
                        i={ei}
                        n={g.entries.length}
                        move={(d) => edit((x) => move(x.resume.groups[gi].entries, ei, d))}
                        remove={() => edit((x) => void x.resume.groups[gi].entries.splice(ei, 1))}
                      />
                      <div className="adm-grid">
                        <Field label="Role" value={e.role} onChange={(v) => edit((x) => void (x.resume.groups[gi].entries[ei].role = v))} />
                        <Field label="Organisation" value={e.org} onChange={(v) => edit((x) => void (x.resume.groups[gi].entries[ei].org = v))} />
                        <Field label="Dates (optional)" value={e.date ?? ""} onChange={(v) => edit((x) => void (x.resume.groups[gi].entries[ei].date = v))} placeholder="2026 – Present" />
                        <div className="adm-span">
                          <Lines label="Bullets" value={e.bullets ?? []} onChange={(v) => edit((x) => void (x.resume.groups[gi].entries[ei].bullets = v))} />
                        </div>
                      </div>
                    </div>
                  ))}
                  <button
                    className="adm-btn is-add"
                    onClick={() => edit((x) => void x.resume.groups[gi].entries.push({ role: "", org: "", date: "", bullets: [] }))}
                  >
                    + Add entry
                  </button>
                </div>
              ))}
              <button className="adm-btn is-add" onClick={() => edit((x) => void x.resume.groups.push({ title: "New section", entries: [{ role: "", org: "", date: "", bullets: [] }] }))}>
                + Add section
              </button>

              <h3>Education</h3>
              <div className="adm-item">
                <div className="adm-grid">
                  <Field label="Degree" value={c.resume.education.degree} onChange={(v) => edit((x) => void (x.resume.education.degree = v))} />
                  <Field label="School" value={c.resume.education.school} onChange={(v) => edit((x) => void (x.resume.education.school = v))} />
                  <Field label="Dates" value={c.resume.education.date} onChange={(v) => edit((x) => void (x.resume.education.date = v))} />
                  <Field label="Note (CGPA etc.)" value={c.resume.education.note} onChange={(v) => edit((x) => void (x.resume.education.note = v))} />
                </div>
              </div>

              <h3>Achievements</h3>
              {c.resume.achievements.map((a, i) => (
                <div className="adm-para" key={i}>
                  <Field label={`Achievement ${i + 1}`} area value={a} onChange={(v) => edit((x) => void (x.resume.achievements[i] = v))} />
                  <button className="adm-icon is-danger" onClick={() => edit((x) => void x.resume.achievements.splice(i, 1))} aria-label="Remove achievement">
                    ✕
                  </button>
                </div>
              ))}
              <button className="adm-btn is-add" onClick={() => edit((x) => void x.resume.achievements.push(""))}>
                + Add achievement
              </button>

              <h3>Projects</h3>
              {c.resume.projects.map((p, i) => (
                <div className="adm-item" key={i}>
                  <RowTools
                    i={i}
                    n={c.resume.projects.length}
                    move={(d) => edit((x) => move(x.resume.projects, i, d))}
                    remove={() => edit((x) => void x.resume.projects.splice(i, 1))}
                  />
                  <div className="adm-grid">
                    <Field label="Name" value={p.name} onChange={(v) => edit((x) => void (x.resume.projects[i].name = v))} />
                    <Field label="Tagline" value={p.tag} onChange={(v) => edit((x) => void (x.resume.projects[i].tag = v))} />
                    <div className="adm-span">
                      <Field label="Description" area value={p.text} onChange={(v) => edit((x) => void (x.resume.projects[i].text = v))} />
                    </div>
                  </div>
                </div>
              ))}
              <button className="adm-btn is-add" onClick={() => edit((x) => void x.resume.projects.push({ name: "", tag: "", text: "" }))}>
                + Add project
              </button>

              <h3>Skills</h3>
              <div className="adm-item">
                <Tags label="Skills" value={c.resume.skills} onChange={(v) => edit((x) => void (x.resume.skills = v))} />
              </div>
            </section>
          )}

          {/* ---------------- SETTINGS ---------------- */}
          {section === "settings" && (
            <section>
              <h2>Site settings</h2>
              <div className="adm-item">
                <label className="adm-check">
                  <input type="checkbox" checked={c.settings.preloader} onChange={(ev) => edit((x) => void (x.settings.preloader = ev.target.checked))} />
                  Show the loading animation when the site opens
                </label>
                <p className="adm-note">
                  On: film-leader countdown, edit suite, then the site flies in. Off: the site appears straight away. Press Save to apply.
                </p>
              </div>
              <h3>Which view opens first</h3>
              <div className="adm-item">
                <label className="adm-field">
                  <span>Default view (when the link has no ?for=…)</span>
                  <select value={c.settings.defaultTrack} onChange={(ev) => edit((x) => void (x.settings.defaultTrack = ev.target.value as "video" | "overall"))}>
                    {TRACKS.map((t) => (
                      <option key={t} value={t}>
                        {trackLabels[t].label}
                      </option>
                    ))}
                  </select>
                  <small>
                    Share <code>yoursite.com/?for=video</code> with video / social media hirers and <code>yoursite.com/?for=overall</code> with everyone else.
                  </small>
                </label>
              </div>
              <h3>Show / hide sections, for each view</h3>
              <p className="adm-lead">
                Tick where each section appears. Sections that need content (showreel, how I made this, kind words) stay hidden until you add some. Press Save to apply.
              </p>
              <div className="adm-item adm-matrix">
                <div className="adm-matrix-head">
                  <span />
                  {TRACKS.map((t) => (
                    <b key={t}>{trackLabels[t].label}</b>
                  ))}
                </div>
                {SECTION_KEYS.map((k) => (
                  <div className="adm-matrix-row" key={k}>
                    <span>
                      {sectionLabels[k].label} <small className="adm-note">{sectionLabels[k].hint}</small>
                    </span>
                    {TRACKS.map((t) => (
                      <label key={t} className="adm-matrix-cell">
                        <input
                          type="checkbox"
                          checked={c.settings.sections[t][k]}
                          aria-label={`${sectionLabels[k].label} in ${trackLabels[t].label}`}
                          onChange={(ev) => edit((x) => void (x.settings.sections[t][k] = ev.target.checked))}
                        />
                      </label>
                    ))}
                  </div>
                ))}
              </div>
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
                  <Field label="Title under name (Overall view)" value={c.profile.role} onChange={(v) => edit((x) => void (x.profile.role = v))} />
                  <Field label="City" value={c.profile.location} onChange={(v) => edit((x) => void (x.profile.location = v))} />
                  <Field label="Title: Video & Social view" value={c.profile.roleVideo} onChange={(v) => edit((x) => void (x.profile.roleVideo = v))} placeholder="Short-form video editor · Social media for student orgs" />
                  <Field label="Availability: Video & Social view" value={c.profile.availabilityVideo} onChange={(v) => edit((x) => void (x.profile.availabilityVideo = v))} placeholder="Open to video editing & social media internships" />
                  <div className="adm-span">
                    <Field
                      label="Availability line, Overall view (empty hides it)"
                      value={c.profile.availability}
                      onChange={(v) => edit((x) => void (x.profile.availability = v))}
                      placeholder="Open to video editing & social media internships · available from June"
                    />
                  </div>
                  <div className="adm-span">
                    <MediaField
                      label="Your photo (About section)"
                      value={c.profile.portrait}
                      blob={blob}
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(v) => edit((x) => void (x.profile.portrait = v))}
                      hint="A clear face shot, square-ish. Empty = initials “VS”."
                    />
                  </div>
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
                  <Field label="“View all” link (YouTube playlist, Drive…). Empty hides the card." value={c.work.viewAll} onChange={(v) => edit((x) => void (x.work.viewAll = v))} />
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
      {/* phones: its own bar at the bottom, outside the header, so nothing can pin it on top of other buttons */}
      <div className="adm-savebar">
        <button className="adm-btn is-primary" onClick={save} disabled={saving || !dirty}>
          {saving ? "Saving…" : dirty ? "Save & publish" : "All changes saved"}
        </button>
      </div>
    </div>
  );
}
