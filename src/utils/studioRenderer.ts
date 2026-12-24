import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import type { DrugRecord, StudioFormatId, StudioSlide, StudioTemplateId } from '@/src/types/pharmacology';

export interface StudioFormatMeta {
  id: StudioFormatId;
  label: string;
  subtitle: string;
  width: number;
  height: number;
}

export const STUDIO_FORMATS: StudioFormatMeta[] = [
  { id: 'x-landscape', label: 'X Post Landscape', subtitle: '1600 × 900 px', width: 1600, height: 900 },
  { id: 'x-portrait', label: 'X Post Portrait', subtitle: '1080 × 1350 px', width: 1080, height: 1350 },
  { id: 'square', label: 'Square Infographic', subtitle: '1080 × 1080 px', width: 1080, height: 1080 },
  { id: 'a4-poster', label: 'A4 Study Poster', subtitle: '2480 × 3508 px', width: 2480, height: 3508 },
];

export const STUDIO_TEMPLATES: { id: StudioTemplateId; label: string; summary: string }[] = [
  { id: 'scientific-editorial', label: 'Scientific Editorial', summary: 'Alabaster journal page with Fraunces serif hierarchy' },
  { id: 'minimal-infographic', label: 'Minimal Medical Infographic', summary: 'Clean clinical white with sharp semantic dividers' },
  { id: 'hand-drawn-notes', label: 'Hand-Drawn Study Notes', summary: 'Warm cream dot-grid notebook with sketch borders' },
  { id: 'clinical-textbook', label: 'Clinical Textbook Summary', summary: 'Structured academic two-zone monograph layout' },
  { id: 'modern-carousel', label: 'Modern Social Carousel', summary: 'High-contrast deep navy slate deck for X feeds' },
  { id: 'anatomical-pathway', label: 'Anatomical & Pathway Focus', summary: 'Blueprint grid highlighting signalling cascades' },
];

const ACCENT_HEX: Record<StudioSlide['accentRole'], { primary: string; soft: string; darkText: string }> = {
  receptor: { primary: '#0284C7', soft: '#E0F2FE', darkText: '#075985' },
  cardiac: { primary: '#DC2626', soft: '#FEE2E2', darkText: '#991B1B' },
  therapeutic: { primary: '#059669', soft: '#D1FAE5', darkText: '#065F46' },
  warning: { primary: '#D97706', soft: '#FEF3C7', darkText: '#92400E' },
  pathway: { primary: '#7C3AED', soft: '#EDE9FE', darkText: '#5B21B6' },
};

