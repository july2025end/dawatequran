// Invitation posters for Quran circles, drawn on a canvas so they can be shared as an image.
// 1080 × 1920: the portrait size WhatsApp status and phone screens use.
import { URDU_MONTHS, type Lang } from "@/lib/i18n";

export const W = 1080;
export const H = 1920;

export type PosterInput = {
  lang: Lang;
  date: string; // yyyy-mm-dd
  ucName: string;
  circleName: string;
  murabbi?: string | null;
  murabbiUr?: string | null;
  topicNumber?: number | null;
  title?: string | null; // syllabus title, e.g. "Topic 4: ایمان کی دولت (Wealth of Faith)"
  reference?: string | null; // e.g. "البقرة (Al-Baqarah) 284-286"
  location: string;
  time?: string; // "HH:MM" (24h), optional
};

type Fonts = { display: string; body: string; urdu: string; arabic: string; quran: string };

const EN_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const UR_DAYS = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "ایمان کی دولت (Wealth of Faith)" -> { ur, en } ; "البقرة (Al-Baqarah) 284-286" -> { ar, en, ayat } */
export function splitTitle(title: string) {
  const t = title.replace(/^\s*topic\s*\d+\s*[:\-–—.]\s*/i, "").trim();
  const m = t.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  return m ? { ur: m[1].trim(), en: m[2].trim() } : { ur: t, en: t };
}
export function splitReference(ref: string) {
  const m = ref.match(/^(.*?)\s*\(([^)]+)\)\s*([\d\s,–-]*)$/);
  return m ? { ar: m[1].trim(), en: m[2].trim(), ayat: m[3].trim().replace(/\s*-\s*/g, "–") } : { ar: "", en: ref.trim(), ayat: "" };
}

/** "UC-92-B (I-10/2 West)" -> "یوسی 92-B · غربی I-10/2". Latin codes are wrapped in direction isolates
 *  (U+2066 … U+2069) so the canvas keeps "92-B" and "I-10/2" intact inside Urdu text. */
export function urduUc(name: string) {
  const iso = (x: string) => `\u2066${x}\u2069`;
  const area = (a: string) => {
    const side = /\bEast\b/i.test(a) ? "شرقی " : /\bWest\b/i.test(a) ? "غربی " : "";
    if (/Halqa Wukala/i.test(a)) return "حلقہ وکلاء";
    if (/Ideological Youth/i.test(a)) return "آئیڈیولوجیکل یوتھ";
    const code = a.replace(/\b(East|West)\b/gi, "").trim();
    return code ? `${side}${iso(code)}` : side.trim();
  };
  const m = name.match(/^UC-(\d+(?:-[AB])?)\s*(?:\((.*)\))?\s*$/i);
  if (m) return `یوسی ${iso(m[1])}${m[2] ? ` · ${area(m[2])}` : ""}`;
  const z = name.match(/^Zone\s*(?:\((.*)\))?/i);
  if (z) return `زون${z[1] ? ` · ${area(z[1])}` : ""}`;
  return name;
}

/** "19:30" -> "7:30 PM" / "شام 7:30 بجے". Empty when no time is set. */
export function formatTime(hhmm: string | undefined, ur: boolean) {
  const m = (hhmm ?? "").match(/^(\d{1,2}):(\d{2})/);
  if (!m) return "";
  const h = Number(m[1]), min = m[2], h12 = h % 12 || 12;
  if (!ur) return `${h12}:${min} ${h < 12 ? "AM" : "PM"}`;
  const part = h < 4 ? "رات" : h < 12 ? "صبح" : h < 15 ? "دوپہر" : h < 17 ? "سہ پہر" : h < 20 ? "شام" : "رات";
  return `${part} ${h12}:${min} بجے`;
}

