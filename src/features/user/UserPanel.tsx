import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  Filter,
  Inbox,
  Save,
  Sparkles,
  User as UserIcon,
  Users,
  XCircle,
} from 'lucide-react';
import {
  ApiError,
  apiClient,
  type AuthUser,
  type RoommateAgreement,
  type RoommateRequestItem,
  type UserProfile,
} from '../../api/client';
import {
  QUIZ_QUESTIONS,
  getDormArchetype,
  quizAnswersToProfile,
  type LikertValue,
  type QuizAnswers,
  type QuizQuestionId,
} from '../../domain/quiz';
import {
  filterAndRankRoommates,
  type DormGender,
  type RoommateCandidate,
  type RoommateFilters,
} from '../../domain/roommates';
import {
  ROOM_SIZES,
  suggestRoomGroup,
  type RoomSize,
} from '../../domain/groupMatching';
import { LifestyleQuiz } from '../profile/LifestyleQuiz';
import { RoommateCard } from '../roommates/RoommateCard';

interface UserPanelProps {
  token: string;
  user: AuthUser;
  initialProfile: UserProfile | null;
  onUserUpdated: (user: AuthUser) => void;
}

const DEFAULT_ANSWERS: QuizAnswers = {
  sleep: 0,
  study: 1,
  clean: 0,
  smoke: 2,
  guests: 0,
};

function profileToAnswers(p: UserProfile | null): QuizAnswers {
  if (!p) return DEFAULT_ANSWERS;
  return {
    sleep: p.sleepSchedule === 'early' ? 2 : p.sleepSchedule === 'late' ? -2 : 0,
    study:
      p.studyNoiseTolerance === 'quiet'
        ? 2
        : p.studyNoiseTolerance === 'flexible'
          ? -2
          : 0,
    clean: p.cleanliness === 'strict' ? 2 : p.cleanliness === 'relaxed' ? -2 : 0,
    smoke: p.smoking === 'no' ? 2 : p.smoking === 'yes' ? -2 : 0,
    guests: p.guests === 'rare' ? 2 : p.guests === 'often' ? -2 : 0,
  };
}

