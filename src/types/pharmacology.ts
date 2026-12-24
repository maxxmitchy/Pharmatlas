export type ModuleNumber = 1 | 2 | 3 | 4 | 5 | 6;

export type ContentStage = 'verified-full' | 'architecture';

export type DrugOrigin = 'endogenous' | 'synthetic' | 'semi-synthetic' | 'biologic';

export type MasteryStatus = 'not-started' | 'studying' | 'provisional' | 'mastered';

export type MasteryDomain =
  | 'classification'
  | 'mechanism'
  | 'receptors'
  | 'physiology'
  | 'pathophysiology'
  | 'pharmacokinetics'
  | 'adverseEffects'
  | 'interactions'
  | 'clinicalApplication'
  | 'comparative';

export const MASTERY_DOMAINS: { id: MasteryDomain; label: string }[] = [
  { id: 'classification', label: 'Drug Classification' },
  { id: 'mechanism', label: 'Mechanism of Action' },
  { id: 'receptors', label: 'Receptor Pharmacology' },
  { id: 'physiology', label: 'Normal Physiology' },
  { id: 'pathophysiology', label: 'Pathophysiology' },
  { id: 'pharmacokinetics', label: 'Pharmacokinetics' },
  { id: 'adverseEffects', label: 'Adverse Effects' },
  { id: 'interactions', label: 'Drug Interactions' },
  { id: 'clinicalApplication', label: 'Clinical Application' },
  { id: 'comparative', label: 'Comparative Pharmacology' },
];

export interface ModuleMeta {
  number: ModuleNumber;
  title: string;
  shortTitle: string;
  range: string;
  areas: string[];
  accentColor: string;
}

export interface Citation {
  source: string;
  detail: string;
  evidenceLevel: 'established' | 'guideline' | 'emerging';
}

export interface MoaStep {
  step: number;
  stage: string;
  title: string;
  detail: string;
}

export interface PharmacologicalTarget {
  name: string;
  type: 'receptor' | 'enzyme' | 'ion-channel' | 'transporter' | 'hormone' | 'protein' | 'pathway';
  receptorId?: string;
  normalFunction: string;
  drugAction: string;
  signalingCascade: string;
}

export interface HealthyVsDiseasedRow {
  parameter: string;
  healthy: string;
  diseased: string;
}

export interface AdverseEffectItem {
  system: string;
  effect: string;
  category: 'predictable' | 'dose-dependent' | 'idiosyncratic' | 'immune-mediated' | 'life-threatening';
  mechanism: string;
}

export interface SpecialPopulationGuidance {
  population: 'Renal impairment' | 'Hepatic impairment' | 'Pregnancy' | 'Breastfeeding' | 'Elderly' | 'Paediatric';
  guidance: string;
  rationale: string;
}

export interface DrugInteractionItem {
  interactingDrug: string;
  type: 'pharmacodynamic' | 'pharmacokinetic';
  subtype: string;
  mechanism: string;
  clinicalSignificance: string;
  severity: 'major' | 'moderate' | 'minor';
}

export interface ComparativeItem {
  comparator: string;
  comparatorId?: string;
  similarities: string;
  differences: string;
  selectivityDifference: string;
  clinicalAdvantage: string;
  limitations: string;
  adverseEffectDifferences: string;
  whenPreferred: string;
}

export interface DrugQuestion {
  id: string;
  category: 'rapid-recall' | 'mechanism' | 'clinical';
  domain: MasteryDomain;
  format: 'mcq' | 'true-false' | 'fill-blank' | 'short-answer' | 'prediction';
  prompt: string;
  options?: string[];
  correctAnswer: string;
  acceptedKeywords?: string[];
  explanation: string;
}

export interface ExplainConceptCheck {
  id: string;
  group: string;
  label: string;
  organZone?: 'brain' | 'eyes' | 'heart' | 'lungs' | 'vessels' | 'liver' | 'kidneys' | 'gi' | 'bladder' | 'metabolic';
  expectedSummary: string;
  keywords: string[];
  weight: number;
}

