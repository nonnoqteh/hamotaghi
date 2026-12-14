import { Check, ChevronLeft, ChevronRight, RotateCcw, Sparkles } from 'lucide-react';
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
      ? 'border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/25 ring-4 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-500 dark:text-[#09090B]'
      : 'border-emerald-500/60 bg-emerald-500/5 text-emerald-700 hover:bg-emerald-500/15 hover:scale-105 dark:border-emerald-500/50 dark:text-emerald-300 dark:hover:bg-emerald-500/20';
  }
  if (polarity === 'disagree') {
    return isSelected
      ? 'border-violet-600 bg-violet-600 text-white shadow-md shadow-violet-600/25 ring-4 ring-violet-500/20 dark:border-violet-400 dark:bg-violet-500 dark:text-[#09090B]'
      : 'border-violet-500/60 bg-violet-500/5 text-violet-700 hover:bg-violet-500/15 hover:scale-105 dark:border-violet-500/50 dark:text-violet-300 dark:hover:bg-violet-500/20';
  }
  return isSelected
    ? 'border-[#111111] bg-[#111111] text-white shadow-md ring-4 ring-black/10 dark:border-white dark:bg-white dark:text-[#09090B] dark:ring-white/20'
    : 'border-[#BDBDBD] bg-black/[0.02] text-[#666666] hover:bg-black/[0.06] hover:scale-105 dark:border-[#3F3F46] dark:bg-white/[0.03] dark:text-[#A1A1AA] dark:hover:bg-white/[0.08]';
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
        className="relative overflow-hidden rounded-3xl border border-black/8 bg-white/95 p-6 shadow-sm dark:border-white/10 dark:bg-[#141417]/95 animate-fade-up"
      >
        <div className="pointer-events-none absolute -top-16 -left-16 h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            تیپ خوابگاهی شما
          </span>
          <span className="rounded-xl border border-black/10 bg-[#FAFAFA] px-3 py-1 font-mono text-xs font-bold tracking-widest text-[#111111] dark:border-white/15 dark:bg-[#1F1F23] dark:text-white">
            {archetype.code}
          </span>
        </div>

        <h2
          id="archetype-result-heading"
          className="mt-4 text-2xl font-bold tracking-tight text-[#111111] dark:text-white"
        >
          {archetype.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#555555] dark:text-[#A1A1AA]">
          {archetype.subtitle}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-4 dark:border-white/10">
          <span className="text-xs text-[#666666] dark:text-[#A1A1AA]">
            هم‌اتاقی‌های سمت چپ بر اساس این تیپ رتبه‌بندی شده‌اند
          </span>
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F0F0F2] dark:border-white/10 dark:bg-[#1F1F23] dark:text-white dark:hover:bg-[#27272A] cursor-pointer"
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
      className="rounded-3xl border border-black/8 bg-white/95 p-5 sm:p-7 shadow-sm dark:border-white/10 dark:bg-[#141417]/95 animate-fade-up"
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#111111] dark:text-white">
            آزمون سبک زندگی هم‌اتاقی
          </span>
          <span className="rounded-full bg-[#F4F4F5] px-2.5 py-0.5 tabular-nums font-medium text-[#555555] dark:bg-[#1F1F23] dark:text-[#A1A1AA]">
            سؤال {currentStep + 1} از {totalSteps} ({progressPercent}٪)
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full overflow-hidden rounded-full bg-[#EFEFEF] dark:bg-[#232329]"
        >
          <div
            className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="mt-7 rounded-2xl bg-[#FAFAFA] px-4 py-6 text-center dark:bg-[#1A1A1F]">
        <span className="inline-block rounded-full border border-black/5 bg-white px-3 py-1 text-[11px] font-semibold text-[#555555] shadow-2xs dark:border-white/10 dark:bg-[#24242B] dark:text-[#D4D4D8]">
          {question.category}
        </span>
        <h2
          id="quiz-question-heading"
          className="mt-4 min-h-[3.5rem] text-base sm:text-lg font-bold leading-relaxed text-[#111111] dark:text-white"
        >
          {question.statement}
        </h2>
      </div>

      <div className="mt-7">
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
                {isSelected && <Check className="h-4 w-4 stroke-[2.5]" />}
                <span className="sr-only">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 flex items-center justify-between px-2 text-xs font-semibold">
          <span className="text-emerald-700 dark:text-emerald-400">
            موافقم ({question.agreeHint})
          </span>
          <span className="text-violet-700 dark:text-violet-400">
            مخالفم ({question.disagreeHint})
          </span>
        </div>
      </div>

      <div className="mt-7 flex items-center justify-between border-t border-black/5 pt-4 dark:border-white/10">
        <button
          type="button"
          disabled={currentStep === 0}
          onClick={() => onStepChange(currentStep - 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-black/10 px-3.5 py-2 text-xs font-semibold text-[#333333] hover:bg-[#FAFAFA] disabled:opacity-40 dark:border-white/10 dark:text-[#D4D4D8] dark:hover:bg-[#1F1F23] cursor-pointer disabled:cursor-not-allowed"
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
                  ? 'w-6 bg-[#111111] dark:bg-white'
                  : 'w-2 bg-[#D4D4D8] dark:bg-[#3F3F46]'
              }`}
            />
          ))}
        </div>

        {isLastStep ? (
          <button
            type="button"
            onClick={onComplete}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] cursor-pointer"
          >
            مشاهده تیپ من
            <Sparkles className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStepChange(currentStep + 1)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] cursor-pointer"
          >
            بعدی
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>
    </section>
  );
}