export function UserPanel({
  token,
  user,
  initialProfile,
  onUserUpdated,
}: UserPanelProps) {
  const [tab, setTab] = useState<'quiz' | 'profile' | 'requests'>('quiz');
  const [answers, setAnswers] = useState<QuizAnswers>(() =>
    profileToAnswers(initialProfile),
  );
  const [currentStep, setCurrentStep] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(Boolean(initialProfile));

  const [displayName, setDisplayName] = useState(user.displayName);
  const [dormitory, setDormitory] = useState(
    initialProfile?.dormitory || 'خوابگاه شهید چمران',
  );
  const [gender, setGender] = useState<DormGender>(
    initialProfile?.gender || 'male',
  );
  const [major, setMajor] = useState(initialProfile?.major || '');
  const [telegramId, setTelegramId] = useState(initialProfile?.telegramId || '');
  const [bio, setBio] = useState(initialProfile?.bio || '');

  const [filters, setFilters] = useState<RoommateFilters>({
    gender: 'all',
    dormitory: '',
    nonSmokingOnly: false,
    minScore: 0,
  });

  const [candidates, setCandidates] = useState<RoommateCandidate[]>([]);
  const [totalCandidates, setTotalCandidates] = useState(0);
  const [pageOffset, setPageOffset] = useState(0);
  const pageLimit = 6;
  const [roomSize, setRoomSize] = useState<RoomSize>(4);
  const [requests, setRequests] = useState<RoommateRequestItem[]>([]);
  const [openAgreementId, setOpenAgreementId] = useState<number | null>(null);
  const [agreementDraft, setAgreementDraft] = useState<RoommateAgreement | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const lifestyleProfile = useMemo(
    () => quizAnswersToProfile(answers),
    [answers],
  );
  const archetype = useMemo(
    () => getDormArchetype(lifestyleProfile),
    [lifestyleProfile],
  );

  const rankedRoommates = useMemo(
    () => filterAndRankRoommates(lifestyleProfile, candidates, filters),
    [lifestyleProfile, candidates, filters],
  );

  const roomGroup = useMemo(
    () =>
      suggestRoomGroup(
        lifestyleProfile,
        rankedRoommates.map((r) => r.candidate),
        roomSize,
      ),
    [lifestyleProfile, rankedRoommates, roomSize],
  );

  const sentToIds = useMemo(
    () =>
      new Set(
        requests
          .filter((r) => r.direction === 'outgoing')
          .map((r) => String(r.toUserId)),
      ),
    [requests],
  );

  const loadData = useCallback(async () => {
    try {
      const [roommatesRes, requestsRes] = await Promise.all([
        apiClient.getRoommates(token, {
          gender: filters.gender,
          dormitory: filters.dormitory,
          nonSmokingOnly: filters.nonSmokingOnly,
          limit: pageLimit,
          offset: pageOffset,
        }),
        apiClient.getRequests(token),
      ]);
      setCandidates(roommatesRes.candidates);
      setTotalCandidates(roommatesRes.total);
      setRequests(requestsRes.requests);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در دریافت اطلاعات.');
    }
  }, [token, filters.gender, filters.dormitory, filters.nonSmokingOnly, pageOffset]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function saveProfile(e?: FormEvent) {
    e?.preventDefault();
    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await apiClient.updateMe(token, {
        ...lifestyleProfile,
        displayName,
        dormitory,
        gender,
        major,
        telegramId,
        bio,
      });
      onUserUpdated(res.user);
      setFeedback('پروفایل و پاسخ‌های سبک زندگی ذخیره شد.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در ذخیره پروفایل.');
    } finally {
      setSaving(false);
    }
  }

  function handleSelectAnswer(questionId: QuizQuestionId, value: LikertValue) {
    const next = { ...answers, [questionId]: value };
    setAnswers(next);
    if (currentStep < QUIZ_QUESTIONS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      setQuizCompleted(true);
      void apiClient
        .updateMe(token, {
          ...quizAnswersToProfile(next),
          displayName,
          dormitory,
          gender,
          major,
          telegramId,
          bio,
        })
        .catch(() => {});
    }
  }

  async function handleSendRequest(candidateId: string, introMessage = '') {
    setError(null);
    try {
      await apiClient.sendRequest(token, Number(candidateId), introMessage);
      setFeedback('درخواست هم‌اتاقی ارسال شد.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در ارسال درخواست.');
    }
  }

  async function handleReportCandidate(candidateId: string, reason: string) {
    setError(null);
    setFeedback(null);
    try {
      await apiClient.submitReport(token, Number(candidateId), reason);
      setFeedback('گزارش شما ثبت شد و توسط مدیر سامانه بررسی می‌شود.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در ثبت گزارش.');
    }
  }

  async function handleBlockCandidate(candidateId: string) {
    setError(null);
    setFeedback(null);
    try {
      await apiClient.blockUser(token, Number(candidateId));
      setFeedback('کاربر بلاک شد و دیگر در لیست شما نمایش داده نمی‌شود.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در بلاک کردن کاربر.');
    }
  }

  async function handleRespondRequest(
    id: number,
    status: 'accepted' | 'rejected',
  ) {
    setError(null);
    try {
      await apiClient.respondRequest(token, id, status);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در ثبت پاسخ.');
    }
  }

  async function handleToggleAgreement(requestId: number) {
    if (openAgreementId === requestId) {
      setOpenAgreementId(null);
      setAgreementDraft(null);
      return;
    }
    setError(null);
    try {
      const res = await apiClient.getAgreement(token, requestId);
      setAgreementDraft(res.agreement);
      setOpenAgreementId(requestId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در دریافت توافق‌نامه.');
    }
  }

  async function handleSaveAgreement(e: FormEvent) {
    e.preventDefault();
    if (!agreementDraft) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiClient.saveAgreement(token, agreementDraft.requestId, {
        quietHours: agreementDraft.quietHours,
        cleaningSchedule: agreementDraft.cleaningSchedule,
        guestPolicy: agreementDraft.guestPolicy,
        sharedExpenses: agreementDraft.sharedExpenses,
      });
      setAgreementDraft(res.agreement);
      setFeedback('توافق‌نامه هم‌اتاقی ذخیره شد.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در ذخیره توافق‌نامه.');
    } finally {
      setSaving(false);
    }
  }

  const incomingCount = requests.filter(
    (r) => r.direction === 'incoming' && r.status === 'pending',
  ).length;

  return (
    <div className="mx-auto mt-6 max-w-5xl px-4 animate-fade-up">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-black/8 bg-white/80 p-1 shadow-2xs backdrop-blur-sm dark:border-white/10 dark:bg-[#141417]">
          <button
            type="button"
            onClick={() => setTab('quiz')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'quiz'
                ? 'bg-[#111111] text-white shadow-xs dark:bg-white dark:text-[#09090B]'
                : 'text-[#666666] hover:text-[#111111] dark:text-[#A1A1AA] dark:hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            آزمون و هم‌اتاقی‌ها
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'profile'
                ? 'bg-[#111111] text-white shadow-xs dark:bg-white dark:text-[#09090B]'
                : 'text-[#666666] hover:text-[#111111] dark:text-[#A1A1AA] dark:hover:text-white'
            }`}
          >
            <UserIcon className="h-3.5 w-3.5" />
            پروفایل من
          </button>
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'requests'
                ? 'bg-[#111111] text-white shadow-xs dark:bg-white dark:text-[#09090B]'
                : 'text-[#666666] hover:text-[#111111] dark:text-[#A1A1AA] dark:hover:text-white'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            درخواست‌ها
            {incomingCount > 0 && (
              <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {incomingCount}
              </span>
            )}
          </button>
        </div>

        <span className="rounded-full border border-black/8 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-[#333333] shadow-2xs dark:border-white/10 dark:bg-[#141417] dark:text-[#D4D4D8]">
          تیپ فعلی: <strong className="font-mono">{archetype.code}</strong> ({archetype.title})
        </span>
      </div>

      {feedback && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}

      {tab === 'quiz' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <LifestyleQuiz
              answers={answers}
              currentStep={currentStep}
              completed={quizCompleted}
              archetype={archetype}
              onSelectAnswer={handleSelectAnswer}
              onStepChange={setCurrentStep}
              onComplete={() => {
                setQuizCompleted(true);
                void saveProfile();
              }}
              onRetake={() => {
                setQuizCompleted(false);
                setCurrentStep(0);
              }}
            />

            {/* Room Group Matchmaking (2 / 4 / 6 / 8 person rooms) */}
            <section className="rounded-3xl border border-black/8 bg-white/95 p-5 shadow-2xs dark:border-white/10 dark:bg-[#141417]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                    پیشنهاد ترکیب گروه اتاق
                  </h3>
                </div>
                <div className="inline-flex rounded-xl border border-black/8 bg-[#F4F4F5] p-0.5 dark:border-white/10 dark:bg-[#1F1F23]">
                  {ROOM_SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setRoomSize(size)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        roomSize === size
                          ? 'bg-white text-[#111111] shadow-2xs dark:bg-[#27272A] dark:text-white'
                          : 'text-[#666666] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {size} نفره
                    </button>
                  ))}
                </div>
              </div>

              {roomGroup.members.length === 0 ? (
                <p className="mt-3 text-xs text-[#666666] dark:text-[#A1A1AA]">
                  با فیلترهای فعلی دانشجویی برای تشکیل گروه وجود ندارد.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-emerald-500/8 p-2.5 dark:bg-emerald-500/12">
                      <div className="text-[10px] text-[#555555] dark:text-[#A1A1AA]">
                        انسجام کل اتاق
                      </div>
                      <div className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                        {roomGroup.groupScore}%
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#F4F4F5] p-2.5 dark:bg-[#1F1F23]">
                      <div className="text-[10px] text-[#555555] dark:text-[#A1A1AA]">
                        ضعیف‌ترین جفت
                      </div>
                      <div className="mt-0.5 text-sm font-bold tabular-nums">
                        {roomGroup.minPairScore}%
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#F4F4F5] p-2.5 dark:bg-[#1F1F23]">
                      <div className="text-[10px] text-[#555555] dark:text-[#A1A1AA]">
                        میانگین جفت‌ها
                      </div>
                      <div className="mt-0.5 text-sm font-bold tabular-nums">
                        {roomGroup.avgPairScore}%
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#111111] px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-white dark:text-[#09090B]">
                      شما ({user.displayName})
                    </span>
                    {roomGroup.members.map((m) => (
                      <span
                        key={m.id}
                        className="rounded-full border border-black/10 bg-[#FAFAFA] px-2.5 py-1 text-[11px] font-medium dark:border-white/10 dark:bg-[#1F1F23]"
                      >
                        {m.displayName}
                      </span>
                    ))}
                  </div>

                  {!roomGroup.isFullRoom && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400">
                      در حال حاضر {roomGroup.members.length + 1} نفر از ظرفیت {roomSize} نفره در دسترس هستند.
                    </p>
                  )}
                </div>
              )}
            </section>
          </div>

          <section className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1A1A1A] dark:text-white">
                هم‌اتاقی‌های پیشنهادی
              </h2>
              <span className="text-[11px] text-[#666666] dark:text-[#9CA3AF]">
                {rankedRoommates.length} دانشجو
              </span>
            </div>

            {/* Dealbreaker filters */}
            <div className="rounded-2xl border border-[#E5E5E5] bg-white p-3.5 space-y-2.5 dark:border-[#242424] dark:bg-[#141414]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A1A1A] dark:text-white">
                <Filter className="h-3.5 w-3.5" />
                فیلترهای خط قرمز
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="فیلتر جنسیت"
                  value={filters.gender}
                  onChange={(e) => {
                    setPageOffset(0);
                    setFilters((f) => ({
                      ...f,
                      gender: e.target.value as RoommateFilters['gender'],
                    }));
                  }}
                  className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-2.5 py-1.5 text-xs dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
                >
                  <option value="all">همه خوابگاه‌ها</option>
                  <option value="male">پسرانه</option>
                  <option value="female">دخترانه</option>
                </select>

                <select
                  aria-label="حداقل درصد هم‌خوانی"
                  value={filters.minScore}
                  onChange={(e) => {
                    setPageOffset(0);
                    setFilters((f) => ({
                      ...f,
                      minScore: Number(e.target.value),
                    }));
                  }}
                  className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-2.5 py-1.5 text-xs dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
                >
                  <option value={0}>هر امتیازی</option>
                  <option value={50}>۵۰٪ به بالا</option>
                  <option value={70}>۷۰٪ به بالا</option>
                  <option value={80}>۸۰٪ به بالا</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={filters.dormitory}
                  onChange={(e) => {
                    setPageOffset(0);
                    setFilters((f) => ({ ...f, dormitory: e.target.value }));
                  }}
                  placeholder="نام خوابگاه یا بلوک..."
                  className="min-w-0 flex-1 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-2.5 py-1.5 text-xs dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
                />
                <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={filters.nonSmokingOnly}
                    onChange={(e) => {
                      setPageOffset(0);
                      setFilters((f) => ({
                        ...f,
                        nonSmokingOnly: e.target.checked,
                      }));
                    }}
                    className="h-3.5 w-3.5 accent-[#0B0B0B] dark:accent-white"
                  />
                  فقط غیرسیگاری
                </label>
              </div>
            </div>

            <div className="space-y-3">
              {rankedRoommates.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6 text-center text-xs text-[#666666] dark:border-[#242424] dark:bg-[#141414] dark:text-[#9CA3AF]">
                  با فیلترهای فعلی هم‌اتاقی‌ای پیدا نشد.
                </div>
              ) : (
                rankedRoommates.map((item) => (
                  <RoommateCard
                    key={item.candidate.id}
                    item={item}
                    requestSent={sentToIds.has(item.candidate.id)}
                    onSendRequest={handleSendRequest}
                    onReport={handleReportCandidate}
                    onBlock={handleBlockCandidate}
                  />
                ))
              )}
            </div>

            {totalCandidates > pageLimit && (
              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  disabled={pageOffset === 0}
                  onClick={() => setPageOffset((p) => Math.max(0, p - pageLimit))}
                  className="rounded-xl border border-black/10 bg-white px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-white/10 dark:bg-[#141417] cursor-pointer disabled:cursor-not-allowed"
                >
                  صفحه قبلی
                </button>
                <span className="text-[#666666] dark:text-[#A1A1AA] tabular-nums">
                  نمایش {pageOffset + 1} تا {Math.min(pageOffset + pageLimit, totalCandidates)} از {totalCandidates}
                </span>
                <button
                  type="button"
                  disabled={pageOffset + pageLimit >= totalCandidates}
                  onClick={() => setPageOffset((p) => p + pageLimit)}
                  className="rounded-xl border border-black/10 bg-white px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-white/10 dark:bg-[#141417] cursor-pointer disabled:cursor-not-allowed"
                >
                  صفحه بعدی
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={saveProfile}
          className="max-w-xl rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-xs dark:border-[#242424] dark:bg-[#141414]"
        >
          <h2 className="text-base font-bold text-[#1A1A1A] dark:text-white">
            مشخصات پروفایل دانشجویی
          </h2>
          <p className="mt-1 text-xs text-[#666666] dark:text-[#9CA3AF]">
            آیدی تلگرام شما فقط پس از پذیرش دوطرفه درخواست هم‌اتاقی نمایش داده می‌شود.
          </p>

          <div className="mt-5 space-y-4">
            <label className="block space-y-1.5">
              <span className="block text-xs font-semibold">نام نمایشی</span>
              <input
                type="text"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="block text-xs font-semibold">خوابگاه و بلوک</span>
                <input
                  type="text"
                  required
                  value={dormitory}
                  onChange={(e) => setDormitory(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-semibold">نوع خوابگاه</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as DormGender)}
                  className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
                >
                  <option value="male">پسرانه</option>
                  <option value="female">دخترانه</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="block text-xs font-semibold">رشته و مقطع</span>
                <input
                  type="text"
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  placeholder="مثلاً: مهندسی کامپیوتر"
                  className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-semibold">آیدی تلگرام</span>
                <input
                  type="text"
                  dir="ltr"
                  value={telegramId}
                  onChange={(e) => setTelegramId(e.target.value)}
                  placeholder="@username"
                  className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-xs font-semibold">درباره من</span>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="عادت‌های مهم یا نکاتی که هم‌اتاقی باید بداند..."
                className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B0B0B] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-[#0B0B0B] cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? 'در حال ذخیره...' : 'ذخیره پروفایل'}
            </button>
          </div>
        </form>
      )}

      {tab === 'requests' && (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E5E5] bg-white p-8 text-center text-xs text-[#666666] dark:border-[#242424] dark:bg-[#141414] dark:text-[#9CA3AF]">
              هنوز هیچ درخواست هم‌اتاقی‌ای ثبت نشده است.
            </div>
          ) : (
            requests.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl border border-black/8 bg-white/95 p-4 dark:border-white/10 dark:bg-[#141417]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold">
                      {req.direction === 'incoming'
                        ? `درخواست دریافتی از ${req.fromName}`
                        : `درخواست ارسالی به ${req.toName}`}
                    </div>
                    <div className="mt-1 text-xs text-[#666666] dark:text-[#9CA3AF]">
                      {req.dormitory || 'خوابگاه ثبت‌نشده'} · وضعیت:{' '}
                      <span className="font-semibold">
                        {req.status === 'pending'
                          ? 'در انتظار'
                          : req.status === 'accepted'
                            ? 'تأییدشده'
                            : 'ردشده'}
                      </span>
                    </div>
                    {req.introMessage && (
                      <p className="mt-1.5 rounded-lg bg-[#F4F4F4] px-2.5 py-1.5 text-xs text-[#333333] dark:bg-[#1F1F1F] dark:text-[#D4D4D8]">
                        «{req.introMessage}»
                      </p>
                    )}
                    {req.status === 'accepted' && req.contactTelegram && (
                      <div className="mt-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        راه ارتباطی تلگرام: <span dir="ltr">{req.contactTelegram}</span>
                      </div>
                    )}
                  </div>

                  {req.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => handleToggleAgreement(req.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300 cursor-pointer"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      {openAgreementId === req.id ? 'بستن توافق‌نامه' : 'توافق‌نامه هم‌اتاقی'}
                    </button>
                  )}

                  {req.direction === 'incoming' && req.status === 'pending' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRespondRequest(req.id, 'accepted')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        پذیرش
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRespondRequest(req.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E5E5E5] px-3 py-1.5 text-xs font-semibold text-[#666666] hover:bg-[#FAFAFA] dark:border-[#2A2A2A] dark:text-[#D4D4D8] cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        رد
                      </button>
                    </div>
                  )}
                </div>

                {openAgreementId === req.id && agreementDraft && (
                  <form
                    onSubmit={handleSaveAgreement}
                    className="mt-4 space-y-3 border-t border-black/5 pt-4 dark:border-white/10 animate-fade-up"
                  >
                    <div className="text-xs font-bold text-[#111111] dark:text-white">
                      توافق‌نامه قوانین مشترک اتاق
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block space-y-1">
                        <span className="block text-[11px] font-semibold text-[#555555] dark:text-[#A1A1AA]">
                          ساعت سکوت و خاموشی
                        </span>
                        <input
                          type="text"
                          required
                          value={agreementDraft.quietHours}
                          onChange={(e) =>
                            setAgreementDraft({ ...agreementDraft, quietHours: e.target.value })
                          }
                          className="w-full rounded-xl border border-black/10 bg-[#FAFAFA] px-3 py-2 text-xs dark:border-white/10 dark:bg-[#1C1C21]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="block text-[11px] font-semibold text-[#555555] dark:text-[#A1A1AA]">
                          برنامه نظافت
                        </span>
                        <input
                          type="text"
                          required
                          value={agreementDraft.cleaningSchedule}
                          onChange={(e) =>
                            setAgreementDraft({
                              ...agreementDraft,
                              cleaningSchedule: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-black/10 bg-[#FAFAFA] px-3 py-2 text-xs dark:border-white/10 dark:bg-[#1C1C21]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="block text-[11px] font-semibold text-[#555555] dark:text-[#A1A1AA]">
                          قانون مهمان
                        </span>
                        <input
                          type="text"
                          required
                          value={agreementDraft.guestPolicy}
                          onChange={(e) =>
                            setAgreementDraft({ ...agreementDraft, guestPolicy: e.target.value })
                          }
                          className="w-full rounded-xl border border-black/10 bg-[#FAFAFA] px-3 py-2 text-xs dark:border-white/10 dark:bg-[#1C1C21]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="block text-[11px] font-semibold text-[#555555] dark:text-[#A1A1AA]">
                          هزینه‌های مشترک
                        </span>
                        <input
                          type="text"
                          required
                          value={agreementDraft.sharedExpenses}
                          onChange={(e) =>
                            setAgreementDraft({
                              ...agreementDraft,
                              sharedExpenses: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-black/10 bg-[#FAFAFA] px-3 py-2 text-xs dark:border-white/10 dark:bg-[#1C1C21]"
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#27272A] disabled:opacity-50 dark:bg-white dark:text-[#09090B] cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? 'در حال ذخیره...' : 'ذخیره توافق‌نامه'}
                    </button>
                  </form>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
