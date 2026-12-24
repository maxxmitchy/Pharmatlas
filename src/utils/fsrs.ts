import type { DrugProgress, FSRSState, MasteryDomain, MasteryStatus } from '../types/pharmacology';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function createInitialFSRS(now: number = Date.now()): FSRSState {
  return {
    stability: 0.5,
    difficulty: 5.0,
    reps: 0,
    lapses: 0,
    lastReviewAt: null,
    nextReviewAt: now,
    lastRating: null,
  };
}

export function createInitialDrugProgress(drugId: string, now: number = Date.now()): DrugProgress {
  return {
    drugId,
    status: 'not-started',
    sectionsRead: [],
    domainScores: {},
    assessmentHistory: [],
    explainAttempts: [],
    fsrs: createInitialFSRS(now),
    lastStudiedAt: now,
  };
}

/**
 * FSRS-inspired spaced repetition scheduler.
 * rating: 1 = Again (lapse), 2 = Hard, 3 = Good, 4 = Easy
 */
export function scheduleFSRSReview(
  current: FSRSState,
  rating: 1 | 2 | 3 | 4,
  now: number = Date.now()
): FSRSState {
  const clampDifficulty = (d: number) => Math.max(1.0, Math.min(10.0, Number(d.toFixed(2))));

  if (rating === 1) {
    // Failed recall brings the drug back into the immediate revision queue (10 minutes / same day)
    return {
      stability: Math.max(0.25, Number((current.stability * 0.35).toFixed(2))),
      difficulty: clampDifficulty(current.difficulty + 1.1),
      reps: 0,
      lapses: current.lapses + 1,
      lastReviewAt: now,
      nextReviewAt: now + 10 * 60 * 1000, // due again in 10 minutes
      lastRating: 1,
    };
  }

  let nextStability: number;
  let nextDifficulty: number;

  if (current.reps === 0) {
    // First successful retrieval
    nextStability = rating === 2 ? 1 : rating === 3 ? 3 : 6;
    nextDifficulty = clampDifficulty(current.difficulty + (rating === 2 ? 0.4 : rating === 3 ? -0.1 : -0.5));
  } else {
    const difficultyFactor = Math.max(1.15, (11 - current.difficulty) * 0.28);
    const ratingMultiplier = rating === 2 ? 0.8 : rating === 3 ? 1.0 : 1.35;
    nextStability = Number(Math.min(180, current.stability * (1 + difficultyFactor * ratingMultiplier)).toFixed(2));
    nextDifficulty = clampDifficulty(current.difficulty + (rating === 2 ? 0.35 : rating === 3 ? -0.15 : -0.45));
  }

  return {
    stability: nextStability,
    difficulty: nextDifficulty,
    reps: current.reps + 1,
    lapses: current.lapses,
    lastReviewAt: now,
    nextReviewAt: now + Math.round(nextStability * MS_PER_DAY),
    lastRating: rating,
  };
}

const ESSENTIAL_DOMAINS: MasteryDomain[] = [
  'classification',
  'mechanism',
  'receptors',
  'clinicalApplication',
];

/**
 * Strict mastery calculation.
 * Reading a lesson NEVER marks a drug as mastered.
 * MASTERED requires:
 * 1. Essential learning domains assessed.
 * 2. Average >= 90% across at least 2 assessments (or repeated retrieval).
 * 3. Mechanism-based questions answered correctly.
 * 4. Clinical scenarios/questions completed successfully.
 * 5. Retention demonstrated during a delayed revision.
 */
