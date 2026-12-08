"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Share2 } from "lucide-react";
import { Segmented, Sheet, toast } from "@/components/ui";
import { cleanTitle } from "@/lib/data";
import { useLang, useT, type Lang } from "@/lib/i18n";
import { loadFonts, renderPoster, TEMPLATES, type PosterInput, type TemplateId } from "@/lib/poster";

/* eslint-disable @typescript-eslint/no-explicit-any -- rows come straight from Supabase */

type Props = {
  open: boolean;
  onClose: () => void;
  ucs: any[];
  circles: any[];
  syllabus: any[];
  initial: { uc: string; circle: string; date: string; topic: string; location: string };
};

export default function PosterMaker({ open, onClose, ucs, circles, syllabus, initial }: Props) {
  const t = useT();
  const pageLang = useLang();
  const [lang, setLang] = useState<Lang>(pageLang);
  const [date, setDate] = useState(initial.date);
  const [uc, setUc] = useState(initial.uc);
  const [circle, setCircle] = useState(initial.circle);
  const [topic, setTopic] = useState(initial.topic);
  const [location, setLocation] = useState(initial.location);
  const [time, setTime] = useState("");
  const [template, setTemplate] = useState<TemplateId>("lapis");
  const [fonts, setFonts] = useState<Awaited<ReturnType<typeof loadFonts>> | null>(null);
  const [busy, setBusy] = useState(false);
  const preview = useRef<HTMLCanvasElement>(null);
  const thumbs = useRef<Record<string, HTMLCanvasElement | null>>({});

  // Mounted only while open, so the fields start from whatever the attendance page has chosen.
  useEffect(() => { loadFonts().then(setFonts); }, []);

  const ucRow = ucs.find((u) => u.id === uc);
  const circleRow = circles.find((c) => c.id === circle);
  const topicRow = syllabus.find((s) => s.id === topic);
  const ucCircles = circles.filter((c) => c.uc_id === uc);
  const ready = !!(ucRow && circleRow && date);

  const input: PosterInput | null = ready ? {
    lang, date, ucName: ucRow.name, circleName: circleRow.name, murabbi: circleRow.murabbi_name, murabbiUr: circleRow.murabbi_name_ur,
    topicNumber: topicRow?.topic_number ?? null, title: topicRow?.title ?? null, reference: topicRow?.reference ?? null, location, time,
  } : null;

  useEffect(() => {
    if (!open || !fonts || !input) return;
    if (preview.current) renderPoster(preview.current, input, template, fonts, 0.5);
    for (const tp of TEMPLATES) { const c = thumbs.current[tp.id]; if (c) renderPoster(c, input, tp.id, fonts, 0.14); }
  });

  async function exportPng(): Promise<File | null> {
    if (!input || !fonts) return null;
    const c = document.createElement("canvas");
    renderPoster(c, input, template, fonts, 1);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
    return blob ? new File([blob], `dawat-e-quran-poster-${date}.png`, { type: "image/png" }) : null;
  }

  function download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url; a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  async function share() {
    setBusy(true);
    try {
      const file = await exportPng();
      if (!file) return;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: t("Dawat-e-Quran") });
      } else {
        download(file);
        toast(t("Poster saved"));
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") toast(t("Couldn’t share the poster. Try Download."), "error");
    } finally { setBusy(false); }
  }

  async function save() {
    setBusy(true);
    const file = await exportPng();
    setBusy(false);
    if (file) { download(file); toast(t("Poster saved")); }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title={t("Make a poster")}
      subtitle={t("Invite people to your Quran circle")}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={save} disabled={!ready || busy}><Download className="h-4 w-4" /> {t("Download")}</button>
          <button type="button" className="btn btn-primary" onClick={share} disabled={!ready || busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />} {t("Share")}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="form-label">{t("Poster language")}</p>
          <Segmented label="Poster language" value={lang} onChange={setLang} options={[{ value: "en", label: "English" }, { value: "ur", label: "اردو" }]} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block"><span className="form-label">{t("Date")}</span>
            <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="block"><span className="form-label">{t("Time (optional)")}</span>
            <input type="time" className="form-input" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <label className="block sm:col-span-2"><span className="form-label">{t("Location")}</span>
            <input dir="auto" className="form-input" value={location} placeholder={t("e.g. Masjid name, street")} onChange={(e) => setLocation(e.target.value)} autoComplete="off" />
          </label>
          <label className="block"><span className="form-label">{t("Union council")}</span>
            <select className="form-input" value={uc} onChange={(e) => { setUc(e.target.value); setCircle(""); }}>
              <option value="">{t("Choose your council")}</option>
              {ucs.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </label>
          <label className="block"><span className="form-label">{t("Quran circle")}</span>
            <select className="form-input" value={circle} disabled={!uc} onChange={(e) => setCircle(e.target.value)}>
              <option value="">{uc ? t("Choose your circle") : t("Choose a council first")}</option>
              {ucCircles.map((c) => <option key={c.id} value={c.id}>{c.name}{c.murabbi_name ? ` · ${c.murabbi_name}` : ""}</option>)}
            </select>
          </label>
          <label className="block sm:col-span-2"><span className="form-label">{t("Topic")}</span>
            <select className="form-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">{t("Choose a topic (optional)")}</option>
              {syllabus.map((tp) => <option key={tp.id} value={tp.id}>{t("Topic")} {tp.topic_number}: {cleanTitle(tp.title)}</option>)}
            </select>
          </label>
        </div>

        {!ready ? (
          <p className="rounded-xl bg-fill px-4 py-6 text-center text-[15px] text-label-2">{t("Choose a council and circle to see the poster.")}</p>
        ) : (
          <>
            <div>
              <p className="form-label">{t("Template")}</p>
              <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 snap-x" role="radiogroup" aria-label={t("Template")}>
                {TEMPLATES.map((tp) => (
                  <button
                    key={tp.id}
                    type="button"
                    role="radio"
                    aria-checked={template === tp.id}
                    onClick={() => setTemplate(tp.id)}
                    className="flex-shrink-0 snap-start text-center"
                  >
                    <canvas
                      ref={(el) => { thumbs.current[tp.id] = el; }}
                      className={`block h-[150px] w-[84px] rounded-lg transition-shadow ${template === tp.id ? "ring-[3px] ring-accent ring-offset-2 ring-offset-[var(--color-surface,#fff)]" : "ring-1 ring-separator"}`}
                    />
                    <span className={`mt-1.5 block text-[13px] ${template === tp.id ? "font-semibold text-accent" : "text-label-2"}`}>{pageLang === "ur" ? tp.ur : tp.en}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-center">
              {fonts ? (
                <canvas ref={preview} className="block w-full max-w-[340px] aspect-[9/16] rounded-2xl shadow-lg" aria-label={t("Poster preview")} />
              ) : (
                <div className="w-full max-w-[340px] aspect-[9/16] rounded-2xl bg-fill grid place-items-center"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>
              )}
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
