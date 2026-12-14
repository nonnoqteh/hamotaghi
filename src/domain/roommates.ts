import {
  calculateCompatibility,
  type CompatibilityResult,
  type LifestyleProfile,
} from './compatibility';

export type DormGender = 'male' | 'female';

export interface RoommateCandidate {
  id: string;
  displayName: string;
  isVerified?: boolean;
  dormitory: string;
  gender?: DormGender;
  major: string;
  bio?: string;
  profile: LifestyleProfile;
}

export interface RoommateFilters {
  gender: 'all' | DormGender;
  dormitory: string;
  nonSmokingOnly: boolean;
  minScore: number;
}

export interface RankedRoommate {
  candidate: RoommateCandidate;
  compatibility: CompatibilityResult;
}

export type LifestyleFieldKey =
  | 'sleepSchedule'
  | 'studyNoiseTolerance'
  | 'cleanliness'
  | 'smoking'
  | 'guests';

export interface LifestyleFieldOption<K extends LifestyleFieldKey = LifestyleFieldKey> {
  value: LifestyleProfile[K];
  label: string;
}

export interface LifestyleFieldDefinition<K extends LifestyleFieldKey = LifestyleFieldKey> {
  key: K;
  title: string;
  options: readonly LifestyleFieldOption<K>[];
}

export const LIFESTYLE_FIELDS: readonly LifestyleFieldDefinition[] = [
  {
    key: 'sleepSchedule',
    title: 'ساعت خواب معمول',
    options: [
      { value: 'early', label: 'قبل از ۱۲ شب' },
      { value: 'normal', label: '۱۲ تا ۲ بامداد' },
      { value: 'late', label: 'بعد از ۲ بامداد' },
    ],
  },
  {
    key: 'studyNoiseTolerance',
    title: 'فضای مطالعه و صدا',
    options: [
      { value: 'quiet', label: 'سکوت کامل' },
      { value: 'moderate', label: 'صدای ملایم/هدفون' },
      { value: 'flexible', label: 'بی‌تفاوت به صدا' },
    ],
  },
  {
    key: 'cleanliness',
    title: 'نظم و نظافت اتاق',
    options: [
      { value: 'strict', label: 'همیشه مرتب' },
      { value: 'average', label: 'معمولی و متعادل' },
      { value: 'relaxed', label: 'راحت و بی‌سخت‌گیری' },
    ],
  },
  {
    key: 'smoking',
    title: 'وضعیت سیگار',
    options: [
      { value: 'no', label: 'اصلاً نمی‌کشم' },
      { value: 'outside', label: 'فقط بیرون اتاق' },
      { value: 'yes', label: 'در اتاق هم مشکلی نیست' },
    ],
  },
  {
    key: 'guests',
    title: 'رفت‌وآمد مهمان',
    options: [
      { value: 'rare', label: 'به‌ندرت' },
      { value: 'sometimes', label: 'گاهی با هماهنگی' },
      { value: 'often', label: 'زیاد و دوستانه' },
    ],
  },
];

export const DEFAULT_LIFESTYLE_PROFILE: LifestyleProfile = {
  sleepSchedule: 'normal',
  studyNoiseTolerance: 'quiet',
  cleanliness: 'average',
  smoking: 'no',
  guests: 'sometimes',
  major: '',
  bio: '',
};

export const SAMPLE_ROOMMATES: readonly RoommateCandidate[] = [
  {
    id: 'sample-1',
    displayName: 'مهدی کریمی',
    dormitory: 'خوابگاه شهید چمران · بلوک ۲',
    major: 'مهندسی کامپیوتر · کارشناسی',
    bio: 'بیشتر شب‌ها کتابخانه می‌مونم، نظافت هفتگی برام مهمه.',
    profile: {
      sleepSchedule: 'normal',
      studyNoiseTolerance: 'quiet',
      cleanliness: 'strict',
      smoking: 'no',
      guests: 'rare',
    },
  },
  {
    id: 'sample-2',
    displayName: 'امیرحسین مرادی',
    dormitory: 'خوابگاه شهید چمران · بلوک ۱',
    major: 'مهندسی مکانیک · کارشناسی',
    bio: 'اهل ورزش و برنامه‌ریزی، مهمان فقط با هماهنگی قبلی.',
    profile: {
      sleepSchedule: 'early',
      studyNoiseTolerance: 'moderate',
      cleanliness: 'average',
      smoking: 'no',
      guests: 'sometimes',
    },
  },
  {
    id: 'sample-3',
    displayName: 'پارسا نوری',
    dormitory: 'خوابگاه شهید چمران · بلوک ۳',
    major: 'معماری · ارشد',
    bio: 'پروژه‌محورم و بعضی شب‌ها دیر می‌خوابم، با هدفون کار می‌کنم.',
    profile: {
      sleepSchedule: 'late',
      studyNoiseTolerance: 'flexible',
      cleanliness: 'relaxed',
      smoking: 'outside',
      guests: 'often',
    },
  },
];

/**
 * Ranks roommate candidates in descending order of lifestyle compatibility.
 */
export function rankRoommatesByCompatibility(
  myProfile: LifestyleProfile,
  candidates: readonly RoommateCandidate[],
): RankedRoommate[] {
  return candidates
    .map((candidate) => ({
      candidate,
      compatibility: calculateCompatibility(myProfile, candidate.profile),
    }))
    .sort((a, b) => b.compatibility.score - a.compatibility.score);
}

/**
 * Applies dealbreaker filters (gender, dormitory, non-smoking, minimum score)
 * and returns matching candidates ranked by descending compatibility score.
 */
export function filterAndRankRoommates(
  myProfile: LifestyleProfile,
  candidates: readonly RoommateCandidate[],
  filters: RoommateFilters,
): RankedRoommate[] {
  const dormQuery = filters.dormitory.trim().toLowerCase();

  return rankRoommatesByCompatibility(myProfile, candidates).filter(
    ({ candidate, compatibility }) => {
      if (filters.gender !== 'all' && candidate.gender !== filters.gender) {
        return false;
      }
      if (
        dormQuery &&
        dormQuery !== 'all' &&
        !candidate.dormitory.toLowerCase().includes(dormQuery)
      ) {
        return false;
      }
      if (filters.nonSmokingOnly && candidate.profile.smoking !== 'no') {
        return false;
      }
      if (compatibility.score < filters.minScore) {
        return false;
      }
      return true;
    },
  );
}
