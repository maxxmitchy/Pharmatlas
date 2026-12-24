import type {
  DrugOrigin,
  DrugRecord,
  ExplainConceptCheck,
  FullDrugProfile,
  PharmacologicalTarget,
} from '../../types/pharmacology';
import { FLAGSHIP_PROFILES } from './flagshipProfiles';

export interface Module1DrugSpec {
  id: string;
  number: number;
  genericName: string;
  brandNames: string[];
  pharmacologicalClass: string;
  therapeuticClass: string;
  subclass: string;
  superclass: string;
  siblings: string[];
  isProdrug: boolean;
  origin: DrugOrigin;
  organSystems: string[];
  receptorIds: string[];
  pathwayIds: string[];
  primaryMechanismShort: string;
  moaDetail: {
    routeDelivery: string;
    targetBinding: string;
    signaling: string;
    cellularResponse: string;
    organResponse: string;
    therapeuticOutcome: string;
  };
  targets: PharmacologicalTarget[];
  physiologyOverview: string;
  diseaseCondition: string;
  pathophysiologySummary: string;
  healthyVsDiseased: { parameter: string; healthy: string; diseased: string }[];
  therapeuticWhy: string;
  diseaseModifying: string;
  alternativeNote: string;
  pk: {
    routes: string[];
    bioavailability: string;
    proteinBinding: string;
    vd: string;
    metabolism: string;
    activeMetabolites: string;
    elimination: string;
    halfLife: string;
    significance: string;
  };
  adverseEffects: {
    system: string;
    effect: string;
    category: 'predictable' | 'dose-dependent' | 'idiosyncratic' | 'immune-mediated' | 'life-threatening';
    mechanism: string;
  }[];
  contraindicationsAbs: { item: string; why: string }[];
  contraindicationsRel: { item: string; why: string }[];
  monitoring: string[];
  interactions: {
    drug: string;
    type: 'pharmacodynamic' | 'pharmacokinetic';
    subtype: string;
    mechanism: string;
    significance: string;
    severity: 'major' | 'moderate' | 'minor';
  }[];
  indications: string[];
  offLabel?: string[];
  dosingPrinciples: string;
  adultVsPaediatric: string;
  nigerianContext: string;
  guidelines: string;
  casePresentation: string;
  caseDecision: string;
  caseRationale: string;
  comparator: {
    name: string;
    id?: string;
    similarities: string;
    differences: string;
    selectivity: string;
    advantage: string;
    limitations: string;
    adverseDiff: string;
    whenPreferred: string;
  };
  keyTakeaways: string[];
  explainKeywords: {
    targets: string[];
    signaling: string[];
    organs: string[];
    clinical: string[];
  };
  organZonePrimary: ExplainConceptCheck['organZone'];
}