export function posterText(p: PosterInput) {
  const ur = p.lang === "ur";
  const d = new Date(p.date + "T12:00:00");
  const title = p.title ? splitTitle(p.title) : null;
  const ref = p.reference ? splitReference(p.reference) : null;
  const circle = ur ? p.circleName.replace(/^Circle\s*/i, "حلقہ ") : p.circleName;
  const real = (x?: string | null) => (x && !/^pending$/i.test(x.trim()) ? x.trim() : "");
  const murabbi = (ur && real(p.murabbiUr)) || real(p.murabbi);
  return {
    ur,
    basmala: "بِسۡمِ اللّٰہِ الرَّحۡمٰنِ الرَّحِیۡمِ",
    kicker: ur ? "قرآن حلقہ" : "Quran Circle",
    topicLabel: p.topicNumber ? (ur ? `موضوع ${p.topicNumber}` : `Topic ${p.topicNumber}`) : "",
    title: title ? (ur ? title.ur : title.en) : ur ? "درسِ قرآن" : "Study of the Quran",
    refArabic: ref?.ar ?? "",
    refLine: ref ? (ur ? `${ref.ar}${ref.ayat ? `، آیات ${ref.ayat}` : ""}` : `Surah ${ref.en}${ref.ayat ? ` · Ayat ${ref.ayat}` : ""}`) : "",
    date: isNaN(d.getTime()) ? p.date
      : ur ? `${UR_DAYS[d.getDay()]}، ${d.getDate()} ${URDU_MONTHS[d.getMonth()]} ${d.getFullYear()}`
      : `${EN_DAYS[d.getDay()]}, ${d.getDate()} ${EN_MONTHS[d.getMonth()]} ${d.getFullYear()}`,
    place: p.location.trim(),
    time: formatTime(p.time, ur),
    circleLine: circle,
    ucName: ur ? urduUc(p.ucName) : p.ucName,
    murabbi: murabbi ? (ur ? `مربی: ${murabbi}` : `Led by ${murabbi}`) : "",
    invite: ur ? "آپ سب کو شرکت کی دعوت ہے" : "Everyone is warmly invited",
    footer: ur ? "دعوتِ قرآن · زون 5، اسلام آباد" : "Dawat-e-Quran · Zone 5, Islamabad",
  };
}
type Text = ReturnType<typeof posterText>;

// ---------- drawing helpers ----------

type Ctx = CanvasRenderingContext2D;

function pin(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.save(); ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.15, s * 0.36, Math.PI * 0.85, Math.PI * 0.15);
  ctx.lineTo(x, y + s * 0.5);
  ctx.closePath();
  ctx.moveTo(x + s * 0.14, y - s * 0.15);
  ctx.arc(x, y - s * 0.15, s * 0.14, 0, Math.PI * 2);
  ctx.fill("evenodd");
  ctx.restore();
}

function wrap(ctx: Ctx, text: string, maxW: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > maxW) { lines.push(line); line = w; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// ---------- shared pieces ----------

type Item = { h: number; flex?: number; draw: (y: number) => void };

const isArabicScript = (s: string) => /[؀-ۿ]/.test(s);

function calendarIcon(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = s * 0.09; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.roundRect(x - s * 0.4, y - s * 0.32, s * 0.8, s * 0.72, s * 0.12); ctx.stroke();
  ctx.fillRect(x - s * 0.4, y - s * 0.32, s * 0.8, s * 0.2);
  ctx.fillRect(x - s * 0.24, y - s * 0.46, s * 0.09, s * 0.2); ctx.fillRect(x + s * 0.15, y - s * 0.46, s * 0.09, s * 0.2);
  for (const [dx, dy] of [[-0.2, 0.06], [0, 0.06], [0.2, 0.06], [-0.2, 0.24], [0, 0.24]]) ctx.fillRect(x + dx * s - s * 0.05, y + dy * s - s * 0.05, s * 0.1, s * 0.1);
  ctx.restore();
}
function peopleIcon(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.save(); ctx.fillStyle = color;
  const person = (px: number, r: number) => {
    ctx.beginPath(); ctx.arc(px, y - s * 0.16, r, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px, y + s * 0.3, r * 1.7, r * 1.5, 0, Math.PI, 0); ctx.fill();
  };
  ctx.globalAlpha = 0.6; person(x - s * 0.2, s * 0.13); person(x + s * 0.2, s * 0.13);
  ctx.globalAlpha = 1; person(x, s * 0.17);
  ctx.restore();
}

type ArchKind = "onion" | "pointed" | "round";
function pagePath(ctx: Ctx, kind: ArchKind, left: number, right: number, apex: number, spring: number, bottom: number) {
  const cx = (left + right) / 2, w = right - left;
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, spring);
  if (kind === "onion") {
    // Shoulders swell, then pinch to a point: the Mughal ogee.
    const h = spring - apex;
    ctx.bezierCurveTo(left, spring - h * 0.55, left + w * 0.12, apex + h * 0.42, cx - w * 0.16, apex + h * 0.3);
    ctx.bezierCurveTo(cx - w * 0.05, apex + h * 0.24, cx - w * 0.015, apex + h * 0.12, cx, apex);
    ctx.bezierCurveTo(cx + w * 0.015, apex + h * 0.12, cx + w * 0.05, apex + h * 0.24, cx + w * 0.16, apex + h * 0.3);
    ctx.bezierCurveTo(right - w * 0.12, apex + h * 0.42, right, spring - h * 0.55, right, spring);
  } else if (kind === "pointed") {
    ctx.bezierCurveTo(left, spring - (spring - apex) * 0.62, cx - w * 0.16, apex + (spring - apex) * 0.2, cx, apex);
    ctx.bezierCurveTo(cx + w * 0.16, apex + (spring - apex) * 0.2, right, spring - (spring - apex) * 0.62, right, spring);
  } else {
    // Round arch with small cusps where it meets the sides.
    const r = w / 2;
    ctx.arc(cx, spring, r, Math.PI, 0);
  }
  ctx.lineTo(right, bottom);
  ctx.closePath();
}

