import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  FileText,
  FolderArchive,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { DRUGS_300, DRUG_BY_ID } from '@/src/data/drugs';
import type { StudioFormatId, StudioSlide, StudioTemplateId } from '@/src/types/pharmacology';
import {
  STUDIO_FORMATS,
  STUDIO_TEMPLATES,
  buildSlidesFromDrugSection,
  exportCarouselAsZip,
  exportSlideAsPng,
  exportSlidesAsPdf,
  renderStudioSlideToCanvas,
} from '@/src/utils/studioRenderer';

interface PublishingStudioViewProps {
  initialSlides: StudioSlide[];
  onSlidesChange: (slides: StudioSlide[]) => void;
}

const ACCENT_OPTIONS: { id: StudioSlide['accentRole']; label: string; swatch: string }[] = [
  { id: 'receptor', label: 'Receptor Blue', swatch: '#0284C7' },
  { id: 'cardiac', label: 'Cardiac Red', swatch: '#DC2626' },
  { id: 'therapeutic', label: 'Therapeutic Green', swatch: '#059669' },
  { id: 'warning', label: 'Safety Amber', swatch: '#D97706' },
  { id: 'pathway', label: 'Pathway Purple', swatch: '#7C3AED' },
];

const DIAGRAM_OPTIONS: { id: StudioSlide['diagramMode']; label: string }[] = [
  { id: 'moa-flow', label: 'MOA 4-Step Cascade' },
  { id: 'receptor-grid', label: 'Receptor Signalling Grid' },
  { id: 'organ-effects', label: 'Organ System Effects' },
  { id: 'pk-bars', label: 'ADME Pharmacokinetics' },
  { id: 'healthy-diseased', label: 'Healthy vs Diseased' },
  { id: 'none', label: 'Text-Only Editorial' },
];

