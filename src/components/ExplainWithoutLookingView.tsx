import { useMemo, useRef, useState } from 'react';
import { Brain, CheckCircle2, Eye, EyeOff, PenTool, RotateCcw, Sparkles, Undo2 } from 'lucide-react';
import { FULL_PROFILE_DRUGS, DRUG_BY_ID } from '@/src/data/drugs';
import type { ExplainConceptCheck } from '@/src/types/pharmacology';
import { scoreExplainReconstruction, type ExplainScoreResult } from '@/src/utils/explainScorer';

interface ExplainWithoutLookingViewProps {
  initialDrugId?: string;
  onOpenDrug: (drugId: string) => void;
  onRecordExplainScore: (drugId: string, score: number, matchedCount: number, totalCount: number) => void;
}

interface SketchStroke {
  color: string;
  points: { x: number; y: number }[];
}

const BODY_ZONES: {
  id: NonNullable<ExplainConceptCheck['organZone']>;
  label: string;
  cx: number;
  cy: number;
}[] = [
  { id: 'brain', label: 'Brain / CNS', cx: 140, cy: 40 },
  { id: 'eyes', label: 'Eyes (Pupil)', cx: 174, cy: 52 },
  { id: 'lungs', label: 'Lungs / Bronchi', cx: 102, cy: 130 },
  { id: 'heart', label: 'Heart (SA/AV/Myo)', cx: 158, cy: 144 },
  { id: 'vessels', label: 'Blood Vessels', cx: 70, cy: 196 },
  { id: 'liver', label: 'Liver', cx: 112, cy: 190 },
  { id: 'kidneys', label: 'Kidneys / RAAS', cx: 168, cy: 214 },
  { id: 'gi', label: 'GI Tract', cx: 138, cy: 242 },
  { id: 'bladder', label: 'Bladder / Uterus', cx: 140, cy: 286 },
  { id: 'metabolic', label: 'Metabolic / K⁺', cx: 205, cy: 196 },
];

const PEN_COLORS = [
  { id: '#0284C7', label: 'Receptor Blue' },
  { id: '#DC2626', label: 'Cardiac Red' },
  { id: '#059669', label: 'Bronchial Green' },
  { id: '#7C3AED', label: 'G-Protein Purple' },
];