// ---------- the template family ----------

type Layout = "arch" | "card" | "split" | "minimal" | "moon" | "full";
type Theme = {
  layout: Layout;
  band: string; bandStar: string; gold: string; // background gradient + gold
  page: string; title: string; text: string; muted: string; accent: string;
  panel: string; panelLine: string; iconFill: string; plateText: string;
  arch: ArchKind;
};

export const TEMPLATES = [
  { id: "lapis", en: "Lapis", ur: "لاجورد" },
  { id: "emerald", en: "Emerald", ur: "زمرد" },
  { id: "ruby", en: "Ruby", ur: "یاقوت" },
  { id: "kashi", en: "Kashi", ur: "کاشی" },
  { id: "night", en: "Night", ur: "شب" },
  { id: "rose", en: "Rose", ur: "گلاب" },
  { id: "ocean", en: "Ocean", ur: "سمندر" },
  { id: "ivory", en: "Ivory", ur: "عاج" },
  { id: "dusk", en: "Dusk", ur: "شام" },
  { id: "forest", en: "Forest", ur: "جنگل" },
] as const;
export type TemplateId = (typeof TEMPLATES)[number]["id"];

const GOLD = "#c9a24a";
const THEMES: Record<TemplateId, Theme> = {
  lapis: { layout: "arch", band: "#1c3878", bandStar: "#2b4f9c", gold: GOLD, page: "#fcf7ea", title: "#132a5e", text: "#16244a", muted: "#5b6478", accent: "#a2731f", panel: "#f4ecd8", panelLine: "#dcc184", iconFill: "#f7ecd2", plateText: "#f1d48a", arch: "onion" },
  emerald: { layout: "arch", band: "#0c4a3b", bandStar: "#14654f", gold: GOLD, page: "#fbf8ec", title: "#0b3b2f", text: "#123128", muted: "#5a6a62", accent: "#9a6e1c", panel: "#efeedb", panelLine: "#d4c07e", iconFill: "#f3ecd0", plateText: "#f1d48a", arch: "pointed" },
  ruby: { layout: "arch", band: "#6b1424", bandStar: "#8a2234", gold: GOLD, page: "#fdf6ec", title: "#5a0f1d", text: "#3d1219", muted: "#6e5a5c", accent: "#9c6a1e", panel: "#f6e8da", panelLine: "#dcbf86", iconFill: "#f8e9d2", plateText: "#f3d68e", arch: "round" },
  kashi: { layout: "arch", band: "#0d6b7f", bandStar: "#1d4f9e", gold: "#e0b35a", page: "#fbfdfd", title: "#0a3550", text: "#0f2d40", muted: "#557080", accent: "#0d6b7f", panel: "#eaf3f4", panelLine: "#9ccbd2", iconFill: "#e3f1f3", plateText: "#ffffff", arch: "onion" },
  night: { layout: "arch", band: "#0c1530", bandStar: "#16244c", gold: GOLD, page: "#111c3d", title: "#f6e6bd", text: "#f4f1e8", muted: "#a9b3cf", accent: "#e2bd6b", panel: "rgba(255,255,255,.05)", panelLine: "rgba(201,162,74,.45)", iconFill: "rgba(201,162,74,.12)", plateText: "#f1d48a", arch: "pointed" },
  rose: { layout: "card", band: "#b4475f", bandStar: "#f0a07a", gold: "#f6d2a2", page: "#fffaf6", title: "#5b1830", text: "#3b1a24", muted: "#7a6066", accent: "#b4475f", panel: "#fcefe9", panelLine: "#f1c9b8", iconFill: "#fde3d6", plateText: "#ffffff", arch: "round" },
  ocean: { layout: "split", band: "#0b4f6c", bandStar: "#1a8fa0", gold: "#f3c969", page: "#f7fbfc", title: "#0b3a52", text: "#0f2f40", muted: "#5a7482", accent: "#0b6f86", panel: "#eef6f8", panelLine: "#bfdde4", iconFill: "#e0f0f4", plateText: "#ffffff", arch: "round" },
  ivory: { layout: "minimal", band: "#efe4cc", bandStar: "#fbf7ee", gold: GOLD, page: "#fbf7ee", title: "#2b2a26", text: "#2b2a26", muted: "#6f6a5f", accent: "#9b7424", panel: "#f5eedf", panelLine: "#dcc79a", iconFill: "#f3e7cc", plateText: "#9b7424", arch: "round" },
  dusk: { layout: "moon", band: "#3a2370", bandStar: "#0e1433", gold: "#f2c879", page: "#1b1640", title: "#ffffff", text: "#ffffff", muted: "#c8c3e6", accent: "#f2c879", panel: "rgba(255,255,255,.07)", panelLine: "rgba(242,200,121,.35)", iconFill: "rgba(242,200,121,.14)", plateText: "#f2c879", arch: "round" },
  forest: { layout: "full", band: "#0b3326", bandStar: "#1f6b52", gold: "#e9c46a", page: "#123d2f", title: "#fdf6e3", text: "#ffffff", muted: "#cfe3d9", accent: "#e9c46a", panel: "rgba(255,255,255,.07)", panelLine: "rgba(233,196,106,.35)", iconFill: "rgba(233,196,106,.14)", plateText: "#e9c46a", arch: "pointed" },
};

