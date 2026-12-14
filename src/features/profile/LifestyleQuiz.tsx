import { ChevronLeft, ChevronRight, RotateCcw, Sparkles } from 'lucide-react';
import {
  LIKERT_OPTIONS,
  QUIZ_QUESTIONS,
  type DormArchetype,
  type LikertValue,
  type QuizAnswers,
  type QuizQuestionId,
} from '../../domain/quiz';

interface LifestyleQuizProps {
  answers: QuizAnswers;
  currentStep: number;
  completed: boolean;
  archetype: DormArchetype;
  onSelectAnswer: (questionId: QuizQuestionId, value: LikertValue) => void;
  onStepChange: (step: number) => void;
  onComplete: () => void;
  onRetake: () => void;
}

function getCircleSizeClass(value: LikertValue): string {
  const abs = Math.abs(value);
  if (abs === 2) return 'h-12 w-12 sm:h-14 sm:w-14';
  if (abs === 1) return 'h-10 w-10 sm:h-11 sm:w-11';
  return 'h-8 w-8 sm:h-9 sm:w-9';
}

function getCircleColorClass(
  polarity: 'agree' | 'neutral' | 'disagree',
  isSelected: boolean,
): string {
  if (polarity === 'agree') {
    return isSelected
      ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-500 dark:text-[#0B0B0B]'
      : 'border-emerald-500/70 bg-transparent text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/60 dark:text-emerald-300 dark:hover:bg-emerald-950/50';
  }
  if (polarity === 'disagree') {
    return isSelected
      ? 'border-violet-600 bg-violet-600 text-white shadow-sm ring-4 ring-violet-500/20 dark:border-violet-400 dark:bg-violet-500 dark:text-[#0B0B0B]'
      : 'border-violet-500/70 bg-transparent text-violet-700 hover:bg-violet-50 dark:border-violet-500/60 dark:text-violet-300 dark:hover:bg-violet-950/50';
  }
  return isSelected
    ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white ring-4 ring-[#0B0B0B]/15 dark:border-white dark:bg-white dark:text-[#0B0B0B] dark:ring-white/20'
    : 'border-[#BDBDBD] bg-transparent text-[#666666] hover:bg-[#F0F0F0] dark:border-[#444444] dark:text-[#A3A3A3] dark:hover:bg-[#222222]';
}

export function LifestyleQuiz({
  answers,
  currentStep,
  completed,
  archetype,
  onSelectAnswer,
  onStepChange,
  onComplete,
  onRetake,
}: LifestyleQuizProps) {
  const totalSteps = QUIZ_QUESTIONS.length;
  const question = QUIZ_QUESTIONS[currentStep];
  const progressPercent = completed
    ? 100
    : Math.round(((currentStep + 1) / totalSteps) * 100);

  if (completed) {
    return (
      <section
        aria-labelledby="archetype-result-heading"
        className="rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-xs dark:border-[#242424] dark:bg-[#141414]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F4] px-3 py-1 text-xs font-semibold text-[#1A1A1A] dark:bg-[#1F1F1F] dark:text-[#E5E5E5]">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            تیپ خوابگاهی شما
          </span>
          <span className="rounded-lg border border-[#E5E5E5] px-2.5 py-1 font-mono text-xs font-bold tracking-widest text-[#1A1A1A] dark:border-[#2E2E2E] dark:text-white">
            {archetype.code}
          </span>
        </div>

        <h2
          id="archetype-result-heading"
          className="mt-4 text-xl font-bold text-[#1A1A1A] dark:text-white"
        >
          {archetype.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#555555] dark:text-[#A3A3A3]">
          {archetype.subtitle}
        </p>

        <div className="mt-6 flex items-center justify-between border-t border-[#EFEFEF] pt-4 dark:border-[#242424]">
          <span className="text-xs text-[#666666] dark:text-[#9CA3AF]">
            هم‌اتاقی‌های سمت چپ بر اساس این تیپ مرتب شدند
          </span>
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#1A1A1A] hover:bg-[#F0F0F0] dark:border-[#2A2A2A] dark:bg-[#1C1C1C] dark:text-white dark:hover:bg-[#262626] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            ویرایش پاسخ‌ها
          </button>
        </div>
      </section>
    );
  }

  const selectedValue = answers[question.id];
  const isLastStep = currentStep === totalSteps - 1;

  return (
    <section
      aria-labelledby="quiz-question-heading"
      className="rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-6 shadow-xs dark:border-[#242424] dark:bg-[#141414]"
    >
      {/* 16Personalities-style progress header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#1A1A1A] dark:text-white">
            آزمون سبک زندگی هم‌اتاقی
          </span>
          <span className="tabular-nums text-[#666666] dark:text-[#9CA3AF]">
            سؤال {currentStep + 1} از {totalSteps} ({progressPercent}٪)
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full overflow-hidden rounded-full bg-[#EFEFEF] dark:bg-[#242424]"
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Focused statement card */}
      <div className="mt-6 text-center">
        <span className="inline-block rounded-full bg-[#F4F4F4] px-3 py-1 text-[11px] font-semibold text-[#555555] dark:bg-[#1F1F1F] dark:text-[#D4D4D8]">
          {question.category}
        </span>
        <h2
          id="quiz-question-heading"
          className="mt-4 min-h-[3.5rem] text-base sm:text-lg font-bold leading-relaxed text-[#1A1A1A] dark:text-white"
        >
          {question.statement}
        </h2>
      </div>

      {/* 16Personalities-style 5-circle Likert scale */}
      <div className="mt-6">
        <div
          role="group"
          aria-label={question.statement}
          className="flex items-center justify-center gap-3 sm:gap-5"
        >
          {LIKERT_OPTIONS.map((opt) => {
            const isSelected = selectedValue === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-label={opt.label}
                aria-pressed={isSelected}
                onClick={() => onSelectAnswer(question.id, opt.value)}
                className={`flex items-center justify-center rounded-full border-2 cursor-pointer ${getCircleSizeClass(
                  opt.value,
                )} ${getCircleColorClass(opt.polarity, isSelected)}`}
              >
                <span className="sr-only">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between px-2 text-xs font-semibold">
          <span className="text-emerald-700 dark:text-emerald-400">
            موافقم ({question.agreeHint})
          </span>
          <span className="text-violet-700 dark:text-violet-400">
            مخالفم ({question.disagreeHint})
          </span>
        </div>
      </div>

      {/* Navigation */}
      <div className="mt-7 flex items-center justify-between border-t border-[#EFEFEF] pt-4 dark:border-[#242424]">
        <button
          type="button"
          disabled={currentStep === 0}
          onClick={() => onStepChange(currentStep - 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-[#E5E5E5] px-3 py-2 text-xs font-semibold text-[#333333] disabled:opacity-40 dark:border-[#2A2A2A] dark:text-[#D4D4D8] cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronRight className="h-4 w-4" />
          قبلی
        </button>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {QUIZ_QUESTIONS.map((q, idx) => (
            <button
              key={q.id}
              type="button"
              onClick={() => onStepChange(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === currentStep
                  ? 'w-5 bg-[#0B0B0B] dark:bg-white'
                  : 'w-2 bg-[#D4D4D4] dark:bg-[#3A3A3A]'
              }`}
            />
          ))}
        </div>

        {isLastStep ? (
          <button
            type="button"
            onClick={onComplete}
            className="inline-flex items-center gap-1 rounded-xl bg-[#0B0B0B] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 dark:bg-white dark:text-[#0B0B0B] cursor-pointer"
          >
            مشاهده تیپ من
            <Sparkles className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStepChange(currentStep + 1)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#0B0B0B] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 dark:bg-white dark:text-[#0B0B0B] cursor-pointer"
          >
            بعدی
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>
    </section>
  );
}
