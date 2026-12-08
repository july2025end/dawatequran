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

function star8(ctx: Ctx, cx: number, cy: number, r: number, rot = 0) {
  // Two overlapping squares: points alternate between r and the squares' crossing radius.
  const inner = r * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
  ctx.beginPath();
  for (let k = 0; k < 16; k++) {
    const a = rot + (k * Math.PI) / 8;
    const rr = k % 2 ? inner : r;
    ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  ctx.closePath();
}

function starField(ctx: Ctx, x0: number, y0: number, w: number, h: number, step: number, r: number, stroke: string, lw: number, fill?: string) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  ctx.strokeStyle = stroke; ctx.lineWidth = lw;
  for (let y = y0 - step; y < y0 + h + step; y += step)
    for (let x = x0 - step; x < x0 + w + step; x += step) {
      const ox = (Math.round((y - y0) / step) % 2) * (step / 2);
      star8(ctx, x + ox, y, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      ctx.stroke();
    }
  ctx.restore();
}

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

/** A gold arabesque scroll: two curling stems with leaves. `flip` mirrors it horizontally. */
function flourish(ctx: Ctx, x: number, y: number, s: number, flip: boolean, color: string) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3 / s; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.bezierCurveTo(30, -44, 92, -44, 102, -2); ctx.bezierCurveTo(110, 30, 80, 48, 62, 34); ctx.bezierCurveTo(50, 24, 58, 8, 72, 14);
  ctx.moveTo(0, 0); ctx.bezierCurveTo(-8, 42, 34, 80, 82, 76); ctx.bezierCurveTo(112, 72, 120, 50, 104, 42);
  ctx.moveTo(0, 0); ctx.bezierCurveTo(-20, -20, -24, -52, -6, -66);
  ctx.stroke();
  const leaf = (lx: number, ly: number, rot: number, len = 18) => { ctx.beginPath(); ctx.ellipse(lx, ly, len, len * 0.38, rot, 0, Math.PI * 2); ctx.fill(); };
  leaf(42, -34, -0.5); leaf(86, -28, 0.6, 14); leaf(18, 50, 0.9); leaf(64, 74, -0.2, 15); leaf(-16, -44, -1.3, 13);
  for (const [dx, dy] of [[104, 42], [72, 14], [-6, -66]]) { ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

/** Rosette: gold eight-point star with an inset star and a dot. */
function rosette(ctx: Ctx, x: number, y: number, r: number, gold: string, inner: string) {
  ctx.fillStyle = gold; star8(ctx, x, y, r); ctx.fill();
  ctx.fillStyle = inner; star8(ctx, x, y, r * 0.58, Math.PI / 8); ctx.fill();
  ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(x, y, r * 0.2, 0, Math.PI * 2); ctx.fill();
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

/** Bismillah plate: a dark cartouche with pointed ends and a double gold rule. */
function cartouche(ctx: Ctx, cx: number, cy: number, w: number, h: number, fill: string, gold: string) {
  const hw = w / 2, hh = h / 2, end = 70;
  const shape = (inset: number) => {
    const a = hw - inset, b = hh - inset;
    ctx.beginPath();
    ctx.moveTo(cx - a + end, cy - b);
    ctx.lineTo(cx + a - end, cy - b);
    ctx.bezierCurveTo(cx + a - end * 0.4, cy - b, cx + a - end * 0.4, cy - b * 0.35, cx + a, cy);
    ctx.bezierCurveTo(cx + a - end * 0.4, cy + b * 0.35, cx + a - end * 0.4, cy + b, cx + a - end, cy + b);
    ctx.lineTo(cx - a + end, cy + b);
    ctx.bezierCurveTo(cx - a + end * 0.4, cy + b, cx - a + end * 0.4, cy + b * 0.35, cx - a, cy);
    ctx.bezierCurveTo(cx - a + end * 0.4, cy - b * 0.35, cx - a + end * 0.4, cy - b, cx - a + end, cy - b);
    ctx.closePath();
  };
  shape(0); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = gold; ctx.lineWidth = 5; ctx.stroke();
  shape(12); ctx.lineWidth = 1.8; ctx.stroke();
  for (const sgn of [-1, 1]) {
    ctx.fillStyle = gold;
    ctx.save(); ctx.translate(cx + sgn * (hw + 22), cy); ctx.rotate(Math.PI / 4); ctx.fillRect(-10, -10, 20, 20); ctx.restore();
    flourish(ctx, cx + sgn * (hw - 40), cy - hh - 6, 0.42, sgn < 0, gold);
  }
}

function divider(ctx: Ctx, cx: number, y: number, gold: string) {
  ctx.strokeStyle = gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 230, y); ctx.lineTo(cx - 46, y); ctx.moveTo(cx + 46, y); ctx.lineTo(cx + 230, y); ctx.stroke();
  ctx.fillStyle = gold;
  ctx.save(); ctx.translate(cx, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-11, -11, 22, 22); ctx.restore();
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.arc(cx + sgn * 30, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + sgn * 46, y); ctx.bezierCurveTo(cx + sgn * 70, y - 22, cx + sgn * 96, y - 14, cx + sgn * 92, y - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + sgn * 46, y); ctx.bezierCurveTo(cx + sgn * 70, y + 22, cx + sgn * 96, y + 14, cx + sgn * 92, y + 4); ctx.stroke();
  }
}

// ---------- the template family ----------

type Theme = {
  outer: string; band: string; bandStar: string; bandLine: string; gold: string;
  page: string; title: string; text: string; muted: string; accent: string;
  panel: string; panelLine: string; iconFill: string; plate: string; plateText: string;
  arch: ArchKind;
};

export const TEMPLATES = [
  { id: "lapis", en: "Lapis", ur: "لاجورد" },
  { id: "emerald", en: "Emerald", ur: "زمرد" },
  { id: "ruby", en: "Ruby", ur: "یاقوت" },
  { id: "kashi", en: "Kashi", ur: "کاشی" },
  { id: "night", en: "Night", ur: "شب" },
] as const;
export type TemplateId = (typeof TEMPLATES)[number]["id"];

const GOLD = "#c9a24a";
const THEMES: Record<TemplateId, Theme> = {
  lapis: { outer: "#f5eedd", band: "#1c3878", bandStar: "#2b4f9c", bandLine: GOLD, gold: GOLD, page: "#fcf7ea", title: "#132a5e", text: "#16244a", muted: "#5b6478", accent: "#a2731f", panel: "#f4ecd8", panelLine: "#dcc184", iconFill: "#f7ecd2", plate: "#1c3878", plateText: "#f1d48a", arch: "onion" },
  emerald: { outer: "#f2eedd", band: "#0c4a3b", bandStar: "#14654f", bandLine: GOLD, gold: GOLD, page: "#fbf8ec", title: "#0b3b2f", text: "#123128", muted: "#5a6a62", accent: "#9a6e1c", panel: "#efeedb", panelLine: "#d4c07e", iconFill: "#f3ecd0", plate: "#0c4a3b", plateText: "#f1d48a", arch: "pointed" },
  ruby: { outer: "#f6ecdf", band: "#6b1424", bandStar: "#8a2234", bandLine: GOLD, gold: GOLD, page: "#fdf6ec", title: "#5a0f1d", text: "#3d1219", muted: "#6e5a5c", accent: "#9c6a1e", panel: "#f6e8da", panelLine: "#dcbf86", iconFill: "#f8e9d2", plate: "#6b1424", plateText: "#f3d68e", arch: "round" },
  kashi: { outer: "#eef5f5", band: "#0d6b7f", bandStar: "#1d4f9e", bandLine: "#f4f7f8", gold: "#e0b35a", page: "#fbfdfd", title: "#0a3550", text: "#0f2d40", muted: "#557080", accent: "#0d6b7f", panel: "#eaf3f4", panelLine: "#9ccbd2", iconFill: "#e3f1f3", plate: "#1d4f9e", plateText: "#ffffff", arch: "onion" },
  night: { outer: "#070d1f", band: "#0c1530", bandStar: "#16244c", bandLine: GOLD, gold: GOLD, page: "#111c3d", title: "#f6e6bd", text: "#f4f1e8", muted: "#a9b3cf", accent: "#e2bd6b", panel: "rgba(255,255,255,.05)", panelLine: "rgba(201,162,74,.45)", iconFill: "rgba(201,162,74,.12)", plate: "#0a1128", plateText: "#f1d48a", arch: "pointed" },
};

function classic(ctx: Ctx, t: Text, F: Fonts, T: Theme) {
  const m = 44, bw = 88; // outer margin, border band width
  const inL = m + bw, inR = W - m - bw, inT = m + bw, inB = H - m - bw;
  const left = inL + 8, right = inR - 8, apex = m + 40, spring = 540, bottom = inB - 8;
  const cx = W / 2;

  // Paper, then the patterned border band with gold rules.
  ctx.fillStyle = T.outer; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = T.band; ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
  starField(ctx, m, m, W - 2 * m, H - 2 * m, 74, 25, T.bandLine, 2, T.bandStar);
  ctx.strokeStyle = T.gold; ctx.lineWidth = 4; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m);
  ctx.lineWidth = 1.5; ctx.strokeRect(m - 12, m - 12, W - 2 * m + 24, H - 2 * m + 24);
  // Spandrels: plain band colour above the arch shoulders, with gold scrolls.
  ctx.fillStyle = T.band; ctx.fillRect(inL, inT - 30, inR - inL, spring - inT + 30);
  ctx.strokeStyle = T.gold; ctx.lineWidth = 2.5; ctx.strokeRect(inL, inT - 30, inR - inL, inB - inT + 30);
  flourish(ctx, inL + 40, inT + 70, 1.05, false, T.gold);
  flourish(ctx, inR - 40, inT + 70, 1.05, true, T.gold);
  // Corner and side rosettes.
  for (const [x, y] of [[m + bw / 2, m + bw / 2], [W - m - bw / 2, m + bw / 2], [m + bw / 2, H - m - bw / 2], [W - m - bw / 2, H - m - bw / 2]]) rosette(ctx, x, y, 40, T.gold, T.band);
  for (const x of [m + bw / 2, W - m - bw / 2]) rosette(ctx, x, H / 2, 28, T.gold, T.band);

  // The page itself, under its arch, with a double gold edge.
  pagePath(ctx, T.arch, left, right, apex, spring, bottom);
  ctx.fillStyle = T.page; ctx.fill();
  ctx.strokeStyle = T.gold; ctx.lineWidth = 5; ctx.stroke();
  pagePath(ctx, T.arch, left + 16, right - 16, apex + 20, spring + 6, bottom - 16);
  ctx.lineWidth = 1.6; ctx.stroke();
  // Finial at the apex.
  ctx.fillStyle = T.gold; ctx.beginPath(); ctx.arc(cx, apex - 14, 9, 0, Math.PI * 2); ctx.fill();

  // Bismillah plate.
  const plateY = T.arch === "round" ? 370 : 350, plateW = 700, plateH = 140;
  cartouche(ctx, cx, plateY, plateW, plateH, T.plate, T.gold);
  let bs = 76;
  ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (; bs > 44; bs -= 2) { ctx.font = `${bs}px ${F.quran}`; if (ctx.measureText(t.basmala).width < plateW - 190) break; }
  ctx.fillStyle = T.plateText; ctx.fillText(t.basmala, cx, plateY + 4);

  // Footer: ornament and line.
  const divY = bottom - 118;
  divider(ctx, cx, divY, T.gold);
  ctx.font = t.ur ? `600 40px ${F.urdu}` : `600 32px ${F.body}`;
  ctx.fillStyle = T.title; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.direction = t.ur ? "rtl" : "ltr";
  ctx.fillText(t.footer, cx, divY + 60);

  content(ctx, t, F, T, { top: plateY + plateH / 2 + 34, bottom: divY - 34, width: right - left - 64 });
}