function bismillah(ctx: Ctx, t: Text, F: Fonts, y: number, maxW: number, color: string, size = 80) {
  ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (; size > 44; size -= 2) { ctx.font = `${size}px ${F.quran}`; if (ctx.measureText(t.basmala).width < maxW) break; }
  ctx.fillStyle = color; ctx.fillText(t.basmala, W / 2, y);
}
function footerLine(ctx: Ctx, t: Text, F: Fonts, y: number, rule: string, color: string) {
  const cx = W / 2;
  ctx.strokeStyle = rule; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 140, y); ctx.lineTo(cx - 18, y); ctx.moveTo(cx + 18, y); ctx.lineTo(cx + 140, y); ctx.stroke();
  ctx.fillStyle = rule; ctx.beginPath(); ctx.arc(cx, y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.font = t.ur ? `600 40px ${F.urdu}` : `600 32px ${F.body}`;
  ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.direction = t.ur ? "rtl" : "ltr";
  ctx.fillText(t.footer, cx, y + 58);
}
function gradientBg(ctx: Ctx, a: string, b: string, diagonal = true) {
  const g = diagonal ? ctx.createLinearGradient(0, 0, W, H) : ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function softGlow(ctx: Ctx, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

const LAYOUTS: Record<Layout, (ctx: Ctx, t: Text, F: Fonts, T: Theme) => void> = {
  // Arched page floating on a gradient.
  arch(ctx, t, F, T) {
    const m = 64, cx = W / 2;
    const left = m + 40, right = W - m - 40, apex = 120, spring = 560, bottom = H - m - 40;
    gradientBg(ctx, T.bandStar, T.band);
    softGlow(ctx, cx, 260, 760, "rgba(255,255,255,.16)");
    ctx.strokeStyle = T.gold; ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
    ctx.strokeRect(m - 24, m - 24, W - 2 * m + 48, H - 2 * m + 48);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.28)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
    pagePath(ctx, T.arch, left, right, apex, spring, bottom);
    ctx.fillStyle = T.page; ctx.fill();
    ctx.restore();
    pagePath(ctx, T.arch, left + 14, right - 14, apex + 18, spring + 4, bottom - 14);
    ctx.strokeStyle = T.gold; ctx.lineWidth = 2; ctx.stroke();
    const plateY = T.arch === "round" ? 380 : 360, plateW = 660, plateH = 124;
    ctx.beginPath(); ctx.roundRect(cx - plateW / 2, plateY - plateH / 2, plateW, plateH, plateH / 2);
    const pl = ctx.createLinearGradient(cx - plateW / 2, 0, cx + plateW / 2, 0);
    pl.addColorStop(0, T.band); pl.addColorStop(0.5, T.bandStar); pl.addColorStop(1, T.band);
    ctx.fillStyle = pl; ctx.fill();
    ctx.strokeStyle = T.gold; ctx.lineWidth = 2; ctx.stroke();
    bismillah(ctx, t, F, plateY + 4, plateW - 120, T.plateText, 72);
    const divY = bottom - 112;
    footerLine(ctx, t, F, divY, T.gold, T.muted);
    content(ctx, t, F, T, { top: plateY + plateH / 2 + 36, bottom: divY - 36, width: right - left - 80 });
  },

  // A white card on a warm gradient; Bismillah and footer sit on the gradient.
  card(ctx, t, F, T) {
    gradientBg(ctx, T.band, T.bandStar);
    softGlow(ctx, 180, 260, 520, "rgba(255,255,255,.22)");
    softGlow(ctx, W - 120, H - 280, 560, "rgba(255,255,255,.16)");
    bismillah(ctx, t, F, 190, W - 220, T.plateText, 84);
    const x = 72, y = 300, w = W - 144, h = H - 300 - 190;
    ctx.save();
    ctx.shadowColor = "rgba(60,10,20,.25)"; ctx.shadowBlur = 60; ctx.shadowOffsetY = 22;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 56); ctx.fillStyle = T.page; ctx.fill();
    ctx.restore();
    footerLine(ctx, t, F, H - 150, T.plateText, T.plateText);
    content(ctx, t, F, T, { top: y + 70, bottom: y + h - 70, width: w - 120 });
  },

  // Gradient top with the title in white; details on the light lower half.
  split(ctx, t, F, T) {
    ctx.fillStyle = T.page; ctx.fillRect(0, 0, W, H);
    const heroB = 880;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, heroB - 60); ctx.quadraticCurveTo(W / 2, heroB + 90, 0, heroB - 60); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, W, heroB);
    g.addColorStop(0, T.band); g.addColorStop(1, T.bandStar);
    ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    softGlow(ctx, W - 160, 160, 520, "rgba(255,255,255,.18)");
    ctx.restore();
    bismillah(ctx, t, F, 170, W - 220, T.plateText, 80);
    footerLine(ctx, t, F, H - 150, T.gold, T.muted);
    content(ctx, t, F, T, { top: heroB + 70, bottom: H - 200, width: W - 180 }, { top: 250, bottom: heroB - 40 });
  },

  // Light and quiet: ivory gradient, fine double gold frame, nothing else.
  minimal(ctx, t, F, T) {
    gradientBg(ctx, T.bandStar, T.band, false);
    ctx.strokeStyle = T.gold; ctx.lineWidth = 2.5; ctx.strokeRect(56, 56, W - 112, H - 112);
    ctx.lineWidth = 1; ctx.strokeRect(72, 72, W - 144, H - 144);
    bismillah(ctx, t, F, 210, W - 280, T.plateText, 84);
    ctx.strokeStyle = T.gold; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2 - 90, 290); ctx.lineTo(W / 2 + 90, 290); ctx.stroke();
    footerLine(ctx, t, F, H - 210, T.gold, T.muted);
    content(ctx, t, F, T, { top: 330, bottom: H - 250, width: W - 220 });
  },

  // Night gradient with a soft moon glow behind the title.
  moon(ctx, t, F, T) {
    gradientBg(ctx, T.band, T.bandStar, false);
    softGlow(ctx, W / 2, 640, 520, "rgba(255,236,200,.20)");
    bismillah(ctx, t, F, 190, W - 220, T.plateText, 84);
    footerLine(ctx, t, F, H - 170, T.gold, T.muted);
    content(ctx, t, F, T, { top: 290, bottom: H - 210, width: W - 180 });
  },

  // Deep gradient, one faint arch outline, gold type straight on the background.
  full(ctx, t, F, T) {
    gradientBg(ctx, T.bandStar, T.band);
    softGlow(ctx, W / 2, 300, 700, "rgba(255,255,255,.10)");
    ctx.globalAlpha = 0.3;
    pagePath(ctx, T.arch, 120, W - 120, 120, 620, H - 120);
    ctx.strokeStyle = T.gold; ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = 1;
    bismillah(ctx, t, F, 330, W - 340, T.plateText, 80);
    footerLine(ctx, t, F, H - 240, T.gold, T.muted);
    content(ctx, t, F, T, { top: 420, bottom: H - 280, width: W - 300 });
  },
};

