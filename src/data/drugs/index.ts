import type { DrugRecord, ModuleNumber } from '../../types/pharmacology';
import { buildModule1Record } from './module1Builder';
import { MODULE_1_SPECS_PART_A } from './module1PartA';
import { MODULE_1_SPECS_PART_B } from './module1PartB';
import { CURRICULUM_MODULES_2_TO_6 } from './curriculumModules2to6';

export const MODULE_1_DRUGS: DrugRecord[] = [
  ...MODULE_1_SPECS_PART_A,
  ...MODULE_1_SPECS_PART_B,
].map(buildModule1Record);

export const DRUGS_300: DrugRecord[] = [
  ...MODULE_1_DRUGS,
  ...CURRICULUM_MODULES_2_TO_6,
].sort((a, b) => a.number - b.number);

export const DRUG_BY_ID: Record<string, DrugRecord> = Object.fromEntries(
  DRUGS_300.map((drug) => [drug.id, drug])
);

export const FULL_PROFILE_DRUGS: DrugRecord[] = DRUGS_300.filter(
  (d) => d.contentStage === 'verified-full' && Boolean(d.fullProfile)
);

export function getDrugsByModule(moduleNum: ModuleNumber): DrugRecord[] {
  return DRUGS_300.filter((d) => d.module === moduleNum);
}

export function getAllPharmacologicalClasses(): string[] {
  return Array.from(new Set(DRUGS_300.map((d) => d.pharmacologicalClass))).sort();
}

export function getAllOrganSystems(): string[] {
  return Array.from(new Set(DRUGS_300.flatMap((d) => d.organSystems))).sort();
}

export function getDrugsByReceptorId(receptorId: string): DrugRecord[] {
  return DRUGS_300.filter((d) => d.receptorIds.includes(receptorId));
}

export function getDrugsByPathwayId(pathwayId: string): DrugRecord[] {
  return DRUGS_300.filter((d) => d.pathwayIds.includes(pathwayId));
}
