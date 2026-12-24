import assert from 'node:assert/strict';
import test from 'node:test';
import { DRUGS_300, DRUG_BY_ID, FULL_PROFILE_DRUGS } from '../data/drugs/index.ts';
import { ORGAN_ATLAS, HEALTHY_VS_DISEASED_ATLAS } from '../data/atlas/organsAndComparisons.ts';
import { RECEPTOR_LIBRARY } from '../data/atlas/receptors.ts';
import { PATHWAY_LIBRARY } from '../data/atlas/pathways.ts';
import { CLINICAL_CASES } from '../data/clinicalCases.ts';
import {
  createInitialDrugProgress,
  evaluateMasteryStatus,
  recordAssessmentOutcome,
  scheduleFSRSReview,
} from './fsrs.ts';
import { scoreExplainReconstruction } from './explainScorer.ts';

test('300-drug architecture has exact sequential IDs 001..300, 6 modules of 50, and zero duplicates', () => {
  assert.equal(DRUGS_300.length, 300);
  const seenNames = new Set<string>();
  const moduleCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

  DRUGS_300.forEach((drug, idx) => {
    const expectedNum = idx + 1;
    const expectedId = String(expectedNum).padStart(3, '0');
    assert.equal(drug.number, expectedNum);
    assert.equal(drug.id, expectedId);
    moduleCounts[drug.module] += 1;

    const normalized = drug.genericName.trim().toLowerCase();
    assert.equal(seenNames.has(normalized), false, `Duplicate drug found: ${drug.genericName}`);
    seenNames.add(normalized);
  });

  for (let m = 1; m <= 6; m++) {
    assert.equal(moduleCounts[m], 50, `Module ${m} must have exactly 50 drugs`);
  }
});

test('First 50 drugs (Module 1) have complete 12-part profiles, 15 questions, and Explain Without Looking rubrics', () => {
  assert.equal(FULL_PROFILE_DRUGS.length, 50);

  for (const drug of FULL_PROFILE_DRUGS) {
    assert.equal(drug.module, 1);
    assert.equal(drug.contentStage, 'verified-full');
    assert.ok(drug.fullProfile, `Missing fullProfile on ${drug.id} ${drug.genericName}`);
    assert.ok(drug.fullProfile.moaSteps.length >= 6, `${drug.id} needs structured MOA steps`);
    assert.ok(drug.fullProfile.targets.length >= 1, `${drug.id} needs pharmacological targets`);
    assert.equal(drug.fullProfile.questions.length, 15, `${drug.id} must have 15 questions`);
    assert.ok(drug.fullProfile.explainRubric.length >= 4, `${drug.id} needs Explain Without Looking rubric`);
    assert.ok(drug.fullProfile.clinicalApplication.nigerianContext.length > 20);
  }
});

test('Atlas and Clinical Cases coverage matches specification', () => {
  assert.equal(ORGAN_ATLAS.length, 15);
  assert.ok(RECEPTOR_LIBRARY.length >= 14);
  assert.equal(PATHWAY_LIBRARY.length, 14);
  assert.ok(HEALTHY_VS_DISEASED_ATLAS.length >= 6);
  assert.equal(CLINICAL_CASES.length, 7);
});

test('Strict Mastery rules: reading alone never marks MASTERED, and FSRS lapse resets interval', () => {
  const t0 = 1_700_000_000_000;
  const initial = createInitialDrugProgress('001', t0);
  const afterReading = {
    ...initial,
    sectionsRead: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  };
  assert.equal(evaluateMasteryStatus(afterReading), 'studying');

  // Single high score yields provisional, not yet mastered (needs delayed retention + repeated high scores)
  const afterFirstQuiz = recordAssessmentOutcome(afterReading, {
    score: 95,
    mechanismPassed: true,
    clinicalPassed: true,
    domainUpdates: {
      classification: 95,
      mechanism: 95,
      receptors: 95,
      clinicalApplication: 95,
    },
    now: t0,
  });
  assert.equal(afterFirstQuiz.status, 'provisional');

  // Second high score 24h later (delayed revision) unlocks MASTERED
  const afterDelayed = recordAssessmentOutcome(afterFirstQuiz, {
    score: 96,
    mechanismPassed: true,
    clinicalPassed: true,
    domainUpdates: {
      classification: 96,
      mechanism: 96,
      receptors: 96,
      clinicalApplication: 96,
    },
    now: t0 + 24 * 60 * 60 * 1000,
  });
  assert.equal(afterDelayed.status, 'mastered');

  // FSRS lapse (rating 1 = Again) increases lapses and returns card to immediate due window
  const now = t0 + 48 * 60 * 60 * 1000;
  const afterLapse = scheduleFSRSReview(afterDelayed.fsrs, 1, now);
  assert.equal(afterLapse.lapses, afterDelayed.fsrs.lapses + 1);
  assert.ok(afterLapse.nextReviewAt <= now + 15 * 60_000);
});

test('Explain Without Looking scorer evaluates Adrenaline reconstruction accurately', () => {
  const adrenaline = DRUG_BY_ID['001'];
  assert.ok(adrenaline?.fullProfile?.explainRubric);
  const rubric = adrenaline.fullProfile.explainRubric;

  // Empty response scores 0%
  const emptyRes = scoreExplainReconstruction(rubric, { groupResponses: {}, organLabels: {} });
  assert.equal(emptyRes.totalScore, 0);
  assert.equal(emptyRes.matchedCount, 0);

  // Strong clinical pharmacology reconstruction scores >= 85%
  const groupResponses: Record<string, string> = {};
  for (const check of rubric) {
    groupResponses[check.group] = `${groupResponses[check.group] ?? ''} ${check.expectedSummary} ${check.keywords.join(' ')}`;
  }
  const strongRes = scoreExplainReconstruction(rubric, { groupResponses, organLabels: {} });
  assert.ok(strongRes.totalScore >= 85, `Expected strong reconstruction >=85%, got ${strongRes.totalScore}%`);
  assert.equal(strongRes.matchedCount, rubric.length);
  assert.equal(strongRes.verdict, 'Strong Recall');
});