/** Kicker, title, surah, details panel, invitation: spaced to fill the space, shrunk together if needed.
 *  With `hero`, kicker/title/surah go there in light type (for layouts with a coloured top). */
function content(ctx: Ctx, t: Text, F: Fonts, T: Theme, box: { top: number; bottom: number; width: number }, hero?: { top: number; bottom: number }) {
  const rtl = t.ur;
  const cx = W / 2;
  const left = cx - box.width / 2, right = cx + box.width / 2;
  type Pal = { title: string; accent: string; chipFill: string; chipLine: string };
  const bodyPal: Pal = { title: T.title, accent: T.accent, chipFill: T.iconFill, chipLine: T.panelLine };
  const heroPal: Pal = { title: "#ffffff", accent: T.gold, chipFill: "rgba(255,255,255,.14)", chipLine: "rgba(255,255,255,.4)" };
  // Line boxes come from the glyphs' real ink (Nastaliq reaches far above and below the em box).
  const fit = (s: string, font: string, size: number, width: number, maxLines: number, minSize: number) => {
    let sz = size, lines: string[] = [];
    for (; sz >= minSize; sz -= 2) {
      ctx.font = font.replace("{s}", String(sz));
      lines = wrap(ctx, s, width);
      if (lines.length <= maxLines) break;
    }
    const f = font.replace("{s}", String(sz));
    ctx.font = f;
    // Balance multi-line text so no word is left alone on the last line.
    if (lines.length > 1) {
      let w = width;
      while (w > width * 0.4 && wrap(ctx, s, w - 12).length === lines.length) w -= 12;
      lines = wrap(ctx, s, w);
    }
    const arab = isArabicScript(s);
    ctx.direction = arab ? "rtl" : "ltr";
    let asc = sz * (arab ? 0.9 : 0.8), desc = sz * (arab ? 0.45 : 0.24);
    for (const l of lines) {
      const mt = ctx.measureText(l);
      asc = Math.max(asc, mt.actualBoundingBoxAscent);
      desc = Math.max(desc, mt.actualBoundingBoxDescent);
    }
    const lead = sz * (arab ? 0.3 : 0.18);
    const step = asc + desc + lead;
    return { lines, sz, f, asc, step, h: lines.length * step - lead + sz * 0.12 };
  };
  type Fit = ReturnType<typeof fit>;
  const drawLines = (r: Fit, x: number, y: number, a: CanvasTextAlign, color: string, s: string, shadow?: string) => {
    ctx.save();
    ctx.font = r.f; ctx.fillStyle = color; ctx.textAlign = a; ctx.textBaseline = "alphabetic";
    ctx.direction = isArabicScript(s) ? "rtl" : "ltr";
    if (shadow) { ctx.shadowColor = shadow; ctx.shadowOffsetY = r.sz * 0.045; ctx.shadowOffsetX = 0; ctx.shadowBlur = 0; }
    r.lines.forEach((l, i) => ctx.fillText(l, x, y + r.sz * 0.06 + r.asc + i * r.step));
    ctx.restore();
  };
  const text = (s: string, font: string, size: number, color: string, maxLines: number, minSize: number, shadow?: string): Item | null => {
    if (!s) return null;
    const r = fit(s, font, size, box.width, maxLines, minSize);
    return { h: r.h, draw: (y) => drawLines(r, cx, y, "center", color, s, shadow) };
  };
  const gap = (h: number, flex = 0): Item => ({ h, flex, draw: () => {} });

  const refChip = (k: number, P: Pal): Item | null => {
    if (!t.refLine) return null;
    const font = t.ur ? `600 {s}px ${F.urdu}` : `600 {s}px ${F.body}`;
    const r = fit(t.refLine, font, (t.ur ? 46 : 40) * k, box.width - 100 * k, 1, 26 * k);
    ctx.font = r.f;
    const pw = Math.min(ctx.measureText(r.lines[0] ?? "").width, box.width - 100 * k) + 76 * k, ph = r.h + 24 * k;
    return {
      h: ph,
      draw: (y) => {
        ctx.beginPath(); ctx.roundRect(cx - pw / 2, y, pw, ph, ph / 2);
        ctx.fillStyle = P.chipFill; ctx.fill();
        ctx.strokeStyle = P.chipLine; ctx.lineWidth = 2.5; ctx.stroke();
        drawLines(r, cx, y + (ph - r.h) / 2, "center", P.accent, t.refLine);
      },
    };
  };

  // Date / place / circle: an icon and the value, no labels (as on a printed invitation).
  const panel = (k: number): Item => {
    const padX = 36 * k, padY = 36 * k, icon = 92 * k, between = 26 * k, rowGap = 38 * k;
    const textW = box.width - padX * 2 - icon - between;
    const rows = [
      { icon: "cal", value: t.date, value2: t.time, subs: [] as string[], oneLine: true },
      ...(t.place ? [{ icon: "pin", value: t.place, value2: "", subs: [] as string[], oneLine: false }] : []),
      { icon: "people", value: t.circleLine, value2: "", subs: [t.ucName, t.murabbi].filter(Boolean), oneLine: true },
    ].map((row) => {
      const vf = isArabicScript(row.value) ? `700 {s}px ${F.urdu}` : `700 {s}px ${F.body}`;
      const value = fit(row.value, vf, (isArabicScript(row.value) ? 54 : 48) * k, textW, row.oneLine ? 1 : 2, (row.oneLine ? 30 : 32) * k);
      const subs = row.subs.map((x) => ({ x, r: fit(x, isArabicScript(x) ? `{s}px ${F.urdu}` : `500 {s}px ${F.body}`, (isArabicScript(x) ? 40 : 34) * k, textW, 1, 24 * k) }));
      // Time: a second bold line under the date.
      const value2 = row.value2 ? fit(row.value2, isArabicScript(row.value2) ? `700 {s}px ${F.urdu}` : `700 {s}px ${F.body}`, (isArabicScript(row.value2) ? 50 : 44) * k, textW, 1, 28 * k) : null;
      const h = value.h + (value2 ? value2.h : 0) + subs.reduce((a, b) => a + b.r.h, 0);
      return { ...row, valueR: value, value2R: value2, subsR: subs, textH: h, h: Math.max(h, icon) };
    });
    const total = padY * 2 + rows.reduce((a, r) => a + r.h, 0) + rowGap * (rows.length - 1);
    return {
      h: total,
      draw: (y) => {
        ctx.beginPath(); ctx.roundRect(left, y, box.width, total, 34 * k);
        ctx.fillStyle = T.panel; ctx.fill();
        ctx.strokeStyle = T.panelLine; ctx.lineWidth = 2.5; ctx.stroke();
        let ry = y + padY;
        rows.forEach((r, i) => {
          const iconX = rtl ? right - padX - icon / 2 : left + padX + icon / 2;
          // Icon and text block share one centre line.
          const iy = ry + r.h / 2;
          ctx.beginPath(); ctx.arc(iconX, iy, icon / 2, 0, Math.PI * 2);
          ctx.fillStyle = T.iconFill; ctx.fill(); ctx.strokeStyle = T.panelLine; ctx.lineWidth = 2.5; ctx.stroke();
          if (r.icon === "cal") calendarIcon(ctx, iconX, iy, icon * 0.52, T.accent);
          else if (r.icon === "pin") pin(ctx, iconX, iy, icon * 0.6, T.accent);
          else peopleIcon(ctx, iconX, iy, icon * 0.6, T.accent);
          const tx = rtl ? right - padX - icon - between : left + padX + icon + between;
          const a: CanvasTextAlign = rtl ? "right" : "left";
          let ty = ry + (r.h - r.textH) / 2;
          drawLines(r.valueR, tx, ty, a, T.text, r.value); ty += r.valueR.h;
          if (r.value2R) { drawLines(r.value2R, tx, ty, a, T.accent, r.value2); ty += r.value2R.h; }
          for (const sub of r.subsR) { drawLines(sub.r, tx, ty, a, T.muted, sub.x); ty += sub.r.h; }
          ry += r.h;
          if (i < rows.length - 1) {
            ctx.strokeStyle = T.panelLine; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(left + padX, ry + rowGap / 2); ctx.lineTo(right - padX, ry + rowGap / 2); ctx.stroke();
            ry += rowGap;
          }
        });
      },
    };
  };

  const build = (k: number) => {
    const titleSize = (t.ur ? 132 : 136) * k;
    const P = hero ? heroPal : bodyPal;
    const head = [
      text(t.topicLabel ? `${t.kicker} · ${t.topicLabel}` : t.kicker, t.ur ? `700 {s}px ${F.urdu}` : `700 {s}px ${F.body}`, (t.ur ? 52 : 44) * k, P.accent, 1, 30 * k),
      gap(18 * k, 1),
      text(t.title, t.ur ? `700 {s}px ${F.urdu}` : `{s}px ${F.display}`, titleSize, P.title, t.ur ? 2 : 3, titleSize * 0.55, hero ? "rgba(0,0,0,.18)" : "rgba(201,162,74,.55)"),
      t.refLine ? gap(18 * k, 0.5) : null,
      refChip(k, P),
    ].filter(Boolean) as Item[];
    const body = [
      panel(k),
      gap(40 * k, 2),
      text(t.invite, t.ur ? `700 {s}px ${F.urdu}` : `italic {s}px ${F.display}`, (t.ur ? 66 : 60) * k, T.accent, 2, 36 * k),
    ].filter(Boolean) as Item[];
    return hero ? { head, body } : { head: [], body: [...head, gap(40 * k, 2), ...body] };
  };

  // Shrink together until everything fits, then share spare room between the flexible gaps.
  const sum = (xs: Item[]) => xs.reduce((a, i) => a + i.h, 0);
  const fits = (b: ReturnType<typeof build>) => sum(b.body) <= box.bottom - box.top && (!hero || sum(b.head) <= hero.bottom - hero.top);
  let built = build(1);
  for (let k = 0.96; k >= 0.6 && !fits(built); k -= 0.04) built = build(k);
  const place = (items: Item[], top: number, bottom: number) => {
    let spare = Math.max(0, bottom - top - sum(items));
    const weights = items.reduce((a, i) => a + (i.flex ?? 0), 0);
    let used = 0;
    // Gaps grow at most to 3x; anything left centres the block.
    if (weights) for (const i of items) if (i.flex) { const add = Math.min((spare * i.flex) / weights, i.h * 2); i.h += add; used += add; }
    spare -= used;
    let y = top + spare / 2;
    for (const i of items) { i.draw(y); y += i.h; }
  };
  if (hero) place(built.head, hero.top, hero.bottom);
  place(built.body, box.top, box.bottom);
}

