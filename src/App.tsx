import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DRUG_BY_ID } from '@/src/data/drugs';
import type {
  AppView,
  DrugProgress,
  DrugRecord,
  MasteryDomain,
  PersonalNote,
  StudioSlide,
} from '@/src/types/pharmacology';
import { useOnlineStatus, usePWAInstall } from '@/src/hooks/usePWAInstall';
import {
  createInitialDrugProgress,
  isDueForRevision,
  recordAssessmentOutcome,
  scheduleFSRSReview,
} from '@/src/utils/fsrs';
import {
  calculateStudyStreak,
  createDefaultPersistedState,
  getTodayISO,
  loadPersistedState,
  savePersistedState,
  type PersistedAppState,
} from '@/src/utils/storage';
import { buildSlidesFromDrugSection, type DrugExportSectionKey } from '@/src/utils/studioRenderer';
import { TopNav } from '@/src/components/TopNav';
import { DashboardView } from '@/src/components/DashboardView';
import { DrugLibraryView } from '@/src/components/DrugLibraryView';
import { DrugDetailView } from '@/src/components/DrugDetailView';
import { AtlasHubView } from '@/src/components/AtlasHubView';
import { ExplainWithoutLookingView } from '@/src/components/ExplainWithoutLookingView';
import { QuizCentreView } from '@/src/components/QuizCentreView';
import { ClinicalCasesView } from '@/src/components/ClinicalCasesView';
import { SpacedRepetitionView } from '@/src/components/SpacedRepetitionView';
import { AnalyticsView } from '@/src/components/AnalyticsView';
import { NotesBookmarksView } from '@/src/components/NotesBookmarksView';
import { PublishingStudioView } from '@/src/components/PublishingStudioView';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedDrugId, setSelectedDrugId] = useState<string>('001');
  const [explainDrugId, setExplainDrugId] = useState<string>('001');
  const [atlasReceptorId, setAtlasReceptorId] = useState<string | undefined>(undefined);
  const [atlasPathwayId, setAtlasPathwayId] = useState<string | undefined>(undefined);

  const [persisted, setPersisted] = useState<PersistedAppState>(() => createDefaultPersistedState());
  const hydratedRef = useRef(false);

  const [studioSlides, setStudioSlides] = useState<StudioSlide[]>(() =>
    buildSlidesFromDrugSection(DRUG_BY_ID['001'], 'carousel'),
  );

  const { isInstallable, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  useEffect(() => {
    let mounted = true;
    loadPersistedState().then((loaded) => {
      if (!mounted) return;
      hydratedRef.current = true;
      setPersisted(loaded);
      if (loaded.savedSlides.length > 0) {
        setStudioSlides(loaded.savedSlides);
      }
      if (loaded.lastActiveDrugId && DRUG_BY_ID[loaded.lastActiveDrugId]) {
        setSelectedDrugId(loaded.lastActiveDrugId);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const updatePersisted = useCallback((updater: (prev: PersistedAppState) => PersistedAppState) => {
    setPersisted((prev) => {
      const next = updater(prev);
      savePersistedState(next);
      return next;
    });
  }, []);

  const withTodayStudyDate = (dates: string[]) => {
    const today = getTodayISO();
    return dates.includes(today) ? dates : [...dates, today];
  };

  const progressMap = persisted.progressByDrug;
  const completedCaseIds = useMemo(() => Object.keys(persisted.completedCases), [persisted.completedCases]);
  const studyStreak = useMemo(() => calculateStudyStreak(persisted.studyDates), [persisted.studyDates]);
  const dueReviewCount = useMemo(
    () => Object.values(progressMap).filter((p) => isDueForRevision(p)).length,
    [progressMap],
  );

  const openDrug = useCallback(
    (drugId: string) => {
      if (!DRUG_BY_ID[drugId]) return;
      setSelectedDrugId(drugId);
      setActiveView('drug-detail');
      updatePersisted((prev) => ({ ...prev, lastActiveDrugId: drugId }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [updatePersisted],
  );

  const launchExplain = useCallback((drugId: string) => {
    setExplainDrugId(DRUG_BY_ID[drugId]?.fullProfile ? drugId : '001');
    setActiveView('explain-mode');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const exportDrugSectionToStudio = useCallback(
    (drug: DrugRecord, section: DrugExportSectionKey) => {
      const slides = buildSlidesFromDrugSection(drug, section);
      setStudioSlides(slides);
      updatePersisted((prev) => ({ ...prev, savedSlides: slides }));
      setActiveView('studio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [updatePersisted],
  );

  const launchStudioForDrug = useCallback(
    (drugId: string) => {
      const drug = DRUG_BY_ID[drugId] ?? DRUG_BY_ID['001'];
      exportDrugSectionToStudio(drug, 'carousel');
    },
    [exportDrugSectionToStudio],
  );

  const handleMarkSectionRead = useCallback(
    (drugId: string, sectionNumber: number) => {
      updatePersisted((prev) => {
        const current = prev.progressByDrug[drugId] ?? createInitialDrugProgress(drugId);
        const sectionsRead = current.sectionsRead.includes(sectionNumber)
          ? current.sectionsRead
          : [...current.sectionsRead, sectionNumber];
        const updated: DrugProgress = {
          ...current,
          sectionsRead,
          status: current.status === 'not-started' ? 'studying' : current.status,
          lastStudiedAt: Date.now(),
        };
        return {
          ...prev,
          studyDates: withTodayStudyDate(prev.studyDates),
          progressByDrug: { ...prev.progressByDrug, [drugId]: updated },
        };
      });
    },
    [updatePersisted],
  );

  const handleAssessmentOutcome = useCallback(
    (
      drugId: string,
      scorePct: number,
      mechanismPassed: boolean,
      clinicalPassed: boolean,
      domainUpdates: Partial<Record<MasteryDomain, number>>,
    ) => {
      updatePersisted((prev) => {
        const current = prev.progressByDrug[drugId] ?? createInitialDrugProgress(drugId);
        const updated = recordAssessmentOutcome(current, {
          score: scorePct,
          mechanismPassed,
          clinicalPassed,
          domainUpdates,
        });
        return {
          ...prev,
          studyDates: withTodayStudyDate(prev.studyDates),
          progressByDrug: { ...prev.progressByDrug, [drugId]: updated },
        };
      });
    },
    [updatePersisted],
  );

  const handleRecordExplainScore = useCallback(
    (drugId: string, score: number, matchedCount: number, totalCount: number) => {
      updatePersisted((prev) => {
        const current = prev.progressByDrug[drugId] ?? createInitialDrugProgress(drugId);
        const withExplain: DrugProgress = {
          ...current,
          explainAttempts: [
            ...current.explainAttempts,
            { timestamp: Date.now(), score, matchedCount, totalCount },
          ],
        };
        const updated = recordAssessmentOutcome(withExplain, {
          score,
          mechanismPassed: score >= 75,
          clinicalPassed: score >= 70,
          domainUpdates: {
            mechanism: score,
            receptors: score,
            physiology: score,
            clinicalApplication: score,
          },
        });
        return {
          ...prev,
          studyDates: withTodayStudyDate(prev.studyDates),
          progressByDrug: { ...prev.progressByDrug, [drugId]: updated },
        };
      });
    },
    [updatePersisted],
  );

  const handleRateFSRS = useCallback(
    (drugId: string, rating: 1 | 2 | 3 | 4) => {
      updatePersisted((prev) => {
        const current = prev.progressByDrug[drugId] ?? createInitialDrugProgress(drugId);
        const now = Date.now();
        const nextFsrs = scheduleFSRSReview(current.fsrs, rating, now);
        const scoreEquiv = rating === 1 ? 45 : rating === 2 ? 75 : rating === 3 ? 90 : 100;
        const updated = recordAssessmentOutcome(current, {
          score: scoreEquiv,
          mechanismPassed: rating >= 3,
          clinicalPassed: rating >= 3,
          domainUpdates: {},
          now,
        });
        const finalProg: DrugProgress = { ...updated, fsrs: nextFsrs };
        return {
          ...prev,
          studyDates: withTodayStudyDate(prev.studyDates),
          progressByDrug: { ...prev.progressByDrug, [drugId]: finalProg },
        };
      });
    },
    [updatePersisted],
  );

  const handleToggleBookmark = useCallback(
    (drug: DrugRecord) => {
      updatePersisted((prev) => {
        const exists = prev.bookmarks.some((b) => b.drugId === drug.id && b.type === 'drug');
        const nextBookmarks = exists
          ? prev.bookmarks.filter((b) => !(b.drugId === drug.id && b.type === 'drug'))
          : [
              {
                id: `bm-${drug.id}-${Date.now()}`,
                type: 'drug' as const,
                title: `#${drug.id} ${drug.genericName}`,
                subtitle: drug.pharmacologicalClass,
                drugId: drug.id,
                createdAt: Date.now(),
              },
              ...prev.bookmarks,
            ];
        return { ...prev, bookmarks: nextBookmarks };
      });
    },
    [updatePersisted],
  );

  const handleAddNote = useCallback(
    (note: Omit<PersonalNote, 'id' | 'updatedAt'>) => {
      updatePersisted((prev) => ({
        ...prev,
        notes: [{ ...note, id: `note-${Date.now()}`, updatedAt: Date.now() }, ...prev.notes],
      }));
    },
    [updatePersisted],
  );

  const handleSaveQuickNote = useCallback(
    (drug: DrugRecord, title: string, content: string) => {
      handleAddNote({
        drugId: drug.id,
        title,
        content,
        category: 'Clinical Pearl',
      });
    },
    [handleAddNote],
  );

  const handleDeleteNote = useCallback(
    (noteId: string) => {
      updatePersisted((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId),
      }));
    },
    [updatePersisted],
  );

  const handleDeleteBookmark = useCallback(
    (bookmarkId: string) => {
      updatePersisted((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.filter((b) => b.id !== bookmarkId),
      }));
    },
    [updatePersisted],
  );

  const handleCompleteCase = useCallback(
    (caseId: string) => {
      updatePersisted((prev) => ({
        ...prev,
        studyDates: withTodayStudyDate(prev.studyDates),
        completedCases: {
          ...prev.completedCases,
          [caseId]: { score: 100, completedAt: Date.now() },
        },
      }));
    },
    [updatePersisted],
  );

  const handleSlidesChange = useCallback(
    (nextSlides: StudioSlide[]) => {
      setStudioSlides(nextSlides);
      if (hydratedRef.current) {
        updatePersisted((prev) => ({ ...prev, savedSlides: nextSlides }));
      }
    },
    [updatePersisted],
  );

  const activeDrug = DRUG_BY_ID[selectedDrugId] ?? DRUG_BY_ID['001'];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <TopNav
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        dueReviewCount={dueReviewCount}
        canInstallPWA={isInstallable}
        onInstallPWA={install}
        isOnline={isOnline}
      />

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        {activeView === 'dashboard' && (
          <DashboardView
            progressMap={progressMap}
            studyStreak={studyStreak}
            dailyGoalMinutes={persisted.dailyGoal * 15}
            onOpenDrug={openDrug}
            onNavigate={setActiveView}
            onLaunchExplain={launchExplain}
            onLaunchStudioForDrug={launchStudioForDrug}
          />
        )}

        {activeView === 'library' && (
          <DrugLibraryView
            progressMap={progressMap}
            onOpenDrug={openDrug}
            onLaunchExplain={launchExplain}
            onLaunchStudio={launchStudioForDrug}
          />
        )}

        {activeView === 'drug-detail' && (
          <DrugDetailView
            drug={activeDrug}
            progress={progressMap[activeDrug.id]}
            isBookmarked={persisted.bookmarks.some((b) => b.drugId === activeDrug.id && b.type === 'drug')}
            onBack={() => setActiveView('library')}
            onOpenDrug={openDrug}
            onOpenReceptor={(receptorId) => {
              setAtlasReceptorId(receptorId);
              setActiveView('receptors');
            }}
            onOpenPathway={(pathwayId) => {
              setAtlasPathwayId(pathwayId);
              setActiveView('pathways');
            }}
            onLaunchExplain={launchExplain}
            onExportSection={exportDrugSectionToStudio}
            onToggleBookmark={handleToggleBookmark}
            onSaveQuickNote={handleSaveQuickNote}
            onMarkSectionRead={handleMarkSectionRead}
            onCompleteDrugQuiz={handleAssessmentOutcome}
          />
        )}

        {(activeView === 'atlas' ||
          activeView === 'receptors' ||
          activeView === 'pathways' ||
          activeView === 'knowledge-graph') && (
          <AtlasHubView
            activeView={activeView}
            initialReceptorId={atlasReceptorId}
            initialPathwayId={atlasPathwayId}
            onNavigate={setActiveView}
            onOpenDrug={openDrug}
          />
        )}

        {activeView === 'explain-mode' && (
          <ExplainWithoutLookingView
            initialDrugId={explainDrugId}
            onOpenDrug={openDrug}
            onRecordExplainScore={handleRecordExplainScore}
          />
        )}

        {activeView === 'quiz' && (
          <QuizCentreView
            activeView={activeView}
            dueReviewCount={dueReviewCount}
            onNavigate={setActiveView}
            onOpenDrug={openDrug}
            onRecordQuizOutcome={handleAssessmentOutcome}
          />
        )}

        {activeView === 'cases' && (
          <ClinicalCasesView
            activeView={activeView}
            dueReviewCount={dueReviewCount}
            completedCaseIds={completedCaseIds}
            onNavigate={setActiveView}
            onOpenDrug={openDrug}
            onCompleteCase={handleCompleteCase}
          />
        )}

        {activeView === 'spaced-repetition' && (
          <SpacedRepetitionView
            activeView={activeView}
            progressMap={progressMap}
            onNavigate={setActiveView}
            onOpenDrug={openDrug}
            onRateFSRS={handleRateFSRS}
          />
        )}

        {activeView === 'analytics' && (
          <AnalyticsView
            activeView={activeView}
            dueReviewCount={dueReviewCount}
            progressMap={progressMap}
            completedCaseIds={completedCaseIds}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'notes' && (
          <NotesBookmarksView
            activeView={activeView}
            dueReviewCount={dueReviewCount}
            bookmarks={persisted.bookmarks}
            notes={persisted.notes}
            onNavigate={setActiveView}
            onOpenDrug={openDrug}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
            onDeleteBookmark={handleDeleteBookmark}
          />
        )}

        {activeView === 'studio' && (
          <PublishingStudioView
            initialSlides={studioSlides}
            onSlidesChange={handleSlidesChange}
          />
        )}
      </main>
    </div>
  );
}