export interface FullDrugProfile {
  // Part 1: Classification
  relatedDrugs: { name: string; id?: string; relation: string }[];
  familyHierarchy: {
    superclass: string;
    class: string;
    subclass: string;
    siblings: string[];
  };
  // Part 2: Mechanism of Action (9-step progression)
  moaSteps: MoaStep[];
  moaKeyPrinciple: string;
  // Part 3: Pharmacological Targets
  targets: PharmacologicalTarget[];
  // Part 4: Normal Physiology
  normalPhysiology: {
    overview: string;
    systems: { title: string; explanation: string }[];
  };
  // Part 5: Pathophysiology
  pathophysiology: {
    condition: string;
    whatGoesWrong: string;
    whyItHappens: string;
    cellularChanges: string;
    tissueChanges: string;
    clinicalManifestations: string[];
    complications: string[];
    healthyVsDiseased: HealthyVsDiseasedRow[];
  };
  // Part 6: Therapeutic Rationale
  therapeuticRationale: {
    whyUsed: string;
    processCorrected: string;
    symptomsImproved: string;
    diseaseModifying: string;
    ifUntreated: string;
    whenAlternativePreferred: string;
  };
  // Part 7: Pharmacokinetics
  pharmacokinetics: {
    absorption: string;
    bioavailability: string;
    distribution: string;
    proteinBinding: string;
    volumeOfDistribution: string;
    metabolism: string;
    activeMetabolites: string;
    elimination: string;
    halfLife: string;
    clearance: string;
    routes: string[];
    clinicalSignificance: string;
  };
  // Part 8: Adverse Effects
  adverseEffects: AdverseEffectItem[];
  // Part 9: Contraindications & Precautions
  contraindications: {
    absolute: { item: string; why: string }[];
    relative: { item: string; why: string }[];
    specialPopulations: SpecialPopulationGuidance[];
    monitoring: string[];
  };
  // Part 10: Drug Interactions
  interactions: DrugInteractionItem[];
  // Part 11: Clinical Application
  clinicalApplication: {
    approvedIndications: string[];
    offLabelUses: string[];
    dosingPrinciples: string;
    adultVsPaediatric: string;
    routesSummary: string;
    monitoring: string[];
    treatmentAlgorithm: string;
    patientSelection: string;
    nigerianContext: string;
    internationalGuidelines: string;
    caseExample: {
      presentation: string;
      decision: string;
      rationale: string;
    };
  };
  // Part 12: Comparative Pharmacology
  comparative: ComparativeItem[];
  // Conclusion
  keyTakeaways: string[];
  questions: DrugQuestion[];
  masteryChecklist: string[];
  // Explain Without Looking Mode Rubric
  explainRubric: ExplainConceptCheck[];
  citations: Citation[];
}

export interface DrugRecord {
  id: string; // '001' to '300'
  number: number; // 1 to 300
  module: ModuleNumber;
  genericName: string;
  brandNames: string[];
  pharmacologicalClass: string;
  therapeuticClass: string;
  subclass: string;
  isProdrug: boolean;
  origin: DrugOrigin;
  organSystems: string[];
  primaryMechanismShort: string;
  primaryTargetsShort: string[];
  receptorIds: string[];
  pathwayIds: string[];
  indicationsShort: string[];
  contentStage: ContentStage;
  version: string;
  lastReviewed: string;
  fullProfile?: FullDrugProfile;
}

export interface FSRSState {
  stability: number; // days
  difficulty: number; // 1..10
  reps: number;
  lapses: number;
  lastReviewAt: number | null;
  nextReviewAt: number; // epoch ms
  lastRating: 1 | 2 | 3 | 4 | null; // 1=Again, 2=Hard, 3=Good, 4=Easy
}