function getThemeColors(template: StudioTemplateId, accentRole: StudioSlide['accentRole']) {
  const accent = ACCENT_HEX[accentRole];
  if (template === 'modern-carousel') {
    return {
      bg: '#0F172A',
      cardBg: '#1E293B',
      border: '#334155',
      ink: '#F8FAFC',
      muted: '#CBD5E1',
      accent: accent.primary,
      accentSoft: 'rgba(255,255,255,0.08)',
      accentText: '#F8FAFC',
      gridColor: 'rgba(148,163,184,0.12)',
    };
  }
  if (template === 'hand-drawn-notes') {
    return {
      bg: '#FBF8F1',
      cardBg: '#FFFFFF',
      border: '#D6CFC2',
      ink: '#1E293B',
      muted: '#475569',
      accent: accent.primary,
      accentSoft: accent.soft,
      accentText: accent.darkText,
      gridColor: 'rgba(100,116,139,0.22)',
    };
  }
  if (template === 'anatomical-pathway') {
    return {
      bg: '#F4F8FB',
      cardBg: '#FFFFFF',
      border: '#CBD5E1',
      ink: '#0F172A',
      muted: '#334155',
      accent: accent.primary,
      accentSoft: accent.soft,
      accentText: accent.darkText,
      gridColor: 'rgba(2,132,199,0.09)',
    };
  }
  return {
    bg: template === 'scientific-editorial' ? '#F8FAFC' : '#FFFFFF',
    cardBg: '#FFFFFF',
    border: '#E2E8F0',
    ink: '#0F172A',
    muted: '#475569',
    accent: accent.primary,
    accentSoft: accent.soft,
    accentText: accent.darkText,
    gridColor: 'rgba(148,163,184,0.12)',
  };
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawEmbeddedDiagram(
  ctx: CanvasRenderingContext2D,
  slide: StudioSlide,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: ReturnType<typeof getThemeColors>,
  u: number,
) {
  if (slide.diagramMode === 'none') return;

  drawRoundedRect(ctx, x, y, w, h, 14 * u);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = Math.max(1.5, 2 * u);
  ctx.stroke();

  const pad = 22 * u;
  ctx.fillStyle = theme.accent;
  ctx.font = `700 ${Math.round(14 * u)}px "IBM Plex Mono", monospace`;
  const diagramHeading =
    slide.diagramMode === 'moa-flow'
      ? 'MECHANISM CASCADE'
      : slide.diagramMode === 'receptor-grid'
      ? 'RECEPTOR SIGNALLING MAP'
      : slide.diagramMode === 'pk-bars'
      ? 'PHARMACOKINETIC PROFILE'
      : slide.diagramMode === 'organ-effects'
      ? 'ORGAN SYSTEM RESPONSES'
      : 'HEALTHY VS DISEASED';
  ctx.fillText(diagramHeading, x + pad, y + pad + 12 * u);

  const innerX = x + pad;
  const innerY = y + pad + 30 * u;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2 - 34 * u;

  if (slide.diagramMode === 'moa-flow') {
    const stages = [
      { step: '01', title: 'Drug Binding', detail: slide.drugName },
      { step: '02', title: 'Target Modulation', detail: slide.bullets[0]?.slice(0, 56) || 'Receptor / Enzyme interaction' },
      { step: '03', title: 'Intracellular Signal', detail: slide.bullets[1]?.slice(0, 56) || 'Second messenger / ion shift' },
      { step: '04', title: 'Clinical Outcome', detail: slide.bullets[2]?.slice(0, 56) || 'Physiological restoration' },
    ];
    const rowH = (innerH - 3 * 14 * u) / 4;
    stages.forEach((st, idx) => {
      const ry = innerY + idx * (rowH + 14 * u);
      drawRoundedRect(ctx, innerX, ry, innerW, rowH, 10 * u);
      ctx.fillStyle = idx === 3 ? theme.accentSoft : theme.bg;
      ctx.fill();
      ctx.strokeStyle = idx === 3 ? theme.accent : theme.border;
      ctx.lineWidth = Math.max(1, 1.5 * u);
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.font = `700 ${Math.round(14 * u)}px "IBM Plex Mono", monospace`;
      ctx.fillText(st.step, innerX + 14 * u, ry + rowH * 0.42);

      ctx.fillStyle = theme.ink;
      ctx.font = `700 ${Math.round(17 * u)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(st.title, innerX + 52 * u, ry + rowH * 0.42);

      ctx.fillStyle = theme.muted;
      ctx.font = `500 ${Math.round(14 * u)}px "Plus Jakarta Sans", sans-serif`;
      const trimmed = st.detail.length > 48 ? `${st.detail.slice(0, 47)}…` : st.detail;
      ctx.fillText(trimmed, innerX + 52 * u, ry + rowH * 0.76);

      if (idx < 3) {
        const ax = innerX + 24 * u;
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = Math.max(1.5, 2 * u);
        ctx.beginPath();
        ctx.moveTo(ax, ry + rowH + 2 * u);
        ctx.lineTo(ax, ry + rowH + 12 * u);
        ctx.stroke();
      }
    });
  } else if (slide.diagramMode === 'receptor-grid') {
    const cards = [
      { label: 'α₁ (Gq)', effect: 'Vasoconstriction · ↑ BP', color: '#0284C7' },
      { label: 'α₂ (Gi)', effect: '↓ Sympathetic NA · ↓ Insulin', color: '#7C3AED' },
      { label: 'β₁ (Gs)', effect: '↑ HR · ↑ Contractility · ↑ Renin', color: '#DC2626' },
      { label: 'β₂ (Gs)', effect: 'Bronchodilation · ↓ Mast Cell', color: '#059669' },
    ];
    const gap = 14 * u;
    const cw = (innerW - gap) / 2;
    const ch = (innerH - gap) / 2;
    cards.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = innerX + col * (cw + gap);
      const cy = innerY + row * (ch + gap);
      drawRoundedRect(ctx, cx, cy, cw, ch, 10 * u);
      ctx.fillStyle = theme.bg;
      ctx.fill();
      ctx.strokeStyle = c.color;
      ctx.lineWidth = Math.max(1.5, 2 * u);
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.font = `700 ${Math.round(18 * u)}px "IBM Plex Mono", monospace`;
      ctx.fillText(c.label, cx + 14 * u, cy + 32 * u);

      ctx.fillStyle = theme.ink;
      ctx.font = `500 ${Math.round(15 * u)}px "Plus Jakarta Sans", sans-serif`;
      const lines = wrapText(ctx, c.effect, cw - 28 * u);
      lines.slice(0, 3).forEach((ln, li) => {
        ctx.fillText(ln, cx + 14 * u, cy + (58 + li * 20) * u);
      });
    });
  } else if (slide.diagramMode === 'pk-bars') {
    const rows = [
      { label: 'Absorption / Route', pct: 0.85, color: '#0284C7' },
      { label: 'Distribution / Tissue', pct: 0.72, color: '#7C3AED' },
      { label: 'Hepatic Metabolism', pct: 0.65, color: '#D97706' },
      { label: 'Renal Clearance', pct: 0.78, color: '#059669' },
    ];
    const stepH = innerH / rows.length;
    rows.forEach((r, idx) => {
      const ry = innerY + idx * stepH + 8 * u;
      ctx.fillStyle = theme.ink;
      ctx.font = `600 ${Math.round(15 * u)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(r.label, innerX, ry + 14 * u);

      const barY = ry + 26 * u;
      const barH = Math.max(12 * u, stepH * 0.24);
      drawRoundedRect(ctx, innerX, barY, innerW, barH, barH / 2);
      ctx.fillStyle = theme.bg;
      ctx.fill();

      drawRoundedRect(ctx, innerX, barY, innerW * r.pct, barH, barH / 2);
      ctx.fillStyle = r.color;
      ctx.fill();
    });
  } else if (slide.diagramMode === 'organ-effects') {
    const organs = [
      { organ: 'HEART', note: 'Rate · Rhythm · Inotropy', color: '#DC2626' },
      { organ: 'AIRWAYS', note: 'Bronchial Tone · Secretions', color: '#059669' },
      { organ: 'VESSELS', note: 'SVR · Preload · Afterload', color: '#0284C7' },
      { organ: 'KIDNEYS', note: 'GFR · RAAS · K⁺ Balance', color: '#7C3AED' },
      { organ: 'CNS / METABOLIC', note: 'Glucose · K⁺ Shift · Alertness', color: '#D97706' },
    ];
    const rowH = (innerH - 4 * 10 * u) / 5;
    organs.forEach((o, idx) => {
      const ry = innerY + idx * (rowH + 10 * u);
      drawRoundedRect(ctx, innerX, ry, innerW, rowH, 8 * u);
      ctx.fillStyle = theme.bg;
      ctx.fill();
      ctx.fillStyle = o.color;
      ctx.fillRect(innerX + 10 * u, ry + rowH * 0.22, 6 * u, rowH * 0.56);

      ctx.font = `700 ${Math.round(13 * u)}px "IBM Plex Mono", monospace`;
      ctx.fillText(o.organ, innerX + 26 * u, ry + rowH * 0.44);

      ctx.fillStyle = theme.muted;
      ctx.font = `500 ${Math.round(14 * u)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(o.note, innerX + 26 * u, ry + rowH * 0.78);
    });
  } else if (slide.diagramMode === 'healthy-diseased') {
    const gap = 14 * u;
    const colW = (innerW - gap) / 2;
    drawRoundedRect(ctx, innerX, innerY, colW, innerH, 10 * u);
    ctx.fillStyle = '#ECFDF5';
    ctx.fill();
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = Math.max(1.5, 2 * u);
    ctx.stroke();

    ctx.fillStyle = '#065F46';
    ctx.font = `700 ${Math.round(16 * u)}px "IBM Plex Mono", monospace`;
    ctx.fillText('HEALTHY STATE', innerX + 14 * u, innerY + 30 * u);
    ctx.font = `500 ${Math.round(15 * u)}px "Plus Jakarta Sans", sans-serif`;
    const hLines = wrapText(ctx, 'Balanced receptor tone, normal perfusion, intact homeostasis & physiological reserve.', colW - 28 * u);
    hLines.forEach((ln, idx) => ctx.fillText(ln, innerX + 14 * u, innerY + (60 + idx * 22) * u));

    drawRoundedRect(ctx, innerX + colW + gap, innerY, colW, innerH, 10 * u);
    ctx.fillStyle = '#FEF2F2';
    ctx.fill();
    ctx.strokeStyle = '#DC2626';
    ctx.stroke();

    ctx.fillStyle = '#991B1B';
    ctx.font = `700 ${Math.round(16 * u)}px "IBM Plex Mono", monospace`;
    ctx.fillText('DISEASED STATE', innerX + colW + gap + 14 * u, innerY + 30 * u);
    ctx.font = `500 ${Math.round(15 * u)}px "Plus Jakarta Sans", sans-serif`;
    const dLines = wrapText(ctx, 'Pathological dysregulation corrected selectively by targeted drug pharmacology.', colW - 28 * u);
    dLines.forEach((ln, idx) => ctx.fillText(ln, innerX + colW + gap + 14 * u, innerY + (60 + idx * 22) * u));
  }
}

export function renderStudioSlideToCanvas(
  canvas: HTMLCanvasElement,
  slide: StudioSlide,
  template: StudioTemplateId,
  formatId: StudioFormatId,
  slideIndex = 0,
  totalSlides = 1,
) {
  const format = STUDIO_FORMATS.find((f) => f.id === formatId) ?? STUDIO_FORMATS[0];
  canvas.width = format.width;
  canvas.height = format.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = format.width;
  const H = format.height;
  const u = Math.min(W, H) / 900; // responsive unit scaling
  const fs = slide.fontScale || 1;
  const theme = getThemeColors(template, slide.accentRole);

  // 1. Background fill
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Template texture / subtle structural ornament
  if (template === 'hand-drawn-notes') {
    ctx.fillStyle = theme.gridColor;
    const step = 30 * u;
    for (let gx = step; gx < W; gx += step) {
      for (let gy = step; gy < H; gy += step) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.5 * u, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (template === 'anatomical-pathway') {
    ctx.strokeStyle = theme.gridColor;
    ctx.lineWidth = Math.max(1, 1 * u);
    const step = 48 * u;
    for (let gx = 0; gx < W; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 0; gy < H; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
  }

  // Top semantic stripe
  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, W, 12 * u);

  const marginX = 64 * u;
  const marginTop = 58 * u;
  const footerH = 66 * u;
  const contentW = W - marginX * 2;

  // Header metadata line
  ctx.fillStyle = theme.accent;
  ctx.font = `700 ${Math.round(18 * u * fs)}px "IBM Plex Mono", monospace`;
  ctx.fillText(slide.kicker.toUpperCase(), marginX, marginTop + 16 * u);

  if (totalSlides > 1) {
    const counterText = `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`;
    ctx.fillStyle = theme.muted;
    ctx.font = `600 ${Math.round(18 * u)}px "IBM Plex Mono", monospace`;
    const cw = ctx.measureText(counterText).width;
    ctx.fillText(counterText, W - marginX - cw, marginTop + 16 * u);
  }

  // Title
  const titleFontFamily =
    template === 'scientific-editorial' || template === 'clinical-textbook'
      ? '"Fraunces", Georgia, serif'
      : '"Plus Jakarta Sans", sans-serif';
  const titleSize = Math.round((W > H ? 52 : 48) * u * fs);
  ctx.fillStyle = theme.ink;
  ctx.font = `700 ${titleSize}px ${titleFontFamily}`;
  const titleLines = wrapText(ctx, slide.title, contentW);
  let cursorY = marginTop + 28 * u + titleSize;
  titleLines.slice(0, 2).forEach((ln) => {
    ctx.fillText(ln, marginX, cursorY);
    cursorY += titleSize * 1.14;
  });

  // Subtitle
  const subSize = Math.round(23 * u * fs);
  ctx.fillStyle = theme.muted;
  ctx.font = `500 ${subSize}px "Plus Jakarta Sans", sans-serif`;
  const subLines = wrapText(ctx, slide.subtitle, contentW);
  cursorY += 4 * u;
  subLines.slice(0, 2).forEach((ln) => {
    ctx.fillText(ln, marginX, cursorY);
    cursorY += subSize * 1.35;
  });

  // Rule divider
  cursorY += 10 * u;
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = Math.max(1.5, 2 * u);
  ctx.beginPath();
  ctx.moveTo(marginX, cursorY);
  ctx.lineTo(W - marginX, cursorY);
  ctx.stroke();

  const bodyTop = cursorY + 28 * u;
  const bodyBottom = H - footerH - 22 * u;
  const bodyH = Math.max(160 * u, bodyBottom - bodyTop);

  const isLandscape = W > H * 1.15;
  const hasDiagram = slide.diagramMode !== 'none';

  let bulletX = marginX;
  let bulletY = bodyTop;
  let bulletW = contentW;
  let bulletMaxY = bodyBottom;

  if (hasDiagram && isLandscape) {
    const gap = 36 * u;
    bulletW = contentW * 0.56;
    const diagX = marginX + bulletW + gap;
    const diagW = contentW - bulletW - gap;
    drawEmbeddedDiagram(ctx, slide, diagX, bodyTop, diagW, bodyH, theme, u);
  } else if (hasDiagram) {
    const diagH = Math.min(bodyH * 0.44, 420 * u);
    const diagY = bodyBottom - diagH;
    bulletMaxY = diagY - 24 * u;
    drawEmbeddedDiagram(ctx, slide, marginX, diagY, contentW, diagH, theme, u);
  }

  // Draw structured key takeaways / bullets
  const bulletFontSize = Math.round((isLandscape ? 23 : 24) * u * fs);
  const bulletLineH = bulletFontSize * 1.42;
  let by = bulletY;

  slide.bullets.filter((b) => b.trim().length > 0).forEach((bullet, idx) => {
    if (by + bulletLineH > bulletMaxY) return;
    const numStr = `${String(idx + 1).padStart(2, '0')}`;
    const numBoxW = 40 * u;

    // Subtle step number marker
    drawRoundedRect(ctx, bulletX, by - bulletFontSize * 0.78, 32 * u, 28 * u, 6 * u);
    ctx.fillStyle = theme.accentSoft;
    ctx.fill();

    ctx.fillStyle = theme.accentText;
    ctx.font = `700 ${Math.round(14 * u)}px "IBM Plex Mono", monospace`;
    ctx.fillText(numStr, bulletX + 7 * u, by - bulletFontSize * 0.16);

    ctx.fillStyle = theme.ink;
    ctx.font = `500 ${bulletFontSize}px "Plus Jakarta Sans", sans-serif`;
    const wrapped = wrapText(ctx, bullet, bulletW - numBoxW - 6 * u);
    wrapped.slice(0, 3).forEach((ln) => {
      if (by > bulletMaxY) return;
      ctx.fillText(ln, bulletX + numBoxW + 6 * u, by);
      by += bulletLineH;
    });
    by += 16 * u;
  });

  // Footer band
  const footerY = H - footerH;
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = Math.max(1, 1.5 * u);
  ctx.beginPath();
  ctx.moveTo(marginX, footerY);
  ctx.lineTo(W - marginX, footerY);
  ctx.stroke();

  ctx.fillStyle = theme.ink;
  ctx.font = `700 ${Math.round(16 * u)}px "IBM Plex Mono", monospace`;
  ctx.fillText('PHARMACOLOGY MASTERY 300', marginX, footerY + 40 * u);

  const rightFooter = slide.footerNote || 'Understand the mechanism. Master the medicine.';
  ctx.fillStyle = theme.muted;
  ctx.font = `500 ${Math.round(16 * u)}px "Plus Jakarta Sans", sans-serif`;
  const rfw = ctx.measureText(rightFooter).width;
  ctx.fillText(rightFooter, W - marginX - rfw, footerY + 40 * u);
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function exportSlideAsPng(
  slide: StudioSlide,
  template: StudioTemplateId,
  formatId: StudioFormatId,
  slideIndex = 0,
  totalSlides = 1,
): Promise<void> {
  const canvas = document.createElement('canvas');
  renderStudioSlideToCanvas(canvas, slide, template, formatId, slideIndex, totalSlides);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
  if (!blob) return;
  const safeName = `${slide.drugId}_${slide.drugName}_${slide.kicker}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  triggerBlobDownload(blob, `${safeName}_${formatId}.png`);
}

export async function exportCarouselAsZip(
  slides: StudioSlide[],
  template: StudioTemplateId,
  formatId: StudioFormatId,
): Promise<void> {
  const zip = new JSZip();
  const canvas = document.createElement('canvas');

  for (let i = 0; i < slides.length; i++) {
    renderStudioSlideToCanvas(canvas, slides[i], template, formatId, i, slides.length);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
    if (blob) {
      const slug = slides[i].kicker.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      zip.file(`${String(i + 1).padStart(2, '0')}_${slides[i].drugId}_${slug}.png`, blob);
    }
  }

  const content = await zip.generateAsync({ type: 'blob' });
  const lead = (slides[0]?.drugName || 'pharmacology_deck').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerBlobDownload(content, `pharmacology_mastery_300_${lead}_carousel.zip`);
}

export async function exportSlidesAsPdf(
  slides: StudioSlide[],
  template: StudioTemplateId,
  formatId: StudioFormatId,
): Promise<void> {
  const format = STUDIO_FORMATS.find((f) => f.id === formatId) ?? STUDIO_FORMATS[0];
  const orientation = format.width >= format.height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [format.width, format.height],
    hotfixes: ['px_scaling'],
  });

  const canvas = document.createElement('canvas');
  for (let i = 0; i < slides.length; i++) {
    if (i > 0) pdf.addPage([format.width, format.height], orientation);
    renderStudioSlideToCanvas(canvas, slides[i], template, formatId, i, slides.length);
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    pdf.addImage(dataUrl, 'PNG', 0, 0, format.width, format.height);
  }

  const lead = (slides[0]?.drugName || 'pharmacology_study_poster').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  pdf.save(`pharmacology_mastery_300_${lead}_${formatId}.pdf`);
}

export type DrugExportSectionKey =
  | 'classification'
  | 'moa'
  | 'targets'
  | 'physiology'
  | 'pathophysiology'
  | 'rationale'
  | 'pk'
  | 'adverse'
  | 'contraindications'
  | 'interactions'
  | 'clinical'
  | 'comparative'
  | 'carousel';

export function buildSlidesFromDrugSection(drug: DrugRecord, section: DrugExportSectionKey): StudioSlide[] {
  const fp = drug.fullProfile;
  const baseFooter = `Drug #${drug.id} · ${drug.pharmacologicalClass}`;

  if (section === 'carousel') {
    const slides: StudioSlide[] = [
      {
        id: `slide-${drug.id}-1`,
        drugId: drug.id,
        drugName: drug.genericName,
        kicker: `Drug #${drug.id} · Masterclass`,
        title: drug.genericName,
        subtitle: `${drug.pharmacologicalClass} · ${drug.therapeuticClass}`,
        bullets: [
          `Subclass: ${drug.subclass} (${drug.origin}${drug.isProdrug ? ' · Prodrug' : ''})`,
          `Core Mechanism: ${drug.primaryMechanismShort}`,
          `Key Indications: ${drug.indicationsShort.slice(0, 3).join('; ')}`,
        ],
        accentRole: 'receptor',
        diagramMode: 'organ-effects',
        footerNote: baseFooter,
        fontScale: 1,
      },
      {
        id: `slide-${drug.id}-2`,
        drugId: drug.id,
        drugName: drug.genericName,
        kicker: 'Mechanism of Action',
        title: `How ${drug.genericName} Works`,
        subtitle: fp?.moaKeyPrinciple || drug.primaryMechanismShort,
        bullets: fp
          ? fp.moaSteps.slice(0, 4).map((s) => `${s.stage}: ${s.detail}`)
          : [drug.primaryMechanismShort, `Targets: ${drug.primaryTargetsShort.join(', ')}`],
        accentRole: 'pathway',
        diagramMode: 'moa-flow',
        footerNote: baseFooter,
        fontScale: 1,
      },
      {
        id: `slide-${drug.id}-3`,
        drugId: drug.id,
        drugName: drug.genericName,
        kicker: 'Receptors & Signalling',
        title: `${drug.genericName}: Molecular Targets`,
        subtitle: drug.primaryTargetsShort.join(' · '),
        bullets: fp
          ? fp.targets.slice(0, 4).map((t) => `${t.name}: ${t.drugAction} (${t.signalingCascade})`)
          : [`Primary Targets: ${drug.primaryTargetsShort.join(', ')}`, `Organs: ${drug.organSystems.join(', ')}`],
        accentRole: 'receptor',
        diagramMode: 'receptor-grid',
        footerNote: baseFooter,
        fontScale: 1,
      },
      {
        id: `slide-${drug.id}-4`,
        drugId: drug.id,
        drugName: drug.genericName,
        kicker: 'Safety & Adverse Effects',
        title: `${drug.genericName}: Watch Out For`,
        subtitle: 'Mechanistic adverse effects, contraindications & clinical pearls',
        bullets: fp
          ? [
              ...fp.adverseEffects.slice(0, 2).map((a) => `${a.effect}: ${a.mechanism}`),
              ...fp.contraindications.absolute.slice(0, 2).map((c) => `Avoid: ${c.item} — ${c.why}`),
            ]
          : [`Monitor organ systems: ${drug.organSystems.join(', ')}`, `Primary mechanism warning: ${drug.primaryMechanismShort}`],
        accentRole: 'warning',
        diagramMode: 'healthy-diseased',
        footerNote: baseFooter,
        fontScale: 1,
      },
      {
        id: `slide-${drug.id}-5`,
        drugId: drug.id,
        drugName: drug.genericName,
        kicker: 'Clinical Pharmacy Takeaway',
        title: `${drug.genericName} in Practice`,
        subtitle: 'WHO / NICE / Nigerian Clinical Perspective',
        bullets: fp
          ? [
              ...fp.keyTakeaways.slice(0, 3),
              `Local Context: ${fp.clinicalApplication.nigerianContext}`,
            ]
          : [
              `Indications: ${drug.indicationsShort.join('; ')}`,
              `Mechanism: ${drug.primaryMechanismShort}`,
            ],
        accentRole: 'therapeutic',
        diagramMode: 'pk-bars',
        footerNote: 'Follow for daily 300-Drug Mastery threads',
        fontScale: 1,
      },
    ];
    return slides;
  }

  const singleMap: Record<Exclude<DrugExportSectionKey, 'carousel'>, StudioSlide> = {
    classification: {
      id: `slide-${drug.id}-class`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: `Drug #${drug.id} · Classification`,
      title: `${drug.genericName}`,
      subtitle: `${drug.pharmacologicalClass} · ${drug.therapeuticClass}`,
      bullets: [
        `Common Brands: ${drug.brandNames.join(', ')}`,
        `Subclass & Origin: ${drug.subclass} (${drug.origin}${drug.isProdrug ? ', Prodrug' : ''})`,
        `Organ Systems: ${drug.organSystems.join(' · ')}`,
        `Summary: ${drug.primaryMechanismShort}`,
      ],
      accentRole: 'receptor',
      diagramMode: 'organ-effects',
      footerNote: baseFooter,
      fontScale: 1,
    },
    moa: {
      id: `slide-${drug.id}-moa`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Mechanism of Action',
      title: `${drug.genericName}: Step-by-Step MOA`,
      subtitle: fp?.moaKeyPrinciple || drug.primaryMechanismShort,
      bullets: fp
        ? fp.moaSteps.slice(0, 4).map((s) => `${s.stage}: ${s.detail}`)
        : [drug.primaryMechanismShort, `Targets: ${drug.primaryTargetsShort.join(', ')}`],
      accentRole: 'pathway',
      diagramMode: 'moa-flow',
      footerNote: baseFooter,
      fontScale: 1,
    },
    targets: {
      id: `slide-${drug.id}-targets`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Pharmacological Targets',
      title: `${drug.genericName}: Receptors & Cascades`,
      subtitle: drug.primaryTargetsShort.join(' · '),
      bullets: fp
        ? fp.targets.slice(0, 4).map((t) => `${t.name} — ${t.drugAction} (${t.signalingCascade})`)
        : [`Targets: ${drug.primaryTargetsShort.join(', ')}`],
      accentRole: 'receptor',
      diagramMode: 'receptor-grid',
      footerNote: baseFooter,
      fontScale: 1,
    },
    physiology: {
      id: `slide-${drug.id}-phys`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Normal Physiology',
      title: `Physiology Behind ${drug.genericName}`,
      subtitle: fp?.normalPhysiology.overview || `Organ systems: ${drug.organSystems.join(', ')}`,
      bullets: fp
        ? fp.normalPhysiology.systems.slice(0, 4).map((s) => `${s.title}: ${s.explanation}`)
        : [`Primary organ systems: ${drug.organSystems.join(', ')}`],
      accentRole: 'therapeutic',
      diagramMode: 'organ-effects',
      footerNote: baseFooter,
      fontScale: 1,
    },
    pathophysiology: {
      id: `slide-${drug.id}-patho`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Disease Pathophysiology',
      title: fp?.pathophysiology.condition || `${drug.genericName} Disease Target`,
      subtitle: fp?.pathophysiology.whatGoesWrong || drug.indicationsShort.join(' · '),
      bullets: fp
        ? [
            `Why it happens: ${fp.pathophysiology.whyItHappens}`,
            `Cellular change: ${fp.pathophysiology.cellularChanges}`,
            `Clinical picture: ${fp.pathophysiology.clinicalManifestations.slice(0, 3).join('; ')}`,
          ]
        : drug.indicationsShort,
      accentRole: 'cardiac',
      diagramMode: 'healthy-diseased',
      footerNote: baseFooter,
      fontScale: 1,
    },
    rationale: {
      id: `slide-${drug.id}-rat`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Therapeutic Rationale',
      title: `Why Clinicians Choose ${drug.genericName}`,
      subtitle: fp?.therapeuticRationale.whyUsed || drug.therapeuticClass,
      bullets: fp
        ? [
            `Corrects: ${fp.therapeuticRationale.processCorrected}`,
            `Symptom impact: ${fp.therapeuticRationale.symptomsImproved}`,
            `Disease-modifying?: ${fp.therapeuticRationale.diseaseModifying}`,
          ]
        : [drug.primaryMechanismShort],
      accentRole: 'therapeutic',
      diagramMode: 'moa-flow',
      footerNote: baseFooter,
      fontScale: 1,
    },
    pk: {
      id: `slide-${drug.id}-pk`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Pharmacokinetics (ADME)',
      title: `${drug.genericName}: ADME Profile`,
      subtitle: fp ? `Routes: ${fp.pharmacokinetics.routes.join(' · ')} | t½: ${fp.pharmacokinetics.halfLife}` : 'ADME Summary',
      bullets: fp
        ? [
            `Absorption: ${fp.pharmacokinetics.absorption}`,
            `Metabolism: ${fp.pharmacokinetics.metabolism}`,
            `Elimination: ${fp.pharmacokinetics.elimination}`,
            `Clinical Impact: ${fp.pharmacokinetics.clinicalSignificance}`,
          ]
        : ['Check full Module 1 profile for complete PK data.'],
      accentRole: 'receptor',
      diagramMode: 'pk-bars',
      footerNote: baseFooter,
      fontScale: 1,
    },
    adverse: {
      id: `slide-${drug.id}-adr`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Adverse Effects & Mechanisms',
      title: `${drug.genericName}: Safety Map`,
      subtitle: 'Understanding WHY adverse effects happen from receptor pharmacology',
      bullets: fp
        ? fp.adverseEffects.slice(0, 4).map((a) => `${a.effect} (${a.system}): ${a.mechanism}`)
        : ['Monitor patient organ function closely.'],
      accentRole: 'warning',
      diagramMode: 'organ-effects',
      footerNote: baseFooter,
      fontScale: 1,
    },
    contraindications: {
      id: `slide-${drug.id}-ci`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Contraindications & Precautions',
      title: `${drug.genericName}: When NOT to Give`,
      subtitle: 'Critical prescribing safety boundaries & monitoring',
      bullets: fp
        ? [
            ...fp.contraindications.absolute.slice(0, 2).map((a) => `Absolute: ${a.item} — ${a.why}`),
            ...fp.contraindications.monitoring.slice(0, 2).map((m) => `Monitor: ${m}`),
          ]
        : ['Always verify allergy, renal/hepatic status, and pregnancy safety.'],
      accentRole: 'cardiac',
      diagramMode: 'none',
      footerNote: baseFooter,
      fontScale: 1,
    },
    interactions: {
      id: `slide-${drug.id}-int`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Drug Interactions',
      title: `${drug.genericName}: Key Interactions`,
      subtitle: 'High-yield pharmacodynamic & pharmacokinetic clinical alerts',
      bullets: fp
        ? fp.interactions.slice(0, 4).map((i) => `+ ${i.interactingDrug} (${i.severity.toUpperCase()}): ${i.clinicalSignificance}`)
        : ['Review full medication chart for CYP450 and pharmacodynamic interactions.'],
      accentRole: 'warning',
      diagramMode: 'none',
      footerNote: baseFooter,
      fontScale: 1,
    },
    clinical: {
      id: `slide-${drug.id}-clin`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Clinical Application',
      title: `${drug.genericName} at the Bedside`,
      subtitle: fp?.clinicalApplication.dosingPrinciples || drug.indicationsShort.join(' · '),
      bullets: fp
        ? [
            `Approved Uses: ${fp.clinicalApplication.approvedIndications.slice(0, 3).join('; ')}`,
            `Guidelines: ${fp.clinicalApplication.internationalGuidelines}`,
            `Nigerian Practice: ${fp.clinicalApplication.nigerianContext}`,
          ]
        : drug.indicationsShort,
      accentRole: 'therapeutic',
      diagramMode: 'organ-effects',
      footerNote: baseFooter,
      fontScale: 1,
    },
    comparative: {
      id: `slide-${drug.id}-comp`,
      drugId: drug.id,
      drugName: drug.genericName,
      kicker: 'Comparative Pharmacology',
      title: `${drug.genericName} vs Class Comparators`,
      subtitle: 'Receptor selectivity, clinical advantages & when each is preferred',
      bullets: fp
        ? fp.comparative.slice(0, 3).map((c) => `vs ${c.comparator}: ${c.whenPreferred} (${c.differences})`)
        : [`Class: ${drug.pharmacologicalClass}`],
      accentRole: 'pathway',
      diagramMode: 'receptor-grid',
      footerNote: baseFooter,
      fontScale: 1,
    },
  };

  return [singleMap[section]];
}
