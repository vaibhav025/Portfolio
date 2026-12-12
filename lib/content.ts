import { resume as defaultResume, type ResumeData } from "./resume";

/**
 * All real portfolio content lives here. Edit text and links in this file only;
 * every scene and window reads from it.
 */

export const profile = {
  name: "Vaibhav Singla",
  first: "VAIBHAV",
  last: "SINGLA",
  role: "Video Editor & Technologist",
  /** the same line for the Video & Social view */
  roleVideo: "Short-form video editor · Social media for student orgs",
  location: "Delhi",
  /** one line under the role in the hero; empty hides it */
  availability: "Open to internships · tech, design & video",
  /** availability line for the Video & Social view */
  availabilityVideo: "Open to video editing & social media internships",
  /** photo for About (upload in /admin); empty = initials monogram */
  portrait: "",
};

export const about = {
  greeting: "Hi, I'm Vaibhav.",
  role: "Video Editor & Technologist",
  paragraphs: [
    "I am a B.Tech IT undergraduate at USICT, GGSIPU, and a passionate video editor committed to the craft of visual storytelling.",
    "I love the challenge of turning scattered ideas into polished, professional videos that capture attention. Blending technical expertise with creative intuition, I ensure that every project I touch is not only visually stunning but also technically flawless.",
  ],
  callout: "Let's turn your vision into reality.",
};

export type Clip = {
  id: string;
  track: "V1" | "V2" | "A1";
  title: string;
  body: string;
  tags?: string[];
};

export const experience: Clip[] = [
  {
    id: "lead-editor",
    track: "V1",
    title: "Lead Video Editor",
    body: "Started as a video editor in school, then served as the Lead Video Editor in my first year for ACM, IEEE, IETE and TechSpace.",
    tags: ["1st year", "ACM", "IEEE", "IETE", "TechSpace"],
  },
  {
    id: "team-lead",
    track: "V2",
    title: "Team Lead / Mentor",
    body: "Former Deputy Head Boy with extensive experience leading student cohorts and managing large-scale events. Continues to serve as an active alumni mentor, guiding juniors in leadership and extracurricular development.",
    tags: ["Leadership", "Events", "Mentoring"],
  },
  {
    id: "skills",
    track: "A1",
    title: "Personal Skills",
    body: "What I bring to the edit bay, and off it.",
    tags: ["Video Editing", "Basketball", "Bharatnatyam", "Rubik's Cube"],
  },
];

export const origin = {
  title: "The Origin",
  school: "BBPS, Pitampura",
  years: "2011–25",
  intro: "From the basketball court to the center stage, my decade at Bal Bharati was defined by high-impact versatility.",
  frames: [
    { label: "Leadership", text: "Deputy Head Boy leading 500+ peers" },
    { label: "Sports", text: "Earned title of 'Best Basketball Player'" },
    { label: "Arts", text: "Top honors in Bharatnatyam dance" },
    { label: "Creative", text: "The school's ace video editor" },
  ],
  mentor: "Today, that trust remains unbroken; I return as a mentor to guide juniors in everything from sports and dance to managing flagship events.",
  closing: "I don't just play the game; I create the highlight reel.",
};

export type Edit = {
  slug: string;
  num: string;
  title: string;
  description: string;
  tools: string[];
  meta?: string;
  link: string;
  featured?: boolean;
  /** "what I did" and "what it achieved": both optional, shown under the description */
  role?: string;
  result?: string;
  /** two-stop "grade" used by the animated placeholder until a video/poster is dropped in */
  grade: [string, string];
  /** direct video / poster URL (set from /admin); falls back to files in /public */
  video?: string;
  poster?: string;
  /** which part of the video previews on the site, in seconds (set from /admin) */
  clipStart?: number;
  clipEnd?: number;
};

/**
 * Drop files into /public/videos/<slug>.mp4 and /public/posters/<slug>.jpg
 * and they are picked up automatically (see README).
 */
