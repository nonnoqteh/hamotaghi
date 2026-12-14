import { describe, expect, it } from 'vitest';
import {
  QUIZ_QUESTIONS,
  LIKERT_OPTIONS,
  quizAnswersToProfile,
  getDormArchetype,
  type QuizAnswers,
} from '../src/domain/quiz';

describe('16Personalities-style dormitory quiz', () => {
  it('defines 5 Likert options and 5 focused dormitory statements', () => {
    expect(LIKERT_OPTIONS).toHaveLength(5);
    expect(QUIZ_QUESTIONS).toHaveLength(5);
  });

  it('maps strongly agree answers to early/quiet/strict/no-smoke/rare-guests profile', () => {
    const answers: QuizAnswers = {
      sleep: 2,
      study: 2,
      clean: 2,
      smoke: 2,
      guests: 2,
    };

    const profile = quizAnswersToProfile(answers);

    expect(profile).toEqual({
      sleepSchedule: 'early',
      studyNoiseTolerance: 'quiet',
      cleanliness: 'strict',
      smoking: 'no',
      guests: 'rare',
    });
  });

  it('maps neutral (0) answers to middle-ground profile values', () => {
    const answers: QuizAnswers = {
      sleep: 0,
      study: 0,
      clean: 0,
      smoke: 0,
      guests: 0,
    };

    const profile = quizAnswersToProfile(answers);

    expect(profile).toEqual({
      sleepSchedule: 'normal',
      studyNoiseTolerance: 'moderate',
      cleanliness: 'average',
      smoking: 'outside',
      guests: 'sometimes',
    });
  });

  it('maps strongly disagree (-2) answers to late/flexible/relaxed/smoking/often-guests profile', () => {
    const answers: QuizAnswers = {
      sleep: -2,
      study: -2,
      clean: -2,
      smoke: -2,
      guests: -2,
    };

    const profile = quizAnswersToProfile(answers);

    expect(profile).toEqual({
      sleepSchedule: 'late',
      studyNoiseTolerance: 'flexible',
      cleanliness: 'relaxed',
      smoking: 'yes',
      guests: 'often',
    });
  });

  it('returns a meaningful dormitory archetype for a profile', () => {
    const archetype = getDormArchetype({
      sleepSchedule: 'early',
      studyNoiseTolerance: 'quiet',
      cleanliness: 'strict',
      smoking: 'no',
      guests: 'rare',
    });

    expect(archetype.title.length).toBeGreaterThan(0);
    expect(archetype.code).toMatch(/^[A-Z]{4}$/);
  });
});
