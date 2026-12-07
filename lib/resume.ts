/** Default resume content. It is edited from /admin (Résumé) once saved there. */

export type ResumeEntry = { role: string; org: string; date?: string; bullets?: string[] };
export type ResumeGroup = { title: string; entries: ResumeEntry[] };
export type ResumeData = {
  name: string;
  location: string;
  pdf: string;
  links: { label: string; href: string }[];
  summary: string;
  competencies: string[];
  groups: ResumeGroup[];
  education: { degree: string; school: string; date: string; note: string };
  achievements: string[];
  projects: { name: string; tag: string; text: string }[];
  skills: string[];
};

export const resume: ResumeData = {
  name: "Vaibhav Singla",
  location: "Delhi, India",
  pdf: "/resume.pdf",
  links: [
    { label: "singlavaibhav98@gmail.com", href: "mailto:singlavaibhav98@gmail.com" },
    { label: "+91 92894 01514", href: "tel:+919289401514" },
    { label: "LinkedIn", href: "https://linkedin.com/in/vaibhav-singla-b96030358" },
    { label: "GitHub", href: "https://github.com/vaibhav025" },
  ],
  summary:
    "Social media and video content leader at GGSIPU, currently heading social media for EBSB and leading it for the ACM and Cybersecurity clubs. Experienced in video editing across four student societies, Anugoonj and freelance UGC ad work.",
  competencies: [
    "Social Media Management",
    "Content Planning",
    "Video Editing",
    "Short-Form Video",
    "UGC Ads",
    "Event Promotion",
    "Team Leadership",
    "Cross-Team Coordination",
  ],
  groups: [
    {
      title: "Social media leadership",
      entries: [
        { role: "Social Media Head", org: "EBSB", date: "2026 – Present", bullets: ["Head the club’s social media, overseeing content planning, publishing and event promotion."] },
        {
          role: "Social Media Lead",
          org: "GGSIPU USS ACM Student Chapter and Cybersecurity Club",
          date: "2026 – Present",
          bullets: ["Lead social media outreach and promotional content for both clubs."],
        },
        { role: "Executive", org: "TechSpace and IETE", date: "2026 – Present" },
      ],
    },
    {
      title: "Media & video production",
      entries: [
        { role: "Lead Video Editor", org: "ACM, IEEE, IETE and TechSpace", date: "2025 – 2026", bullets: ["Led video editing for four student societies during the first year of B.Tech."] },
        {
          role: "Lead Video Editor and Social Media Team Member",
          org: "Anugoonj",
          date: "2026",
          bullets: ["Edited videos and supported social media for the main annual fest of USICT, GGSIPU."],
        },
        { role: "Social Media Team Member", org: "IPMUN" },
        {
          role: "Freelance Video Editor / UGC Ads Editor",
          org: "Independent",
          bullets: ["Edit short-form UGC ads and promotional videos for student organizations and independent clients."],
        },
      ],
    },
    {
      title: "Other experience",
      entries: [
        { role: "Campus Ambassador", org: "eDC, IIT Delhi", date: "Jan 2026 – Present", bullets: ["Drive entrepreneurship awareness, event promotion and student participation on campus."] },
        { role: "AI/ML Intern", org: "Free Toyam", date: "Jul 2026 – Present", bullets: ["Build automation pipelines and AI/ML workflows to streamline recurring operational tasks."] },
      ],
    },
  ],
  education: { degree: "B.Tech, Information Technology", school: "USICT, GGSIPU", date: "2025 – 2029", note: "CGPA 8.80" },
  achievements: [
    "Deputy Head Boy, Bal Bharati Public School: led and represented 500+ students to faculty and administration.",
    "2x Hackathon Winner (VihaanX DTU 2026, Hack-The-Den 2026) and 7x Hackathon Finalist.",
  ],
  projects: [
    { name: "Rosetta", tag: "AI Commit Explainer", text: "Built an AI platform that explains each GitHub commit for six audiences, from engineer to CMO, with a flowchart." },
    { name: "ShelfSense", tag: "AI Price and Stock Intelligence · HackIIITD · UI/UX", text: "Created the design system and 9 screens for an AI assistant that helps online sellers track prices and stock." },
    { name: "JugaadHub", tag: "Campus Peer-to-Peer Rental Marketplace", text: "Built a full-stack rental marketplace for verified students with secure payments, in-app chat and an admin dashboard." },
  ],
  skills: ["UI/UX Design", "Design Systems", "JavaScript", "TypeScript", "HTML", "CSS", "React", "Next.js", "Node.js", "Tailwind CSS", "Git", "GitHub"],
};
