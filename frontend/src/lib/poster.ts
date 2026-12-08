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
  topicNumber?: number | null;
  title?: string | null; // syllabus title, e.g. "Topic 4: ایمان کی دولت (Wealth of Faith)"
  reference?: string | null; // e.g. "البقرة (Al-Baqarah) 284-286"
  location: string;
};

type Fonts = { display: string; body: string; urdu: string; arabic: string };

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

export function posterText(p: PosterInput) {
  const ur = p.lang === "ur";
  const d = new Date(p.date + "T12:00:00");
  const title = p.title ? splitTitle(p.title) : null;
  const ref = p.reference ? splitReference(p.reference) : null;
  const circle = ur ? p.circleName.replace(/^Circle\s*/i, "حلقہ ") : p.circleName;
  const murabbi = p.murabbi && !/^pending$/i.test(p.murabbi.trim()) ? p.murabbi.trim() : "";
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
    circleLine: `${circle} · ${p.ucName}`,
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

/** Classic girih-style lattice: stars with connecting crosses, filling a rectangle. */
function lattice(ctx: Ctx, x0: number, y0: number, w: number, h: number, s: number, a: string, b: string, line: string) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  for (let y = y0; y < y0 + h + s; y += s)
    for (let x = x0; x < x0 + w + s; x += s) {
      ctx.fillStyle = a; star8(ctx, x, y, s * 0.46); ctx.fill();
      ctx.fillStyle = b; star8(ctx, x, y, s * 0.24, Math.PI / 8); ctx.fill();
      ctx.fillStyle = b;
      ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.09, 0, Math.PI * 2); ctx.fill();
    }
  ctx.strokeStyle = line; ctx.lineWidth = 3;
  for (let y = y0; y < y0 + h + s; y += s)
    for (let x = x0; x < x0 + w + s; x += s) { star8(ctx, x, y, s * 0.46); ctx.stroke(); }
  ctx.restore();
}

