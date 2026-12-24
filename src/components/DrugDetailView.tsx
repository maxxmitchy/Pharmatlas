import { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronRight,
  Layers,
  Palette,
  Share2,
  StickyNote,
} from 'lucide-react';
import { DRUG_BY_ID } from '@/src/data/drugs';
import { RECEPTOR_LIBRARY } from '@/src/data/atlas/receptors';
import { PATHWAY_LIBRARY } from '@/src/data/atlas/pathways';
import type { DrugProgress, DrugRecord, MasteryDomain } from '@/src/types/pharmacology';
import type { DrugExportSectionKey } from '@/src/utils/studioRenderer';

interface DrugDetailViewProps {
  drug: DrugRecord;
  progress?: DrugProgress;
  isBookmarked: boolean;
  onBack: () => void;
  onOpenDrug: (drugId: string) => void;
  onOpenReceptor: (receptorId: string) => void;
  onOpenPathway: (pathwayId: string) => void;
  onLaunchExplain: (drugId: string) => void;
  onExportSection: (drug: DrugRecord, section: DrugExportSectionKey) => void;
  onToggleBookmark: (drug: DrugRecord) => void;
  onSaveQuickNote: (drug: DrugRecord, title: string, content: string) => void;
  onMarkSectionRead: (drugId: string, sectionNumber: number) => void;
  onCompleteDrugQuiz: (
    drugId: string,
    scorePct: number,
    mechanismPassed: boolean,
    clinicalPassed: boolean,
    domainResults: Partial<Record<MasteryDomain, number>>,
  ) => void;
}

const SECTION_NAV = [
  { num: 1, key: 'classification' as const, label: '1. Classification' },
  { num: 2, key: 'moa' as const, label: '2. Mechanism (MOA)' },
  { num: 3, key: 'targets' as const, label: '3. Targets' },
  { num: 4, key: 'physiology' as const, label: '4. Physiology' },
  { num: 5, key: 'pathophysiology' as const, label: '5. Pathophysiology' },
  { num: 6, key: 'rationale' as const, label: '6. Rationale' },
  { num: 7, key: 'pk' as const, label: '7. Pharmacokinetics' },
  { num: 8, key: 'adverse' as const, label: '8. Adverse Effects' },
  { num: 9, key: 'contraindications' as const, label: '9. Safety & CIs' },
  { num: 10, key: 'interactions' as const, label: '10. Interactions' },
  { num: 11, key: 'clinical' as const, label: '11. Clinical Practice' },
  { num: 12, key: 'comparative' as const, label: '12. Comparative' },
];