const draw: Record<TemplateId, (ctx: Ctx, t: Text, F: Fonts) => void> = Object.fromEntries(
  TEMPLATES.map((tp) => [tp.id, (ctx: Ctx, t: Text, F: Fonts) => LAYOUTS[THEMES[tp.id].layout](ctx, t, F, THEMES[tp.id])]),
) as Record<TemplateId, (ctx: Ctx, t: Text, F: Fonts) => void>;

/** Font families as the page registered them (next/font gives them generated names). */
export async function loadFonts(): Promise<Fonts> {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const F: Fonts = {
    display: v("--font-poster", "Georgia, serif"),
    body: v("--font-inter", "system-ui, sans-serif"),
    urdu: `${v("--font-noto-urdu", "serif")}, ${v("--font-inter", "system-ui")}`,
    arabic: v("--font-amiri", "serif"),
    quran: `"PDMS Saleem QuranFont", ${v("--font-amiri", "serif")}`,
  };
  await Promise.all([
    document.fonts.load(`48px ${F.display}`, "Aa"),
    document.fonts.load(`italic 48px ${F.display}`, "Aa"),
    document.fonts.load(`700 48px ${F.body}`, "Aa"),
    document.fonts.load(`500 48px ${F.body}`, "Aa"),
    document.fonts.load(`700 48px ${F.urdu}`, "اب"),
    document.fonts.load(`48px ${F.urdu}`, "اب"),
    document.fonts.load(`48px ${F.arabic}`, "بسم"),
    document.fonts.load(`48px "PDMS Saleem QuranFont"`, "بسم"),
  ]).catch(() => {});
  return F;
}

export function renderPoster(canvas: HTMLCanvasElement, input: PosterInput, template: TemplateId, F: Fonts, scale = 1) {
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  draw[template](ctx, posterText(input), F);
}
