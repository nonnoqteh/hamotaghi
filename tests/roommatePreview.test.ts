import { describe, expect, it } from 'vitest';
import {
  rankRoommatesByCompatibility,
  filterAndRankRoommates,
  LIFESTYLE_FIELDS,
  type RoommateCandidate,
} from '../src/domain/roommates';
import type { LifestyleProfile } from '../src/domain/compatibility';

const myProfile: LifestyleProfile = {
  sleepSchedule: 'early',
  studyNoiseTolerance: 'quiet',
  cleanliness: 'strict',
  smoking: 'no',
  guests: 'rare',
};

const candidates: RoommateCandidate[] = [
  {
    id: 'c1',
    displayName: 'علی رضایی',
    dormitory: 'خوابگاه شهید چمران',
    major: 'مهندسی برق',
    profile: {
      sleepSchedule: 'late',
      studyNoiseTolerance: 'flexible',
      cleanliness: 'relaxed',
      smoking: 'yes',
      guests: 'often',
    },
  },
  {
    id: 'c2',
    displayName: 'مهدی کریمی',
    dormitory: 'خوابگاه شهید چمران',
    major: 'مهندسی کامپیوتر',
    profile: {
      sleepSchedule: 'early',
      studyNoiseTolerance: 'quiet',
      cleanliness: 'strict',
      smoking: 'no',
      guests: 'rare',
    },
  },
  {
    id: 'c3',
    displayName: 'امیرحسین مرادی',
    dormitory: 'خوابگاه شهید چمران',
    major: 'ریاضی',
    profile: {
      sleepSchedule: 'normal',
      studyNoiseTolerance: 'quiet',
      cleanliness: 'average',
      smoking: 'no',
      guests: 'rare',
    },
  },
];

describe('rankRoommatesByCompatibility', () => {
  it('sorts candidates by descending compatibility score', () => {
    const ranked = rankRoommatesByCompatibility(myProfile, candidates);

    expect(ranked.map((r) => r.candidate.id)).toEqual(['c2', 'c3', 'c1']);
    expect(ranked[0].compatibility.score).toBe(100);
    expect(ranked[2].compatibility.score).toBe(0);
  });

  it('provides 5 lifestyle field definitions with 3 options each', () => {
    expect(LIFESTYLE_FIELDS).toHaveLength(5);
    for (const field of LIFESTYLE_FIELDS) {
      expect(field.options).toHaveLength(3);
    }
  });

  it('filters by gender, nonSmokingOnly dealbreaker, dormitory, and minScore', () => {
    const genderedCandidates: RoommateCandidate[] = [
      { ...candidates[0], gender: 'male' },
      { ...candidates[1], gender: 'male' },
      {
        ...candidates[2],
        id: 'c4',
        dormitory: 'خوابگاه فاطمیه',
        gender: 'female',
      },
    ];

    const filtered = filterAndRankRoommates(myProfile, genderedCandidates, {
      gender: 'male',
      dormitory: 'چمران',
      nonSmokingOnly: true,
      minScore: 70,
    });

    expect(filtered.map((r) => r.candidate.id)).toEqual(['c2']);
  });
});
