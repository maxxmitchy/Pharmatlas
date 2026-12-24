import { useState } from 'react';
import { CalendarClock, CheckCircle2, Eye, RotateCcw } from 'lucide-react';
import { DRUG_BY_ID, FULL_PROFILE_DRUGS } from '@/src/data/drugs';
import type { AppView, DrugProgress } from '@/src/types/pharmacology';
import { isDueForRevision } from '@/src/utils/fsrs';
import { MasteryHubSubNav } from './MasteryHubSubNav';

interface SpacedRepetitionViewProps {
  activeView: AppView;
  progressMap: Record<string, DrugProgress>;
  onNavigate: (view: AppView) => void;
  onOpenDrug: (drugId: string) => void;
  onRateFSRS: (drugId: string, rating: 1 | 2 | 3 | 4) => void;
}

export function SpacedRepetitionView({
  activeView,
  progressMap,
  onNavigate,
  onOpenDrug,
  onRateFSRS,
}: SpacedRepetitionViewProps) {
  const [revealed, setRevealed] = useState(false);

  const trackedProgress = Object.values(progressMap);
  const dueItems = trackedProgress
    .filter((p) => isDueForRevision(p))
    .sort((a, b) => a.fsrs.nextReviewAt - b.fsrs.nextReviewAt);

  // If no items are due yet, let the learner practise their first unscheduled Module 1 drug as a seed card
  const activeCardDrugId = dueItems[0]?.drugId ?? FULL_PROFILE_DRUGS[0].id;
  const activeDrug = DRUG_BY_ID[activeCardDrugId] ?? FULL_PROFILE_DRUGS[0];
  const activeProg = progressMap[activeDrug.id];

  const handleRate = (rating: 1 | 2 | 3 | 4) => {
    onRateFSRS(activeDrug.id, rating);
    setRevealed(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-amber-700">
            FSRS Long-Term Retention Engine
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900">
            Spaced Repetition Centre
          </h1>
        </div>
        <MasteryHubSubNav activeView={activeView} onNavigate={onNavigate} dueReviewCount={dueItems.length} />
      </div>

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Due For Active Recall Now</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">{dueItems.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Tracked in FSRS Memory Queue</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">{trackedProgress.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Strict Delayed-Retention Rule</p>
          <p className="mt-1 text-xs font-medium text-slate-700 leading-relaxed">
            Rating &ldquo;Again&rdquo; returns the drug immediately to the due queue and prevents premature MASTERED status.
          </p>
        </div>
      </div>

      {/* Active Flashcard Review Stage */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="h-4 w-4 text-amber-600" />
            {dueItems.length > 0 ? 'DUE REVISION CARD' : 'PRACTICE SEED CARD'} · DRUG #{activeDrug.id}
          </span>
          {activeProg && (
            <span className="tabular-nums">
              Stability {activeProg.fsrs.stability}d · Difficulty {activeProg.fsrs.difficulty}/10 · Reps {activeProg.fsrs.reps}
            </span>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 space-y-2">
          <p className="font-mono text-xs uppercase text-sky-700">Recall Prompt — Do Not Peek</p>
          <h2 className="font-serif text-3xl font-semibold text-slate-900">{activeDrug.genericName}</h2>
          <p className="text-sm text-slate-600">
            Before revealing, state aloud: (1) Pharmacological class, (2) Exact molecular target &amp; signalling
            cascade, (3) Primary clinical indications, and (4) Top life-threatening adverse effect / contraindication.
          </p>
        </div>

        {!revealed ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpenDrug(activeDrug.id)}
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              Open full 12-part profile →
            </button>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Eye className="h-4 w-4" /> Reveal Authoritative Answer
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 text-xs space-y-0">
              <div>
                <p className="font-mono uppercase font-semibold text-emerald-800">Class &amp; Targets</p>
                <p className="mt-1 font-semibold text-slate-900">{activeDrug.pharmacologicalClass}</p>
                <p className="mt-1 text-slate-700">{activeDrug.primaryTargetsShort.join(' · ')}</p>
              </div>
              <div>
                <p className="font-mono uppercase font-semibold text-emerald-800">Mechanism of Action</p>
                <p className="mt-1 text-slate-800 leading-relaxed">{activeDrug.primaryMechanismShort}</p>
              </div>
              <div>
                <p className="font-mono uppercase font-semibold text-emerald-800">Clinical Indications</p>
                <p className="mt-1 text-slate-700">{activeDrug.indicationsShort.join('; ')}</p>
              </div>
              {activeDrug.fullProfile && (
                <div>
                  <p className="font-mono uppercase font-semibold text-amber-800">Key Safety Alert</p>
                  <p className="mt-1 text-slate-800">
                    {activeDrug.fullProfile.contraindications.absolute[0]?.item}:{' '}
                    {activeDrug.fullProfile.contraindications.absolute[0]?.why}
                  </p>
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Rate your honest recall quality to compute the next FSRS review interval:
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => handleRate(1)}
                  className="rounded-xl border border-red-300 bg-red-50 px-3 py-3 text-center hover:bg-red-100"
                >
                  <span className="block text-sm font-bold text-red-900">Again (1)</span>
                  <span className="block text-[11px] text-red-700 mt-0.5">Re-queue in 10 min</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(2)}
                  className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-3 text-center hover:bg-amber-100"
                >
                  <span className="block text-sm font-bold text-amber-900">Hard (2)</span>
                  <span className="block text-[11px] text-amber-700 mt-0.5">Shorter stability step</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(3)}
                  className="rounded-xl border border-sky-300 bg-sky-50 px-3 py-3 text-center hover:bg-sky-100"
                >
                  <span className="block text-sm font-bold text-sky-900">Good (3)</span>
                  <span className="block text-[11px] text-sky-700 mt-0.5">Standard FSRS growth</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(4)}
                  className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-3 text-center hover:bg-emerald-100"
                >
                  <span className="block text-sm font-bold text-emerald-900">Easy (4)</span>
                  <span className="block text-[11px] text-emerald-700 mt-0.5">Accelerated retention</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Upcoming Schedule Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h3 className="font-serif text-lg font-semibold text-slate-900">Scheduled Memory Queue</h3>
        {trackedProgress.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Rate your first card above or complete any drug assessment to populate your personal FSRS schedule.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 font-mono uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Drug</th>
                  <th className="py-2 pr-4">Mastery Status</th>
                  <th className="py-2 pr-4">Stability</th>
                  <th className="py-2 pr-4">Lapses</th>
                  <th className="py-2">Next Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trackedProgress
                  .sort((a, b) => a.fsrs.nextReviewAt - b.fsrs.nextReviewAt)
                  .slice(0, 12)
                  .map((p) => {
                    const d = DRUG_BY_ID[p.drugId];
                    if (!d) return null;
                    const dueNow = isDueForRevision(p);
                    return (
                      <tr key={p.drugId}>
                        <td className="py-2.5 pr-4 font-semibold text-slate-900">
                          <button type="button" onClick={() => onOpenDrug(d.id)} className="hover:text-sky-700">
                            #{d.id} {d.genericName}
                          </button>
                        </td>
                        <td className="py-2.5 pr-4 uppercase font-mono text-slate-600">{p.status}</td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums">{p.fsrs.stability} d</td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums">{p.fsrs.lapses}</td>
                        <td className="py-2.5 font-mono">
                          {dueNow ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                              <RotateCcw className="h-3 w-3" /> Due now
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" /> {new Date(p.fsrs.nextReviewAt).toLocaleDateString()}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