export function DrugDetailView({
  drug,
  progress,
  isBookmarked,
  onBack,
  onOpenDrug,
  onOpenReceptor,
  onOpenPathway,
  onLaunchExplain,
  onExportSection,
  onToggleBookmark,
  onSaveQuickNote,
  onMarkSectionRead,
  onCompleteDrugQuiz,
}: DrugDetailViewProps) {
  const fp = drug.fullProfile;
  const [activeMoaStep, setActiveMoaStep] = useState(0);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteTitle, setNoteTitle] = useState(`${drug.genericName} — Key Pearl`);
  const [noteBody, setNoteBody] = useState('');
  const [noteSavedMsg, setNoteSavedMsg] = useState(false);

  // Embedded 15-question assessment state
  const [quizStarted, setQuizStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState<{ score: number; correct: number; total: number } | null>(null);

  const linkedReceptors = RECEPTOR_LIBRARY.filter((r) => drug.receptorIds.includes(r.id));
  const linkedPathways = PATHWAY_LIBRARY.filter((p) => drug.pathwayIds.includes(p.id));

  const handleSaveNote = () => {
    if (!noteBody.trim()) return;
    onSaveQuickNote(drug, noteTitle.trim() || `${drug.genericName} Note`, noteBody.trim());
    setNoteBody('');
    setShowNoteForm(false);
    setNoteSavedMsg(true);
    setTimeout(() => setNoteSavedMsg(false), 2500);
  };

  const evaluateQuiz = () => {
    if (!fp) return;
    let correct = 0;
    let mechTotal = 0;
    let mechCorrect = 0;
    let clinTotal = 0;
    let clinCorrect = 0;
    const domainBuckets: Record<string, { c: number; t: number }> = {};

    for (const q of fp.questions) {
      const userAns = (answers[q.id] || '').trim().toLowerCase();
      let isRight = false;
      if (q.options && q.options.length > 0) {
        isRight = userAns === q.correctAnswer.trim().toLowerCase();
      } else if (q.acceptedKeywords && q.acceptedKeywords.length > 0) {
        isRight = q.acceptedKeywords.some((kw) => userAns.includes(kw.toLowerCase()));
      } else {
        isRight = userAns.length > 3 && q.correctAnswer.toLowerCase().includes(userAns);
      }

      if (isRight) correct += 1;
      if (q.category === 'mechanism') {
        mechTotal += 1;
        if (isRight) mechCorrect += 1;
      }
      if (q.category === 'clinical') {
        clinTotal += 1;
        if (isRight) clinCorrect += 1;
      }
      const b = domainBuckets[q.domain] ?? { c: 0, t: 0 };
      b.t += 1;
      if (isRight) b.c += 1;
      domainBuckets[q.domain] = b;
    }

    const total = fp.questions.length;
    const score = Math.round((correct / Math.max(1, total)) * 100);
    const domainResults: Partial<Record<MasteryDomain, number>> = {};
    for (const [dom, { c, t }] of Object.entries(domainBuckets)) {
      domainResults[dom as MasteryDomain] = Math.round((c / Math.max(1, t)) * 100);
    }

    setQuizSubmitted(true);
    setQuizResult({ score, correct, total });
    onCompleteDrugQuiz(
      drug.id,
      score,
      mechTotal === 0 ? score >= 75 : mechCorrect / mechTotal >= 0.75,
      clinTotal === 0 ? score >= 75 : clinCorrect / clinTotal >= 0.75,
      domainResults,
    );
  };

  const renderSectionExport = (sectionKey: DrugExportSectionKey, sectionNum: number) => (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onMarkSectionRead(drug.id, sectionNum)}
        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
          progress?.sectionsRead?.includes(sectionNum)
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
        }`}
      >
        {progress?.sectionsRead?.includes(sectionNum) ? 'Read' : 'Mark Read'}
      </button>
      <button
        type="button"
        onClick={() => onExportSection(drug, sectionKey)}
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-sky-800"
      >
        <Share2 className="h-3 w-3" aria-hidden="true" />
        Export
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to 300-Drug Library
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleBookmark(drug)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              isBookmarked
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>

          <button
            type="button"
            onClick={() => setShowNoteForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <StickyNote className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
            Add Note
          </button>

          <button
            type="button"
            onClick={() => onExportSection(drug, 'carousel')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100"
          >
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            Export 5-Slide X Carousel
          </button>

          {fp && (
            <button
              type="button"
              onClick={() => onLaunchExplain(drug.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Brain className="h-3.5 w-3.5" aria-hidden="true" />
              Explain Without Looking
            </button>
          )}
        </div>
      </div>

      {noteSavedMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900">
          Personal note saved to your local IndexedDB notebook.
        </div>
      )}

      {showNoteForm && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Save Personal Study Note for {drug.genericName}</h2>
            <button type="button" onClick={() => setShowNoteForm(false)} className="text-xs text-slate-500">
              Cancel
            </button>
          </div>
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Note title"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <textarea
            rows={3}
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Record a clinical pearl, difficult mechanism, or mnemonic..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={handleSaveNote}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Save Note
          </button>
        </div>
      )}

      {/* Drug Header Monograph */}
      <header className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-500">
          <span>
            DRUG #{drug.id} · MODULE {drug.module} · {drug.contentStage === 'verified-full' ? 'VERIFIED 12-PART MONOGRAPH' : 'STRUCTURED CURRICULUM BLUEPRINT'}
          </span>
          <span>
            Status: <strong className="uppercase text-slate-800">{progress?.status ?? 'not-started'}</strong> · Reviewed {drug.lastReviewed}
          </span>
        </div>

        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          {drug.genericName}
        </h1>

        <p className="mt-1.5 text-sm font-medium text-slate-700">
          {drug.pharmacologicalClass} · {drug.therapeuticClass} · Subclass: {drug.subclass}
        </p>

        <p className="mt-3 max-w-4xl text-sm leading-relaxed text-slate-600">{drug.primaryMechanismShort}</p>

        <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
          <div>
            <span className="font-mono uppercase text-slate-400">Common Brands</span>
            <p className="mt-0.5 font-medium text-slate-800">{drug.brandNames.join(', ')}</p>
          </div>
          <div>
            <span className="font-mono uppercase text-slate-400">Origin &amp; Activation</span>
            <p className="mt-0.5 font-medium text-slate-800 capitalize">
              {drug.origin} · {drug.isProdrug ? 'Prodrug (requires activation)' : 'Active parent drug'}
            </p>
          </div>
          <div>
            <span className="font-mono uppercase text-slate-400">Organ Systems</span>
            <p className="mt-0.5 font-medium text-slate-800">{drug.organSystems.join(' · ')}</p>
          </div>
          <div>
            <span className="font-mono uppercase text-slate-400">Primary Targets</span>
            <p className="mt-0.5 font-medium text-slate-800">{drug.primaryTargetsShort.join(' · ')}</p>
          </div>
        </div>

        {/* Interconnected Knowledge Graph Quick Links */}
        {(linkedReceptors.length > 0 || linkedPathways.length > 0) && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs">
            <span className="font-mono uppercase text-slate-400 mr-1">Connected Atlas:</span>
            {linkedReceptors.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => onOpenReceptor(rec.id)}
                className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 font-medium text-sky-900 hover:bg-sky-100"
              >
                <Layers className="h-3 w-3" /> {rec.name}
              </button>
            ))}
            {linkedPathways.map((pw) => (
              <button
                key={pw.id}
                type="button"
                onClick={() => onOpenPathway(pw.id)}
                className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2.5 py-1 font-medium text-violet-900 hover:bg-violet-100"
              >
                <ChevronRight className="h-3 w-3" /> {pw.name}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* If Architecture Blueprint (Drugs 051–300) */}
      {!fp ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-sm text-sky-950">
            <strong>Curriculum Blueprint Status (Module {drug.module}):</strong> Drug #{drug.id} is mapped into the
            300-drug architecture with verified classification, molecular targets, mechanism summary, organ systems,
            interconnected receptor/pathway links, and Publishing Studio export. Full 12-part textbook monographs are
            currently complete for all 50 medicines in Module 1 (#001–#050).
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <h2 className="font-serif text-lg font-semibold text-slate-900">Core Mechanism &amp; Molecular Targets</h2>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">{drug.primaryMechanismShort}</p>
              <ul className="mt-3 list-disc pl-5 text-sm text-slate-600 space-y-1">
                {drug.primaryTargetsShort.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <h2 className="font-serif text-lg font-semibold text-slate-900">Primary Clinical Indications</h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-slate-700 space-y-1.5">
                {drug.indicationsShort.map((ind) => (
                  <li key={ind}>{ind}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onExportSection(drug, 'classification')}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Export Study Graphic to Publishing Studio
            </button>
            <button
              type="button"
              onClick={() => onOpenDrug('001')}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Full 12-Part Example (#001 Adrenaline)
            </button>
          </div>
        </section>
      ) : (
        /* Full 12-Part Verified Clinical Monograph Layout */
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Sticky Outline Nav */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                12-Part Mastery Framework
              </p>
              <nav aria-label="Drug sections" className="mt-3 space-y-1">
                {SECTION_NAV.map((item) => {
                  const isRead = progress?.sectionsRead?.includes(item.num);
                  return (
                    <a
                      key={item.num}
                      href={`#sec-${item.num}`}
                      className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-800"
                    >
                      <span>{item.label}</span>
                      {isRead && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />}
                    </a>
                  );
                })}
                <a
                  href="#sec-assessment"
                  className="mt-2 flex items-center justify-between rounded-md border-t border-slate-100 px-2.5 pt-2.5 pb-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-50"
                >
                  <span>15-Question Mastery Check</span>
                </a>
              </nav>
              <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500">
                Reading alone marks sections read, never MASTERED. Mastery requires verified recall, clinical cases, and
                delayed FSRS retention.
              </p>
            </div>
          </aside>

          {/* Main 12-Part Content Column */}
          <div className="space-y-6 lg:col-span-9">
            {/* PART 1: CLASSIFICATION & FAMILY DIAGRAM */}
            <section id="sec-1" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">1. Drug Classification &amp; Family Tree</h2>
                {renderSectionExport('classification', 1)}
              </div>

              {/* Clean SVG Drug Family Hierarchy */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
                <svg viewBox="0 0 780 165" className="w-full min-w-[580px] h-auto" role="img" aria-label={`Drug family diagram for ${drug.genericName}`}>
                  <rect x="8" y="44" width="195" height="72" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
                  <text x="105" y="65" textAnchor="middle" fontSize="9.5" fill="#64748B" fontFamily="IBM Plex Mono">SUPERCLASS</text>
                  <foreignObject x="16" y="70" width="179" height="42">
                    <div className="flex h-full items-center justify-center text-center text-[11px] font-semibold leading-tight text-slate-900">
                      {fp.familyHierarchy.superclass}
                    </div>
                  </foreignObject>

                  <line x1="203" y1="80" x2="238" y2="80" stroke="#0284C7" strokeWidth="2" />

                  <rect x="238" y="44" width="215" height="72" rx="10" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
                  <text x="345" y="65" textAnchor="middle" fontSize="9.5" fill="#0369A1" fontFamily="IBM Plex Mono">PHARMACOLOGICAL CLASS</text>
                  <foreignObject x="246" y="70" width="199" height="42">
                    <div className="flex h-full items-center justify-center text-center text-[11px] font-semibold leading-tight text-slate-900">
                      {fp.familyHierarchy.class}
                    </div>
                  </foreignObject>

                  <line x1="453" y1="80" x2="488" y2="80" stroke="#0284C7" strokeWidth="2" />

                  <rect x="488" y="12" width="282" height="62" rx="10" fill="#0F172A" />
                  <text x="629" y="32" textAnchor="middle" fontSize="9.5" fill="#94A3B8" fontFamily="IBM Plex Mono">FEATURED MEDICINE</text>
                  <foreignObject x="498" y="36" width="262" height="32">
                    <div className="flex h-full items-center justify-center text-center text-[12px] font-bold leading-tight text-white">
                      #{drug.id} {drug.genericName}
                    </div>
                  </foreignObject>

                  <rect x="488" y="88" width="282" height="66" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
                  <text x="629" y="106" textAnchor="middle" fontSize="9.5" fill="#64748B" fontFamily="IBM Plex Mono">CLASS SIBLINGS</text>
                  <foreignObject x="498" y="110" width="262" height="38">
                    <div className="flex h-full items-center justify-center text-center text-[11px] leading-tight text-slate-700">
                      {fp.familyHierarchy.siblings.slice(0, 4).join(' · ')}
                    </div>
                  </foreignObject>
                </svg>
              </div>

              {fp.relatedDrugs.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700">Related Drugs:</span>
                  {fp.relatedDrugs.map((rel) =>
                    rel.id && DRUG_BY_ID[rel.id] ? (
                      <button
                        key={rel.name}
                        type="button"
                        onClick={() => onOpenDrug(rel.id!)}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-800 hover:border-sky-300 hover:text-sky-800"
                      >
                        {rel.name} ({rel.relation})
                      </button>
                    ) : (
                      <span key={rel.name} className="text-slate-600">
                        {rel.name} ({rel.relation})
                      </span>
                    ),
                  )}
                </div>
              )}
            </section>

            {/* PART 2: MECHANISM OF ACTION (INTERACTIVE 9-STEP STEPPER) */}
            <section id="sec-2" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">2. Mechanism of Action (9-Step Progression)</h2>
                {renderSectionExport('moa', 2)}
              </div>

              <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4 text-sm text-violet-950">
                <strong>Core Principle:</strong> {fp.moaKeyPrinciple}
              </div>

              {/* Interactive Stepper Bar */}
              <div className="flex flex-wrap gap-1.5">
                {fp.moaSteps.map((st, idx) => (
                  <button
                    key={st.step}
                    type="button"
                    onClick={() => setActiveMoaStep(idx)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                      activeMoaStep === idx
                        ? 'bg-violet-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {st.step}. {st.stage}
                  </button>
                ))}
              </div>

              {/* Highlighted Step Card */}
              {fp.moaSteps[activeMoaStep] && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="font-mono text-xs font-semibold uppercase text-violet-700">
                    Step {fp.moaSteps[activeMoaStep].step} of {fp.moaSteps.length} · {fp.moaSteps[activeMoaStep].stage}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{fp.moaSteps[activeMoaStep].title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{fp.moaSteps[activeMoaStep].detail}</p>
                </div>
              )}

              {/* Full Ordered List */}
              <ol className="grid gap-2.5 sm:grid-cols-3">
                {fp.moaSteps.map((st, idx) => (
                  <li key={st.step}>
                    <button
                      type="button"
                      onClick={() => setActiveMoaStep(idx)}
                      className={`h-full w-full rounded-xl border p-3 text-left transition-colors ${
                        activeMoaStep === idx
                          ? 'border-violet-400 bg-violet-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="font-mono text-[11px] font-semibold text-violet-700">
                        0{st.step} · {st.stage}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-900">{st.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{st.detail}</p>
                    </button>
                  </li>
                ))}
              </ol>
            </section>

            {/* PART 3: PHARMACOLOGICAL TARGETS */}
            <section id="sec-3" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">3. Pharmacological Targets &amp; Signalling</h2>
                {renderSectionExport('targets', 3)}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {fp.targets.map((t) => (
                  <div key={t.name} className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{t.name}</h3>
                      <span className="font-mono text-[11px] uppercase text-sky-700">{t.type}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-800">Normal Role:</strong> {t.normalFunction}
                    </p>
                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-800">Drug Action:</strong> {t.drugAction}
                    </p>
                    <p className="text-xs text-violet-900 bg-violet-50/70 rounded-lg p-2">
                      <strong>Cascade:</strong> {t.signalingCascade}
                    </p>
                    {t.receptorId && (
                      <button
                        type="button"
                        onClick={() => onOpenReceptor(t.receptorId!)}
                        className="text-xs font-semibold text-sky-700 hover:underline"
                      >
                        Inspect receptor in Receptor Atlas →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* PART 4 & 5: NORMAL PHYSIOLOGY + PATHOPHYSIOLOGY */}
            <section id="sec-4" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">4. Normal Physiology</h2>
                {renderSectionExport('physiology', 4)}
              </div>
              <p className="text-sm leading-relaxed text-slate-700">{fp.normalPhysiology.overview}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {fp.normalPhysiology.systems.map((sys) => (
                  <div key={sys.title} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <h3 className="text-sm font-semibold text-slate-900">{sys.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{sys.explanation}</p>
                  </div>
                ))}
              </div>
            </section>

            <section id="sec-5" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">
                  5. Pathophysiology: {fp.pathophysiology.condition}
                </h2>
                {renderSectionExport('pathophysiology', 5)}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 text-sm text-slate-700">
                <div>
                  <p><strong>What goes wrong:</strong> {fp.pathophysiology.whatGoesWrong}</p>
                  <p className="mt-2"><strong>Why it happens:</strong> {fp.pathophysiology.whyItHappens}</p>
                </div>
                <div>
                  <p><strong>Cellular changes:</strong> {fp.pathophysiology.cellularChanges}</p>
                  <p className="mt-2"><strong>Tissue changes:</strong> {fp.pathophysiology.tissueChanges}</p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 font-mono uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Parameter</th>
                      <th className="px-4 py-2.5 text-emerald-800">Healthy Physiology</th>
                      <th className="px-4 py-2.5 text-red-800">Diseased State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {fp.pathophysiology.healthyVsDiseased.map((row) => (
                      <tr key={row.parameter}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{row.parameter}</td>
                        <td className="px-4 py-2.5 text-slate-700">{row.healthy}</td>
                        <td className="px-4 py-2.5 text-slate-700">{row.diseased}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* PART 6: THERAPEUTIC RATIONALE */}
            <section id="sec-6" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">6. Therapeutic Rationale</h2>
                {renderSectionExport('rationale', 6)}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-xs text-slate-700">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                  <p className="font-semibold text-emerald-950">Why this medicine is chosen</p>
                  <p className="mt-1 leading-relaxed">{fp.therapeuticRationale.whyUsed}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <p className="font-semibold text-slate-900">Process corrected</p>
                  <p className="mt-1 leading-relaxed">{fp.therapeuticRationale.processCorrected}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <p className="font-semibold text-slate-900">Symptomatic vs Disease-Modifying</p>
                  <p className="mt-1 leading-relaxed">{fp.therapeuticRationale.diseaseModifying}</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5">
                  <p className="font-semibold text-amber-950">When an alternative is preferred</p>
                  <p className="mt-1 leading-relaxed">{fp.therapeuticRationale.whenAlternativePreferred}</p>
                </div>
              </div>
            </section>

            {/* PART 7: PHARMACOKINETICS */}
            <section id="sec-7" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">7. Pharmacokinetics (ADME)</h2>
                {renderSectionExport('pk', 7)}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <p className="font-mono uppercase text-sky-700 font-semibold">Absorption</p>
                  <p className="mt-1 text-slate-700">{fp.pharmacokinetics.absorption}</p>
                  <p className="mt-1.5 text-slate-500">F: {fp.pharmacokinetics.bioavailability}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <p className="font-mono uppercase text-violet-700 font-semibold">Distribution</p>
                  <p className="mt-1 text-slate-700">{fp.pharmacokinetics.distribution}</p>
                  <p className="mt-1.5 text-slate-500">Vd: {fp.pharmacokinetics.volumeOfDistribution} · PB: {fp.pharmacokinetics.proteinBinding}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <p className="font-mono uppercase text-amber-700 font-semibold">Metabolism</p>
                  <p className="mt-1 text-slate-700">{fp.pharmacokinetics.metabolism}</p>
                  <p className="mt-1.5 text-slate-500">Active metabolites: {fp.pharmacokinetics.activeMetabolites}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <p className="font-mono uppercase text-emerald-700 font-semibold">Elimination</p>
                  <p className="mt-1 text-slate-700">{fp.pharmacokinetics.elimination}</p>
                  <p className="mt-1.5 text-slate-500">t½: {fp.pharmacokinetics.halfLife}</p>
                </div>
              </div>
              <p className="text-xs text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                <strong>Routes:</strong> {fp.pharmacokinetics.routes.join(' · ')} — <strong>Clinical Significance:</strong>{' '}
                {fp.pharmacokinetics.clinicalSignificance}
              </p>
            </section>

            {/* PART 8: ADVERSE EFFECTS */}
            <section id="sec-8" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">8. Adverse Effects &amp; Mechanistic Organ Map</h2>
                {renderSectionExport('adverse', 8)}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {fp.adverseEffects.map((ae) => (
                  <div key={`${ae.system}-${ae.effect}`} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-500 uppercase">{ae.system}</span>
                      <span
                        className={`font-mono font-semibold uppercase ${
                          ae.category === 'life-threatening' ? 'text-red-700' : 'text-amber-700'
                        }`}
                      >
                        {ae.category}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{ae.effect}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{ae.mechanism}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* PART 9: CONTRAINDICATIONS & SPECIAL POPULATIONS */}
            <section id="sec-9" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">9. Contraindications, Precautions &amp; Populations</h2>
                {renderSectionExport('contraindications', 9)}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-red-200 bg-red-50/40 p-4">
                  <h3 className="text-xs font-mono font-semibold uppercase text-red-800">Absolute Contraindications</h3>
                  <ul className="mt-2 space-y-2 text-xs text-slate-800">
                    {fp.contraindications.absolute.map((a) => (
                      <li key={a.item}>
                        <strong>{a.item}:</strong> {a.why}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                  <h3 className="text-xs font-mono font-semibold uppercase text-amber-800">Relative Precautions</h3>
                  <ul className="mt-2 space-y-2 text-xs text-slate-800">
                    {fp.contraindications.relative.map((r) => (
                      <li key={r.item}>
                        <strong>{r.item}:</strong> {r.why}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                {fp.contraindications.specialPopulations.map((sp) => (
                  <div key={sp.population} className="rounded-lg border border-slate-200 p-3">
                    <p className="font-semibold text-slate-900">{sp.population}</p>
                    <p className="mt-0.5 text-slate-700">{sp.guidance}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* PART 10: DRUG INTERACTIONS */}
            <section id="sec-10" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">10. Clinically Important Drug Interactions</h2>
                {renderSectionExport('interactions', 10)}
              </div>
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                {fp.interactions.map((inter) => (
                  <div key={inter.interactingDrug} className="p-4 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{inter.interactingDrug}</span>
                      <span className="font-mono uppercase text-amber-800 font-semibold">
                        {inter.severity} · {inter.type} ({inter.subtype})
                      </span>
                    </div>
                    <p className="text-slate-600"><strong>Mechanism:</strong> {inter.mechanism}</p>
                    <p className="text-slate-800"><strong>Clinical Action:</strong> {inter.clinicalSignificance}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* PART 11: CLINICAL APPLICATION & NIGERIAN PRACTICE */}
            <section id="sec-11" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">11. Clinical Application &amp; Bedside Case</h2>
                {renderSectionExport('clinical', 11)}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 text-xs text-slate-700">
                <div className="space-y-2">
                  <p><strong>Approved Indications:</strong> {fp.clinicalApplication.approvedIndications.join('; ')}</p>
                  <p><strong>Dosing Principles:</strong> {fp.clinicalApplication.dosingPrinciples}</p>
                  <p><strong>Monitoring:</strong> {fp.clinicalApplication.monitoring.join(' · ')}</p>
                </div>
                <div className="space-y-2">
                  <p><strong>International Guidelines:</strong> {fp.clinicalApplication.internationalGuidelines}</p>
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-emerald-950">
                    <strong>Nigerian Clinical Practice:</strong> {fp.clinicalApplication.nigerianContext}
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
                <p className="font-mono font-semibold uppercase text-sky-800">Bedside Clinical Example</p>
                <p className="text-slate-800"><strong>Presentation:</strong> {fp.clinicalApplication.caseExample.presentation}</p>
                <p className="text-slate-800"><strong>Decision:</strong> {fp.clinicalApplication.caseExample.decision}</p>
                <p className="text-slate-600"><strong>Pharmacological Rationale:</strong> {fp.clinicalApplication.caseExample.rationale}</p>
              </div>
            </section>

            {/* PART 12: COMPARATIVE PHARMACOLOGY */}
            <section id="sec-12" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-slate-900">12. Comparative Pharmacology</h2>
                {renderSectionExport('comparative', 12)}
              </div>
              <div className="space-y-3">
                {fp.comparative.map((comp) => (
                  <div key={comp.comparator} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {drug.genericName} vs {comp.comparator}
                      </h3>
                      {comp.comparatorId && DRUG_BY_ID[comp.comparatorId] && (
                        <button
                          type="button"
                          onClick={() => onOpenDrug(comp.comparatorId!)}
                          className="font-semibold text-sky-700 hover:underline"
                        >
                          Open {comp.comparator} →
                        </button>
                      )}
                    </div>
                    <p className="text-slate-700"><strong>Key Difference:</strong> {comp.differences}</p>
                    <p className="text-slate-700"><strong>Selectivity:</strong> {comp.selectivityDifference}</p>
                    <p className="text-emerald-900"><strong>When Preferred:</strong> {comp.whenPreferred}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* CONCLUSION & 15-QUESTION MASTERY CHECK */}
            <section id="sec-assessment" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-slate-900">
                    Active Recall Assessment ({fp.questions.length} Questions)
                  </h2>
                  <p className="text-xs text-slate-600">
                    5 rapid recall · 5 mechanism · 5 clinical vignettes — feeds directly into your FSRS &amp; Mastery score.
                  </p>
                </div>
                {!quizStarted && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuizStarted(true);
                      setQuizSubmitted(false);
                      setAnswers({});
                      setQuizResult(null);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                  >
                    <BookOpen className="h-4 w-4" />
                    Start 15-Question Mastery Check
                  </button>
                )}
              </div>

              {/* Key Takeaways & Checklist */}
              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <h3 className="font-semibold text-slate-900">Key Clinical Takeaways</h3>
                  <ul className="mt-2 list-disc pl-4 space-y-1 text-slate-700">
                    {fp.keyTakeaways.map((kt) => (
                      <li key={kt}>{kt}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <h3 className="font-semibold text-slate-900">Mastery Checklist</h3>
                  <ul className="mt-2 space-y-1 text-slate-700">
                    {fp.masteryChecklist.map((mc) => (
                      <li key={mc} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{mc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {quizStarted && (
                <div className="space-y-4 border-t border-slate-200 pt-5">
                  {fp.questions.map((q, idx) => {
                    const userVal = answers[q.id] || '';
                    return (
                      <div key={q.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
                          <span>Q{idx + 1} · {q.category.replace('-', ' ')}</span>
                          <span>{q.domain}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-900">{q.prompt}</p>

                        {q.options && q.options.length > 0 ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {q.options.map((opt) => {
                              const selected = userVal === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={quizSubmitted}
                                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                                  className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                                    selected
                                      ? 'border-sky-600 bg-sky-50 font-semibold text-sky-950'
                                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <input
                            type="text"
                            disabled={quizSubmitted}
                            value={userVal}
                            onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                            placeholder="Type your mechanistic answer..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                          />
                        )}

                        {quizSubmitted && (
                          <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                            <p className="font-semibold text-slate-900">Expected Answer: {q.correctAnswer}</p>
                            <p className="mt-1">{q.explanation}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {!quizSubmitted ? (
                    <button
                      type="button"
                      onClick={evaluateQuiz}
                      className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      Submit &amp; Score Assessment
                    </button>
                  ) : (
                    quizResult && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs uppercase font-semibold text-emerald-800">
                            Assessment Recorded to FSRS &amp; Mastery Tracker
                          </p>
                          <p className="mt-0.5 text-lg font-bold text-emerald-950 tabular-nums">
                            Score: {quizResult.score}% ({quizResult.correct} / {quizResult.total} correct)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onLaunchExplain(drug.id)}
                          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          Now Try Explain Without Looking →
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Authoritative Citations */}
              <div className="border-t border-slate-100 pt-4 text-[11px] text-slate-500">
                <span className="font-semibold text-slate-700">Reference Sources: </span>
                {fp.citations.map((c) => `${c.source} (${c.detail})`).join(' · ')}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
