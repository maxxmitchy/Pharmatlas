import { useMemo, useState } from 'react';
import { BookOpen, Brain, Palette, Search } from 'lucide-react';
import { DRUGS_300, getAllOrganSystems, getAllPharmacologicalClasses } from '@/src/data/drugs';
import { MODULES } from '@/src/data/modules';
import type { ContentStage, DrugProgress, MasteryStatus, ModuleNumber } from '@/src/types/pharmacology';

interface DrugLibraryViewProps {
  progressMap: Record<string, DrugProgress>;
  onOpenDrug: (drugId: string) => void;
  onLaunchExplain: (drugId: string) => void;
  onLaunchStudio: (drugId: string) => void;
}

const STATUS_LABELS: Record<MasteryStatus, string> = {
  'not-started': 'Not started',
  studying: 'Studying',
  provisional: 'Provisional mastery',
  mastered: 'MASTERED',
};

export function DrugLibraryView({
  progressMap,
  onOpenDrug,
  onLaunchExplain,
  onLaunchStudio,
}: DrugLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<ModuleNumber | 'all'>('all');
  const [organFilter, setOrganFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<MasteryStatus | 'all'>('all');
  const [stageFilter, setStageFilter] = useState<ContentStage | 'all'>('all');

  const organSystems = useMemo(() => getAllOrganSystems(), []);
  const drugClasses = useMemo(() => getAllPharmacologicalClasses(), []);

  const filteredDrugs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DRUGS_300.filter((drug) => {
      if (moduleFilter !== 'all' && drug.module !== moduleFilter) return false;
      if (organFilter !== 'all' && !drug.organSystems.includes(organFilter)) return false;
      if (classFilter !== 'all' && drug.pharmacologicalClass !== classFilter) return false;
      if (stageFilter !== 'all' && drug.contentStage !== stageFilter) return false;
      const st: MasteryStatus = progressMap[drug.id]?.status ?? 'not-started';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (q) {
        const hay = [
          drug.id,
          drug.genericName,
          ...drug.brandNames,
          drug.pharmacologicalClass,
          drug.therapeuticClass,
          drug.primaryMechanismShort,
          ...drug.primaryTargetsShort,
          ...drug.indicationsShort,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, moduleFilter, organFilter, classFilter, stageFilter, statusFilter, progressMap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-700">
            Complete Curriculum Architecture
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900">
            The 300-Drug Library
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Drugs #001–#050 contain complete verified 12-part profiles, 15 assessment items, and Explain Without Looking
            rubrics; Drugs #051–#300 carry verified structured clinical blueprints.
          </p>
        </div>
        <div className="font-mono text-sm font-medium text-slate-700 tabular-nums">
          Showing {filteredDrugs.length} / {DRUGS_300.length} drugs
        </div>
      </div>

      {/* Module Selector Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist" aria-label="Filter by module">
        <button
          type="button"
          onClick={() => setModuleFilter('all')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            moduleFilter === 'all'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          All 300 Drugs
        </button>
        {MODULES.map((m) => (
          <button
            key={m.number}
            type="button"
            onClick={() => setModuleFilter(m.number)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              moduleFilter === m.number
                ? 'bg-sky-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            M{m.number}: {m.shortTitle} ({m.range})
          </button>
        ))}
      </div>

      {/* Search & Structured Filter Controls */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2">
          <label htmlFor="drug-search" className="sr-only">
            Search drugs by generic, brand, receptor, or mechanism
          </label>
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            id="drug-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search generic, brand, target, or mechanism..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
        </div>

        <div>
          <label htmlFor="filter-organ" className="sr-only">
            Filter by organ system
          </label>
          <select
            id="filter-organ"
            value={organFilter}
            onChange={(e) => setOrganFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
          >
            <option value="all">All Organ Systems</option>
            {organSystems.map((org) => (
              <option key={org} value={org}>
                {org}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-class" className="sr-only">
            Filter by pharmacological class
          </label>
          <select
            id="filter-class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
          >
            <option value="all">All Classes</option>
            {drugClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-status" className="sr-only">
            Filter by mastery status
          </label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as MasteryStatus | 'all')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
          >
            <option value="all">All Mastery States</option>
            <option value="not-started">Not Started</option>
            <option value="studying">Studying</option>
            <option value="provisional">Provisional Mastery</option>
            <option value="mastered">Mastered</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-stage" className="sr-only">
            Filter by content depth
          </label>
          <select
            id="filter-stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as ContentStage | 'all')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
          >
            <option value="all">All Content Stages</option>
            <option value="verified-full">Full 12-Part Profiles (001–050)</option>
            <option value="architecture">Structured Blueprints (051–300)</option>
          </select>
        </div>
      </div>

      {/* Drug Grid */}
      {filteredDrugs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-900">No drugs matched your active filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setModuleFilter('all');
              setOrganFilter('all');
              setClassFilter('all');
              setStatusFilter('all');
              setStageFilter('all');
            }}
            className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredDrugs.map((drug) => {
            const prog = progressMap[drug.id];
            const status: MasteryStatus = prog?.status ?? 'not-started';
            const statusColor =
              status === 'mastered'
                ? 'text-emerald-700'
                : status === 'provisional'
                ? 'text-sky-700'
                : status === 'studying'
                ? 'text-amber-700'
                : 'text-slate-400';

            return (
              <article
                key={drug.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-sky-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-slate-500">
                      #{drug.id} · M{drug.module} · {drug.contentStage === 'verified-full' ? '12-Part Full' : 'Blueprint'}
                    </span>
                    <span className={`font-semibold ${statusColor}`}>{STATUS_LABELS[status]}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenDrug(drug.id)}
                    className="mt-2 block text-left font-serif text-xl font-semibold text-slate-900 hover:text-sky-700"
                  >
                    {drug.genericName}
                  </button>

                  <p className="mt-0.5 text-xs font-medium text-slate-600">
                    {drug.pharmacologicalClass} · Brands: {drug.brandNames.slice(0, 2).join(', ')}
                  </p>

                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {drug.primaryMechanismShort}
                  </p>

                  <p className="mt-2.5 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">Systems:</span> {drug.organSystems.join(' · ')}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenDrug(drug.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Study
                  </button>
                  {drug.contentStage === 'verified-full' && (
                    <button
                      type="button"
                      onClick={() => onLaunchExplain(drug.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Brain className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
                      Explain
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onLaunchStudio(drug.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Palette className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                    Studio
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