export const edits: Edit[] = [
  {
    slug: "fest-team-reveal",
    num: "03",
    title: "Fest Team Reveal",
    description: "Dramatic team announcement with masked transitions and high-energy cuts.",
    meta: "Motion Design · Color Grading · Velocity Edit",
    tools: ["CapCut Pro PC", "VFX", "Typography"],
    link: "https://www.instagram.com/reel/DUS--v_j3gt/",
    featured: true,
    grade: ["#ff4d1f", "#2a0d06"],
  },
  {
    slug: "dsa-bootcamp",
    num: "01",
    title: "DSA Bootcamp",
    description: "Energetic event highlights reel with dynamic motion graphics and kinetic typography.",
    tools: ["CapCut Pro PC"],
    link: "https://www.instagram.com/ggsipuacm/reel/DQgpKrmD1pK/",
    grade: ["#3fb6c9", "#08161a"],
  },
  {
    slug: "galactica-teaser",
    num: "02",
    title: "Galactica Teaser",
    description: "Cinematic teaser with color grading, velocity edits, and epic sound design.",
    tools: ["CapCut Pro PC", "Masking", "Gaming"],
    link: "https://www.instagram.com/reel/DUx85gJD0Xt/",
    grade: ["#7a6cff", "#0b0920"],
  },
  {
    slug: "agaaz-5",
    num: "04",
    title: "Agaaz 5.0",
    description: "Festival promo with bold typography, rhythmic cuts, and vibrant color story.",
    tools: ["CapCut Pro PC"],
    link: "https://www.instagram.com/_being_vaibhav/reel/DPGgqY4k6MC/",
    grade: ["#ffb020", "#1f1204"],
  },
  {
    slug: "tech-week-teaser",
    num: "05",
    title: "Tech Week Teaser",
    description: "Sleek tech event promo with glitch transitions and futuristic aesthetics.",
    tools: ["CapCut Pro PC", "Cinematic"],
    link: "https://www.instagram.com/reel/DXGsp7fkwHG/",
    grade: ["#4dffb0", "#04140d"],
  },
];

export const work = {
  tagline: "Every frame tells a story.",
  viewAll: "https://drive.google.com/drive/folders/1qqXdHhLMPiL5gxFGJn-bHug9TgNJIUR_?usp=sharing",
};

/** Technologist easter egg: printed as a render log */
export const renderLog = [
  { tag: "TOOL", text: "CapCut Pro PC" },
  { tag: "FX", text: "VFX" },
  { tag: "TYPE", text: "Typography" },
  { tag: "MASK", text: "Masking" },
  { tag: "GRADE", text: "Color grading" },
  { tag: "SPEED", text: "Velocity edits" },
  { tag: "AUDIO", text: "Sound design" },
  { tag: "MOTION", text: "Motion design · kinetic typography" },
];

export const contact = {
  email: "singlavaibhav98@gmail.com",
  phone: "+91 9289401514",
  phoneHref: "tel:+919289401514",
  linkedin: "https://www.linkedin.com/in/vaibhav-singla-b96030358/",
  instagram: [
    { handle: "@vaibhav.cinematics", href: "https://www.instagram.com/vaibhav.cinematics/" },
    { handle: "@kyayaar.vaibhav", href: "https://www.instagram.com/kyayaar.vaibhav/" },
  ],
};

/** current positions, shown one by one in the "Now Playing" section */
export type NowRole = { org: string; role: string; /** optional measurable result, shown on the card */ result?: string; grade: [string, string] };

export const nowRoles: NowRole[] = [
  { org: "ACM", role: "Social Media Lead", grade: ["#ff4d1f", "#2a0d06"] },
  { org: "CyberSecurity Club", role: "Social Media Lead", grade: ["#4dffb0", "#04140d"] },
  { org: "TechSpace", role: "Executive", grade: ["#7a6cff", "#0b0920"] },
];

/** the showreel: one video, shown big near the top of the Video & Social view */
export const showreel = { title: "Showreel", caption: "", video: "", poster: "" };

/** one edit taken apart: the raw footage next to the finished cut, plus what changed */
export const breakdown = { title: "How I made this", edit: "", intro: "", raw: "", final: "", poster: "", steps: [] as string[] };

export type SocialPage = {
  name: string;
  role: string;
  period: string;
  note: string;
  link: string;
  /** real numbers only, e.g. { value: "6k", label: "followers" } */
  stats: { value: string; label: string }[];
};
export const social: { intro: string; pages: SocialPage[] } = {
  intro: "Pages I run or help run, and what I do on each.",
  pages: [
    { name: "EBSB", role: "Social Media Head", period: "2026 – Present", note: "Content planning, publishing and event promotion.", link: "", stats: [] },
    { name: "ACM & Cybersecurity Club", role: "Social Media Lead", period: "2026 – Present", note: "Social media outreach and promotional content for both clubs at GGSIPU.", link: "", stats: [] },
    { name: "Anugoonj", role: "Lead Video Editor & Social Media Team", period: "2026", note: "Videos and social media for the main annual fest of USICT, GGSIPU.", link: "", stats: [] },
    { name: "Freelance", role: "Video & UGC Ads Editor", period: "Independent", note: "Short-form UGC ads and promo videos for student organisations and independent clients.", link: "", stats: [] },
  ],
};

export type Voice = { quote: string; name: string; role: string };
export const voices: Voice[] = [];

/** the two ways to read the portfolio */
export type Track = "video" | "overall";
export const TRACKS: Track[] = ["video", "overall"];
export const trackLabels: Record<Track, { label: string; hint: string }> = {
  video: { label: "Video & Social", hint: "Showreel, edits, social media results" },
  overall: { label: "Overall", hint: "Projects, hackathons, design and more" },
};
export const isTrack = (v: unknown): v is Track => v === "video" || v === "overall";

