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
    circleLine: circle,
    ucName: p.ucName,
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

type Palette = {
  accent: string; title: string; text: string; muted: string; rule: string;
  panel: string; panelLine: string; iconBg: string;
};
type Box = { top: number; bottom: number; width: number; align: "center" | "start"; x?: number };
type Item = { h: number; draw: (y: number) => void };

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

function stack(ctx: Ctx, t: Text, F: Fonts, P: Palette, box: Box, opts: { basmala?: boolean; titleSize?: number } = {}) {
  const rtl = t.ur;
  const cx = box.x ?? W / 2;
  const left = cx - box.width / 2;
  const right = left + box.width;
  const align: CanvasTextAlign = box.align === "center" ? "center" : rtl ? "right" : "left";
  const anchorX = box.align === "center" ? cx : rtl ? right : left;
  // Nastaliq and Arabic need much taller lines than Latin.
  // Line boxes come from the glyphs' real ink (Nastaliq reaches far above and below the em box),
  // so Urdu lines never collide whatever Nastaliq face the phone uses.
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
    ctx.direction = isArabicScript(s) ? "rtl" : "ltr";
    let asc = 0, desc = 0;
    for (const l of lines) {
      const m = ctx.measureText(l);
      asc = Math.max(asc, m.actualBoundingBoxAscent);
      desc = Math.max(desc, m.actualBoundingBoxDescent);
    }
    // Never tighter than normal type: keeps short Latin lines (no ascenders/descenders) evenly spaced.
    const arab = isArabicScript(s);
    asc = Math.max(asc, sz * (arab ? 0.9 : 0.8));
    desc = Math.max(desc, sz * (arab ? 0.45 : 0.24));
    const lead = sz * (arab ? 0.3 : 0.18);
    const step = asc + desc + lead;
    // h = ink of every line plus the gaps between them, padded so neighbours never touch.
    return { lines, sz, f, asc, step, h: lines.length * step - lead + sz * 0.12 };
  };
  const drawLines = (r: ReturnType<typeof fit>, x: number, y: number, a: CanvasTextAlign, color: string, s: string) => {
    ctx.font = r.f; ctx.fillStyle = color; ctx.textAlign = a; ctx.textBaseline = "alphabetic";
    ctx.direction = isArabicScript(s) ? "rtl" : "ltr";
    r.lines.forEach((l, i) => ctx.fillText(l, x, y + r.sz * 0.06 + r.asc + i * r.step));
  };
  const text = (s: string, font: string, size: number, color: string, maxLines: number, minSize = size * 0.7): Item | null => {
    if (!s) return null;
    const r = fit(s, font, size, box.width, maxLines, minSize);
    return { h: r.h, draw: (y) => drawLines(r, anchorX, y, align, color, s) };
  };
  const gap = (h: number): Item => ({ h, draw: () => {} });

  // Surah reference in an outlined pill.
  const refChip = (k: number): Item | null => {
    if (!t.refLine) return null;
    const font = t.ur ? `{s}px ${F.urdu}` : `600 {s}px ${F.body}`;
    const r = fit(t.refLine, font, (t.ur ? 46 : 42) * k, box.width - 80 * k, 1, 28 * k);
    ctx.font = r.f;
    const tw = Math.min(ctx.measureText(r.lines[0] ?? "").width, box.width - 80 * k);
    const ph = r.h + 22 * k, pw = tw + 72 * k;
    const px = box.align === "center" ? cx - pw / 2 : rtl ? right - pw : left;
    return {
      h: ph,
      draw: (y) => {
        ctx.beginPath(); ctx.roundRect(px, y, pw, ph, ph / 2);
        ctx.fillStyle = P.iconBg; ctx.fill();
        ctx.strokeStyle = P.rule; ctx.lineWidth = 2.5; ctx.stroke();
        drawLines(r, px + pw / 2, y + 11 * k, "center", P.accent, t.refLine);
      },
    };
  };

  // When / where / which circle, each with an icon and a small label.
  const panel = (k: number): Item => {
    const pad = 40 * k, icon = 84 * k, between = 28 * k;
    const textW = box.width - pad * 2 - icon - between;
    const rows = [
      { icon: "cal", label: t.ur ? "تاریخ" : "Date", value: t.date, sub: "", sub2: "" },
      ...(t.place ? [{ icon: "pin", label: t.ur ? "مقام" : "Venue", value: t.place, sub: "", sub2: "" }] : []),
      { icon: "people", label: t.ur ? "حلقہ" : "Circle", value: t.circleLine, sub: t.ucName, sub2: t.murabbi },
    ].map((row) => {
      const vf = isArabicScript(row.value) ? `700 {s}px ${F.urdu}` : `700 {s}px ${F.body}`;
      const label = fit(row.label, t.ur ? `{s}px ${F.urdu}` : `600 {s}px ${F.body}`, (t.ur ? 32 : 28) * k, textW, 1, 20 * k);
      const value = fit(row.value, vf, (isArabicScript(row.value) ? 46 : 44) * k, textW, 2, 30 * k);
      const small = (x: string) => (x ? fit(x, isArabicScript(x) ? `{s}px ${F.urdu}` : `500 {s}px ${F.body}`, 32 * k, textW, 1, 22 * k) : null);
      const sub = small(row.sub), sub2 = small(row.sub2);
      const h = label.h + 6 * k + value.h + (sub ? sub.h : 0) + (sub2 ? sub2.h : 0);
      return { ...row, labelR: label, valueR: value, subR: sub, sub2R: sub2, h: Math.max(h, icon) };
    });
    const rowGap = 30 * k;
    const total = pad * 2 + rows.reduce((s2, r) => s2 + r.h, 0) + rowGap * (rows.length - 1);
    return {
      h: total,
      draw: (y) => {
        ctx.beginPath(); ctx.roundRect(left, y, box.width, total, 36 * k);
        ctx.fillStyle = P.panel; ctx.fill();
        ctx.strokeStyle = P.panelLine; ctx.lineWidth = 2; ctx.stroke();
        let ry = y + pad;
        rows.forEach((r, i) => {
          const iconX = rtl ? right - pad - icon / 2 : left + pad + icon / 2;
          const iy = ry + icon / 2;
          ctx.fillStyle = P.iconBg; ctx.beginPath(); ctx.arc(iconX, iy, icon / 2, 0, Math.PI * 2); ctx.fill();
          if (r.icon === "cal") calendarIcon(ctx, iconX, iy, icon * 0.55, P.accent);
          else if (r.icon === "pin") pin(ctx, iconX, iy, icon * 0.62, P.accent);
          else peopleIcon(ctx, iconX, iy, icon * 0.62, P.accent);
          const tx = rtl ? right - pad - icon - between : left + pad + icon + between;
          const a: CanvasTextAlign = rtl ? "right" : "left";
          let ty = ry;
          drawLines(r.labelR, tx, ty, a, P.muted, r.label); ty += r.labelR.h + 6 * k;
          drawLines(r.valueR, tx, ty, a, P.text, r.value); ty += r.valueR.h;
          if (r.subR) { drawLines(r.subR, tx, ty, a, P.muted, r.sub); ty += r.subR.h; }
          if (r.sub2R) drawLines(r.sub2R, tx, ty, a, P.muted, r.sub2);
          ry += r.h;
          if (i < rows.length - 1) {
            ctx.strokeStyle = P.panelLine; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(rtl ? left + pad : tx, ry + rowGap / 2); ctx.lineTo(rtl ? tx : right - pad, ry + rowGap / 2); ctx.stroke();
            ry += rowGap;
          }
        });
      },
    };
  };

  const build = (k: number) => {
    const titleSize = (opts.titleSize ?? (t.ur ? 112 : 128)) * k;
    return [
      opts.basmala !== false ? text(t.basmala, `{s}px ${F.quran}`, 88 * k, P.accent, 1, 56 * k) : null,
      opts.basmala !== false ? gap(26 * k) : null,
      text(t.topicLabel ? `${t.kicker} · ${t.topicLabel}` : t.kicker, t.ur ? `700 {s}px ${F.urdu}` : `700 {s}px ${F.body}`, (t.ur ? 46 : 42) * k, P.accent, 1, 30 * k),
      gap((t.ur ? 60 : 22) * k),
      text(t.title, t.ur ? `700 {s}px ${F.urdu}` : `{s}px ${F.display}`, titleSize, P.title, t.ur ? 2 : 3, titleSize * 0.55),
      gap(22 * k),
      refChip(k),
      gap(46 * k),
      panel(k),
      gap(46 * k),
      text(t.invite, t.ur ? `700 {s}px ${F.urdu}` : `italic {s}px ${F.display}`, (t.ur ? 58 : 56) * k, P.accent, 2, 36 * k),
    ].filter(Boolean) as Item[];
  };

  // Shrink everything together until it fits the template's space.
  const avail = box.bottom - box.top;
  let items = build(1);
  for (let k = 0.96; k >= 0.64 && items.reduce((s2, i) => s2 + i.h, 0) > avail; k -= 0.04) items = build(k);
  const total = items.reduce((s2, i) => s2 + i.h, 0);
  let y = box.top + Math.max(0, (avail - total) / 2);
  for (const i of items) { i.draw(y); y += i.h; }
}

