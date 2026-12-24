import { useState } from 'react';
import { Bookmark, Plus, Trash2 } from 'lucide-react';
import { DRUGS_300, DRUG_BY_ID } from '@/src/data/drugs';
import type { AppView, BookmarkItem, PersonalNote } from '@/src/types/pharmacology';
import { MasteryHubSubNav } from './MasteryHubSubNav';

interface NotesBookmarksViewProps {
  activeView: AppView;
  dueReviewCount: number;
  bookmarks: BookmarkItem[];
  notes: PersonalNote[];
  onNavigate: (view: AppView) => void;
  onOpenDrug: (drugId: string) => void;
  onAddNote: (note: Omit<PersonalNote, 'id' | 'updatedAt'>) => void;
  onDeleteNote: (noteId: string) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
}

const CATEGORIES: PersonalNote['category'][] = [
  'Difficult Mechanism',
  'Clinical Pearl',
  'Exam Revision',
  'Personal Note',
];

export function NotesBookmarksView({
  activeView,
  dueReviewCount,
  bookmarks,
  notes,
  onNavigate,
  onOpenDrug,
  onAddNote,
  onDeleteNote,
  onDeleteBookmark,
}: NotesBookmarksViewProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PersonalNote['category']>('Clinical Pearl');
  const [drugId, setDrugId] = useState('001');
  const [filterCat, setFilterCat] = useState<PersonalNote['category'] | 'all'>('all');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onAddNote({
      title: title.trim(),
      content: content.trim(),
      category,
      drugId: drugId || undefined,
    });
    setTitle('');
    setContent('');
  };

  const visibleNotes = notes.filter((n) => filterCat === 'all' || n.category === filterCat);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-violet-700">
            Local-First IndexedDB Study Vault
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900">
            Bookmarks &amp; Personal Notes
          </h1>
        </div>
        <MasteryHubSubNav activeView={activeView} onNavigate={onNavigate} dueReviewCount={dueReviewCount} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Create Note + Saved Notes */}
        <div className="space-y-6 lg:col-span-7">
          <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-slate-900">New Study Note</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="note-title" className="block text-xs font-semibold text-slate-600 mb-1">
                  Title
                </label>
                <input
                  id="note-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Why β-blockers worsen anaphylaxis"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="note-category" className="block text-xs font-semibold text-slate-600 mb-1">
                  Category
                </label>
                <select
                  id="note-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PersonalNote['category'])}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="note-drug" className="block text-xs font-semibold text-slate-600 mb-1">
                Link to Medicine (Optional)
              </label>
              <select
                id="note-drug"
                value={drugId}
                onChange={(e) => setDrugId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="">General Pharmacology Note</option>
                {DRUGS_300.map((d) => (
                  <option key={d.id} value={d.id}>
                    #{d.id} {d.genericName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="note-content" className="block text-xs font-semibold text-slate-600 mb-1">
                Note Content
              </label>
              <textarea
                id="note-content"
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your clinical pearl, mechanism nuance, or exam trap..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" /> Save Note to Vault
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold text-slate-900">
                Personal Notes ({visibleNotes.length})
              </h2>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setFilterCat('all')}
                  className={`rounded px-2 py-1 text-[11px] font-semibold ${
                    filterCat === 'all' ? 'bg-slate-900 text-white' : 'border border-slate-200 text-slate-600'
                  }`}
                >
                  All
                </button>
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFilterCat(c)}
                    className={`rounded px-2 py-1 text-[11px] font-semibold ${
                      filterCat === c ? 'bg-violet-700 text-white' : 'border border-slate-200 text-slate-600'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {visibleNotes.length === 0 ? (
              <p className="text-sm text-slate-500">No notes saved in this category yet.</p>
            ) : (
              <div className="space-y-3">
                {visibleNotes.map((n) => {
                  const linked = n.drugId ? DRUG_BY_ID[n.drugId] : undefined;
                  return (
                    <article key={n.id} className="rounded-xl border border-slate-200 p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-[11px] uppercase text-violet-700 font-semibold">{n.category}</p>
                          <h3 className="text-sm font-semibold text-slate-900">{n.title}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(n.id)}
                          aria-label={`Delete note ${n.title}`}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">{n.content}</p>
                      <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                        {linked ? (
                          <button
                            type="button"
                            onClick={() => onOpenDrug(linked.id)}
                            className="font-semibold text-sky-700 hover:underline"
                          >
                            Linked: #{linked.id} {linked.genericName} →
                          </button>
                        ) : (
                          <span>General note</span>
                        )}
                        <span>{new Date(n.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Bookmarks Vault */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-amber-600" />
            <h2 className="font-serif text-xl font-semibold text-slate-900">
              Saved Bookmarks ({bookmarks.length})
            </h2>
          </div>

          {bookmarks.length === 0 ? (
            <p className="text-sm text-slate-500">
              Bookmark any drug from its monograph header to build your personal high-priority revision list.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {bookmarks.map((bm) => (
                <li key={bm.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase text-amber-700 font-semibold">{bm.type}</p>
                    {bm.drugId ? (
                      <button
                        type="button"
                        onClick={() => onOpenDrug(bm.drugId!)}
                        className="text-left text-sm font-semibold text-slate-900 hover:text-sky-700"
                      >
                        {bm.title}
                      </button>
                    ) : (
                      <p className="text-sm font-semibold text-slate-900">{bm.title}</p>
                    )}
                    <p className="text-xs text-slate-500">{bm.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteBookmark(bm.id)}
                    aria-label={`Remove bookmark ${bm.title}`}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