export function evaluateMasteryStatus(progress: DrugProgress): MasteryStatus {
  const hasAnyAssessment =
    progress.assessmentHistory.length > 0 || progress.explainAttempts.length > 0;

  if (!hasAnyAssessment && progress.sectionsRead.length === 0) {
    return 'not-started';
  }

  if (!hasAnyAssessment) {
    // Reading alone can only move a drug to 'studying', NEVER provisional or mastered
    return 'studying';
  }

  const allEssentialAssessed = ESSENTIAL_DOMAINS.every(
    (domain) => typeof progress.domainScores[domain] === 'number'
  );

  const assessedValues = Object.values(progress.domainScores).filter(
    (v): v is number => typeof v === 'number'
  );
  const avgDomainScore =
    assessedValues.length > 0
      ? assessedValues.reduce((a, b) => a + b, 0) / assessedValues.length
      : 0;

  const recentAssessments = progress.assessmentHistory.slice(-3);
  const avgAssessmentScore =
    recentAssessments.length > 0
      ? recentAssessments.reduce((sum, a) => sum + a.score, 0) / recentAssessments.length
      : 0;

  const mechanismPassed = progress.assessmentHistory.some((a) => a.mechanismPassed);
  const clinicalPassed = progress.assessmentHistory.some((a) => a.clinicalPassed);
  const delayedRevisionPassed = progress.assessmentHistory.some(
    (a) => a.isDelayedRevision && a.score >= 90
  );

  if (
    allEssentialAssessed &&
    progress.assessmentHistory.length >= 2 &&
    avgAssessmentScore >= 90 &&
    avgDomainScore >= 90 &&
    mechanismPassed &&
    clinicalPassed &&
    delayedRevisionPassed
  ) {
    return 'mastered';
  }

  // High score on initial assessments before delayed revision => provisional mastery
  if (
    (avgAssessmentScore >= 80 || (progress.explainAttempts.some((e) => e.score >= 80))) &&
    (mechanismPassed || progress.explainAttempts.length > 0)
  ) {
    return 'provisional';
  }

  return 'studying';
}

export function recordAssessmentOutcome(
  progress: DrugProgress,
  params: {
    score: number; // 0..100
    domainUpdates: Partial<Record<MasteryDomain, number>>;
    mechanismPassed: boolean;
    clinicalPassed: boolean;
    now?: number;
  }
): DrugProgress {
  const now = params.now ?? Date.now();
  const isDelayedRevision =
    progress.fsrs.lastReviewAt !== null &&
    now - progress.fsrs.lastReviewAt >= 12 * 60 * 60 * 1000;

  const rating: 1 | 2 | 3 | 4 =
    params.score < 65 ? 1 : params.score < 80 ? 2 : params.score < 95 ? 3 : 4;

  const mergedDomains: Partial<Record<MasteryDomain, number>> = { ...progress.domainScores };
  for (const [k, v] of Object.entries(params.domainUpdates)) {
    const domain = k as MasteryDomain;
    if (typeof v === 'number') {
      const prev = mergedDomains[domain];
      mergedDomains[domain] = typeof prev === 'number' ? Math.round(prev * 0.35 + v * 0.65) : Math.round(v);
    }
  }

  const next: DrugProgress = {
    ...progress,
    domainScores: mergedDomains,
    assessmentHistory: [
      ...progress.assessmentHistory,
      {
        timestamp: now,
        score: Math.round(params.score),
        mechanismPassed: params.mechanismPassed,
        clinicalPassed: params.clinicalPassed,
        isDelayedRevision,
      },
    ],
    fsrs: scheduleFSRSReview(progress.fsrs, rating, now),
    lastStudiedAt: now,
  };

  next.status = evaluateMasteryStatus(next);
  return next;
}

export function isDueForRevision(progress: DrugProgress, now: number = Date.now()): boolean {
  if (progress.status === 'not-started') return false;
  return progress.fsrs.nextReviewAt <= now || progress.fsrs.lastRating === 1;
}

export function computeOverallMasteryPercentage(progressList: DrugProgress[], totalDrugs: number = 300): number {
  if (totalDrugs <= 0) return 0;
  let points = 0;
  for (const p of progressList) {
    if (p.status === 'mastered') points += 1;
    else if (p.status === 'provisional') points += 0.55;
    else if (p.status === 'studying') points += 0.15;
  }
  return Number(((points / totalDrugs) * 100).toFixed(1));
}
