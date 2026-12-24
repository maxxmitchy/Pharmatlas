import { useState } from 'react';
import { CheckCircle2, ShieldAlert, Stethoscope } from 'lucide-react';
import { CLINICAL_CASES } from '@/src/data/clinicalCases';
import { DRUG_BY_ID } from '@/src/data/drugs';
import type { AppView } from '@/src/types/pharmacology';
import { MasteryHubSubNav } from './MasteryHubSubNav';

interface ClinicalCasesViewProps {
  activeView: AppView;
  dueReviewCount: number;
  completedCaseIds: string[];
  onNavigate: (view: AppView) => void;
  onOpenDrug: (drugId: string) => void;
  onCompleteCase: (caseId: string) => void;
}

export function ClinicalCasesView({
  activeView,
  dueReviewCount,
  completedCaseIds,
  onNavigate,
  onOpenDrug,
  onCompleteCase,
}: ClinicalCasesViewProps) {
  const [selectedCaseId, setSelectedCaseId] = useState(CLINICAL_CASES[0].id);
  const [stepChoices, setStepChoices] = useState<Record<string, number>>({});

  const activeCase = CLINICAL_CASES.find((c) => c.id === selectedCaseId) ?? CLINICAL_CASES[0];

  const handleChoose = (stepId: string, optionIdx: number) => {
    const updated = { ...stepChoices, [stepId]: optionIdx };
    setStepChoices(updated);
    const allAnswered = activeCase.steps.every((st) => typeof updated[st.id] === 'number');
    if (allAnswered) {
      onCompleteCase(activeCase.id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-700">
            Bedside Decision-Making Simulator
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900">
            Clinical Case Simulator
          </h1>
        </div>
        <MasteryHubSubNav activeView={activeView} onNavigate={onNavigate} dueReviewCount={dueReviewCount} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Case List Sidebar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-4 space-y-2">
          <p className="font-mono text-xs font-semibold uppercase text-slate-500 px-1">
            Clinical Scenarios ({completedCaseIds.length}/{CLINICAL_CASES.length} Completed)
          </p>
          {CLINICAL_CASES.map((c) => {
            const done = completedCaseIds.includes(c.id);
            const selected = c.id === activeCase.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCaseId(c.id)}
                className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                  selected
                    ? 'border-emerald-500 bg-emerald-50/50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                  <span>MODULE {c.module}</span>
                  {done && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Done
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">{c.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{c.setting}</p>
              </button>
            );
          })}
        </div>

        {/* Active Case Workspace */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8 space-y-6">
          <div className="space-y-3 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-emerald-700 font-semibold">
              <Stethoscope className="h-4 w-4" />
              {activeCase.setting}
            </div>
            <h2 className="font-serif text-2xl font-semibold text-slate-900">{activeCase.title}</h2>
            <p className="text-sm leading-relaxed text-slate-700">{activeCase.patientSummary}</p>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 pt-1">
              {activeCase.vitals.map((v) => (
                <div key={v} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800">
                  {v}
                </div>
              ))}
            </div>
          </div>

          {/* Step-by-step Clinical Decisions */}
          <div className="space-y-5">
            {activeCase.steps.map((step, idx) => {
              const picked = stepChoices[step.id];
              const answered = typeof picked === 'number';
              const correct = picked === step.correctIndex;

              return (
                <div key={step.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <p className="font-mono text-[11px] font-semibold uppercase text-sky-700">
                    Decision Step {idx + 1} · {step.domainLabel}
                  </p>
                  <p className="text-sm font-semibold text-slate-900">{step.question}</p>

                  <div className="space-y-2">
                    {step.options.map((opt, optIdx) => {
                      const isThisPicked = picked === optIdx;
                      const isThisCorrect = optIdx === step.correctIndex;
                      let cls = 'border-slate-200 bg-white text-slate-800 hover:border-sky-300';
                      if (answered) {
                        if (isThisCorrect) cls = 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950';
                        else if (isThisPicked) cls = 'border-red-400 bg-red-50 text-red-950';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleChoose(step.id, optIdx)}
                          className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <div
                      className={`rounded-lg border p-3 text-xs leading-relaxed ${
                        correct
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                          : 'border-amber-200 bg-amber-50/70 text-amber-950'
                      }`}
                    >
                      <strong>{correct ? 'Optimal Clinical Decision:' : 'Pharmacological Correction:'}</strong>{' '}
                      {step.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Nigerian Practice Pearl + Linked Drugs */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs text-emerald-950 space-y-1">
            <p className="flex items-center gap-1.5 font-mono font-semibold uppercase">
              <ShieldAlert className="h-3.5 w-3.5" /> Nigerian &amp; International Practice Context
            </p>
            <p className="leading-relaxed">{activeCase.nigerianGuidelineNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="font-mono uppercase text-slate-400">Linked Medicines:</span>
            {activeCase.linkedDrugIds.map((id) => {
              const d = DRUG_BY_ID[id];
              return d ? (
                <button
                  key={id}
                  type="button"
                  onClick={() => onOpenDrug(id)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-800 hover:border-sky-300 hover:text-sky-800"
                >
                  #{d.id} {d.genericName}
                </button>
              ) : null;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