/** Pointed (mihrab) arch from (x, bottom) to (x + w, bottom), apex at `top`. */
function archPath(ctx: Ctx, x: number, top: number, w: number, bottom: number, spring: number) {
  const cx = x + w / 2;
  ctx.beginPath();
  ctx.moveTo(x, bottom);
  ctx.lineTo(x, spring);
  ctx.bezierCurveTo(x, spring - (spring - top) * 0.62, cx - w * 0.16, top + (spring - top) * 0.2, cx, top);
  ctx.bezierCurveTo(cx + w * 0.16, top + (spring - top) * 0.2, x + w, spring - (spring - top) * 0.62, x + w, spring);
  ctx.lineTo(x + w, bottom);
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

// ---------- content stack, shared by every template ----------

type Palette = { accent: string; title: string; text: string; muted: string; rule: string };
type Box = { top: number; bottom: number; width: number; align: "center" | "start"; x?: number };

type Item = { h: number; draw: (y: number) => void };

function stack(ctx: Ctx, t: Text, F: Fonts, P: Palette, box: Box, opts: { basmala?: boolean; titleSize?: number } = {}) {
  const rtl = t.ur;
  const cx = box.x ?? W / 2;
  const left = cx - box.width / 2;
  const anchorX = box.align === "center" ? cx : rtl ? left + box.width : left;
  const align: CanvasTextAlign = box.align === "center" ? "center" : rtl ? "right" : "left";
  const body = t.ur ? F.urdu : F.body;
  // Nastaliq needs much taller lines than Latin.
  const lh = t.ur ? 1.75 : 1.22;
  const ascent = t.ur ? 1.05 : 0.86;

  const text = (s: string, font: string, size: number, color: string, maxLines = 2, minSize = size * 0.7, lineH = lh): Item | null => {
    if (!s) return null;
    const sRtl = /[\u0600-\u06FF]/.test(s);
    let lines: string[] = [];
    let sz = size;
    for (; sz >= minSize; sz -= 2) {
      ctx.font = font.replace("{s}", String(sz));
      lines = wrap(ctx, s, box.width);
      if (lines.length <= maxLines) break;
    }
    const f = font.replace("{s}", String(sz));
    return {
      h: lines.length * sz * lineH,
      draw: (y) => {
        ctx.font = f; ctx.fillStyle = color; ctx.textAlign = align; ctx.direction = sRtl ? "rtl" : "ltr"; ctx.textBaseline = "alphabetic";
        lines.forEach((l, i) => ctx.fillText(l, anchorX, y + i * sz * lineH + sz * ascent + (sz * lineH - sz) / 2));
      },
    };
  };
  const gap = (h: number): Item => ({ h, draw: () => {} });
  const ornament: Item = {
    h: 56,
    draw: (y) => {
      const my = y + 28;
      const ox = box.align === "center" ? cx : anchorX + (rtl ? -22 : 22);
      ctx.strokeStyle = P.rule; ctx.lineWidth = 3;
      if (box.align === "center") {
        ctx.beginPath(); ctx.moveTo(cx - 190, my); ctx.lineTo(cx - 40, my); ctx.moveTo(cx + 40, my); ctx.lineTo(cx + 190, my); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(ox + (rtl ? -40 : 40), my); ctx.lineTo(ox + (rtl ? -240 : 240), my); ctx.stroke();
      }
      ctx.fillStyle = P.accent; star8(ctx, ox, my, 22); ctx.fill();
    },
  };
  const placeItem = (): Item | null => {
    if (!t.place) return null;
    const size = 46;
    const placeRtl = /[\u0600-\u06FF]/.test(t.place);
    const placeFont = placeRtl ? F.urdu : F.body;
    const inner = text(t.place, `500 {s}px ${placeFont}`, size, P.text, 2, 34, placeRtl ? 1.75 : 1.22);
    if (!inner) return null;
    return {
      h: inner.h,
      draw: (y) => {
        inner.draw(y);
        // Pin sits before the first line.
        ctx.font = `500 ${size}px ${placeFont}`;
        const lines = wrap(ctx, t.place, box.width);
        const firstW = Math.min(ctx.measureText(lines[0] ?? "").width, box.width);
        const startX = box.align === "center" ? cx + (placeRtl ? firstW / 2 + 34 : -firstW / 2 - 34) : anchorX + (rtl ? 34 : -34);
        pin(ctx, startX, y + inner.h / lines.length / 2, 46, P.accent);
      },
    };
  };

  const titleSize = opts.titleSize ?? (t.ur ? 92 : 110);
  const items = [
    opts.basmala !== false ? text(t.basmala, `{s}px ${F.arabic}`, 58, P.accent, 1, 40, 1.9) : null,
    opts.basmala !== false ? gap(36) : null,
    text(t.kicker, t.ur ? `700 {s}px ${F.urdu}` : `600 {s}px ${F.body}`, t.ur ? 44 : 40, P.accent, 1),
    t.topicLabel ? text(t.topicLabel, `500 {s}px ${body}`, t.ur ? 36 : 34, P.muted, 1) : null,
    gap(20),
    text(t.title, t.ur ? `700 {s}px ${F.urdu}` : `{s}px ${F.display}`, titleSize, P.title, t.ur ? 3 : 4, titleSize * 0.55, t.ur ? 1.7 : 1.08),
    gap(18),
    t.refLine ? text(t.refLine, t.ur ? `{s}px ${F.urdu}` : `500 {s}px ${F.body}`, t.ur ? 42 : 40, P.accent, 2, 30) : null,
    !t.ur && t.refArabic ? text(t.refArabic, `{s}px ${F.arabic}`, 56, P.muted, 1, 40, 1.6) : null,
    gap(30), ornament, gap(30),
    text(t.date, `700 {s}px ${body}`, t.ur ? 50 : 52, P.title, 2, 38),
    gap(16),
    placeItem(),
    gap(16),
    text(t.circleLine, `500 {s}px ${body}`, t.ur ? 34 : 34, P.muted, 2, 26),
    t.murabbi ? text(t.murabbi, `500 {s}px ${body}`, 32, P.muted, 1, 24) : null,
    gap(40),
    text(t.invite, t.ur ? `700 {s}px ${F.urdu}` : `italic {s}px ${F.display}`, t.ur ? 46 : 48, P.accent, 2, 34),
  ].filter(Boolean) as Item[];

  const total = items.reduce((s, i) => s + i.h, 0);
  let y = box.top + Math.max(0, (box.bottom - box.top - total) / 2);
  for (const i of items) { i.draw(y); y += i.h; }
}

function footer(ctx: Ctx, t: Text, F: Fonts, color: string, y: number) {
  ctx.font = t.ur ? `34px ${F.urdu}` : `500 30px ${F.body}`;
  ctx.fillStyle = color; ctx.textAlign = "center"; ctx.direction = t.ur ? "rtl" : "ltr";
  ctx.fillText(t.footer, W / 2, y);
}

// ---------- the five templates ----------

export const TEMPLATES = [
  { id: "midnight", en: "Midnight", ur: "رات" },
  { id: "mihrab", en: "Mihrab", ur: "محراب" },
  { id: "manuscript", en: "Manuscript", ur: "مخطوطہ" },
  { id: "dawn", en: "Dawn", ur: "فجر" },
  { id: "tiles", en: "Tiles", ur: "کاشی" },
] as const;
export type TemplateId = (typeof TEMPLATES)[number]["id"];

const draw: Record<TemplateId, (ctx: Ctx, t: Text, F: Fonts) => void> = {
  // Deep night sky, faint star lattice, a gold crescent.
  midnight(ctx, t, F) {
    const g = ctx.createRadialGradient(W / 2, H * 0.32, 80, W / 2, H * 0.5, H * 0.85);
    g.addColorStop(0, "#1c2f63"); g.addColorStop(0.55, "#0d1838"); g.addColorStop(1, "#050a1c");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.16; starField(ctx, 0, 0, W, H, 150, 52, "#e8c372", 2); ctx.globalAlpha = 1;
    // Scattered stars
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 90; i++) { ctx.globalAlpha = 0.25 + rnd() * 0.6; ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H * 0.5, rnd() * 2.4 + 0.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    // Crescent
    ctx.save();
    ctx.fillStyle = "#f1cf7f"; ctx.shadowColor = "rgba(241,207,127,.55)"; ctx.shadowBlur = 60;
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W - 175, 215, 100, 0, Math.PI * 2); ctx.clip("evenodd");
    ctx.beginPath(); ctx.arc(W - 220, 250, 110, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Inner frame
    ctx.strokeStyle = "rgba(232,195,114,.55)"; ctx.lineWidth = 3;
    ctx.strokeRect(56, 56, W - 112, H - 112);
    ctx.strokeStyle = "rgba(232,195,114,.25)"; ctx.lineWidth = 1.5;
    ctx.strokeRect(72, 72, W - 144, H - 144);
    stack(ctx, t, F, { accent: "#e8c372", title: "#ffffff", text: "#e8ecf8", muted: "#a9b4d6", rule: "rgba(232,195,114,.6)" }, { top: 380, bottom: H - 190, width: 840, align: "center" });
    footer(ctx, t, F, "#a9b4d6", H - 120);
  },

  // Emerald wall with a gold-lined mihrab arch around the text.
  mihrab(ctx, t, F) {
    ctx.fillStyle = "#0b4a3c"; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.22; lattice(ctx, 0, 0, W, H, 180, "#0f5f4d", "#0b4a3c", "#d9b45a"); ctx.globalAlpha = 1;
    const x = 110, w = W - 220, top = 150, spring = 560, bottom = H - 150;
    ctx.save();
    archPath(ctx, x, top, w, bottom, spring);
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, "#0e5a48"); g.addColorStop(1, "#083a2f");
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "#d9b45a"; ctx.lineWidth = 6; ctx.stroke();
    ctx.restore();
    archPath(ctx, x + 26, top + 40, w - 52, bottom - 26, spring + 10);
    ctx.strokeStyle = "rgba(217,180,90,.45)"; ctx.lineWidth = 2; ctx.stroke();
    // Hanging lamp
    ctx.strokeStyle = "#d9b45a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2, top + 40); ctx.lineTo(W / 2, top + 150); ctx.stroke();
    ctx.fillStyle = "#f0cf7a"; ctx.shadowColor = "rgba(240,207,122,.8)"; ctx.shadowBlur = 50;
    ctx.beginPath(); ctx.moveTo(W / 2 - 34, top + 150); ctx.lineTo(W / 2 + 34, top + 150); ctx.lineTo(W / 2 + 20, top + 215); ctx.lineTo(W / 2 - 20, top + 215); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillRect(W / 2 - 40, bottom - 4, 80, 8);
    stack(ctx, t, F, { accent: "#e6c36a", title: "#fdf8ea", text: "#e7efe9", muted: "#a9c9bd", rule: "rgba(230,195,106,.6)" }, { top: 420, bottom: H - 230, width: 740, align: "center" });
    footer(ctx, t, F, "#cfe2da", H - 80);
  },

  // Illuminated page: lapis and gold border on warm paper.
  manuscript(ctx, t, F) {
    ctx.fillStyle = "#f6efdf"; ctx.fillRect(0, 0, W, H);
    const m = 60, bw = 70;
    ctx.fillStyle = "#1d3a7a"; ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
    ctx.save();
    ctx.beginPath(); ctx.rect(m, m, W - 2 * m, H - 2 * m); ctx.rect(m + bw, m + bw, W - 2 * (m + bw), H - 2 * (m + bw)); ctx.clip("evenodd");
    starField(ctx, m, m, W - 2 * m, H - 2 * m, 70, 24, "#d6ad4f", 2.5, "#2a4d97");
    ctx.restore();
    ctx.fillStyle = "#fbf7ec"; ctx.fillRect(m + bw, m + bw, W - 2 * (m + bw), H - 2 * (m + bw));
    ctx.strokeStyle = "#c79a3b"; ctx.lineWidth = 5; ctx.strokeRect(m + bw, m + bw, W - 2 * (m + bw), H - 2 * (m + bw));
    ctx.lineWidth = 2; ctx.strokeRect(m + bw + 16, m + bw + 16, W - 2 * (m + bw + 16), H - 2 * (m + bw + 16));
    // Corner medallions
    for (const [x, y] of [[m + bw, m + bw], [W - m - bw, m + bw], [m + bw, H - m - bw], [W - m - bw, H - m - bw]]) {
      ctx.fillStyle = "#c79a3b"; star8(ctx, x, y, 44); ctx.fill();
      ctx.fillStyle = "#1d3a7a"; star8(ctx, x, y, 24, Math.PI / 8); ctx.fill();
    }
    // Headpiece cartouche
    const cy = 330;
    ctx.fillStyle = "#1d3a7a";
    ctx.beginPath(); ctx.ellipse(W / 2, cy, 300, 92, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c79a3b"; ctx.lineWidth = 5; ctx.stroke();
    ctx.font = `60px ${F.arabic}`; ctx.fillStyle = "#f3d58a"; ctx.textAlign = "center"; ctx.direction = "rtl";
    ctx.fillText(t.basmala, W / 2, cy + 22);
    stack(ctx, t, F, { accent: "#9a6b12", title: "#14244d", text: "#2a2a2a", muted: "#5d6478", rule: "#c79a3b" }, { top: 460, bottom: H - 260, width: 720, align: "center" }, { basmala: false });
    footer(ctx, t, F, "#5d6478", H - m - bw - 60);
  },

  // Sunrise over domes and minarets.
  dawn(ctx, t, F) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1f2366"); g.addColorStop(0.42, "#6b3d8f"); g.addColorStop(0.68, "#d0647a"); g.addColorStop(0.86, "#f3a35a"); g.addColorStop(1, "#f7c46c");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Sun
    const sy = H - 470;
    const sg = ctx.createRadialGradient(W / 2, sy, 30, W / 2, sy, 420);
    sg.addColorStop(0, "rgba(255,236,190,.95)"); sg.addColorStop(0.35, "rgba(255,210,140,.55)"); sg.addColorStop(1, "rgba(255,210,140,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, sy - 420, W, 840);
    // Skyline silhouette
    ctx.fillStyle = "#2a1640";
    const base = H - 300;
    ctx.fillRect(0, base, W, H - base);
    const dome = (x: number, r: number) => { ctx.beginPath(); ctx.ellipse(x, base - 10, r, r * 1.15, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 3, base - 10 - r * 1.15 - 46, 6, 46); ctx.beginPath(); ctx.arc(x, base - 10 - r * 1.15 - 54, 9, 0, Math.PI * 2); ctx.fill(); };
    const minaret = (x: number, h: number) => { ctx.fillRect(x - 18, base - h, 36, h); ctx.fillRect(x - 28, base - h * 0.7, 56, 14); ctx.beginPath(); ctx.moveTo(x - 20, base - h); ctx.lineTo(x, base - h - 70); ctx.lineTo(x + 20, base - h); ctx.fill(); };
    ctx.fillRect(250, base - 120, 580, 120);
    dome(W / 2, 170); dome(330, 80); dome(W - 330, 80);
    minaret(170, 380); minaret(W - 170, 380);
    stack(ctx, t, F, { accent: "#ffd79a", title: "#ffffff", text: "#fff4e8", muted: "#f1d3e2", rule: "rgba(255,215,154,.7)" }, { top: 120, bottom: H - 720, width: 860, align: "center" });
    footer(ctx, t, F, "#e7cbe8", H - 120);
  },

  // Bright, modern: a tessellated panel on top, clean text below.
  tiles(ctx, t, F) {
    ctx.fillStyle = "#fbfaf6"; ctx.fillRect(0, 0, W, H);
    const ph = 600;
    ctx.fillStyle = "#0f6f73"; ctx.fillRect(0, 0, W, ph);
    lattice(ctx, 0, 0, W, ph, 170, "#13868b", "#e9a23b", "#0b5559");
    // Scalloped edge
    ctx.fillStyle = "#fbfaf6";
    for (let x = 0; x <= W + 60; x += 90) { ctx.beginPath(); ctx.arc(x, ph, 46, Math.PI, 0); ctx.fill(); }
    ctx.fillRect(0, ph, W, H - ph);
    // Basmala plate over the panel
    ctx.fillStyle = "#fbfaf6";
    ctx.beginPath(); ctx.roundRect(W / 2 - 360, 210, 720, 150, 75); ctx.fill();
    ctx.font = `58px ${F.arabic}`; ctx.fillStyle = "#0f6f73"; ctx.textAlign = "center"; ctx.direction = "rtl";
    ctx.fillText(t.basmala, W / 2, 302);
    ctx.fillStyle = "#e9a23b"; ctx.fillRect(t.ur ? W - 110 - 14 : 110, ph + 120, 14, 200);
    stack(ctx, t, F, { accent: "#0f6f73", title: "#101828", text: "#1f2937", muted: "#667085", rule: "#e9a23b" }, { top: ph + 100, bottom: H - 200, width: 800, align: "start", x: W / 2 + (t.ur ? -20 : 20) }, { basmala: false, titleSize: t.ur ? 88 : 104 });
    ctx.fillStyle = "#0f6f73"; ctx.fillRect(0, H - 150, W, 150);
    footer(ctx, t, F, "#e6f2f2", H - 62);
  },
};

/** Font families as the page registered them (next/font gives them generated names). */
export async function loadFonts(): Promise<Fonts> {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const F: Fonts = {
    display: v("--font-poster", "Georgia, serif"),
    body: v("--font-inter", "system-ui, sans-serif"),
    urdu: v("--font-noto-urdu", "serif"),
    arabic: v("--font-amiri", "serif"),
  };
  await Promise.all([
    document.fonts.load(`48px ${F.display}`, "Aa"),
    document.fonts.load(`italic 48px ${F.display}`, "Aa"),
    document.fonts.load(`700 48px ${F.body}`, "Aa"),
    document.fonts.load(`500 48px ${F.body}`, "Aa"),
    document.fonts.load(`700 48px ${F.urdu}`, "اب"),
    document.fonts.load(`48px ${F.urdu}`, "اب"),
    document.fonts.load(`48px ${F.arabic}`, "بسم"),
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