function footer(ctx: Ctx, t: Text, F: Fonts, color: string, y: number) {
  ctx.font = t.ur ? `38px ${F.urdu}` : `500 32px ${F.body}`;
  ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.direction = t.ur ? "rtl" : "ltr";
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
    stack(ctx, t, F, { accent: "#e8c372", title: "#ffffff", text: "#ffffff", muted: "#b3bedf", rule: "rgba(232,195,114,.6)", panel: "rgba(255,255,255,.07)", panelLine: "rgba(232,195,114,.28)", iconBg: "rgba(232,195,114,.14)" }, { top: 330, bottom: H - 190, width: 860, align: "center" });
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
    stack(ctx, t, F, { accent: "#e6c36a", title: "#fdf8ea", text: "#ffffff", muted: "#b5d3c7", rule: "rgba(230,195,106,.6)", panel: "rgba(0,0,0,.18)", panelLine: "rgba(230,195,106,.3)", iconBg: "rgba(230,195,106,.15)" }, { top: 400, bottom: H - 210, width: 760, align: "center" });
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
    ctx.font = `80px ${F.quran}`; ctx.fillStyle = "#f3d58a"; ctx.textAlign = "center"; ctx.direction = "rtl";
    ctx.textBaseline = "middle"; ctx.fillText(t.basmala, W / 2, cy + 4);
    stack(ctx, t, F, { accent: "#8a5e0c", title: "#14244d", text: "#14244d", muted: "#5d6478", rule: "#c79a3b", panel: "rgba(29,58,122,.05)", panelLine: "rgba(199,154,59,.55)", iconBg: "rgba(199,154,59,.16)" }, { top: 450, bottom: H - 250, width: 740, align: "center" }, { basmala: false });
    footer(ctx, t, F, "#5d6478", H - m - bw - 60);
  },

  // Sunrise over domes and minarets.
  dawn(ctx, t, F) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1f2366"); g.addColorStop(0.42, "#6b3d8f"); g.addColorStop(0.68, "#d0647a"); g.addColorStop(0.86, "#f3a35a"); g.addColorStop(1, "#f7c46c");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Sun
    const sy = H - 360;
    const sg = ctx.createRadialGradient(W / 2, sy, 30, W / 2, sy, 420);
    sg.addColorStop(0, "rgba(255,236,190,.95)"); sg.addColorStop(0.35, "rgba(255,210,140,.55)"); sg.addColorStop(1, "rgba(255,210,140,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, sy - 420, W, 840);
    // Skyline silhouette
    ctx.fillStyle = "#2a1640";
    const base = H - 230;
    ctx.fillRect(0, base, W, H - base);
    const dome = (x: number, r: number) => { ctx.beginPath(); ctx.ellipse(x, base - 10, r, r * 1.15, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 3, base - 10 - r * 1.15 - 46, 6, 46); ctx.beginPath(); ctx.arc(x, base - 10 - r * 1.15 - 54, 9, 0, Math.PI * 2); ctx.fill(); };
    const minaret = (x: number, h: number) => { ctx.fillRect(x - 18, base - h, 36, h); ctx.fillRect(x - 28, base - h * 0.7, 56, 14); ctx.beginPath(); ctx.moveTo(x - 20, base - h); ctx.lineTo(x, base - h - 70); ctx.lineTo(x + 20, base - h); ctx.fill(); };
    ctx.fillRect(270, base - 90, 540, 90);
    dome(W / 2, 130); dome(330, 64); dome(W - 330, 64);
    minaret(150, 250); minaret(W - 150, 250);
    stack(ctx, t, F, { accent: "#ffd79a", title: "#ffffff", text: "#ffffff", muted: "#f3d9e6", rule: "rgba(255,215,154,.7)", panel: "rgba(31,20,70,.32)", panelLine: "rgba(255,215,154,.35)", iconBg: "rgba(255,215,154,.16)" }, { top: 100, bottom: H - 590, width: 880, align: "center" });
    footer(ctx, t, F, "#e7cbe8", H - 120);
  },

  // Bright, modern: a tessellated panel on top, clean text below.
  tiles(ctx, t, F) {
    ctx.fillStyle = "#fbfaf6"; ctx.fillRect(0, 0, W, H);
    const ph = 450;
    ctx.fillStyle = "#0f6f73"; ctx.fillRect(0, 0, W, ph);
    lattice(ctx, 0, 0, W, ph, 170, "#13868b", "#e9a23b", "#0b5559");
    // Scalloped edge
    ctx.fillStyle = "#fbfaf6";
    for (let x = 0; x <= W + 60; x += 90) { ctx.beginPath(); ctx.arc(x, ph, 46, Math.PI, 0); ctx.fill(); }
    ctx.fillRect(0, ph, W, H - ph);
    // Basmala plate over the panel
    ctx.fillStyle = "#fbfaf6";
    ctx.beginPath(); ctx.roundRect(W / 2 - 380, 150, 760, 150, 75); ctx.fill();
    ctx.font = `78px ${F.quran}`; ctx.fillStyle = "#0f6f73"; ctx.textAlign = "center"; ctx.direction = "rtl";
    ctx.textBaseline = "middle"; ctx.fillText(t.basmala, W / 2, 228);
    stack(ctx, t, F, { accent: "#0f6f73", title: "#101828", text: "#101828", muted: "#667085", rule: "#e9a23b", panel: "#ffffff", panelLine: "rgba(15,111,115,.18)", iconBg: "rgba(15,111,115,.1)" }, { top: ph + 70, bottom: H - 190, width: 880, align: "start" }, { basmala: false });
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
