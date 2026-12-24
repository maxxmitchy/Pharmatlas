import { useState } from 'react';
import { BookOpen, Brain, Download, Layers, Menu, PenTool, WifiOff, X } from 'lucide-react';
import type { AppView } from '@/src/types/pharmacology';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  dueReviewCount: number;
  canInstallPWA: boolean;
  onInstallPWA: () => void;
  isOnline: boolean;
}

const ATLAS_VIEWS: AppView[] = ['atlas', 'receptors', 'pathways', 'knowledge-graph'];
const MASTERY_VIEWS: AppView[] = ['quiz', 'cases', 'spaced-repetition', 'analytics', 'notes'];

export function TopNav({
  activeView,
  onNavigate,
  dueReviewCount,
  canInstallPWA,
  onInstallPWA,
  isOnline,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAtlasActive = ATLAS_VIEWS.includes(activeView);
  const isMasteryActive = MASTERY_VIEWS.includes(activeView);
  const isDrugsActive = activeView === 'library' || activeView === 'drug-detail';

  const navItems: { id: AppView; label: string; active: boolean; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', active: activeView === 'dashboard' },
    { id: 'library', label: '300 Drugs', active: isDrugsActive },
    { id: 'atlas', label: 'Medical Atlas', active: isAtlasActive },
    {
      id: 'quiz',
      label: 'Mastery Hub',
      active: isMasteryActive,
      badge: dueReviewCount > 0 ? dueReviewCount : undefined,
    },
    { id: 'studio', label: 'Studio', active: activeView === 'studio' },
  ];

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      {!isOnline && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-center text-xs font-medium text-amber-900 flex items-center justify-center gap-2">
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          Offline study mode active — all 300 drugs, diagrams, quizzes, and your progress remain locally available.
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex shrink-0 items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold tracking-tight text-white font-mono">
            PM
          </span>
          <span className="font-serif text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap">
            Pharmacology Mastery 300
          </span>
        </button>

        {/* Zone 2: Single-line primary navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`relative py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                item.active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {item.label}
                {item.badge !== undefined && (
                  <span className="font-mono text-[11px] font-semibold text-amber-700 tabular-nums">
                    ({item.badge})
                  </span>
                )}
              </span>
              {item.active && (
                <span className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-sky-600" aria-hidden="true" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary CTA + optional install / mobile toggle */}
        <div className="flex shrink-0 items-center gap-3">
          {canInstallPWA && (
            <button
              type="button"
              onClick={onInstallPWA}
              aria-label="Install app offline"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Install
            </button>
          )}

          <button
            type="button"
            onClick={() => handleNav('explain-mode')}
            className={`hidden sm:inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              activeView === 'explain-mode'
                ? 'bg-sky-700 text-white'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <Brain className="h-4 w-4" aria-hidden="true" />
            Explain Mode
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                  item.active ? 'bg-sky-50 text-sky-900' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="font-mono text-xs text-amber-700 tabular-nums">{item.badge} due</span>
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('explain-mode')}
              className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Brain className="h-4 w-4" aria-hidden="true" />
              Explain Without Looking Mode
            </button>
            {canInstallPWA && (
              <button
                type="button"
                onClick={onInstallPWA}
                className="mt-1 flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Install Offline App
              </button>
            )}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <button
              type="button"
              onClick={() => handleNav('receptors')}
              className="flex items-center gap-1.5 rounded px-2 py-1.5 hover:bg-slate-50"
            >
              <Layers className="h-3.5 w-3.5 text-sky-600" />
              Receptors
            </button>
            <button
              type="button"
              onClick={() => handleNav('cases')}
              className="flex items-center gap-1.5 rounded px-2 py-1.5 hover:bg-slate-50"
            >
              <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
              Cases
            </button>
            <button
              type="button"
              onClick={() => handleNav('notes')}
              className="flex items-center gap-1.5 rounded px-2 py-1.5 hover:bg-slate-50"
            >
              <PenTool className="h-3.5 w-3.5 text-violet-600" />
              Notes
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
