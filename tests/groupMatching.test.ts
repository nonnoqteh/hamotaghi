import { describe, expect, it } from 'vitest';
import {
  evaluateGroupCohesion,
  suggestRoomGroup,
  type RoomSize,
} from '../src/domain/groupMatching';
import type { LifestyleProfile } from '../src/domain/compatibility';
import type { RoommateCandidate } from '../src/domain/roommates';

const makeCandidate = (
  id: string,
  profile: LifestyleProfile,
): RoommateCandidate => ({
  id,
  displayName: `دانشجو ${id}`,
  dormitory: 'خوابگاه شهید چمران',
  gender: 'male',
  major: 'مهندسی',
  profile,
});

const myProfile: LifestyleProfile = {
  sleepSchedule: 'normal',
  studyNoiseTolerance: 'quiet',
  cleanliness: 'strict',
  smoking: 'no',
  guests: 'rare',
};

describe('groupMatching (2, 4, 6, 8 person rooms)', () => {
  it('evaluates group cohesion using min-avg weighting and sleep spread penalty', () => {
    const cohesive = evaluateGroupCohesion([myProfile, myProfile, myProfile, myProfile]);
    expect(cohesive.minPairScore).toBe(100);
    expect(cohesive.avgPairScore).toBe(100);
    expect(cohesive.groupScore).toBe(100);

    const earlyBird: LifestyleProfile = { ...myProfile, sleepSchedule: 'early' };
    const nightOwl: LifestyleProfile = { ...myProfile, sleepSchedule: 'late' };
    const mixed = evaluateGroupCohesion([myProfile, earlyBird, nightOwl, myProfile]);
    expect(mixed.minPairScore).toBeLessThan(100);
    expect(mixed.groupScore).toBeLessThan(mixed.avgPairScore);
  });

  it.each<RoomSize>([2, 4, 6, 8])(
    'forms a %i-person room when enough candidates exist',
    (roomSize) => {
      const pool = Array.from({ length: 10 }, (_, idx) =>
        makeCandidate(String(idx + 1), {
          ...myProfile,
          guests: idx % 2 === 0 ? 'rare' : 'sometimes',
        }),
      );

      const result = suggestRoomGroup(myProfile, pool, roomSize);
      expect(result.roomSize).toBe(roomSize);
      expect(result.members).toHaveLength(roomSize - 1);
      expect(result.isFullRoom).toBe(true);
      expect(result.groupScore).toBeGreaterThan(0);
    },
  );

  it('prefers mutually compatible cluster over two incompatible extremes for 4-person room', () => {
    const cohesiveA = makeCandidate('c1', { ...myProfile, cleanliness: 'average' });
    const cohesiveB = makeCandidate('c2', { ...myProfile, cleanliness: 'average' });
    const cohesiveC = makeCandidate('c3', { ...myProfile, cleanliness: 'average' });

    // Individual scores vs myProfile are decent, but mutually opposite to each other
    const extremeLeft = makeCandidate('e1', {
      sleepSchedule: 'early',
      studyNoiseTolerance: 'quiet',
      cleanliness: 'strict',
      smoking: 'no',
      guests: 'often',
    });
    const extremeRight = makeCandidate('e2', {
      sleepSchedule: 'late',
      studyNoiseTolerance: 'flexible',
      cleanliness: 'relaxed',
      smoking: 'yes',
      guests: 'rare',
    });

    const result = suggestRoomGroup(
      myProfile,
      [extremeLeft, extremeRight, cohesiveA, cohesiveB, cohesiveC],
      4,
    );

    expect(result.members.map((m) => m.id).sort()).toEqual(['c1', 'c2', 'c3']);
    expect(result.minPairScore).toBeGreaterThanOrEqual(90);
  });

  it('handles pools smaller than roomSize - 1 gracefully', () => {
    const pool = [makeCandidate('1', myProfile), makeCandidate('2', myProfile)];
    const result = suggestRoomGroup(myProfile, pool, 6);

    expect(result.members).toHaveLength(2);
    expect(result.isFullRoom).toBe(false);
  });
});