export function PublishingStudioView({ initialSlides, onSlidesChange }: PublishingStudioViewProps) {
  const [slides, setSlides] = useState<StudioSlide[]>(() =>
    initialSlides.length > 0 ? initialSlides : buildSlidesFromDrugSection(DRUG_BY_ID['001'], 'carousel'),
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [template, setTemplate] = useState<StudioTemplateId>('scientific-editorial');
  const [formatId, setFormatId] = useState<StudioFormatId>('x-landscape');
  const [sourceDrugId, setSourceDrugId] = useState(initialSlides[0]?.drugId || '001');
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [busyExport, setBusyExport] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync if parent pushes newly exported slides from Drug Detail
  useEffect(() => {
    if (initialSlides.length > 0) {
      setSlides(initialSlides);
      setActiveSlideIdx(0);
      setSourceDrugId(initialSlides[0].drugId);
    }
  }, [initialSlides]);

  const activeSlide = slides[activeSlideIdx] ?? slides[0];
  const activeFormat = STUDIO_FORMATS.find((f) => f.id === formatId) ?? STUDIO_FORMATS[0];

  // Exact WYSIWYG preview draw using the same Canvas 2D renderer used for exports
  useEffect(() => {
    if (!previewCanvasRef.current || !activeSlide) return;
    renderStudioSlideToCanvas(
      previewCanvasRef.current,
      activeSlide,
      template,
      formatId,
      activeSlideIdx,
      slides.length,
    );
  }, [activeSlide, template, formatId, activeSlideIdx, slides.length]);

  const commitSlides = (next: StudioSlide[]) => {
    setSlides(next);
    onSlidesChange(next);
  };

  const updateActiveSlide = (patch: Partial<StudioSlide>) => {
    const next = slides.map((s, idx) => (idx === activeSlideIdx ? { ...s, ...patch } : s));
    commitSlides(next);
  };

  const loadDrugCarousel = (id: string) => {
    const drug = DRUG_BY_ID[id];
    if (!drug) return;
    setSourceDrugId(id);
    const deck = buildSlidesFromDrugSection(drug, 'carousel');
    commitSlides(deck);
    setActiveSlideIdx(0);
  };

  const addSlide = () => {
    const base = activeSlide;
    const newSlide: StudioSlide = {
      ...base,
      id: `slide-${Date.now()}`,
      kicker: `Slide ${slides.length + 1} · Clinical Pearl`,
      title: `${base.drugName}: Key Takeaway`,
      bullets: ['Add your clinical pearl or teaching point here.'],
    };
    const next = [...slides, newSlide];
    commitSlides(next);
    setActiveSlideIdx(next.length - 1);
  };

  const duplicateSlide = () => {
    const copy: StudioSlide = { ...activeSlide, id: `slide-${Date.now()}` };
    const next = [...slides.slice(0, activeSlideIdx + 1), copy, ...slides.slice(activeSlideIdx + 1)];
    commitSlides(next);
    setActiveSlideIdx(activeSlideIdx + 1);
  };

  const deleteSlide = (idx: number) => {
    if (slides.length <= 1) return;
    const next = slides.filter((_, i) => i !== idx);
    commitSlides(next);
    setActiveSlideIdx(Math.max(0, Math.min(activeSlideIdx, next.length - 1)));
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[idx], next[target]] = [next[target], next[idx]];
    commitSlides(next);
    setActiveSlideIdx(target);
  };

  const handleExportPng = async () => {
    setBusyExport(true);
    try {
      await exportSlideAsPng(activeSlide, template, formatId, activeSlideIdx, slides.length);
      setExportStatus(`Exported Slide ${activeSlideIdx + 1} as ${activeFormat.subtitle} PNG.`);
    } finally {
      setBusyExport(false);
    }
  };

  const handleExportPdf = async () => {
    setBusyExport(true);
    try {
      await exportSlidesAsPdf(slides, template, formatId);
      setExportStatus(`Exported ${slides.length}-page high-resolution PDF (${activeFormat.label}).`);
    } finally {
      setBusyExport(false);
    }
  };

  const handleExportZip = async () => {
    setBusyExport(true);
    try {
      await exportCarouselAsZip(slides, template, formatId);
      setExportStatus(`Exported ${slides.length} PNG carousel slides packaged in a ZIP archive.`);
    } finally {
      setBusyExport(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Header & Export Actions */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-700">
            X / Social Media &amp; Teaching Deck Generator
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900">
            Pharmacology Publishing Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Turn any of the 300 lessons into crisp, high-resolution medical infographics, carousels, and A4 study
            posters — live preview matches exported PNG, PDF, and ZIP files 1:1.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyExport}
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> Download PNG
          </button>
          <button
            type="button"
            disabled={busyExport}
            onClick={handleExportZip}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-50"
          >
            <FolderArchive className="h-3.5 w-3.5" /> Carousel ZIP ({slides.length})
          </button>
          <button
            type="button"
            disabled={busyExport}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <FileText className="h-3.5 w-3.5" /> Export PDF
          </button>
        </div>
      </div>

      {exportStatus && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {exportStatus}
        </div>
      )}

      {/* Main Split Workspace: Editor Controls (Left) + Live WYSIWYG Preview (Right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Editor Controls */}
        <div className="space-y-5 lg:col-span-5">
          {/* Drug Loader */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
            <label htmlFor="studio-drug-loader" className="block font-mono text-[11px] font-semibold uppercase text-slate-500">
              Load 5-Slide X Carousel From Any of 300 Drugs
            </label>
            <div className="flex gap-2">
              <select
                id="studio-drug-loader"
                value={sourceDrugId}
                onChange={(e) => loadDrugCarousel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {DRUGS_300.map((d) => (
                  <option key={d.id} value={d.id}>
                    #{d.id} {d.genericName} ({d.contentStage === 'verified-full' ? 'Full' : 'Blueprint'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Slide Deck Manager */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-slate-500">
                <Layers className="h-3.5 w-3.5" /> Carousel Slides ({slides.length})
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={duplicateSlide}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3 w-3" /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={addSlide}
                  className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                >
                  <Plus className="h-3 w-3" /> Add Slide
                </button>
              </div>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {slides.map((s, idx) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                    idx === activeSlideIdx
                      ? 'border-sky-500 bg-sky-50/70 font-semibold text-sky-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSlideIdx(idx)}
                    className="flex-1 text-left truncate"
                  >
                    {idx + 1}. {s.title}
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move slide up"
                      className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, 1)}
                      disabled={idx === slides.length - 1}
                      aria-label="Move slide down"
                      className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSlide(idx)}
                      disabled={slides.length <= 1}
                      aria-label="Delete slide"
                      className="rounded p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Slide Content Editor */}
          {activeSlide && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
              <p className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Edit Slide {activeSlideIdx + 1} Content
              </p>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="studio-kicker" className="block font-semibold text-slate-600 mb-1">
                    Kicker / Tagline
                  </label>
                  <input
                    id="studio-kicker"
                    type="text"
                    value={activeSlide.kicker}
                    onChange={(e) => updateActiveSlide({ kicker: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="studio-diagram" className="block font-semibold text-slate-600 mb-1">
                    Visual Diagram Module
                  </label>
                  <select
                    id="studio-diagram"
                    value={activeSlide.diagramMode}
                    onChange={(e) =>
                      updateActiveSlide({ diagramMode: e.target.value as StudioSlide['diagramMode'] })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900"
                  >
                    {DIAGRAM_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="studio-title" className="block font-semibold text-slate-600 mb-1">
                  Headline Title
                </label>
                <input
                  id="studio-title"
                  type="text"
                  value={activeSlide.title}
                  onChange={(e) => updateActiveSlide({ title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-900 font-semibold"
                />
              </div>

              <div>
                <label htmlFor="studio-subtitle" className="block font-semibold text-slate-600 mb-1">
                  Subtitle / Lead Summary
                </label>
                <input
                  id="studio-subtitle"
                  type="text"
                  value={activeSlide.subtitle}
                  onChange={(e) => updateActiveSlide({ subtitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="studio-bullets" className="block font-semibold text-slate-600 mb-1">
                  Key Teaching Points (one per line)
                </label>
                <textarea
                  id="studio-bullets"
                  rows={5}
                  value={activeSlide.bullets.join('\n')}
                  onChange={(e) => updateActiveSlide({ bullets: e.target.value.split('\n') })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-900 leading-relaxed"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 items-center pt-1">
                <div>
                  <span className="block font-semibold text-slate-600 mb-1">Semantic Accent</span>
                  <div className="flex items-center gap-2">
                    {ACCENT_OPTIONS.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => updateActiveSlide({ accentRole: acc.id })}
                        aria-label={acc.label}
                        className={`h-6 w-6 rounded-full border-2 ${
                          activeSlide.accentRole === acc.id ? 'border-slate-900 scale-110' : 'border-white'
                        }`}
                        style={{ backgroundColor: acc.swatch }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="studio-scale" className="block font-semibold text-slate-600 mb-1">
                    Typography Scale ({Math.round(activeSlide.fontScale * 100)}%)
                  </label>
                  <input
                    id="studio-scale"
                    type="range"
                    min="0.85"
                    max="1.15"
                    step="0.05"
                    value={activeSlide.fontScale}
                    onChange={(e) => updateActiveSlide({ fontScale: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Format/Template Switcher + Exact WYSIWYG Live Canvas Preview */}
        <div className="space-y-4 lg:col-span-7">
          {/* Format & Template Selector Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Export Format ({activeFormat.subtitle})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {STUDIO_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setFormatId(fmt.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      formatId === fmt.id
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <span className="block font-mono text-[11px] font-semibold uppercase text-slate-500 mb-2">
                6 Visual Design Templates
              </span>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {STUDIO_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplate(tpl.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                      template === tpl.id
                        ? 'border-sky-600 bg-sky-50 font-semibold text-sky-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Exact Live Canvas Preview */}
          <div className="rounded-2xl border border-slate-200 bg-slate-100/80 p-4 sm:p-6 flex flex-col items-center justify-center">
            <canvas
              ref={previewCanvasRef}
              aria-label={`Live preview of slide ${activeSlideIdx + 1}: ${activeSlide?.title}`}
              className="max-h-[600px] w-auto max-w-full rounded-xl shadow-md border border-slate-200 bg-white"
            />
            <p className="mt-3 font-mono text-[11px] text-slate-500">
              WYSIWYG Canvas Preview · Native Export Resolution: {activeFormat.width} × {activeFormat.height} px
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
