import { describe, expect, it } from 'vitest';
import {
  calculateCompatibility,
  type LifestyleProfile,
} from '../src/domain/compatibility';

const baseProfile: LifestyleProfile = {
  sleepSchedule: 'normal',
  studyNoiseTolerance: 'quiet',
  cleanliness: 'average',
  smoking: 'no',
  guests: 'rare',
};

describe('calculateCompatibility (scaffold smoke)', () => {
  it('returns a valid CompatibilityResult shape', () => {
    const result = calculateCompatibility(baseProfile, baseProfile);
    expect(result.score).toBeTypeOf('number');
    expect(Array.isArray(result.matches)).toBe(true);
    expect(Array.isArray(result.mismatches)).toBe(true);
  });
});