export interface DrugProgress {
  drugId: string;
  status: MasteryStatus;
  sectionsRead: number[]; // reading never marks mastered
  domainScores: Partial<Record<MasteryDomain, number>>; // 0..100
  assessmentHistory: {
    timestamp: number;
    score: number;
    mechanismPassed: boolean;
    clinicalPassed: boolean;
    isDelayedRevision: boolean;
  }[];
  explainAttempts: {
    timestamp: number;
    score: number;
    matchedCount: number;
    totalCount: number;
  }[];
  fsrs: FSRSState;
  lastStudiedAt: number;
}

export interface BookmarkItem {
  id: string;
  type: 'drug' | 'concept' | 'mechanism' | 'diagram' | 'revision';
  title: string;
  subtitle: string;
  drugId?: string;
  createdAt: number;
}

export interface PersonalNote {
  id: string;
  drugId?: string;
  title: string;
  content: string;
  category: 'Difficult Mechanism' | 'Clinical Pearl' | 'Exam Revision' | 'Personal Note';
  updatedAt: number;
}

export interface ReceptorEntry {
  id: string;
  name: string;
  family: string;
  gProtein: string;
  location: string[];
  normalFunction: string;
  intracellularSignaling: string;
  effectsOfActivation: string[];
  effectsOfInhibition: string[];
  agonistDrugIds: string[];
  antagonistDrugIds: string[];
  clinicalConditions: string[];
  accent: 'receptor' | 'cardiac' | 'therapeutic' | 'pathway' | 'warning';
}

export interface PathwayNode {
  id: string;
  label: string;
  sublabel: string;
  role: string;
  x: number;
  y: number;
  color: string;
  drugIds: string[];
  drugActionSummary: string;
}

export interface PathwayEdge {
  from: string;
  to: string;
  label?: string;
  type?: 'activate' | 'inhibit' | 'convert';
}

export interface PathwayEntry {
  id: string;
  name: string;
  category: string;
  summary: string;
  nodes: PathwayNode[];
  edges: PathwayEdge[];
}

export interface OrganAtlasEntry {
  id: string;
  name: string;
  system: string;
  summary: string;
  keyReceptors: string[];
  physiologicalProcesses: string[];
  linkedDrugIds: string[];
  clinicalPearl: string;
}

export interface HealthyVsDiseasedAtlas {
  id: string;
  title: string;
  organ: string;
  summary: string;
  healthyTitle: string;
  diseasedTitle: string;
  rows: HealthyVsDiseasedRow[];
  pharmacologicalInterventions: { drugName: string; drugId: string; mechanismCorrection: string }[];
}

export interface ClinicalCaseScenario {
  id: string;
  title: string;
  module: ModuleNumber;
  setting: string;
  patientSummary: string;
  vitals: string[];
  linkedDrugIds: string[];
  steps: {
    id: string;
    domainLabel: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  nigerianGuidelineNote: string;
}

export type StudioFormatId = 'x-landscape' | 'x-portrait' | 'square' | 'a4-poster';

export type StudioTemplateId =
  | 'scientific-editorial'
  | 'minimal-infographic'
  | 'hand-drawn-notes'
  | 'clinical-textbook'
  | 'modern-carousel'
  | 'anatomical-pathway';

export interface StudioSlide {
  id: string;
  drugId: string;
  drugName: string;
  kicker: string;
  title: string;
  subtitle: string;
  bullets: string[];
  accentRole: 'receptor' | 'cardiac' | 'therapeutic' | 'warning' | 'pathway';
  diagramMode: 'none' | 'moa-flow' | 'receptor-grid' | 'pk-bars' | 'organ-effects' | 'healthy-diseased';
  footerNote: string;
  fontScale: number; // 0.85 .. 1.2
}

export type AppView =
  | 'dashboard'
  | 'library'
  | 'drug-detail'
  | 'atlas'
  | 'receptors'
  | 'pathways'
  | 'knowledge-graph'
  | 'explain-mode'
  | 'quiz'
  | 'cases'
  | 'spaced-repetition'
  | 'analytics'
  | 'studio'
  | 'notes';
