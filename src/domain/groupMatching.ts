import {
  calculateCompatibility,
  type LifestyleProfile,
  type SleepSchedule,
} from './compatibility';
import type { RoommateCandidate } from './roommates';

export type RoomSize = 2 | 4 | 6 | 8;

export const ROOM_SIZES: readonly RoomSize[] = [2, 4, 6, 8];

export interface GroupCohesionMetrics {
  groupScore: number;
  minPairScore: number;
  avgPairScore: number;
}

export interface RoomGroupSuggestion extends GroupCohesionMetrics {
  roomSize: RoomSize;
  members: RoommateCandidate[];
  isFullRoom: boolean;
}

const SLEEP_INDEX: Record<SleepSchedule, number> = {
  early: 0,
  normal: 1,
  late: 2,
};

/**
 * Evaluates how cohesive a dormitory room group is across all pairwise combinations.
 * Weights the weakest pair heavily (60% min + 40% avg) and penalizes extreme
 * sleep-schedule clashes (early bird + night owl in the same room).
 */
export function evaluateGroupCohesion(
  profiles: readonly LifestyleProfile[],
): GroupCohesionMetrics {
  if (profiles.length < 2) {
    return { groupScore: 0, minPairScore: 0, avgPairScore: 0 };
  }

  let minPairScore = 100;
  let sumPairScore = 0;
  let pairCount = 0;
  let minSleep = 2;
  let maxSleep = 0;

  for (let i = 0; i < profiles.length; i += 1) {
    const sIdx = SLEEP_INDEX[profiles[i].sleepSchedule];
    if (sIdx < minSleep) minSleep = sIdx;
    if (sIdx > maxSleep) maxSleep = sIdx;

    for (let j = i + 1; j < profiles.length; j += 1) {
      const score = calculateCompatibility(profiles[i], profiles[j]).score;
      if (score < minPairScore) minPairScore = score;
      sumPairScore += score;
      pairCount += 1;
    }
  }

  const avgPairScore = Math.round(sumPairScore / pairCount);
  const sleepSpreadPenalty = maxSleep - minSleep >= 2 ? 10 : 0;
  const groupScore = Math.max(
    0,
    Math.round(0.6 * minPairScore + 0.4 * avgPairScore - sleepSpreadPenalty),
  );

  return { groupScore, minPairScore, avgPairScore };
}

function isBetterCohesion(
  next: GroupCohesionMetrics,
  current: GroupCohesionMetrics,
): boolean {
  if (next.groupScore !== current.groupScore) {
    return next.groupScore > current.groupScore;
  }
  return next.minPairScore > current.minPairScore;
}

/**
 * Suggests an optimal roommate group for 2-, 4-, 6-, or 8-person dorm rooms
 * using Seed-and-Expand followed by 1-Swap Local Search refinement.
 */
export function suggestRoomGroup(
  myProfile: LifestyleProfile,
  candidates: readonly RoommateCandidate[],
  roomSize: RoomSize,
): RoomGroupSuggestion {
  const needed = Math.min(roomSize - 1, candidates.length);
  if (needed <= 0) {
    return {
      roomSize,
      members: [],
      isFullRoom: false,
      groupScore: 0,
      minPairScore: 0,
      avgPairScore: 0,
    };
  }

  // 1. Seed-and-Expand from myProfile
  const selected: RoommateCandidate[] = [];
  const remaining = [...candidates];

  while (selected.length < needed && remaining.length > 0) {
    let bestIdx = 0;
    let bestMetrics: GroupCohesionMetrics = {
      groupScore: -1,
      minPairScore: -1,
      avgPairScore: -1,
    };
    let bestDirect = -1;

    for (let i = 0; i < remaining.length; i += 1) {
      const candidate = remaining[i];
      const trialProfiles = [
        myProfile,
        ...selected.map((m) => m.profile),
        candidate.profile,
      ];
      const metrics = evaluateGroupCohesion(trialProfiles);
      const direct = calculateCompatibility(myProfile, candidate.profile).score;

      if (
        isBetterCohesion(metrics, bestMetrics) ||
        (metrics.groupScore === bestMetrics.groupScore &&
          metrics.minPairScore === bestMetrics.minPairScore &&
          direct > bestDirect)
      ) {
        bestIdx = i;
        bestMetrics = metrics;
        bestDirect = direct;
      }
    }

    selected.push(remaining.splice(bestIdx, 1)[0]);
  }

  // 2. 1-Swap Local Search refinement for multi-roommate rooms (k >= 4)
  if (needed >= 2 && remaining.length > 0) {
    let currentMetrics = evaluateGroupCohesion([
      myProfile,
      ...selected.map((m) => m.profile),
    ]);

    for (let iter = 0; iter < 20; iter += 1) {
      let improved = false;

      for (let i = 0; i < selected.length && !improved; i += 1) {
        for (let j = 0; j < remaining.length; j += 1) {
          const trialSelected = [...selected];
          trialSelected[i] = remaining[j];
          const trialMetrics = evaluateGroupCohesion([
            myProfile,
            ...trialSelected.map((m) => m.profile),
          ]);

          if (isBetterCohesion(trialMetrics, currentMetrics)) {
            const swappedOut = selected[i];
            selected[i] = remaining[j];
            remaining[j] = swappedOut;
            currentMetrics = trialMetrics;
            improved = true;
            break;
          }
        }
      }

      if (!improved) break;
    }
  }

  const finalMetrics = evaluateGroupCohesion([
    myProfile,
    ...selected.map((m) => m.profile),
  ]);

  return {
    roomSize,
    members: selected,
    isFullRoom: selected.length === roomSize - 1,
    ...finalMetrics,
  };
}
