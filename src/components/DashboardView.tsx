import {
  ArrowRight,
  BookOpen,
  Brain,
  CalendarClock,
  Flame,
  Layers,
  Palette,
  Stethoscope,
  Target,
} from 'lucide-react';
import { DRUGS_300, DRUG_BY_ID, FULL_PROFILE_DRUGS } from '@/src/data/drugs';
import { MODULES } from '@/src/data/modules';
import type { AppView, DrugProgress, MasteryDomain } from '@/src/types/pharmacology';
import { MASTERY_DOMAINS } from '@/src/types/pharmacology';
import { computeOverallMasteryPercentage, isDueForRevision } from '@/src/utils/fsrs';

interface DashboardViewProps {
  progressMap: Record<string, DrugProgress>;
  studyStreak: number;
  dailyGoalMinutes: number;
  onOpenDrug: (drugId: string) => void;
  onNavigate: (view: AppView) => void;
  onLaunchExplain: (drugId: string) => void;
  onLaunchStudioForDrug: (drugId: string) => void;
}

export function DashboardView({
  progressMap,
  studyStreak,
  dailyGoalMinutes,
  onOpenDrug,
  onNavigate,
  onLaunchExplain,
  onLaunchStudioForDrug,
}: DashboardViewProps) {
  const progressList = Object.values(progressMap);
  const masteredCount = progressList.filter((p) => p.status === 'mastered').length;
  const provisionalCount = progressList.filter((p) => p.status === 'provisional').length;
  const studyingCount = progressList.filter((p) => p.status === 'studying').length;
  const dueReviews = progressList.filter((p) => isDueForRevision(p));

  const recentlyStudied = [...progressList]
    .sort((a, b) => b.lastStudiedAt - a.lastStudiedAt)
    .slice(0, 4)
    .map((p) => ({ progress: p, drug: DRUG_BY_ID[p.drugId] }))
    .filter((item) => Boolean(item.drug));

  const continueDrug = recentlyStudied[0]?.drug ?? DRUG_BY_ID['001'];

  // Recommended next lesson: first Module 1 verified drug not yet mastered or provisional
  const recommendedNext =
    FULL_PROFILE_DRUGS.find((d) => {
      const st = progressMap[d.id]?.status;
      return !st || st === 'not-started' || st === 'studying';
    }) ?? DRUG_BY_ID['001'];

  // Compute weakest domains across assessed drugs
  const domainTotals: Record<MasteryDomain, { sum: number; count: number }> = {
    classification: { sum: 0, count: 0 },
    mechanism: { sum: 0, count: 0 },
    receptors: { sum: 0, count: 0 },
    physiology: { sum: 0, count: 0 },
    pathophysiology: { sum: 0, count: 0 },
    pharmacokinetics: { sum: 0, count: 0 },
    adverseEffects: { sum: 0, count: 0 },
    interactions: { sum: 0, count: 0 },
    clinicalApplication: { sum: 0, count: 0 },
    comparative: { sum: 0, count: 0 },
  };
  for (const p of progressList) {
    for (const [domain, score] of Object.entries(p.domainScores)) {
      if (typeof score === 'number' && domain in domainTotals) {
        domainTotals[domain as MasteryDomain].sum += score;
        domainTotals[domain as MasteryDomain].count += 1;
      }
    }
  }
  const domainStats = MASTERY_DOMAINS.map((d) => {
    const t = domainTotals[d.id];
    return {
      id: d.id,
      label: d.label,
      avg: t.count > 0 ? Math.round(t.sum / t.count) : null,
      count: t.count,
    };
  });
  const weakestTopics = [...domainStats]
    .sort((a, b) => (a.avg ?? -1) - (b.avg ?? -1))
    .slice(0, 4);

  const overallMasteryPct = computeOverallMasteryPercentage(progressList, DRUGS_300.length);
  const module1MasteryPct = Math.round(
    (FULL_PROFILE_DRUGS.filter((d) => progressMap[d.id]?.status === 'mastered').length /
      FULL_PROFILE_DRUGS.length) *
      100,
  );

  return (
    <div className="space-y-8">
      {/* Editorial Hero Workspace Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-700">
              Clinical Pharmacology Mastery & Publishing System
            </p>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Understand the mechanism. Master the medicine. Think clinically.
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              Complete 300-drug curriculum across 6 organ-system modules — with the first 50 Autonomic, Cardiovascular &amp;
              Renal medicines fully authored in the 12-part clinical framework, active recall engine, Explain Without
              Looking diagram reconstruction, and X Publishing Studio.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onLaunchExplain('001')}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              <Brain className="h-4 w-4" aria-hidden="true" />
              Explain Adrenaline Without Looking
            </button>
            <button
              type="button"
              onClick={() => onLaunchStudioForDrug(continueDrug.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <Palette className="h-4 w-4 text-violet-700" aria-hidden="true" />
              Open Publishing Studio
            </button>
          </div>
        </div>

        {/* Clean Tabular Metrics Strip */}
        <div className="mt-7 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Strict Mastery (300)</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {masteredCount} <span className="text-sm font-normal text-slate-400">/ 300 ({overallMasteryPct}%)</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {provisionalCount} provisional · {studyingCount} studying
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Module 1 Verified Profiles</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
              {FULL_PROFILE_DRUGS.length} <span className="text-sm font-normal text-slate-400">/ 50 full</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {module1MasteryPct}% mastered · 250 blueprints ready
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Today’s Revision Queue</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
              {dueReviews.length} <span className="text-sm font-normal text-slate-400">due now</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-500">FSRS spaced repetition active</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Study Streak &amp; Goal</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              <Flame className="h-5 w-5 text-amber-600" aria-hidden="true" />
              {studyStreak} {studyStreak === 1 ? 'day' : 'days'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Daily target: {dailyGoalMinutes} min</p>
          </div>
        </div>
      </section>

      {/* Primary Action Grid: Continue Learning + Today's Revision Queue */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Continue Learning + Recommended Next */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">
                Continue Learning · Daily Study Objective
              </p>
              <span className="font-mono text-xs text-sky-700">Drug #{continueDrug.id}</span>
            </div>

            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <h2 className="font-serif text-2xl font-semibold text-slate-900">{continueDrug.genericName}</h2>
                <p className="text-sm font-medium text-slate-600">
                  {continueDrug.pharmacologicalClass} · {continueDrug.therapeuticClass}
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">{continueDrug.primaryMechanismShort}</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => onOpenDrug(continueDrug.id)}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Open 12-Part Lesson
              </button>
              <button
                type="button"
                onClick={() => onLaunchExplain(continueDrug.id)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Brain className="h-4 w-4 text-violet-700" aria-hidden="true" />
                Explain Without Looking
              </button>
              <button
                type="button"
                onClick={() => onLaunchStudioForDrug(continueDrug.id)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Palette className="h-4 w-4 text-sky-700" aria-hidden="true" />
                Create X Graphic
              </button>
            </div>
          </div>

          {/* Recommended Next Lesson + Quick Modules */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-slate-900">Recommended Next Lesson</h3>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800"
              >
                Browse all 300 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-3 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  Drug #{recommendedNext.id} · Module {recommendedNext.module} · Verified Full Profile
                </p>
                <p className="mt-0.5 text-base font-semibold text-slate-900">{recommendedNext.genericName}</p>
                <p className="text-xs text-slate-600">{recommendedNext.pharmacologicalClass}</p>
              </div>
              <button
                type="button"
                onClick={() => onOpenDrug(recommendedNext.id)}
                className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                Start Lesson
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {MODULES.map((mod) => {
                const modDrugs = DRUGS_300.filter((d) => d.module === mod.number);
                const fullCount = modDrugs.filter((d) => d.contentStage === 'verified-full').length;
                const masteredInMod = modDrugs.filter((d) => progressMap[d.id]?.status === 'mastered').length;
                return (
                  <button
                    key={mod.number}
                    type="button"
                    onClick={() => onNavigate('library')}
                    className="rounded-xl border border-slate-200 p-3.5 text-left transition-colors hover:border-sky-300 hover:bg-sky-50/30"
                  >
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                      <span>Module {mod.number} · {mod.range}</span>
                      <span className="tabular-nums text-slate-700">{masteredInMod}/50 mastered</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{mod.shortTitle}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {fullCount === 50 ? '50/50 full 12-part profiles' : '50/50 structured curriculum'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Revision Queue, Weakest Topics, Recently Studied */}
        <div className="space-y-6 lg:col-span-5">
          {/* Today's Revision Queue */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <h3 className="font-serif text-lg font-semibold text-slate-900">Today’s Revision Queue</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('spaced-repetition')}
                className="text-xs font-semibold text-sky-700 hover:text-sky-800"
              >
                Open FSRS
              </button>
            </div>

            {dueReviews.length === 0 ? (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                No overdue cards right now. Complete a drug assessment or Explain Without Looking session to schedule
                your first FSRS spaced-repetition intervals.
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {dueReviews.slice(0, 4).map((p) => {
                  const d = DRUG_BY_ID[p.drugId];
                  if (!d) return null;
                  return (
                    <li key={p.drugId} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          #{d.id} {d.genericName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Status: {p.status} · Stability {p.fsrs.stability}d
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('spaced-repetition')}
                        className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        Revise
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 px-2 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Target className="h-4 w-4 text-sky-600" />
                Quiz Centre
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cases')}
                className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 px-2 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Stethoscope className="h-4 w-4 text-emerald-600" />
                Clinical Cases
              </button>
              <button
                type="button"
                onClick={() => onNavigate('knowledge-graph')}
                className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 px-2 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Layers className="h-4 w-4 text-violet-600" />
                Drug Graph
              </button>
            </div>
          </div>

          {/* Weakest Topics */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-slate-900">Weakest Mastery Domains</h3>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-semibold text-sky-700 hover:text-sky-800"
              >
                Full Analytics
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {weakestTopics.map((topic) => (
                <div key={topic.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{topic.label}</span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {topic.avg === null ? 'Not assessed' : `${topic.avg}%`}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-sky-600"
                      style={{ width: `${topic.avg ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recently Studied */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-serif text-lg font-semibold text-slate-900">Recently Studied</h3>
            {recentlyStudied.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Start with Drug #001 Adrenaline (Epinephrine) to begin tracking your mechanism recall and mastery.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {recentlyStudied.map(({ drug, progress }) => (
                  <li key={drug.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        #{drug.id} {drug.genericName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {drug.pharmacologicalClass} · Status: {progress.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenDrug(drug.id)}
                      className="text-xs font-semibold text-sky-700 hover:text-sky-800"
                    >
                      Open
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
