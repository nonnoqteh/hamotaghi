import { describe, expect, it } from 'vitest';
import {
  calculateCompatibility,
  type LifestyleProfile,
} from '../src/domain/compatibility';

const earlyQuietNeat: LifestyleProfile = {
  sleepSchedule: 'early',
  studyNoiseTolerance: 'quiet',
  cleanliness: 'strict',
  smoking: 'no',
  guests: 'rare',
};

const lateFlexibleRelaxed: LifestyleProfile = {
  sleepSchedule: 'late',
  studyNoiseTolerance: 'flexible',
  cleanliness: 'relaxed',
  smoking: 'yes',
  guests: 'often',
};

describe('calculateCompatibility', () => {
  it('returns 100 with all dimensions in matches when profiles are identical', () => {
    const result = calculateCompatibility(earlyQuietNeat, {
      ...earlyQuietNeat,
      major: 'مهندسی کامپیوتر',
      bio: 'سحرخیز و منظم',
    });

    expect(result.score).toBe(100);
    expect(result.matches).toHaveLength(5);
    expect(result.mismatches).toEqual([]);
  });

  it('returns 0 with all dimensions in mismatches when profiles are completely opposite', () => {
    const result = calculateCompatibility(earlyQuietNeat, lateFlexibleRelaxed);

    expect(result.score).toBe(0);
    expect(result.matches).toEqual([]);
    expect(result.mismatches).toHaveLength(5);
  });

  it('gives half credit for adjacent levels and calculates exact percentage', () => {
    const slightlyDifferent: LifestyleProfile = {
      sleepSchedule: 'normal', // adjacent to early (0.5)
      studyNoiseTolerance: 'quiet', // exact (1)
      cleanliness: 'strict', // exact (1)
      smoking: 'no', // exact (1)
      guests: 'often', // opposite to rare (0)
    };

    // (0.5 + 1 + 1 + 1 + 0) / 5 = 3.5 / 5 = 70%
    const result = calculateCompatibility(earlyQuietNeat, slightlyDifferent);

    expect(result.score).toBe(70);
    expect(result.matches).toHaveLength(3);
    expect(result.mismatches).toHaveLength(2);
  });

  it('is symmetric regardless of argument order', () => {
    const other: LifestyleProfile = {
      sleepSchedule: 'normal',
      studyNoiseTolerance: 'moderate',
      cleanliness: 'average',
      smoking: 'outside',
      guests: 'sometimes',
    };

    const ab = calculateCompatibility(earlyQuietNeat, other);
    const ba = calculateCompatibility(other, earlyQuietNeat);

    expect(ab.score).toBe(ba.score);
    expect(ab.matches).toEqual(ba.matches);
    expect(ab.mismatches).toEqual(ba.mismatches);
  });

  it('scores 100 for identical late/moderate profiles and distinguishes adjacent non-zero indices', () => {
    const lateModerate: LifestyleProfile = {
      sleepSchedule: 'late',
      studyNoiseTolerance: 'moderate',
      cleanliness: 'relaxed',
      smoking: 'yes',
      guests: 'often',
    };

    const identical = calculateCompatibility(lateModerate, lateModerate);
    expect(identical.score).toBe(100);
    expect(identical.matches).toContain('برنامه خواب');

    const oneStepAway: LifestyleProfile = {
      ...lateModerate,
      sleepSchedule: 'normal',
    };
    expect(calculateCompatibility(lateModerate, oneStepAway).score).toBe(90);
  });
});
