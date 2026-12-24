import type { ExplainConceptCheck } from '../types/pharmacology';

export interface ExplainSubmission {
  /** Free-text responses keyed by group name (e.g., 'Alpha-1 effects', 'G-protein signalling') */
  groupResponses: Record<string, string>;
  /** Organ labels placed directly on the blank human body diagram */
  organLabels: Record<string, string>;
}

export interface ConceptEvaluation {
  concept: ExplainConceptCheck;
  matched: boolean;
  matchedKeywords: string[];
  missingKeywords: string[];
  earnedPoints: number;
  maxPoints: number;
}

export interface ExplainScoreResult {
  totalScore: number; // 0..100
  earnedPoints: number;
  maxPoints: number;
  matchedCount: number;
  totalCount: number;
  evaluations: ConceptEvaluation[];
  groupBreakdown: { group: string; score: number; matched: number; total: number }[];
  verdict: 'Strong Recall' | 'Partial Recall' | 'Needs Review';
}

const PHARMACOLOGY_SYNONYMS: Record<string, string[]> = {
  vasoconstriction: ['constrict', 'narrowing of blood vessels', 'increases svr', 'raises peripheral resistance', 'arteriolar constriction'],
  vasodilation: ['dilate', 'widening of blood vessels', 'decreases svr', 'relaxes vascular smooth muscle', 'arteriolar dilation'],
  bronchodilation: ['bronchodilate', 'dilates bronchi', 'opens airways', 'relaxes bronchial smooth muscle', 'relieves bronchospasm'],
  camp: ['cyclic amp', 'adenylyl cyclase', 'adenylate cyclase', 'pka'],
  ip3: ['inositol triphosphate', 'dag', 'phospholipase c', 'plc', 'calcium release'],
  gq: ['g-q', 'g q', 'gq/11', 'gq protein'],
  gs: ['g-s', 'g s', 'gs protein', 'stimulatory g'],
  gi: ['g-i', 'g i', 'gi protein', 'inhibitory g'],
  chronotropy: ['heart rate', 'tachycardia', 'sa node', 'beats faster', 'positive chronotrop'],
  inotropy: ['contractility', 'force of contraction', 'stroke volume', 'positive inotrop'],
  anaphylaxis: ['anaphylactic shock', 'severe allergic reaction', 'angioedema'],
  cardiac_arrest: ['cardiac arrest', 'asystole', 'acls', 'resuscitation', 'cpr'],
  renin: ['renin release', 'juxtaglomerular', 'raas'],
  mydriasis: ['pupil dilation', 'dilates pupil', 'radial muscle'],
  presynaptic: ['autoreceptor', 'negative feedback', 'inhibits noradrenaline release', 'inhibits norepinephrine release'],
  lipolysis: ['fat breakdown', 'free fatty acids'],
  glycogenolysis: ['glucose release', 'raises blood glucose', 'hyperglycaemia', 'hyperglycemia'],
};

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/α/g, 'alpha')
    .replace(/β/g, 'beta')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function keywordMatches(corpus: string, keyword: string): boolean {
  const normKey = normalizeText(keyword);
  if (!normKey) return false;
  if (corpus.includes(normKey)) return true;

  // Check synonym map
  for (const [canonical, synonyms] of Object.entries(PHARMACOLOGY_SYNONYMS)) {
    const allTerms = [canonical.replace(/_/g, ' '), ...synonyms.map(normalizeText)];
    if (allTerms.some((t) => normKey.includes(t) || t.includes(normKey))) {
      if (allTerms.some((t) => corpus.includes(t))) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Scores a learner's Explain Without Looking reconstruction against expected pharmacology concepts.
 */
export function scoreExplainReconstruction(
  rubric: ExplainConceptCheck[],
  submission: ExplainSubmission
): ExplainScoreResult {
  const combinedAll = normalizeText(
    [
      ...Object.values(submission.groupResponses),
      ...Object.values(submission.organLabels),
    ].join(' ')
  );

  const evaluations: ConceptEvaluation[] = rubric.map((concept) => {
    const groupText = normalizeText(submission.groupResponses[concept.group] ?? '');
    const organText = concept.organZone
      ? normalizeText(submission.organLabels[concept.organZone] ?? '')
      : '';
    // Primary check in the specific group/organ, with partial credit if clearly recalled anywhere in reconstruction
    const focusedCorpus = `${groupText} ${organText}`.trim();

    const matchedKeywords: string[] = [];
    const missingKeywords: string[] = [];

    for (const kw of concept.keywords) {
      if (keywordMatches(focusedCorpus, kw) || keywordMatches(combinedAll, kw)) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    const ratio = concept.keywords.length > 0 ? matchedKeywords.length / concept.keywords.length : 0;
    const matched = ratio >= 0.5;
    const earnedPoints = Number((concept.weight * ratio).toFixed(2));

    return {
      concept,
      matched,
      matchedKeywords,
      missingKeywords,
      earnedPoints,
      maxPoints: concept.weight,
    };
  });

  const maxPoints = evaluations.reduce((sum, e) => sum + e.maxPoints, 0);
  const earnedPoints = Number(evaluations.reduce((sum, e) => sum + e.earnedPoints, 0).toFixed(2));
  const totalScore = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 0;
  const matchedCount = evaluations.filter((e) => e.matched).length;

  const groupMap = new Map<string, { earned: number; max: number; matched: number; total: number }>();
  for (const ev of evaluations) {
    const entry = groupMap.get(ev.concept.group) ?? { earned: 0, max: 0, matched: 0, total: 0 };
    entry.earned += ev.earnedPoints;
    entry.max += ev.maxPoints;
    entry.total += 1;
    if (ev.matched) entry.matched += 1;
    groupMap.set(ev.concept.group, entry);
  }

  const groupBreakdown = Array.from(groupMap.entries()).map(([group, stats]) => ({
    group,
    score: stats.max > 0 ? Math.round((stats.earned / stats.max) * 100) : 0,
    matched: stats.matched,
    total: stats.total,
  }));

  const verdict: ExplainScoreResult['verdict'] =
    totalScore >= 80 ? 'Strong Recall' : totalScore >= 50 ? 'Partial Recall' : 'Needs Review';

  return {
    totalScore,
    earnedPoints,
    maxPoints,
    matchedCount,
    totalCount: rubric.length,
    evaluations,
    groupBreakdown,
    verdict,
  };
}
