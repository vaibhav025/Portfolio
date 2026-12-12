import "server-only";
import { cache } from "react";
import fs from "node:fs/promises";
import path from "node:path";
import { list, put } from "@vercel/blob";
import { defaultContent, isTrack, SECTION_KEYS, sectionPreset, TRACKS, type SectionKey, type SiteContent, type Track } from "./content";

/**
 * Where the admin-edited content lives.
 *  - BLOB_READ_WRITE_TOKEN set (Vercel Blob store connected): one JSON blob "site/content.json"
 *  - otherwise: ./.data/content.json on disk (local dev only)
 * No stored copy yet -> the defaults in lib/content.ts.
 */
const BLOB_KEY = "site/content.json";
const LOCAL_FILE = path.join(process.cwd(), ".data", "content.json");

/** classic token, or a newer store that authenticates by BLOB_STORE_ID + Vercel OIDC */
export const usingBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN || (!!process.env.BLOB_STORE_ID && !!process.env.VERCEL);

const pad = (n: number) => String(n).padStart(2, "0");
const str = (v: unknown, fb = "") => (typeof v === "string" ? v : fb);
const strs = (v: unknown, fb: string[] = []) => (Array.isArray(v) ? v.map((x) => str(x)).filter((x) => x.trim()) : fb);
const sec = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : undefined);
const grade = (v: unknown, fb: [string, string]): [string, string] =>
  Array.isArray(v) && typeof v[0] === "string" && typeof v[1] === "string" ? [v[0], v[1]] : fb;
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "edit";

/** an end before the start (or equal) is meaningless: keep only the start */
function clipRange(start?: number, end?: number) {
  if (start !== undefined && end !== undefined && end <= start) return { clipStart: start };
  return { clipStart: start, clipEnd: end };
}

type Rec = Record<string, unknown>;

/** Résumé: any list the admin sends is kept as sent (even empty); missing fields fall back to the defaults. */
function sanitizeResume(r: Rec): SiteContent["resume"] {
  const d = defaultContent.resume;
  const list = (v: unknown) => (Array.isArray(v) ? (v as Rec[]).filter((x) => x && typeof x === "object") : null);
  const trimmed = (v: unknown) => (Array.isArray(v) ? v.map((x) => str(x).trim()).filter(Boolean) : null);
  const ed = (r.education && typeof r.education === "object" ? r.education : {}) as Rec;
  const groups = list(r.groups);
  return {
    name: str(r.name, d.name),
    location: str(r.location, d.location),
    pdf: str(r.pdf, d.pdf).trim(),
    summary: str(r.summary, d.summary),
    links: (list(r.links) ?? d.links).map((l) => ({ label: str(l.label).trim(), href: str(l.href).trim() })).filter((l) => l.label && l.href),
    competencies: trimmed(r.competencies) ?? d.competencies,
    groups: groups
      ? groups.map((g) => ({
          title: str(g.title, "Section").trim() || "Section",
          entries: (list(g.entries) ?? [])
            .map((e) => ({ role: str(e.role).trim(), org: str(e.org).trim(), date: str(e.date).trim(), bullets: trimmed(e.bullets) ?? [] }))
            .filter((e) => e.role || e.org),
        }))
      : d.groups,
    education: {
      degree: str(ed.degree, d.education.degree),
      school: str(ed.school, d.education.school),
      date: str(ed.date, d.education.date),
      note: str(ed.note, d.education.note),
    },
    achievements: trimmed(r.achievements) ?? d.achievements,
    projects: (list(r.projects) ?? d.projects).map((p) => ({ name: str(p.name).trim(), tag: str(p.tag).trim(), text: str(p.text).trim() })).filter((p) => p.name),
    skills: trimmed(r.skills) ?? d.skills,
  };
}

/**
 * Per-view section switches. Older saves had one flat list for the whole site:
 * anything hidden there stays hidden in both views; everything else follows the view presets.
 */