export function buildModule1Record(spec: Module1DrugSpec): DrugRecord {
  const flagship = FLAGSHIP_PROFILES[spec.id];

  const fullProfile: FullDrugProfile = flagship ?? {
    relatedDrugs: spec.siblings.map((name) => ({ name, relation: `Same class: ${spec.subclass}` })),
    familyHierarchy: {
      superclass: spec.superclass,
      class: spec.pharmacologicalClass,
      subclass: spec.subclass,
      siblings: spec.siblings,
    },
    moaKeyPrinciple: spec.primaryMechanismShort,
    moaSteps: [
      { step: 1, stage: 'Administration', title: `Clinical Delivery (${spec.pk.routes.join(', ')})`, detail: spec.moaDetail.routeDelivery },
      { step: 2, stage: 'Target Availability', title: 'Distribution to Active Site', detail: `Bioavailability ${spec.pk.bioavailability}; protein binding ${spec.pk.proteinBinding}; distributes to ${spec.organSystems.join(', ').toLowerCase()} target tissues.` },
      { step: 3, stage: 'Target Binding', title: `Binding ${spec.targets.map((t) => t.name).join(' / ')}`, detail: spec.moaDetail.targetBinding },
      { step: 4, stage: 'Receptor / Target Modulation', title: spec.targets[0]?.drugAction ?? 'Target modulation', detail: `${spec.targets[0]?.name ?? 'Primary target'} normal role: ${spec.targets[0]?.normalFunction ?? 'Physiological regulation'}.` },
      { step: 5, stage: 'Intracellular Signalling', title: 'Second-Messenger & Ion Cascade', detail: spec.moaDetail.signaling },
      { step: 6, stage: 'Cellular Response', title: 'Direct Cellular Effect', detail: spec.moaDetail.cellularResponse },
      { step: 7, stage: 'Tissue Response', title: `${spec.organSystems[0] ?? 'Target'} Tissue Shift`, detail: `Modifies ${spec.organSystems.join(' and ').toLowerCase()} tissue activity directly downstream of ${spec.targets[0]?.name ?? 'molecular target'}.` },
      { step: 8, stage: 'Organ Physiology', title: 'Systemic Physiological Shift', detail: spec.moaDetail.organResponse },
      { step: 9, stage: 'Therapeutic Effect', title: `Clinical Control of ${spec.diseaseCondition}`, detail: spec.moaDetail.therapeuticOutcome },
    ],
    targets: spec.targets,
    normalPhysiology: {
      overview: spec.physiologyOverview,
      systems: [
        { title: `${spec.organSystems[0] ?? 'Primary'} Physiological Control`, explanation: spec.physiologyOverview },
        { title: 'Molecular Homeostasis', explanation: spec.targets.map((t) => `${t.name}: ${t.normalFunction}`).join(' ') },
      ],
    },
    pathophysiology: {
      condition: spec.diseaseCondition,
      whatGoesWrong: spec.pathophysiologySummary,
      whyItHappens: `Dysregulation of ${spec.organSystems.join(' and ').toLowerCase()} homeostasis impairs adaptive physiological buffering and drives progressive end-organ strain.`,
      cellularChanges: spec.healthyVsDiseased[0]?.diseased ?? spec.pathophysiologySummary,
      tissueChanges: spec.healthyVsDiseased[1]?.diseased ?? 'Maladaptive remodelling, impaired perfusion, or electrical instability.',
      clinicalManifestations: spec.indications.map((ind) => `Clinical syndrome requiring management: ${ind}`),
      complications: ['Progressive end-organ damage if untreated', 'Acute decompensation and hospitalisation', 'Preventable morbidity and mortality'],
      healthyVsDiseased: spec.healthyVsDiseased,
    },
    therapeuticRationale: {
      whyUsed: spec.therapeuticWhy,
      processCorrected: spec.moaDetail.therapeuticOutcome,
      symptomsImproved: `Improves haemodynamic, respiratory, or symptomatic burden in ${spec.indications.slice(0, 2).join(' and ')}.`,
      diseaseModifying: spec.diseaseModifying,
      ifUntreated: `Unchecked ${spec.diseaseCondition.toLowerCase()} progresses to irreversible organ injury and acute cardiovascular or renal crises.`,
      whenAlternativePreferred: spec.alternativeNote,
    },
    pharmacokinetics: {
      absorption: spec.moaDetail.routeDelivery,
      bioavailability: spec.pk.bioavailability,
      distribution: `Distributes across ${spec.organSystems.join(', ').toLowerCase()} vascular and tissue compartments.`,
      proteinBinding: spec.pk.proteinBinding,
      volumeOfDistribution: spec.pk.vd,
      metabolism: spec.pk.metabolism,
      activeMetabolites: spec.pk.activeMetabolites,
      elimination: spec.pk.elimination,
      halfLife: spec.pk.halfLife,
      clearance: `Eliminated primarily via ${spec.pk.elimination.toLowerCase()}.`,
      routes: spec.pk.routes,
      clinicalSignificance: spec.pk.significance,
    },
    adverseEffects: spec.adverseEffects,
    contraindications: {
      absolute: spec.contraindicationsAbs,
      relative: spec.contraindicationsRel,
      specialPopulations: [
        { population: 'Renal impairment', guidance: spec.pk.elimination.toLowerCase().includes('renal') ? 'Monitor eGFR/creatinine and adjust dose or interval as needed.' : 'Routine dose adjustment rarely needed; monitor clinical response.', rationale: `Elimination profile: ${spec.pk.elimination}.` },
        { population: 'Hepatic impairment', guidance: spec.pk.metabolism.toLowerCase().includes('hepatic') || spec.pk.metabolism.toLowerCase().includes('cyp') ? 'Start low and titrate cautiously in moderate-to-severe liver disease.' : 'Minimal hepatic accumulation expected; monitor haemodynamics.', rationale: `Metabolism: ${spec.pk.metabolism}.` },
        { population: 'Pregnancy', guidance: spec.contraindicationsAbs.some((c) => c.item.toLowerCase().includes('pregnan')) ? 'Contraindicated in pregnancy—use pregnancy-safe alternative.' : 'Weigh maternal benefit against foetal risk using BNF/WHO guidance.', rationale: 'Ensure maternal perfusion while avoiding teratogenic or foetal haemodynamic harm.' },
        { population: 'Breastfeeding', guidance: 'Consult BNF/LactMed for infant exposure and monitor infant for pharmacological effects.', rationale: 'Lipophilicity and half-life govern milk-to-plasma transfer.' },
        { population: 'Elderly', guidance: 'Initiate at lower end of dosing range and monitor orthostatic BP, renal function, and electrolytes.', rationale: 'Reduced baroreceptor sensitivity and age-related decline in GFR.' },
        { population: 'Paediatric', guidance: spec.adultVsPaediatric, rationale: 'Weight-based scaling prevents concentration-dependent toxicity.' },
      ],
      monitoring: spec.monitoring,
    },
    interactions: spec.interactions.map((i) => ({
      interactingDrug: i.drug,
      type: i.type,
      subtype: i.subtype,
      mechanism: i.mechanism,
      clinicalSignificance: i.significance,
      severity: i.severity,
    })),
    clinicalApplication: {
      approvedIndications: spec.indications,
      offLabelUses: spec.offLabel ?? [],
      dosingPrinciples: spec.dosingPrinciples,
      adultVsPaediatric: spec.adultVsPaediatric,
      routesSummary: spec.pk.routes.join(' · '),
      monitoring: spec.monitoring,
      treatmentAlgorithm: `${spec.therapeuticWhy} Titrate according to clinical response and ${spec.monitoring[0]?.toLowerCase() ?? 'vital parameters'}.`,
      patientSelection: `Selected for patients with ${spec.indications[0]} without ${spec.contraindicationsAbs[0]?.item.toLowerCase() ?? 'major contraindications'}.`,
      nigerianContext: spec.nigerianContext,
      internationalGuidelines: spec.guidelines,
      caseExample: {
        presentation: spec.casePresentation,
        decision: spec.caseDecision,
        rationale: spec.caseRationale,
      },
    },
    comparative: [
      {
        comparator: spec.comparator.name,
        comparatorId: spec.comparator.id,
        similarities: spec.comparator.similarities,
        differences: spec.comparator.differences,
        selectivityDifference: spec.comparator.selectivity,
        clinicalAdvantage: spec.comparator.advantage,
        limitations: spec.comparator.limitations,
        adverseEffectDifferences: spec.comparator.adverseDiff,
        whenPreferred: spec.comparator.whenPreferred,
      },
    ],
    keyTakeaways: spec.keyTakeaways,
    questions: [
      // 5 Rapid Recall
      { id: `${spec.id}-rr1`, category: 'rapid-recall', domain: 'classification', format: 'mcq', prompt: `Which pharmacological class best describes ${spec.genericName}?`, options: [spec.pharmacologicalClass, 'Proton pump inhibitor', 'Glycopeptide antibiotic', 'Benzodiazepine'], correctAnswer: spec.pharmacologicalClass, explanation: `${spec.genericName} is classified as a ${spec.pharmacologicalClass} (${spec.subclass}).` },
      { id: `${spec.id}-rr2`, category: 'rapid-recall', domain: 'receptors', format: 'mcq', prompt: `What is the primary molecular target of ${spec.genericName}?`, options: [spec.targets[0]?.name ?? 'Primary target', 'Bacterial 30S ribosomal subunit', 'GABA-A chloride channel', 'H+/K+-ATPase proton pump'], correctAnswer: spec.targets[0]?.name ?? 'Primary target', explanation: `${spec.genericName} acts primarily on ${spec.targets[0]?.name}: ${spec.targets[0]?.drugAction}.` },
      { id: `${spec.id}-rr3`, category: 'rapid-recall', domain: 'pharmacokinetics', format: 'true-false', prompt: `True or False: ${spec.genericName} is classified as a prodrug requiring metabolic activation.`, options: ['True', 'False'], correctAnswer: spec.isProdrug ? 'True' : 'False', explanation: spec.isProdrug ? `${spec.genericName} is a prodrug that requires enzymatic conversion into its active moiety.` : `${spec.genericName} is pharmacologically active in its parent form (not a prodrug).` },
      { id: `${spec.id}-rr4`, category: 'rapid-recall', domain: 'clinicalApplication', format: 'mcq', prompt: `Which of the following is an established clinical indication for ${spec.genericName}?`, options: [spec.indications[0], 'Uncomplicated falciparum malaria', 'Tinea capitis', 'Vitamin B12 deficiency'], correctAnswer: spec.indications[0], explanation: `${spec.genericName} is clinically indicated for ${spec.indications.join(', ')}.` },
      { id: `${spec.id}-rr5`, category: 'rapid-recall', domain: 'adverseEffects', format: 'mcq', prompt: `Which adverse effect is characteristically associated with ${spec.genericName}?`, options: [spec.adverseEffects[0]?.effect ?? 'Haemodynamic shift', 'Ototoxicity with red man syndrome', 'Grey baby syndrome', 'Tooth enamel discolouration'], correctAnswer: spec.adverseEffects[0]?.effect ?? 'Haemodynamic shift', explanation: `${spec.adverseEffects[0]?.effect}: ${spec.adverseEffects[0]?.mechanism}.` },
      // 5 Mechanism-Based
      { id: `${spec.id}-m1`, category: 'mechanism', domain: 'mechanism', format: 'mcq', prompt: `Which intracellular signalling or biophysical event directly mediates ${spec.genericName}'s action?`, options: [spec.moaDetail.signaling, 'Inhibition of bacterial peptidoglycan cross-linking', 'Blockade of nuclear thyroid hormone transcription', 'Irreversible inactivation of fungal ergosterol synthase'], correctAnswer: spec.moaDetail.signaling, explanation: `${spec.genericName} exerts its cellular effect via: ${spec.moaDetail.signaling}` },
      { id: `${spec.id}-m2`, category: 'mechanism', domain: 'physiology', format: 'prediction', prompt: `Predict the primary organ-level physiological response following therapeutic administration of ${spec.genericName}:`, options: [spec.moaDetail.organResponse, 'Immediate cessation of insulin synthesis', 'Complete neuromuscular paralysis', 'Accelerated gastric acid hypersecretion'], correctAnswer: spec.moaDetail.organResponse, explanation: spec.moaDetail.organResponse },
      { id: `${spec.id}-m3`, category: 'mechanism', domain: 'adverseEffects', format: 'mcq', prompt: `What is the pharmacological mechanism underlying ${spec.adverseEffects[0]?.effect ?? 'the primary adverse effect'} of ${spec.genericName}?`, options: [spec.adverseEffects[0]?.mechanism ?? 'Exaggerated primary pharmacology', 'Type III immune-complex deposition in glomeruli', 'Mitochondrial DNA polymerase inhibition', 'Direct chelation of dietary iron'], correctAnswer: spec.adverseEffects[0]?.mechanism ?? 'Exaggerated primary pharmacology', explanation: spec.adverseEffects[0]?.mechanism ?? 'Predictable extension of its pharmacological mechanism.' },
      { id: `${spec.id}-m4`, category: 'mechanism', domain: 'interactions', format: 'mcq', prompt: `How does ${spec.interactions[0]?.drug ?? 'a major interacting drug'} interact with ${spec.genericName}?`, options: [spec.interactions[0]?.mechanism ?? 'Pharmacodynamic interaction', 'Forms insoluble gut chelate with dietary calcium only', 'Induces renal tubular secretion of bile salts', 'Cleaves peptide bonds in plasma'], correctAnswer: spec.interactions[0]?.mechanism ?? 'Pharmacodynamic interaction', explanation: `${spec.interactions[0]?.significance ?? 'Monitor closely for clinical interaction.'}` },
      { id: `${spec.id}-m5`, category: 'mechanism', domain: 'pharmacokinetics', format: 'short-answer', prompt: `Briefly state the key pharmacokinetic property that shapes clinical dosing of ${spec.genericName}.`, correctAnswer: spec.pk.significance, acceptedKeywords: [...spec.pk.routes.map((r) => r.toLowerCase()), 'half-life', 'renal', 'hepatic', 'bioavailability', 'oral', 'iv'], explanation: spec.pk.significance },
      // 5 Clinical Application
      { id: `${spec.id}-c1`, category: 'clinical', domain: 'clinicalApplication', format: 'mcq', prompt: `${spec.casePresentation} What is the most appropriate pharmacological action?`, options: [spec.caseDecision, 'Withhold treatment and give oral vitamin C', 'Administer high-dose intravenous atropine immediately', 'Prescribe oral amoxicillin alone'], correctAnswer: spec.caseDecision, explanation: spec.caseRationale },
      { id: `${spec.id}-c2`, category: 'clinical', domain: 'clinicalApplication', format: 'mcq', prompt: `Which monitoring parameter is essential when initiating or titrating ${spec.genericName}?`, options: [spec.monitoring[0], 'Weekly serum amylase only', 'Visual field perimetry every 24 hours', 'Routine hair heavy-metal analysis'], correctAnswer: spec.monitoring[0], explanation: `Key monitoring parameters include: ${spec.monitoring.join('; ')}.` },
      { id: `${spec.id}-c3`, category: 'clinical', domain: 'comparative', format: 'mcq', prompt: `When comparing ${spec.genericName} with ${spec.comparator.name}, when is each clinically preferred?`, options: [spec.comparator.whenPreferred, 'They are identical in selectivity, half-life, and adverse effects', 'Neither is used in cardiovascular or autonomic medicine', 'Both are strictly topical ophthalmic agents'], correctAnswer: spec.comparator.whenPreferred, explanation: `${spec.comparator.differences} ${spec.comparator.whenPreferred}` },
      { id: `${spec.id}-c4`, category: 'clinical', domain: 'pathophysiology', format: 'mcq', prompt: `Which absolute contraindication must be ruled out before prescribing ${spec.genericName}?`, options: [spec.contraindicationsAbs[0]?.item ?? 'Hypersensitivity to the active substance', 'Mild seasonal allergic rhinitis', 'History of healed childhood fracture', 'Dietary lactose intolerance'], correctAnswer: spec.contraindicationsAbs[0]?.item ?? 'Hypersensitivity to the active substance', explanation: spec.contraindicationsAbs[0]?.why ?? 'Avoid to prevent severe clinical harm.' },
      { id: `${spec.id}-c5`, category: 'clinical', domain: 'clinicalApplication', format: 'mcq', prompt: `Why is ${spec.genericName} therapeutically chosen for ${spec.diseaseCondition}?`, options: [spec.therapeuticWhy, 'It exclusively provides mild placebo analgesia', 'It acts solely as an osmotic stool softener', 'It stimulates bacterial DNA gyrase'], correctAnswer: spec.therapeuticWhy, explanation: `${spec.therapeuticWhy} ${spec.diseaseModifying}` },
    ],
    masteryChecklist: [
      `Classify ${spec.genericName} (${spec.pharmacologicalClass} / ${spec.subclass}) and name sibling drugs.`,
      `Explain the full signalling cascade from ${spec.targets[0]?.name ?? 'target binding'} to organ response.`,
      `Anticipate and explain the mechanism of ${spec.adverseEffects[0]?.effect ?? 'major adverse effects'}.`,
      `Apply ${spec.genericName} safely using monitoring (${spec.monitoring[0]}) and major contraindications.`,
      `Differentiate ${spec.genericName} clinically from ${spec.comparator.name}.`,
    ],
    explainRubric: [
      { id: `${spec.id}-ex-t`, group: 'Primary targets & receptors', label: spec.targets.map((t) => t.name).join(', '), organZone: spec.organZonePrimary, expectedSummary: spec.targets.map((t) => `${t.name}: ${t.drugAction}`).join(' '), keywords: spec.explainKeywords.targets, weight: 25 },
      { id: `${spec.id}-ex-s`, group: 'Signalling & mechanism', label: 'Molecular cascade & cellular shift', organZone: 'metabolic', expectedSummary: `${spec.moaDetail.signaling} → ${spec.moaDetail.cellularResponse}`, keywords: spec.explainKeywords.signaling, weight: 25 },
      { id: `${spec.id}-ex-o`, group: 'Organ responses', label: `${spec.organSystems.join(' / ')} physiological effects`, organZone: spec.organZonePrimary, expectedSummary: spec.moaDetail.organResponse, keywords: spec.explainKeywords.organs, weight: 25 },
      { id: `${spec.id}-ex-c`, group: 'Clinical applications & warnings', label: 'Indications, key adverse effects & monitoring', organZone: 'vessels', expectedSummary: `Indications: ${spec.indications.join(', ')}. Watch for: ${spec.adverseEffects[0]?.effect}. Monitor: ${spec.monitoring[0]}.`, keywords: spec.explainKeywords.clinical, weight: 25 },
    ],
    citations: [
      { source: 'Goodman & Gilman’s The Pharmacological Basis of Therapeutics (14th ed.)', detail: `Molecular pharmacology and receptor kinetics of ${spec.genericName}.`, evidenceLevel: 'established' },
      { source: 'Katzung’s Basic & Clinical Pharmacology (16th ed.) & Rang & Dale’s Pharmacology', detail: `Autonomic, cardiovascular, and renal physiological integration for ${spec.pharmacologicalClass}.`, evidenceLevel: 'established' },
      { source: `${spec.guidelines} & Nigeria Standard Treatment Guidelines`, detail: `Clinical indications, monitoring parameters, and comparative selection for ${spec.genericName}.`, evidenceLevel: 'guideline' },
    ],
  };

  return {
    id: spec.id,
    number: spec.number,
    module: 1,
    genericName: spec.genericName,
    brandNames: spec.brandNames,
    pharmacologicalClass: spec.pharmacologicalClass,
    therapeuticClass: spec.therapeuticClass,
    subclass: spec.subclass,
    isProdrug: spec.isProdrug,
    origin: spec.origin,
    organSystems: spec.organSystems,
    primaryMechanismShort: spec.primaryMechanismShort,
    primaryTargetsShort: spec.targets.map((t) => t.name),
    receptorIds: spec.receptorIds,
    pathwayIds: spec.pathwayIds,
    indicationsShort: spec.indications,
    contentStage: 'verified-full',
    version: '1.0.0',
    lastReviewed: '2026-12-20',
    fullProfile,
  };
}
