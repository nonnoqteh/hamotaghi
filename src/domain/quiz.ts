import type { LifestyleProfile } from './compatibility';

export type LikertValue = 2 | 1 | 0 | -1 | -2;

export type QuizQuestionId = 'sleep' | 'study' | 'clean' | 'smoke' | 'guests';

export type QuizAnswers = Record<QuizQuestionId, LikertValue>;

export interface LikertOption {
  value: LikertValue;
  label: string;
  polarity: 'agree' | 'neutral' | 'disagree';
}

export interface QuizQuestion {
  id: QuizQuestionId;
  category: string;
  statement: string;
  agreeHint: string;
  disagreeHint: string;
}

export interface DormArchetype {
  code: string;
  title: string;
  subtitle: string;
  accent: 'emerald' | 'indigo' | 'amber' | 'neutral';
}

export const LIKERT_OPTIONS: readonly LikertOption[] = [
  { value: 2, label: 'کاملاً موافقم', polarity: 'agree' },
  { value: 1, label: 'موافقم', polarity: 'agree' },
  { value: 0, label: 'خنثی', polarity: 'neutral' },
  { value: -1, label: 'مخالفم', polarity: 'disagree' },
  { value: -2, label: 'کاملاً مخالفم', polarity: 'disagree' },
];

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 'sleep',
    category: 'ریتم خواب',
    statement: 'معمولاً قبل از ساعت ۱۲ شب می‌خوابم و ترجیح می‌دهم اتاق شب‌ها زود ساکت شود.',
    agreeHint: 'سحرخیز',
    disagreeHint: 'شب‌زنده‌دار',
  },
  {
    id: 'study',
    category: 'تمرکز و مطالعه',
    statement: 'برای درس خواندن در اتاق به سکوت کامل نیاز دارم و صدا تمرکزم را به هم می‌زند.',
    agreeHint: 'سکوت کامل',
    disagreeHint: 'انعطاف‌پذیر',
  },
  {
    id: 'clean',
    category: 'نظم و نظافت',
    statement: 'مرتب بودن همیشگی میز، کف اتاق و تقسیم دقیق کارهای نظافت برایم خیلی مهم است.',
    agreeHint: 'منظم و دقیق',
    disagreeHint: 'راحت‌گیر',
  },
  {
    id: 'smoke',
    category: 'محیط بدون دود',
    statement: 'بوی سیگار یا قلیان در اتاق برایم آزاردهنده است و محیط کاملاً بدون دود می‌خواهم.',
    agreeHint: 'بدون دخانیات',
    disagreeHint: 'آزاد',
  },
  {
    id: 'guests',
    category: 'حریم و مهمان',
    statement: 'ترجیح می‌دهم رفت‌وآمد مهمان به اتاق خیلی کم باشد و اتاق جای آرامش شخصی بماند.',
    agreeHint: 'خلوت و آرام',
    disagreeHint: 'اجتماعی',
  },
];

function mapLikertTier<T>(
  value: LikertValue,
  high: T,
  mid: T,
  low: T,
): T {
  if (value >= 1) return high;
  if (value === 0) return mid;
  return low;
}

/**
 * Converts 5-point Likert quiz answers into a structured LifestyleProfile.
 */
export function quizAnswersToProfile(answers: QuizAnswers): LifestyleProfile {
  return {
    sleepSchedule: mapLikertTier(answers.sleep, 'early', 'normal', 'late'),
    studyNoiseTolerance: mapLikertTier(
      answers.study,
      'quiet',
      'moderate',
      'flexible',
    ),
    cleanliness: mapLikertTier(answers.clean, 'strict', 'average', 'relaxed'),
    smoking: mapLikertTier(answers.smoke, 'no', 'outside', 'yes'),
    guests: mapLikertTier(answers.guests, 'rare', 'sometimes', 'often'),
  };
}

/**
 * Derives a 16Personalities-style 4-letter dormitory archetype from a LifestyleProfile.
 */
export function getDormArchetype(profile: LifestyleProfile): DormArchetype {
  const eOrL = profile.sleepSchedule === 'early' ? 'E' : profile.sleepSchedule === 'late' ? 'N' : 'B';
  const qOrF = profile.studyNoiseTolerance === 'quiet' ? 'Q' : 'F';
  const sOrR = profile.cleanliness === 'strict' ? 'O' : 'R';
  const gOrP = profile.guests === 'rare' ? 'P' : 'S';
  const code = `${eOrL}${qOrF}${sOrR}${gOrP}`;

  if (profile.sleepSchedule === 'early' && profile.cleanliness === 'strict') {
    return {
      code,
      title: 'سحرخیزِ منظم',
      subtitle: 'خواب به‌موقع، نظم دقیق و فضای آرام برای تمرکز و درس.',
      accent: 'emerald',
    };
  }

  if (profile.sleepSchedule === 'late' && profile.studyNoiseTolerance === 'flexible') {
    return {
      code,
      title: 'شب‌زنده‌دارِ خلاق',
      subtitle: 'بیدار تا دیر وقت، انعطاف‌پذیر با صدا و راحت در فضای مشترک.',
      accent: 'indigo',
    };
  }

  if (profile.guests === 'often') {
    return {
      code,
      title: 'میزبانِ اجتماعی',
      subtitle: 'اتاق پرانرژی، رفت‌وآمد دوستانه و سازگاری بالا با جمع.',
      accent: 'amber',
    };
  }

  return {
    code,
    title: 'هم‌اتاقیِ متعادل',
    subtitle: 'تعادل بین درس، استراحت و معاشرت با انعطاف‌پذیری منطقی.',
    accent: 'neutral',
  };
}
