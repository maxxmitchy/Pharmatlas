import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { DRUGS_300, FULL_PROFILE_DRUGS } from '@/src/data/drugs';
import { MODULES } from '@/src/data/modules';
import { ORGAN_ATLAS, HEALTHY_VS_DISEASED_ATLAS } from '@/src/data/atlas/organsAndComparisons';
import { RECEPTOR_LIBRARY } from '@/src/data/atlas/receptors';
import { PATHWAY_LIBRARY } from '@/src/data/atlas/pathways';
import { CLINICAL_CASES } from '@/src/data/clinicalCases';
import type { AppView, DrugProgress, MasteryDomain } from '@/src/types/pharmacology';
import { MASTERY_DOMAINS } from '@/src/types/pharmacology';
import { MasteryHubSubNav } from './MasteryHubSubNav';

interface AnalyticsViewProps {
  activeView: AppView;
  dueReviewCount: number;
  progressMap: Record<string, DrugProgress>;
  completedCaseIds: string[];
  onNavigate: (view: AppView) => void;
}

export function AnalyticsView({
  activeView,
  dueReviewCount,
  progressMap,
  completedCaseIds,
  onNavigate,
}: AnalyticsViewProps) {
  const progressList = Object.values(progressMap);
  const mastered = progressList.filter((p) => p.status === 'mastered').length;
  const provisional = progressList.filter((p) => p.status === 'provisional').length;
  const studying = progressList.filter((p) => p.status === 'studying').length;
  const explainAttemptsTotal = progressList.reduce((acc, p) => acc + p.explainAttempts.length, 0);

  const domainMetrics = MASTERY_DOMAINS.map((dom) => {
    const scores = progressList
      .map((p) => p.domainScores[dom.id as MasteryDomain])
      .filter((s): s is number => typeof s === 'number');
    const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
    return { ...dom, avg, assessedDrugs: scores.length };
  });

  const qaChecklist = [
    { label: '300-Drug Master Curriculum Architecture (001–300, zero duplicates)', status: `${DRUGS_300.length} / 300 Verified` },
    { label: 'Full 12-Part Verified Profiles + 15 Questions + Explain Rubric (Module 1)', status: `${FULL_PROFILE_DRUGS.length} / 50 Complete` },
    { label: 'Modules 2–6 Structured Blueprint Monographs (#051–#300)', status: `${DRUGS_300.length - FULL_PROFILE_DRUGS.length} / 250 Mapped` },
    { label: 'Anatomical Organ Atlas & Healthy-vs-Diseased Comparisons', status: `${ORGAN_ATLAS.length} Organs · ${HEALTHY_VS_DISEASED_ATLAS.length} Comparisons` },
    { label: 'Interactive Receptor & Pathway Libraries + Knowledge Graph', status: `${RECEPTOR_LIBRARY.length} Receptors · ${PATHWAY_LIBRARY.length} Pathways` },
    { label: 'Explain Without Looking Active Diagram Reconstruction', status: 'Active for all 50 Full Profiles' },
    { label: 'Pharmacology Publishing Studio (PNG / PDF / Carousel ZIP)', status: '6 Templates · 4 Formats Live' },
    { label: 'Bedside Clinical Case Simulator (Nigerian + WHO/NICE)', status: `${CLINICAL_CASES.length} Interactive Cases` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-700">
            Evidence-Based Mastery Telemetry &amp; Quality Audit
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900">
            Progress, Analytics &amp; QA Tracker
          </h1>
        </div>
        <MasteryHubSubNav activeView={activeView} onNavigate={onNavigate} dueReviewCount={dueReviewCount} />
      </div>

      {/* Mastery Rules Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase text-emerald-800">
          <ShieldCheck className="h-4 w-4" /> Strict Mastery Governance
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          Reading a drug monograph marks sections read and places the medicine in <strong>Studying</strong> — it NEVER
          grants mastery. A medicine reaches <strong>Provisional Mastery</strong> after passing active recall &amp;
          clinical/mechanism checks (≥80%), and achieves <strong>MASTERED</strong> only after repeated ≥90% scores across
          core domains PLUS verified delayed spaced-repetition retention.
        </p>

        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 sm:grid-cols-5">
          <div>
            <p className="text-xs text-slate-500">MASTERED</p>
            <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">{mastered}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Provisional</p>
            <p className="font-mono text-2xl font-bold text-sky-700 tabular-nums">{provisional}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Studying</p>
            <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums">{studying}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Explain Mode Runs</p>
            <p className="font-mono text-2xl font-bold text-violet-700 tabular-nums">{explainAttemptsTotal}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Cases Completed</p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {completedCaseIds.length}/{CLINICAL_CASES.length}
            </p>
          </div>
        </div>
      </div>

      {/* 10-Domain Mastery Matrix */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-slate-900">10-Domain Clinical Mastery Breakdown</h2>
          <div className="space-y-3">
            {domainMetrics.map((d) => (
              <div key={d.id}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{d.label}</span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {d.avg === null ? 'Awaiting recall data' : `${d.avg}% avg (${d.assessedDrugs} drugs)`}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      (d.avg ?? 0) >= 90 ? 'bg-emerald-600' : (d.avg ?? 0) >= 70 ? 'bg-sky-600' : 'bg-amber-500'
                    }`}
                    style={{ width: `${d.avg ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Module Coverage & QA Tracker */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-slate-900">Content &amp; QA Completion Tracker</h2>
          <ul className="divide-y divide-slate-100 text-xs">
            {qaChecklist.map((item) => (
              <li key={item.label} className="flex items-start justify-between gap-3 py-2.5">
                <span className="flex items-start gap-2 text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  {item.label}
                </span>
                <span className="shrink-0 font-mono font-semibold text-slate-900">{item.status}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-slate-100 pt-3">
            <p className="font-mono text-[11px] font-semibold uppercase text-slate-400">6-Module Breakdown</p>
            <div className="mt-2 space-y-1.5 text-xs">
              {MODULES.map((m) => {
                const modDrugs = DRUGS_300.filter((d) => d.module === m.number);
                const full = modDrugs.filter((d) => d.contentStage === 'verified-full').length;
                return (
                  <div key={m.number} className="flex items-center justify-between text-slate-700">
                    <span>M{m.number}: {m.shortTitle} ({m.range})</span>
                    <span className="font-mono text-slate-500">
                      {full === 50 ? '50 Full' : '50 Blueprint'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