function sanitizeSections(input: unknown): Record<Track, Record<SectionKey, boolean>> {
  const raw = (input && typeof input === "object" ? input : {}) as Rec;
  const out = {} as Record<Track, Record<SectionKey, boolean>>;
  for (const t of TRACKS) {
    const per = (raw[t] && typeof raw[t] === "object" ? raw[t] : null) as Rec | null;
    out[t] = Object.fromEntries(
      SECTION_KEYS.map((k) => {
        const own = per?.[k];
        const legacy = raw[k];
        // an old "hidden" stays hidden; an old "shown" just means "not hidden", so the view's preset decides
        return [k, typeof own === "boolean" ? own : legacy === false ? false : sectionPreset[t][k]];
      }),
    ) as Record<SectionKey, boolean>;
  }
  return out;
}

/** Make any stored/submitted JSON safe for the site: right shape, fixed-size lists padded. */
export function sanitize(input: unknown): SiteContent {
  const d = defaultContent;
  const raw = (input && typeof input === "object" ? input : {}) as Rec;
  const obj = (k: string) => (raw[k] && typeof raw[k] === "object" ? (raw[k] as Rec) : {});
  const arr = (k: string) => (Array.isArray(raw[k]) ? (raw[k] as Rec[]) : null);

  const p = obj("profile");
  const a = obj("about");
  const o = obj("origin");
  const w = obj("work");
  const c = obj("contact");
  const sr = obj("showreel");
  const bd = obj("breakdown");
  const so = obj("social");

  const experience = d.experience.map((def, i) => {
    const e = arr("experience")?.[i] ?? {};
    return { id: def.id, track: def.track, title: str(e.title, def.title), body: str(e.body, def.body), tags: strs(e.tags, def.tags) };
  });

  const frames = d.origin.frames.map((def, i) => {
    const f = (Array.isArray(o.frames) ? (o.frames[i] as Rec) : null) ?? {};
    return { label: str(f.label, def.label), text: str(f.text, def.text) };
  });

  const seen = new Set<string>();
  const rawEdits = arr("edits");
  const edits = (rawEdits && rawEdits.length ? rawEdits : (d.edits as unknown as Rec[])).map((e, i) => {
    let slug = slugify(str(e.slug) || str(e.title));
    while (seen.has(slug)) slug += "-2";
    seen.add(slug);
    return {
      slug,
      num: pad(i + 1),
      title: str(e.title, "Untitled edit"),
      description: str(e.description),
      tools: strs(e.tools),
      meta: str(e.meta) || undefined,
      link: str(e.link),
      featured: e.featured === true,
      role: str(e.role).trim() || undefined,
      result: str(e.result).trim() || undefined,
      grade: grade(e.grade, ["#3fb6c9", "#08161a"]),
      video: str(e.video).trim() || undefined,
      poster: str(e.poster).trim() || undefined,
      ...clipRange(sec(e.clipStart), sec(e.clipEnd)),
    };
  });

  const rawRoles = arr("nowRoles");
  const nowRoles = (rawRoles && rawRoles.length ? rawRoles : (d.nowRoles as unknown as Rec[])).map((r) => ({
    org: str(r.org, "Organisation"),
    role: str(r.role, "Role"),
    result: str(r.result).trim() || undefined,
    grade: grade(r.grade, ["#ff4d1f", "#2a0d06"]),
  }));

  const rawLog = arr("renderLog");
  const renderLog = (rawLog ?? d.renderLog).map((r) => ({ tag: str(r.tag).toUpperCase(), text: str(r.text) })).filter((r) => r.text);

  const rawIg = Array.isArray(c.instagram) ? (c.instagram as Rec[]) : d.contact.instagram;
  const phone = str(c.phone, d.contact.phone);

  return {
    profile: {
      name: str(p.name, d.profile.name),
      first: str(p.first, d.profile.first),
      last: str(p.last, d.profile.last),
      role: str(p.role, d.profile.role),
      location: str(p.location, d.profile.location),
      availability: str(p.availability, d.profile.availability).trim(),
      roleVideo: str(p.roleVideo, d.profile.roleVideo),
      availabilityVideo: str(p.availabilityVideo, d.profile.availabilityVideo).trim(),
      // the old default photo path is ignored: a photo shows only when one is uploaded in /admin
      portrait: str(p.portrait, d.profile.portrait).trim() === "/images/vaibhav-portrait.webp" ? "" : str(p.portrait, d.profile.portrait).trim(),
    },
    about: {
      greeting: str(a.greeting, d.about.greeting),
      role: str(a.role, d.about.role),
      paragraphs: Array.isArray(a.paragraphs) ? strs(a.paragraphs) : d.about.paragraphs,
      callout: str(a.callout, d.about.callout),
    },
    experience,
    origin: {
      title: str(o.title, d.origin.title),
      school: str(o.school, d.origin.school),
      years: str(o.years, d.origin.years),
      intro: str(o.intro, d.origin.intro),
      frames,
      mentor: str(o.mentor, d.origin.mentor),
      closing: str(o.closing, d.origin.closing),
    },
    edits,
    work: { tagline: str(w.tagline, d.work.tagline), viewAll: str(w.viewAll, d.work.viewAll) },
    renderLog,
    contact: {
      email: str(c.email, d.contact.email),
      phone,
      phoneHref: "tel:" + phone.replace(/[^\d+]/g, ""),
      linkedin: str(c.linkedin, d.contact.linkedin),
      instagram: rawIg.map((ig) => ({ handle: str((ig as Rec).handle), href: str((ig as Rec).href) })).filter((ig) => ig.handle),
    },
    nowRoles,
    // on unless explicitly switched off
    settings: {
      preloader: obj("settings").preloader !== false,
      defaultTrack: isTrack(obj("settings").defaultTrack) ? (obj("settings").defaultTrack as Track) : d.settings.defaultTrack,
      sections: sanitizeSections(obj("settings").sections),
    },
    showreel: {
      title: str(sr.title, d.showreel.title),
      caption: str(sr.caption, d.showreel.caption),
      video: str(sr.video).trim(),
      poster: str(sr.poster).trim(),
    },
    breakdown: {
      title: str(bd.title, d.breakdown.title),
      edit: str(bd.edit),
      intro: str(bd.intro),
      raw: str(bd.raw).trim(),
      final: str(bd.final).trim(),
      poster: str(bd.poster).trim(),
      steps: strs(bd.steps),
    },
    social: {
      intro: str(so.intro, d.social.intro),
      pages: (Array.isArray(so.pages) ? (so.pages as Rec[]) : (d.social.pages as unknown as Rec[]))
        .map((pg) => ({
          name: str(pg.name).trim(),
          role: str(pg.role).trim(),
          period: str(pg.period).trim(),
          note: str(pg.note).trim(),
          link: str(pg.link).trim(),
          stats: (Array.isArray(pg.stats) ? (pg.stats as Rec[]) : [])
            .map((t) => ({ value: str(t.value).trim(), label: str(t.label).trim() }))
            .filter((t) => t.value && t.label),
        }))
        .filter((pg) => pg.name),
    },
    voices: (Array.isArray(raw.voices) ? (raw.voices as Rec[]) : [])
      .map((v) => ({ quote: str(v.quote).trim(), name: str(v.name).trim(), role: str(v.role).trim() }))
      .filter((v) => v.quote),
    resume: sanitizeResume(obj("resume")),
  };
}

/** cached per request: the layout and the page both read it */
export const getContent = cache(async function getContent(): Promise<SiteContent> {
  try {
    if (usingBlob()) {
      const { blobs } = await list({ prefix: BLOB_KEY, limit: 1 });
      if (!blobs[0]) return defaultContent;
      const res = await fetch(`${blobs[0].url}?t=${Date.now()}`, { cache: "no-store" });
      return res.ok ? sanitize(await res.json()) : defaultContent;
    }
    return sanitize(JSON.parse(await fs.readFile(LOCAL_FILE, "utf8")));
  } catch {
    return defaultContent;
  }
});

export async function saveContent(input: unknown): Promise<SiteContent> {
  const content = sanitize(input);
  const json = JSON.stringify(content, null, 2);
  if (usingBlob()) {
    await put(BLOB_KEY, json, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 0,
    });
  } else {
    await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    await fs.writeFile(LOCAL_FILE, json, "utf8");
  }
  return content;
}
