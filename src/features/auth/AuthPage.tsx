import { useState, type FormEvent } from 'react';
import { Lock, LogIn, ShieldCheck, Sparkles, User, UserPlus, Users } from 'lucide-react';
import { ApiError, apiClient, type AuthUser } from '../../api/client';

interface AuthPageProps {
  onSuccess: (token: string, user: AuthUser) => void;
}

export function AuthPage({ onSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result =
        mode === 'login'
          ? await apiClient.login({ username, password })
          : await apiClient.register({ username, password, displayName });
      onSuccess(result.token, result.user);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'خطایی در ارتباط با سرور رخ داد.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-5.5rem)] max-w-md flex-col justify-center px-4 py-8 animate-fade-up">
      <div className="rounded-3xl border border-black/8 bg-white/90 p-6 sm:p-7 shadow-lg shadow-black/[0.03] backdrop-blur-sm dark:border-white/10 dark:bg-[#141417]/90">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-bold tracking-tight text-[#111111] dark:text-white">
            {mode === 'login' ? 'ورود به هم‌اتاقی' : 'ساخت حساب دانشجویی'}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
            {mode === 'login'
              ? 'برای مشاهده درصد هم‌خوانی و هم‌اتاقی‌های هم‌فاز وارد شوید.'
              : 'با آزمون کوتاه سبک زندگی، هم‌اتاقی مناسب خودت را پیدا کن.'}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3 w-3" />
            تطبیق هوشمند عادت‌ها
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2.5 py-1 text-[10px] font-semibold text-violet-700 dark:text-violet-300">
            <ShieldCheck className="h-3 w-3" />
            حریم خصوصی تا تأیید دوطرفه
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F4F4F5] p-1 dark:bg-[#1F1F23]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-xl py-2 text-xs font-semibold cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#111111] shadow-xs dark:bg-[#27272A] dark:text-white'
                : 'text-[#666666] dark:text-[#A1A1AA]'
            }`}
          >
            ورود
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-xl py-2 text-xs font-semibold cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-[#111111] shadow-xs dark:bg-[#27272A] dark:text-white'
                : 'text-[#666666] dark:text-[#A1A1AA]'
            }`}
          >
            ثبت‌نام
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === 'register' && (
            <label className="block space-y-1.5">
              <span className="block text-xs font-semibold text-[#333333] dark:text-[#D4D4D8]">
                نام و نام خانوادگی
              </span>
              <div className="relative">
                <User className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[#9CA3AF]" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="مثلاً: علی احمدی"
                  className="w-full rounded-xl border border-black/10 bg-[#FAFAFA] py-2.5 pr-9 pl-3 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#1C1C21] dark:text-white dark:focus:border-white"
                />
              </div>
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-[#333333] dark:text-[#D4D4D8]">
              نام کاربری
            </span>
            <div className="relative">
              <User className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="text"
                required
                minLength={3}
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ali_student"
                className="w-full rounded-xl border border-black/10 bg-[#FAFAFA] py-2.5 pr-9 pl-3 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#1C1C21] dark:text-white dark:focus:border-white"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-[#333333] dark:text-[#D4D4D8]">
              رمز عبور
            </span>
            <div className="relative">
              <Lock className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-xl border border-black/10 bg-[#FAFAFA] py-2.5 pr-9 pl-3 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#1C1C21] dark:text-white dark:focus:border-white"
              />
            </div>
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111111] py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#27272A] disabled:opacity-50 dark:bg-white dark:text-[#09090B] dark:hover:bg-neutral-200 cursor-pointer"
          >
            {mode === 'login' ? (
              <>
                <LogIn className="h-4 w-4" />
                {submitting ? 'در حال ورود...' : 'ورود به حساب'}
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                {submitting ? 'در حال ثبت‌نام...' : 'ثبت‌نام و ادامه'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
