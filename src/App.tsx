import { useEffect, useMemo, useState } from 'react';
import { Moon, Sun, Users } from 'lucide-react';
import {
  QUIZ_QUESTIONS,
  getDormArchetype,
  quizAnswersToProfile,
  type LikertValue,
  type QuizAnswers,
  type QuizQuestionId,
} from './domain/quiz';
import {
  SAMPLE_ROOMMATES,
  rankRoommatesByCompatibility,
} from './domain/roommates';
import { LifestyleQuiz } from './features/profile/LifestyleQuiz';
import { RoommateCard } from './features/roommates/RoommateCard';

const INITIAL_ANSWERS: QuizAnswers = {
  sleep: 0,
  study: 1,
  clean: 0,
  smoke: 2,
  guests: 0,
};

export function App() {
  const [answers, setAnswers] = useState<QuizAnswers>(INITIAL_ANSWERS);
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const profile = useMemo(() => quizAnswersToProfile(answers), [answers]);
  const archetype = useMemo(() => getDormArchetype(profile), [profile]);
  const rankedRoommates = useMemo(
    () => rankRoommatesByCompatibility(profile, SAMPLE_ROOMMATES),
    [profile],
  );

  function handleSelectAnswer(questionId: QuizQuestionId, value: LikertValue) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    if (currentStep < QUIZ_QUESTIONS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      setCompleted(true);
    }
  }

  return (
    <div className="min-h-dvh pb-12">
      <header className="sticky top-0 z-10 border-b border-[#E5E5E5] bg-[#f4f4f4]/90 backdrop-blur-md dark:border-[#222222] dark:bg-[#0B0B0B]/90">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B0B0B] text-white dark:bg-white dark:text-[#0B0B0B]">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">هم‌اتاقی</h1>
              <p className="text-[11px] text-[#666666] dark:text-[#9CA3AF]">
                آزمون سبک زندگی و انتخاب هم‌اتاقی خوابگاه
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E5E5] bg-white text-[#1A1A1A] hover:bg-[#FAFAFA] dark:border-[#262626] dark:bg-[#161616] dark:text-white dark:hover:bg-[#202020] cursor-pointer"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="mx-auto mt-6 grid max-w-4xl grid-cols-1 gap-6 px-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LifestyleQuiz
            answers={answers}
            currentStep={currentStep}
            completed={completed}
            archetype={archetype}
            onSelectAnswer={handleSelectAnswer}
            onStepChange={setCurrentStep}
            onComplete={() => setCompleted(true)}
            onRetake={() => {
              setCompleted(false);
              setCurrentStep(0);
            }}
          />
        </div>

        <section
          aria-labelledby="roommate-preview-heading"
          className="space-y-3 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2
              id="roommate-preview-heading"
              className="text-sm font-bold text-[#1A1A1A] dark:text-white"
            >
              هم‌اتاقی‌های پیشنهادی
            </h2>
            <span className="text-[11px] text-[#666666] dark:text-[#9CA3AF]">
              مرتب‌شده بر اساس هم‌خوانی
            </span>
          </div>

          <div className="space-y-3">
            {rankedRoommates.map((item) => (
              <RoommateCard key={item.candidate.id} item={item} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
