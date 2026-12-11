import {
  MAX_FACILITY_LEVEL,
  createInitialFacilityCondition,
  getFacilityBlueprint,
} from '../data/campusConfig';
import { Club, FacilityKey } from '../types/game';

export interface FacilityCompletionResult {
  clubs: Club[];
  completedLabels: string[];
  changed: boolean;
}

/**
 * Pure helper that checks whether any active timed campus construction jobs
 * for the user's club have finished, upgrading facility levels and restoring
 * condition to 100% without mutating input arrays when nothing changed.
 */
export function completeFinishedFacilityUpgrades(
  clubs: Club[],
  userClubId: string,
  nowMs: number
): FacilityCompletionResult {
  const userClub = clubs.find((cl) => cl.id === userClubId);
  const activeJobs = userClub?.facilityUpgrades;
  if (!userClub || !activeJobs) {
    return { clubs, completedLabels: [], changed: false };
  }

  const jobKeys = Object.keys(activeJobs) as FacilityKey[];
  if (jobKeys.length === 0) {
    return { clubs, completedLabels: [], changed: false };
  }

  const nextJobs = { ...activeJobs };
  let nextFacilities = { ...userClub.facilities };
  let nextCondition = {
    ...createInitialFacilityCondition(92),
    ...(userClub.facilityCondition ?? {}),
  };
  const completedLabels: string[] = [];

  for (const fKey of jobKeys) {
    const job = nextJobs[fKey];
    if (!job) continue;
    const endMs = Date.parse(job.completesAt);
    if (!Number.isNaN(endMs) && nowMs >= endMs) {
      const bp = getFacilityBlueprint(fKey);
      const targetLv = Math.min(MAX_FACILITY_LEVEL, job.targetLevel);
      nextFacilities = {
        ...nextFacilities,
        [fKey]: targetLv,
      };
      nextCondition = {
        ...nextCondition,
        [fKey]: 100,
      };
      delete nextJobs[fKey];
      completedLabels.push(`${bp.title} Lv.${targetLv}`);
    }
  }

  if (completedLabels.length === 0) {
    return { clubs, completedLabels: [], changed: false };
  }

  return {
    changed: true,
    completedLabels,
    clubs: clubs.map((cl) =>
      cl.id === userClubId
        ? {
            ...cl,
            facilities: nextFacilities,
            facilityCondition: nextCondition,
            facilityUpgrades: nextJobs,
          }
        : cl
    ),
  };
}
