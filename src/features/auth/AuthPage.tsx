import { useState, type FormEvent } from 'react';
import { LogIn, UserPlus, Users } from 'lucide-react';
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
    <div className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-md flex-col justify-center px-4 py-8">
      <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-xs dark:border-[#242424] dark:bg-[#141414]">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B0B0B] text-white dark:bg-white dark:text-[#0B0B0B]">
            <Users className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-[#1A1A1A] dark:text-white">
            {mode === 'login' ? 'ورود به هم‌اتاقی' : 'ساخت حساب دانشجویی'}
          </h2>
          <p className="mt-1 text-xs text-[#666666] dark:text-[#9CA3AF]">
            {mode === 'login'
              ? 'برای مشاهده هم‌اتاقی‌های هم‌فاز وارد حساب خود شوید.'
              : 'پروفایل سبک زندگی خود را بسازید و هم‌اتاقی مناسب پیدا کنید.'}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F4F4F4] p-1 dark:bg-[#1C1C1C]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2A2A2A] dark:text-white'
                : 'text-[#666666] dark:text-[#9CA3AF]'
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
            className={`rounded-lg py-2 text-xs font-semibold cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2A2A2A] dark:text-white'
                : 'text-[#666666] dark:text-[#9CA3AF]'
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
              <input
                type="text"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="مثلاً: علی احمدی"
                className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-sm text-[#1A1A1A] focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C] dark:text-white dark:focus:border-white"
              />
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-[#333333] dark:text-[#D4D4D8]">
              نام کاربری
            </span>
            <input
              type="text"
              required
              minLength={3}
              dir="ltr"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ali_student"
              className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-sm text-[#1A1A1A] focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C] dark:text-white dark:focus:border-white"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-[#333333] dark:text-[#D4D4D8]">
              رمز عبور
            </span>
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-sm text-[#1A1A1A] focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C] dark:text-white dark:focus:border-white"
            />
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B0B0B] py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-[#0B0B0B] cursor-pointer"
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