/** everything editable from /admin. Stored as one JSON document. */
export type SiteContent = {
  profile: typeof profile;
  about: typeof about;
  experience: Clip[];
  origin: typeof origin;
  edits: Edit[];
  work: typeof work;
  renderLog: { tag: string; text: string }[];
  contact: typeof contact;
  nowRoles: NowRole[];
  /** site-wide switches */
  settings: { preloader: boolean; defaultTrack: Track; sections: Record<Track, Record<SectionKey, boolean>> };
  showreel: typeof showreel;
  breakdown: typeof breakdown;
  social: typeof social;
  voices: Voice[];
  resume: ResumeData;
};

/** page sections that can be shown / hidden from /admin, separately for each view (the hero is always shown) */
export const SECTION_KEYS = ["showreel", "work", "breakdown", "social", "voices", "projects", "about", "experience", "nowPlaying", "origin", "terminal", "contact", "resume", "outro"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];
export const sectionLabels: Record<SectionKey, { label: string; hint: string }> = {
  showreel: { label: "Showreel", hint: "One big video near the top (needs a video)" },
  work: { label: "Work / Edits", hint: "Media browser with your videos" },
  breakdown: { label: "How I made this", hint: "Raw vs final breakdown (needs a video or steps)" },
  social: { label: "Social media work", hint: "Pages you run, roles and results" },
  voices: { label: "Kind words", hint: "Short quotes about you (needs at least one)" },
  projects: { label: "Projects & wins", hint: "Projects, hackathons, achievements, skills" },
  about: { label: "About", hint: "Intro notes window" },
  experience: { label: "Experience: timeline", hint: "Lead Video Editor / Team Lead / Skills clips" },
  nowPlaying: { label: "What I'm doing right now", hint: "The rotating role cards" },
  origin: { label: "The Origin", hint: "School years, memories" },
  terminal: { label: "Render log (terminal)", hint: "Tools list printed like a terminal" },
  contact: { label: "Contact", hint: "Email / phone / socials" },
  resume: { label: "Resume", hint: "Resume window + download" },
  outro: { label: "Thank-you footer", hint: "Closing card with socials" },
};

const VIDEO_ON: SectionKey[] = ["showreel", "work", "breakdown", "social", "voices", "about", "contact", "resume", "outro"];
const OVERALL_ON: SectionKey[] = ["work", "projects", "voices", "about", "experience", "nowPlaying", "origin", "terminal", "contact", "resume", "outro"];
const preset = (on: SectionKey[]) => Object.fromEntries(SECTION_KEYS.map((k) => [k, on.includes(k)])) as Record<SectionKey, boolean>;
export const sectionPreset: Record<Track, Record<SectionKey, boolean>> = { video: preset(VIDEO_ON), overall: preset(OVERALL_ON) };

export const settings: SiteContent["settings"] = {
  preloader: true,
  defaultTrack: "video",
  sections: { video: sectionPreset.video, overall: sectionPreset.overall },
};

export type { ResumeData };

export const defaultContent: SiteContent = { profile, about, experience, origin, edits, work, renderLog, contact, nowRoles, settings, resume: defaultResume, showreel, breakdown, social, voices };

/**
 * Which sections a view really shows: switched on for that view AND (for the
 * ones that need content) actually having some. Empty showreels / quotes never render.
 */
export function visibleSections(c: SiteContent, track: Track): Record<SectionKey, boolean> {
  const on = c.settings.sections[track];
  const has: Partial<Record<SectionKey, boolean>> = {
    showreel: !!c.showreel.video.trim(),
    breakdown: !!(c.breakdown.raw.trim() || c.breakdown.final.trim() || c.breakdown.steps.length),
    social: c.social.pages.length > 0,
    voices: c.voices.length > 0,
    projects: c.resume.projects.length > 0 || c.resume.achievements.length > 0,
  };
  return Object.fromEntries(SECTION_KEYS.map((k) => [k, on[k] && (has[k] ?? true)])) as Record<SectionKey, boolean>;
}

/** top menu: `key` ties a link to its section, so a hidden section loses its link */
export const nav = [
  { label: "Home", scene: "intro", key: null },
  { label: "Reel", scene: "reel", key: "showreel" },
  { label: "Work", scene: "work", key: "work" },
  { label: "Social", scene: "social", key: "social" },
  { label: "Projects", scene: "projects", key: "projects" },
  { label: "About", scene: "about", key: "about" },
  { label: "Experience", scene: "experience", key: "experience" },
  { label: "Contact", scene: "contact", key: "contact" },
  { label: "Resume", scene: "resume", key: "resume" },
] as const;
