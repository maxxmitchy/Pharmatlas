import type { BookmarkItem, DrugProgress, PersonalNote, StudioSlide } from '../types/pharmacology';

export interface PersistedAppState {
  progressByDrug: Record<string, DrugProgress>;
  bookmarks: BookmarkItem[];
  notes: PersonalNote[];
  savedSlides: StudioSlide[];
  studyDates: string[]; // YYYY-MM-DD strings for streak calculation
  completedCases: Record<string, { score: number; completedAt: number }>;
  dailyGoal: number;
  lastActiveDrugId: string;
}

const DB_NAME = 'pharmacology_mastery_300_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary_learner_state';
const LS_FALLBACK_KEY = 'pm300_state_v1';

export function getTodayISO(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function calculateStudyStreak(studyDates: string[], today: Date = new Date()): number {
  if (studyDates.length === 0) return 0;
  const unique = new Set(studyDates);
  let streak = 0;
  const cursor = new Date(today);
  const todayStr = getTodayISO(cursor);
  if (!unique.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (unique.has(getTodayISO(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function createDefaultPersistedState(): PersistedAppState {
  const today = getTodayISO();
  const yesterday = getTodayISO(new Date(Date.now() - 86400000));
  return {
    progressByDrug: {},
    bookmarks: [
      {
        id: 'bm-adrenaline-moa',
        type: 'mechanism',
        title: 'Adrenaline Receptor Selectivity & Dose-Response',
        subtitle: 'Beta-2 vasodilation at low doses vs Alpha-1 vasoconstriction at high doses',
        drugId: '001',
        createdAt: Date.now() - 3600000,
      },
      {
        id: 'bm-raas-pathway',
        type: 'diagram',
        title: 'Renin–Angiotensin–Aldosterone System (RAAS)',
        subtitle: 'ACE inhibitors, ARBs, Beta-blockers, and Mineralocorticoid antagonists',
        drugId: '022',
        createdAt: Date.now() - 7200000,
      },
    ],
    notes: [
      {
        id: 'note-adrenaline-anaphylaxis',
        drugId: '001',
        title: 'Why IM anterolateral thigh is preferred in anaphylaxis',
        content:
          'IM injection into the vastus lateralis achieves peak plasma adrenaline concentrations within ~8 minutes compared with ~34 minutes via SC route, reversing airway oedema (Alpha-1), bronchospasm (Beta-2), and hypotension (Alpha-1 + Beta-1) rapidly.',
        category: 'Clinical Pearl',
        updatedAt: Date.now() - 3600000,
      },
    ],
    savedSlides: [],
    studyDates: [yesterday, today],
    completedCases: {},
    dailyGoal: 3,
    lastActiveDrugId: '001',
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadPersistedState(): Promise<PersistedAppState> {
  try {
    const db = await openDB();
    const record = await new Promise<PersistedAppState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as PersistedAppState | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record) {
      return { ...createDefaultPersistedState(), ...record };
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_FALLBACK_KEY) : null;
    if (raw) {
      return { ...createDefaultPersistedState(), ...(JSON.parse(raw) as Partial<PersistedAppState>) };
    }
  } catch {
    // Ignore parse errors
  }

  return createDefaultPersistedState();
}

export async function savePersistedState(state: PersistedAppState): Promise<void> {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore quota errors
  }

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // IndexedDB fallback already persisted in localStorage
  }
}
