export type SleepSchedule = 'early' | 'normal' | 'late';
export type StudyNoiseTolerance = 'quiet' | 'moderate' | 'flexible';
export type CleanlinessLevel = 'strict' | 'average' | 'relaxed';
export type SmokingHabit = 'no' | 'outside' | 'yes';
export type GuestFrequency = 'rare' | 'sometimes' | 'often';

export interface LifestyleProfile {
  sleepSchedule: SleepSchedule;
  studyNoiseTolerance: StudyNoiseTolerance;
  cleanliness: CleanlinessLevel;
  smoking: SmokingHabit;
  guests: GuestFrequency;
  major?: string;
  bio?: string;
}

export interface CompatibilityResult {
  score: number;
  matches: string[];
  mismatches: string[];
}

/**
 * Placeholder stub for the first slice (replaced in the build stage).
 */
export function calculateCompatibility(
  _a: LifestyleProfile,
  _b: LifestyleProfile,
): CompatibilityResult {
  return {
    score: 0,
    matches: [],
    mismatches: [],
  };
}
