import { useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { FULL_PROFILE_DRUGS } from '@/src/data/drugs';
import type { AppView, DrugQuestion, MasteryDomain } from '@/src/types/pharmacology';
import { MasteryHubSubNav } from './MasteryHubSubNav';

interface QuizCentreViewProps {
  activeView: AppView;
  dueReviewCount: number;
  onNavigate: (view: AppView) => void;
  onOpenDrug: (drugId: string) => void;
  onRecordQuizOutcome: (
    drugId: string,
    scorePct: number,
    mechanismPassed: boolean,
    clinicalPassed: boolean,
    domainResults: Partial<Record<MasteryDomain, number>>,
  ) => void;
}

type QuizMode = 'mixed' | 'rapid-recall' | 'mechanism' | 'clinical';

interface QuizItem {
  drugId: string;
  drugName: string;
  question: DrugQuestion;
}

export function QuizCentreView({
  activeView,
  dueReviewCount,
  onNavigate,
  onOpenDrug,
  onRecordQuizOutcome,
}: QuizCentreViewProps) {
  const [mode, setMode] = useState<QuizMode>('mixed');
  const [seed, setSeed] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [typedAnswer, setTypedAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [sessionStats, setSessionStats] = useState({ correct: 0, answered: 0 });

  const questionDeck = useMemo<QuizItem[]>(() => {
    const pool: QuizItem[] = [];
    for (const drug of FULL_PROFILE_DRUGS) {
      if (!drug.fullProfile) continue;
      for (const q of drug.fullProfile.questions) {
        if (mode !== 'mixed' && q.category !== mode) continue;
        pool.push({ drugId: drug.id, drugName: drug.genericName, question: q });
      }
    }
    // Deterministic seeded shuffle so new sessions feel fresh without hydration surprises
    const copy = [...pool];
    let s = seed * 9301 + 49297;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = s % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, 15);
  }, [mode, seed]);

  const currentItem = questionDeck[currentIndex];

  const handleModeChange = (nextMode: QuizMode) => {
    setMode(nextMode);
    setCurrentIndex(0);
    setSelectedOption('');
    setTypedAnswer('');
    setSubmitted(false);
    setSessionStats({ correct: 0, answered: 0 });
  };

  const handleSubmit = () => {
    if (!currentItem) return;
    const q = currentItem.question;
    let right = false;
    if (q.options && q.options.length > 0) {
      right = selectedOption.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
    } else {
      const val = typedAnswer.trim().toLowerCase();
      if (q.acceptedKeywords && q.acceptedKeywords.length > 0) {
        right = q.acceptedKeywords.some((kw) => val.includes(kw.toLowerCase()));
      } else {
        right = val.length >= 3 && q.correctAnswer.toLowerCase().includes(val);
      }
    }

    setSubmitted(true);
    setIsCorrect(right);
    setSessionStats((prev) => ({
      correct: prev.correct + (right ? 1 : 0),
      answered: prev.answered + 1,
    }));

    const scorePct = right ? 100 : 40;
    onRecordQuizOutcome(
      currentItem.drugId,
      scorePct,
      q.category === 'mechanism' ? right : true,
      q.category === 'clinical' ? right : true,
      { [q.domain]: right ? 100 : 40 },
    );
  };

  const handleNext = () => {
    setSelectedOption('');
    setTypedAnswer('');
    setSubmitted(false);
    if (currentIndex + 1 < questionDeck.length) {
      setCurrentIndex((i) => i + 1);
    } else {
      setSeed((s) => s + 1);
      setCurrentIndex(0);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-700">
            Active Recall Assessment Engine
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900">
            Pharmacology Quiz Centre
          </h1>
        </div>
        <MasteryHubSubNav activeView={activeView} onNavigate={onNavigate} dueReviewCount={dueReviewCount} />
      </div>

      {/* Mode Selector + Session Score */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'mixed' as const, label: 'Mixed Adaptive Deck' },
            { id: 'rapid-recall' as const, label: 'Drug ↔ Rapid Recall' },
            { id: 'mechanism' as const, label: 'Mechanism & Receptors' },
            { id: 'clinical' as const, label: 'Clinical Vignettes & Safety' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeChange(m.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                mode === m.id
                  ? 'bg-sky-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs font-mono text-slate-600 tabular-nums">
          <span>
            Session: {sessionStats.correct}/{sessionStats.answered} correct
          </span>
          <button
            type="button"
            onClick={() => {
              setSeed((s) => s + 1);
              setCurrentIndex(0);
              setSubmitted(false);
              setSelectedOption('');
              setTypedAnswer('');
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> New Shuffle
          </button>
        </div>
      </div>

      {/* Active Question Card */}
      {currentItem && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
            <span>
              QUESTION {currentIndex + 1} OF {questionDeck.length} · {currentItem.question.category.toUpperCase()} ·{' '}
              {currentItem.question.domain.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={() => onOpenDrug(currentItem.drugId)}
              className="font-semibold text-sky-700 hover:underline"
            >
              #{currentItem.drugId} {currentItem.drugName} →
            </button>
          </div>

          <h2 className="font-serif text-xl font-semibold leading-snug text-slate-900 sm:text-2xl">
            {currentItem.question.prompt}
          </h2>

          {currentItem.question.options && currentItem.question.options.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {currentItem.question.options.map((opt) => {
                const chosen = selectedOption === opt;
                const isAnswerOpt =
                  opt.trim().toLowerCase() === currentItem.question.correctAnswer.trim().toLowerCase();
                let style = 'border-slate-200 bg-white text-slate-800 hover:border-sky-300';
                if (submitted) {
                  if (isAnswerOpt) style = 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950';
                  else if (chosen) style = 'border-red-400 bg-red-50 text-red-950';
                } else if (chosen) {
                  style = 'border-sky-600 bg-sky-50 font-semibold text-sky-950';
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={submitted}
                    onClick={() => setSelectedOption(opt)}
                    className={`rounded-xl border p-4 text-left text-sm transition-colors ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor="quiz-short-answer" className="block text-xs font-semibold text-slate-600">
                Type your mechanistic recall answer:
              </label>
              <input
                id="quiz-short-answer"
                type="text"
                disabled={submitted}
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                placeholder="Enter key mechanism, receptor, or clinical decision..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
          )}

          {submitted && (
            <div
              className={`rounded-xl border p-4 text-sm space-y-1.5 ${
                isCorrect
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <p className="flex items-center gap-2 font-semibold">
                {isCorrect ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-700" />
                )}
                {isCorrect ? 'Correct — Mastery & FSRS interval updated.' : 'Not quite — Review the mechanism below.'}
              </p>
              <p className="text-xs">
                <strong>Correct Answer:</strong> {currentItem.question.correctAnswer}
              </p>
              <p className="text-xs leading-relaxed">{currentItem.question.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">
              All answers feed into your 10-domain pharmacology mastery model.
            </span>
            {!submitted ? (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={
                  currentItem.question.options && currentItem.question.options.length > 0
                    ? !selectedOption
                    : typedAnswer.trim().length < 2
                }
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                Check Answer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                Next Question →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