export function ExplainWithoutLookingView({
  initialDrugId = '001',
  onOpenDrug,
  onRecordExplainScore,
}: ExplainWithoutLookingViewProps) {
  const [selectedDrugId, setSelectedDrugId] = useState(
    DRUG_BY_ID[initialDrugId]?.fullProfile ? initialDrugId : '001',
  );
  const [groupResponses, setGroupResponses] = useState<Record<string, string>>({});
  const [organLabels, setOrganLabels] = useState<Record<string, string>>({});
  const [activeZone, setActiveZone] = useState<NonNullable<ExplainConceptCheck['organZone']> | 'all'>('all');
  const [drawEnabled, setDrawEnabled] = useState(true);
  const [penColor, setPenColor] = useState(PEN_COLORS[0].id);
  const [strokes, setStrokes] = useState<SketchStroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<SketchStroke | null>(null);
  const [evaluation, setEvaluation] = useState<ExplainScoreResult | null>(null);
  const [showReferenceOverlay, setShowReferenceOverlay] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const drug = DRUG_BY_ID[selectedDrugId] ?? FULL_PROFILE_DRUGS[0];
  const rubric = drug.fullProfile?.explainRubric ?? [];

  const groupedRubric = useMemo(() => {
    const map = new Map<string, ExplainConceptCheck[]>();
    for (const check of rubric) {
      if (activeZone !== 'all' && check.organZone && check.organZone !== activeZone) continue;
      const list = map.get(check.group) ?? [];
      list.push(check);
      map.set(check.group, list);
    }
    return Array.from(map.entries());
  }, [rubric, activeZone]);

  const handleSelectDrug = (newId: string) => {
    setSelectedDrugId(newId);
    setGroupResponses({});
    setOrganLabels({});
    setStrokes([]);
    setEvaluation(null);
    setShowReferenceOverlay(false);
    setActiveZone('all');
  };

  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 280,
      y: ((e.clientY - rect.top) / rect.height) * 380,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawEnabled) return;
    if ((e.target as HTMLElement).dataset.hotspot === 'true') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getSvgCoords(e);
    setCurrentStroke({ color: penColor, points: [pt] });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!currentStroke) return;
    const pt = getSvgCoords(e);
    setCurrentStroke((prev) => (prev ? { ...prev, points: [...prev.points, pt] } : null));
  };

  const handlePointerUp = () => {
    if (!currentStroke) return;
    if (currentStroke.points.length > 1) {
      setStrokes((prev) => [...prev, currentStroke]);
    }
    setCurrentStroke(null);
  };

  const handleScore = () => {
    const result = scoreExplainReconstruction(rubric, { groupResponses, organLabels });
    setEvaluation(result);
    setShowReferenceOverlay(true);
    onRecordExplainScore(drug.id, result.totalScore, result.matchedCount, result.totalCount);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReset = () => {
    setGroupResponses({});
    setOrganLabels({});
    setStrokes([]);
    setEvaluation(null);
    setShowReferenceOverlay(false);
    setActiveZone('all');
  };

  const allGroups = useMemo(() => Array.from(new Set(rubric.map((r) => r.group))), [rubric]);
  const filledGroupsCount = allGroups.filter((g) => (groupResponses[g] || '').trim().length >= 3).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-violet-700">
            Active Recall Diagram Reconstruction
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900">
            Explain Without Looking Mode
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Reconstruct receptor pharmacology, G-protein signalling, organ responses, and clinical applications from
            pure memory on a blank human body outline — then score your recall against expected concepts.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <label htmlFor="explain-drug-select" className="font-mono text-[11px] uppercase text-slate-500">
            Select Medicine (50 Verified Profiles)
          </label>
          <select
            id="explain-drug-select"
            value={selectedDrugId}
            onChange={(e) => handleSelectDrug(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-violet-600 focus:outline-none"
          >
            {FULL_PROFILE_DRUGS.map((d) => (
              <option key={d.id} value={d.id}>
                #{d.id} {d.genericName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Blank Human Body Outline + Freehand Sketch + Direct Organ Label Pin */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-semibold text-slate-900">Blank Body Diagram</h2>
              <p className="text-xs text-slate-500">
                Sketch pathways directly on the body or click an organ hotspot to label its effect.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrawEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                drawEnabled
                  ? 'border-violet-300 bg-violet-50 text-violet-900'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <PenTool className="h-3.5 w-3.5" />
              {drawEnabled ? 'Sketch On' : 'Sketch Off'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-1.5">
              {PEN_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setPenColor(c.id);
                    setDrawEnabled(true);
                  }}
                  aria-label={`Select ${c.label}`}
                  className={`h-6 w-6 rounded-full border-2 transition-transform ${
                    penColor === c.id ? 'scale-110 border-slate-900' : 'border-white'
                  }`}
                  style={{ backgroundColor: c.id }}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                disabled={strokes.length === 0}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 disabled:opacity-40"
              >
                <Undo2 className="h-3 w-3" /> Undo
              </button>
              <button
                type="button"
                onClick={() => setStrokes([])}
                disabled={strokes.length === 0}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 disabled:opacity-40"
              >
                Clear Ink
              </button>
            </div>
          </div>

          <div className="relative rounded-xl border border-slate-200 bg-slate-50/50 p-2">
            <svg
              ref={svgRef}
              viewBox="0 0 280 380"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={`w-full h-auto select-none touch-none ${drawEnabled ? 'cursor-crosshair' : 'cursor-default'}`}
              role="img"
              aria-label={`Blank human body outline for reconstructing ${drug.genericName}`}
            >
              <defs>
                <pattern id="explain-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="280" height="380" fill="url(#explain-grid)" />

              <circle cx="140" cy="40" r="24" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.75" />
              <path
                d="M124 64 L156 64 L162 82 L202 98 C214 106 218 130 214 198 L196 202 L190 142 L184 268 L176 368 L148 368 L142 292 L138 292 L132 368 L104 368 L96 268 L90 142 L84 202 L66 198 C62 130 66 106 78 98 L118 82 Z"
                fill="#FFFFFF"
                stroke="#64748B"
                strokeWidth="1.75"
              />

              {strokes.map((st, idx) => (
                <polyline
                  key={idx}
                  fill="none"
                  stroke={st.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={st.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                />
              ))}
              {currentStroke && (
                <polyline
                  fill="none"
                  stroke={currentStroke.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={currentStroke.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                />
              )}

              {BODY_ZONES.map((zone) => {
                const relevantChecks = rubric.filter((c) => c.organZone === zone.id);
                const hasChecks = relevantChecks.length > 0;
                const isSelected = activeZone === zone.id;
                const hasOrganLabel = (organLabels[zone.id] || '').trim().length > 2;
                const passedInZone =
                  evaluation &&
                  relevantChecks.length > 0 &&
                  relevantChecks.every((c) =>
                    evaluation.evaluations.find((ev) => ev.concept.id === c.id)?.matched,
                  );

                const fill = passedInZone
                  ? '#059669'
                  : isSelected
                  ? '#7C3AED'
                  : hasOrganLabel
                  ? '#0284C7'
                  : hasChecks
                  ? '#FFFFFF'
                  : '#F1F5F9';

                return (
                  <g
                    key={zone.id}
                    data-hotspot="true"
                    onClick={() => setActiveZone((prev) => (prev === zone.id ? 'all' : zone.id))}
                    className="cursor-pointer"
                  >
                    <circle
                      data-hotspot="true"
                      cx={zone.cx}
                      cy={zone.cy}
                      r={hasChecks ? 9 : 5.5}
                      fill={fill}
                      stroke={hasChecks ? '#0F172A' : '#94A3B8'}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <text
                      data-hotspot="true"
                      x={zone.cx}
                      y={zone.cy - 12}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight={hasChecks ? '700' : '500'}
                      fill={hasChecks ? '#0F172A' : '#64748B'}
                    >
                      {zone.label.split(' ')[0]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Direct Organ Label Box when an organ hotspot is clicked */}
          {activeZone !== 'all' && (
            <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3 space-y-1.5">
              <label htmlFor="organ-pin-input" className="block text-xs font-semibold text-violet-950">
                Label Organ Response on Body ({BODY_ZONES.find((z) => z.id === activeZone)?.label}):
              </label>
              <input
                id="organ-pin-input"
                type="text"
                value={organLabels[activeZone] || ''}
                onChange={(e) => setOrganLabels((prev) => ({ ...prev, [activeZone]: e.target.value }))}
                placeholder="e.g., Beta-1 Gs ↑ cAMP → ↑ HR & contractility..."
                className="w-full rounded-lg border border-violet-300 bg-white px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => setActiveZone('all')}
              className={`rounded-md px-2.5 py-1 font-semibold ${
                activeZone === 'all' ? 'bg-slate-900 text-white' : 'border border-slate-200 text-slate-700'
              }`}
            >
              Show All Concept Groups ({allGroups.length})
            </button>

            {evaluation && (
              <button
                type="button"
                onClick={() => setShowReferenceOverlay((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-900"
              >
                {showReferenceOverlay ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showReferenceOverlay ? 'Hide Reference Overlay' : 'Show Reference Overlay'}
              </button>
            )}
          </div>

          {evaluation && showReferenceOverlay && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2 text-xs">
              <p className="font-mono font-semibold uppercase text-emerald-900">
                Reference Answer Overlay — {drug.genericName}
              </p>
              <ul className="space-y-1.5 text-slate-800">
                {rubric.map((c) => (
                  <li key={c.id}>
                    <strong>{c.group} · {c.label}:</strong> {c.expectedSummary}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Structured Concept Reconstruction & Score Breakdown */}
        <div className="space-y-5 lg:col-span-7">
          {evaluation && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase text-violet-700">
                    {evaluation.verdict} · Saved to Mastery Engine
                  </p>
                  <h2 className="mt-1 font-serif text-3xl font-semibold text-slate-900 tabular-nums">
                    {evaluation.totalScore}%{' '}
                    <span className="text-base font-normal text-slate-500">
                      ({evaluation.matchedCount} / {evaluation.totalCount} concepts verified)
                    </span>
                  </h2>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Try Again Blank
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDrug(drug.id)}
                    className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Review Full Lesson
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 border-t border-slate-100 pt-4">
                {evaluation.groupBreakdown.map((gb) => (
                  <div key={gb.group} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{gb.group}</span>
                      <span className="font-mono text-slate-600 tabular-nums">{gb.score}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          gb.score >= 75 ? 'bg-emerald-600' : gb.score >= 40 ? 'bg-amber-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${gb.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-slate-900">
                  Reconstruct {drug.genericName} From Memory
                </h2>
                <p className="text-xs text-slate-500">
                  Explain each concept category in your own words without peeking at the monograph.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-600 tabular-nums">
                {filledGroupsCount} / {allGroups.length} categories filled
              </span>
            </div>

            {groupedRubric.map(([groupName, items]) => {
              const groupEvals = evaluation?.evaluations.filter((ev) => ev.concept.group === groupName) ?? [];
              const groupSummary = evaluation?.groupBreakdown.find((g) => g.group === groupName);

              return (
                <div
                  key={groupName}
                  className={`rounded-xl border p-4 space-y-2.5 ${
                    groupSummary
                      ? groupSummary.score >= 70
                        ? 'border-emerald-300 bg-emerald-50/25'
                        : 'border-amber-300 bg-amber-50/25'
                      : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor={`explain-group-${groupName}`} className="text-sm font-semibold text-slate-900">
                      {groupName}
                    </label>
                    <span className="font-mono text-[11px] text-slate-500">
                      Prompts: {items.map((i) => i.label).join(' · ')}
                    </span>
                  </div>

                  <textarea
                    id={`explain-group-${groupName}`}
                    rows={3}
                    value={groupResponses[groupName] || ''}
                    onChange={(e) => setGroupResponses((prev) => ({ ...prev, [groupName]: e.target.value }))}
                    placeholder={`Reconstruct ${groupName.toLowerCase()} (receptors, signalling, organ effects, or clinical uses)...`}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
                  />

                  {groupEvals.length > 0 && (
                    <div className="space-y-2 border-t border-slate-200/70 pt-2 text-xs">
                      {groupEvals.map((ev) => (
                        <div key={ev.concept.id} className="space-y-0.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                ev.matched ? 'text-emerald-800' : 'text-amber-900'
                              }`}
                            >
                              {ev.matched ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : (
                                <Sparkles className="h-3.5 w-3.5" />
                              )}
                              {ev.concept.label}: {ev.matched ? 'Verified' : 'Needs Review'}
                            </span>
                            {ev.matchedKeywords.length > 0 && (
                              <span className="font-mono text-[11px] text-emerald-700">
                                Matched: {ev.matchedKeywords.join(', ')}
                              </span>
                            )}
                          </div>
                          <p className="text-slate-700">{ev.concept.expectedSummary}</p>
                          {ev.missingKeywords.length > 0 && (
                            <p className="font-mono text-[11px] text-amber-800">
                              Missed concepts: {ev.missingKeywords.slice(0, 5).join(' · ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={handleScore}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Brain className="h-4 w-4" aria-hidden="true" />
                Score My Recall
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
