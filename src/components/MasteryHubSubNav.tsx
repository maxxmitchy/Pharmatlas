import { BarChart3, Bookmark, CalendarClock, Stethoscope, Target } from 'lucide-react';
import type { AppView } from '@/src/types/pharmacology';

interface MasteryHubSubNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  dueReviewCount: number;
}

export function MasteryHubSubNav({ activeView, onNavigate, dueReviewCount }: MasteryHubSubNavProps) {
  const tabs: { id: AppView; label: string; icon: typeof Target; count?: number }[] = [
    { id: 'quiz', label: 'Quiz Centre', icon: Target },
    { id: 'cases', label: 'Clinical Cases', icon: Stethoscope },
    { id: 'spaced-repetition', label: 'Spaced Repetition', icon: CalendarClock, count: dueReviewCount },
    { id: 'analytics', label: 'Analytics & QA', icon: BarChart3 },
    { id: 'notes', label: 'Notes & Bookmarks', icon: Bookmark },
  ];

  return (
    <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1" role="tablist" aria-label="Mastery Hub sections">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = activeView === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-amber-300' : 'text-amber-700'}`}>
                ({tab.count})
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
