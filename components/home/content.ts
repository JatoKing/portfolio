import { email, experience, projects, socialLinks } from "@/lib/portfolio-data";

/*
 * Everything the home page shows, derived from the real portfolio data (lib/portfolio-data.ts).
 * Nothing is invented: copy comes from the data or the previous page's own words, and the
 * stack relationships are computed from where each tool actually shipped.
 *
 * Pictures: every project shows its own screenshot (approved by the owner). The agency API had
 * none, so its picture is an illustration of the kind of work it describes (endpoints, a DTO,
 * guards, Postman-style checks), rendered from HTML into public/agency-api.png.
 */

export { email, socialLinks };
export type Project = (typeof projects)[number];

/* ── About ────────────────────────────────────────────────────────────────── */

export const STATEMENT = "Thoughtful code, useful things.";
export const STORY = [
  "I'm Muhammad Izzat Imran, a Computer Science graduate of Universiti Teknologi MARA, specialising in Netcentric Computing.",
  "At Unit PADU, Kementerian Ekonomi, I design and build interfaces for government portals, connect headless content with Strapi, and develop AI chatbots with Vertex AI.",
];
export const CRAFTS = [
  { title: "Interfaces", text: "Government portals built with Next.js and Tailwind CSS: Portal PADU, Portal Analitik and Portal Panduan Pengguna." },
  { title: "Content", text: "Headless content from Strapi over REST APIs, so every portal reads from one structured source." },
  { title: "Intelligence", text: "AI chatbots on Vertex AI for MyINFO and Portal PADU." },
];
export const FACTS = [
  { label: "Based in", value: "Kajang, Selangor" },
  { label: "Working in", value: "Putrajaya" },
  { label: "Studied", value: "Computer Science, UiTM" },
  { label: "Now", value: "Open to opportunities" },
];

/* ── Experience, in the order it happened ─────────────────────────────────── */

export const JOURNEY = [...experience].reverse().map(job => ({
  ...job,
  year: job.current ? "Now" : job.period.slice(0, 4),
}));

/* ── Work ─────────────────────────────────────────────────────────────────── */

export type Media = { kind: "image"; src: string; w: number; h: number; position?: string; trim?: boolean; alt: string };

/**
 * How each project is pictured, and how large it sits in the gallery.
 */
const PLACEMENT: Record<string, { media: Media; size: "hero" | "tall" | "wide" | "square" | "strip" }> = {
  "Portal PADU": { size: "hero", media: { kind: "image", src: "/herosectionpadu.png", w: 3024, h: 1964, position: "50% 50%", trim: true, alt: "Portal PADU home page, Pangkalan Data Utama, over the Malaysian flag" } },
  "JEJAK": { size: "tall", media: { kind: "image", src: "/jejak/jejak-tab-home.png", w: 780, h: 1688, position: "50% 0%", alt: "JEJAK app home screen" } },
  "Smart Ticket System": { size: "wide", media: { kind: "image", src: "/fypproject.jpeg", w: 1919, h: 893, position: "50% 50%", alt: "Smart Ticket System home page with the match countdown" } },
  "AI Chatbot": { size: "square", media: { kind: "image", src: "/chatbotportalawam.png", w: 3024, h: 1964, position: "88% 50%", trim: true, alt: "AIRA, the Portal PADU chatbot, answering beside the home page" } },
  "Portal Analitik": { size: "square", media: { kind: "image", src: "/homeanalitik.jpeg", w: 888, h: 451, position: "30% 50%", alt: "Portal Analitik home: Portal Navigasi PADU over a data operations room" } },
  "Portal Panduan Pengguna": { size: "square", media: { kind: "image", src: "/homepanduan.png", w: 3024, h: 1964, position: "22% 50%", trim: true, alt: "Portal Panduan Pengguna home page with the documentation banner" } },
  "Sistem Dalaman Unit PADU": { size: "square", media: { kind: "image", src: "/sistem-dalaman.png", w: 3016, h: 1590, position: "8% 50%", trim: true, alt: "Sistem Dalaman Unit PADU sign-in page" } },
  "Agency Data Integration API": { size: "strip", media: { kind: "image", src: "/agency-api.png", w: 3200, h: 1800, position: "50% 30%", alt: "Illustration of the Agency Data Integration API: its endpoints, a CreateRecordDto request and passing role and validation checks" } },
};

const ORDER = ["Portal PADU", "JEJAK", "Smart Ticket System", "AI Chatbot", "Portal Analitik", "Portal Panduan Pengguna", "Sistem Dalaman Unit PADU", "Agency Data Integration API"];

export const WORK = ORDER.map(title => {
  const p = projects.find(x => x.title === title)!;
  return { ...p, ...PLACEMENT[title], year: p.period.slice(0, 4), hasPage: p.href !== "/projects/padu" || title === "Portal PADU" };
});
export type WorkItem = (typeof WORK)[number];

/* ── Stack: a system, read left to right ─────────────────────────────────── */

type Tool = { name: string; match: (text: string) => boolean };
const has = (...needles: string[]) => (t: string) => needles.some(n => t.includes(n));
const word = (re: RegExp) => (t: string) => re.test(t);

