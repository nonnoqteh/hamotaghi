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

interface DimensionSpec<K extends keyof LifestyleProfile> {
  key: K;
  label: string;
  order: readonly NonNullable<LifestyleProfile[K]>[];
}

const DIMENSIONS: readonly [
  DimensionSpec<'sleepSchedule'>,
  DimensionSpec<'studyNoiseTolerance'>,
  DimensionSpec<'cleanliness'>,
  DimensionSpec<'smoking'>,
  DimensionSpec<'guests'>,
] = [
  {
    key: 'sleepSchedule',
    label: 'برنامه خواب',
    order: ['early', 'normal', 'late'],
  },
  {
    key: 'studyNoiseTolerance',
    label: 'حساسیت به صدا در مطالعه',
    order: ['quiet', 'moderate', 'flexible'],
  },
  {
    key: 'cleanliness',
    label: 'نظم و نظافت',
    order: ['strict', 'average', 'relaxed'],
  },
  {
    key: 'smoking',
    label: 'وضعیت سیگار',
    order: ['no', 'outside', 'yes'],
  },
  {
    key: 'guests',
    label: 'رفت‌وآمد مهمان',
    order: ['rare', 'sometimes', 'often'],
  },
];

/**
 * Calculates lifestyle compatibility (0..100) between two dormitory profiles.
 * Exact matches earn full credit (1), adjacent ordered levels earn half credit (0.5),
 * and opposite levels earn 0.
 */
export function calculateCompatibility(
  a: LifestyleProfile,
  b: LifestyleProfile,
): CompatibilityResult {
  let totalPoints = 0;
  const matches: string[] = [];
  const mismatches: string[] = [];

  for (const dim of DIMENSIONS) {
    const indexA = dim.order.indexOf(a[dim.key] as never);
    const indexB = dim.order.indexOf(b[dim.key] as never);
    const distance = Math.abs(indexA - indexB);

    if (distance === 0) {
      totalPoints += 1;
      matches.push(dim.label);
    } else if (distance === 1) {
      totalPoints += 0.5;
      mismatches.push(dim.label);
    } else {
      mismatches.push(dim.label);
    }
  }

  const score = Math.round((totalPoints / DIMENSIONS.length) * 100);
  return { score, matches, mismatches };
}