/** Kicker, title, surah, details panel, invitation: spaced to fill the page, shrunk together if needed. */
function content(ctx: Ctx, t: Text, F: Fonts, T: Theme, box: { top: number; bottom: number; width: number }) {
  const rtl = t.ur;
  const cx = W / 2;
  const left = cx - box.width / 2, right = cx + box.width / 2;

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

  const refChip = (k: number): Item | null => {
    if (!t.refLine) return null;
    const font = t.ur ? `600 {s}px ${F.urdu}` : `600 {s}px ${F.body}`;
    const r = fit(t.refLine, font, (t.ur ? 46 : 40) * k, box.width - 100 * k, 1, 26 * k);
    ctx.font = r.f;
    const pw = Math.min(ctx.measureText(r.lines[0] ?? "").width, box.width - 100 * k) + 76 * k, ph = r.h + 24 * k;
    return {
      h: ph,
      draw: (y) => {
        ctx.beginPath(); ctx.roundRect(cx - pw / 2, y, pw, ph, ph / 2);
        ctx.fillStyle = T.iconFill; ctx.fill();
        ctx.strokeStyle = T.panelLine; ctx.lineWidth = 2.5; ctx.stroke();
        drawLines(r, cx, y + 12 * k, "center", T.accent, t.refLine);
      },
    };
  };

  // Date / place / circle: an icon and the value, no labels (as on a printed invitation).
  const panel = (k: number): Item => {
    const padX = 36 * k, padY = 36 * k, icon = 92 * k, between = 26 * k, rowGap = 38 * k;
    const textW = box.width - padX * 2 - icon - between;
    const rows = [
      { icon: "cal", value: t.date, subs: [] as string[], oneLine: true },
      ...(t.place ? [{ icon: "pin", value: t.place, subs: [] as string[], oneLine: false }] : []),
      { icon: "people", value: t.circleLine, subs: [t.ucName, t.murabbi].filter(Boolean), oneLine: true },
    ].map((row) => {
      const vf = isArabicScript(row.value) ? `700 {s}px ${F.urdu}` : `700 {s}px ${F.body}`;
      const value = fit(row.value, vf, (isArabicScript(row.value) ? 54 : 48) * k, textW, row.oneLine ? 1 : 2, (row.oneLine ? 30 : 32) * k);
      const subs = row.subs.map((x) => ({ x, r: fit(x, isArabicScript(x) ? `{s}px ${F.urdu}` : `500 {s}px ${F.body}`, (isArabicScript(x) ? 40 : 34) * k, textW, 1, 24 * k) }));
      const h = value.h + subs.reduce((a, b) => a + b.r.h, 0);
      return { ...row, valueR: value, subsR: subs, h: Math.max(h, icon) };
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
          // Icon vertically centred on the value line.
          const iy = ry + Math.min(r.valueR.h, icon) / 2 + (r.valueR.h < icon ? (icon - r.valueR.h) / 4 : 0);
          ctx.beginPath(); ctx.arc(iconX, iy, icon / 2, 0, Math.PI * 2);
          ctx.fillStyle = T.iconFill; ctx.fill(); ctx.strokeStyle = T.panelLine; ctx.lineWidth = 2.5; ctx.stroke();
          if (r.icon === "cal") calendarIcon(ctx, iconX, iy, icon * 0.52, T.accent);
          else if (r.icon === "pin") pin(ctx, iconX, iy, icon * 0.6, T.accent);
          else peopleIcon(ctx, iconX, iy, icon * 0.6, T.accent);
          const tx = rtl ? right - padX - icon - between : left + padX + icon + between;
          const a: CanvasTextAlign = rtl ? "right" : "left";
          let ty = ry;
          drawLines(r.valueR, tx, ty, a, T.text, r.value); ty += r.valueR.h;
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
    return [
      text(t.topicLabel ? `${t.kicker} · ${t.topicLabel}` : t.kicker, t.ur ? `700 {s}px ${F.urdu}` : `700 {s}px ${F.body}`, (t.ur ? 52 : 44) * k, T.accent, 1, 30 * k),
      gap(18 * k, 1),
      text(t.title, t.ur ? `700 {s}px ${F.urdu}` : `{s}px ${F.display}`, titleSize, T.title, t.ur ? 2 : 3, titleSize * 0.55, "rgba(201,162,74,.55)"),
      t.refLine ? gap(18 * k, 0.5) : null,
      refChip(k),
      gap(40 * k, 2),
      panel(k),
      gap(40 * k, 2),
      text(t.invite, t.ur ? `700 {s}px ${F.urdu}` : `italic {s}px ${F.display}`, (t.ur ? 66 : 60) * k, T.accent, 2, 36 * k),
    ].filter(Boolean) as Item[];
  };

  // Shrink together until it fits, then share any spare room between the flexible gaps.
  const avail = box.bottom - box.top;
  const sum = (xs: Item[]) => xs.reduce((a, i) => a + i.h, 0);
  let items = build(1);
  for (let k = 0.96; k >= 0.6 && sum(items) > avail; k -= 0.04) items = build(k);
  let spare = Math.max(0, avail - sum(items));
  const weights = items.reduce((a, i) => a + (i.flex ?? 0), 0);
  // Gaps grow at most to 3x; anything left centres the block.
  let used = 0;
  for (const i of items) if (i.flex) { const add = Math.min((spare * i.flex) / weights, i.h * 2); i.h += add; used += add; }
  spare -= used;
  let y = box.top + spare / 2;
  for (const i of items) { i.draw(y); y += i.h; }
}

const draw: Record<TemplateId, (ctx: Ctx, t: Text, F: Fonts) => void> = Object.fromEntries(
  TEMPLATES.map((tp) => [tp.id, (ctx: Ctx, t: Text, F: Fonts) => classic(ctx, t, F, THEMES[tp.id])]),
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