/** The layers of a system, in the order a request travels through them. */
const LAYERS: { label: string; tools: Tool[] }[] = [
  {
    label: "Frontend",
    tools: [
      { name: "Next.js", match: has("next.js") },
      { name: "React", match: word(/\breact\b(?! native)/) },
      { name: "React Native", match: has("react native") },
      { name: "TypeScript", match: has("typescript") },
      { name: "Tailwind CSS", match: has("tailwind") },
      { name: "HeroUI", match: has("heroui") },
      { name: "Framer Motion", match: has("framer motion") },
      { name: "Expo", match: word(/\bexpo\b/) },
    ],
  },
  {
    label: "API",
    tools: [
      { name: "REST APIs", match: has("rest api", "restful") },
      { name: "Strapi", match: has("strapi") },
      { name: "Vertex AI", match: has("vertex ai") },
      { name: "Dialogflow", match: has("dialogflow") },
    ],
  },
  {
    label: "Backend",
    tools: [
      { name: "NestJS", match: has("nestjs") },
      { name: "Laravel", match: has("laravel") },
      { name: "PHP", match: word(/\bphp\b/) },
      { name: "ASP.NET", match: has("asp.net", "vb.net") },
    ],
  },
  {
    label: "Database",
    tools: [
      { name: "PostgreSQL", match: has("postgresql") },
      { name: "MySQL", match: has("mysql") },
      { name: "Prisma ORM", match: has("prisma") },
    ],
  },
  {
    label: "Authentication",
    tools: [
      { name: "Google OAuth", match: has("oauth") },
      { name: "Role-based access", match: has("role-based") },
      { name: "CSRF protection", match: has("csrf") },
    ],
  },
  {
    label: "Delivery",
    tools: [
      { name: "Git", match: word(/\bgit\b/) },
      { name: "Postman", match: has("postman") },
      { name: "Draw.io", match: has("draw.io") },
      { name: "InfinityFree", match: has("infinityfree") },
      { name: "Figma", match: has("figma") },
    ],
  },
];

export type Usage = { where: string; detail: string; href?: string };

const PLACES = [
  ...projects.map(p => ({ where: p.title, href: p.href as string | undefined, lines: [p.desc, ...p.highlights], tags: p.tags })),
  ...experience.map(j => ({ where: j.company, href: undefined as string | undefined, lines: j.points, tags: [] as string[] })),
];

const usageOf = (tool: Tool): Usage[] =>
  PLACES.flatMap(place => {
    const line = place.lines.find(l => tool.match(l.toLowerCase()));
    if (line) return [{ where: place.where, detail: line, href: place.href }];
    if (place.tags.some(t => tool.match(t.toLowerCase()))) return [{ where: place.where, detail: place.lines[0], href: place.href }];
    return [];
  });

const FLAT = LAYERS.flatMap((l, li) => l.tools.map(t => ({ name: t.name, layer: li, uses: usageOf(t) })));

export const STACK = LAYERS.map((l, li) => ({
  label: l.label,
  tools: FLAT.filter(t => t.layer === li).map(t => {
    const places = new Set(t.uses.map(u => u.where));
    const partners = FLAT.filter(o => o.name !== t.name && o.uses.some(u => places.has(u.where))).map(o => o.name);
    return { ...t, partners };
  }),
}));
export type StackTool = (typeof STACK)[number]["tools"][number];

/** Every connection between tools in different layers that shipped together. */
export const LINKS = (() => {
  const all = STACK.flatMap(l => l.tools);
  const out: [string, string][] = [];
  for (const a of all) for (const b of all) if (a.layer < b.layer && a.partners.includes(b.name)) out.push([a.name, b.name]);
  return out;
})();

/* ── Study, certificates and achievements ─────────────────────────────────── */

const certificate = (code: string) => encodeURI(`/MY-339_Muhammad Izzat Imran Bin Mohammad Zamri_${code}.pdf`);

export const ARCHIVE = [
  {
    year: "2026", kind: "Certificate", title: "GeoAI Explorer",
    detail: "ASEAN GeoAI Fusion 2026. Awarded September 2026 for completing the formal assessment in artificial intelligence for geospatial analysis.",
    links: [{ label: "View certificate", href: certificate("GAIex"), preview: "/certificates/GAIex.jpg" }],
  },
  {
    year: "2026", kind: "Hackathon", title: "JEJAK at ASEAN GeoAI Fusion",
    detail: "Contributor to JEJAK, a React Native hiking safety app that predicts communication dead zones along trails.",
    links: [{ label: "Read the case study", href: "/projects/jejak", preview: null }],
  },
  {
    year: "2026", kind: "Training", title: "GeoAI Bootcamps",
    detail: "Foundation Track and Advance Track, July 2026.",
    links: [
      { label: "Foundation Track", href: certificate("BC1"), preview: "/certificates/BC1.jpg" },
      { label: "Advance Track", href: certificate("BC2"), preview: "/certificates/BC2.jpg" },
    ],
  },
  {
    year: "2025", kind: "Degree", title: "Bachelor of Computer Science (Hons)",
    detail: "Netcentric Computing, Universiti Teknologi MARA.",
    links: [],
  },
  {
    year: "2025", kind: "Project", title: "Smart Ticket System",
    detail: "Final year project at UiTM: a full-stack ticket booking system for Bukit Jalil National Stadium with a real-time seat allocation algorithm.",
    links: [{ label: "Read the case study", href: "/projects/fyp-project", preview: null }],
  },
  {
    year: "2022", kind: "Diploma", title: "Diploma in Computer Science",
    detail: "Universiti Teknologi MARA.",
    links: [],
  },
];
