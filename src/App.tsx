import { useEffect, useState } from 'react';
import { LogOut, Moon, Shield, Sun, Users } from 'lucide-react';
import {
  apiClient,
  type AuthUser,
  type UserProfile,
} from './api/client';
import { AuthPage } from './features/auth/AuthPage';
import { UserPanel } from './features/user/UserPanel';
import { AdminPanel } from './features/admin/AdminPanel';

const TOKEN_STORAGE_KEY = 'hamotaghi_token';

export function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingSession, setLoadingSession] = useState(Boolean(token));
  const [activeArea, setActiveArea] = useState<'user' | 'admin'>('user');
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (!token) {
      setLoadingSession(false);
      return;
    }
    let cancelled = false;
    setLoadingSession(true);
    apiClient
      .getMe(token)
      .then((res) => {
        if (cancelled) return;
        setUser(res.user);
        setProfile(res.profile);
        setActiveArea(res.user.role === 'admin' ? 'admin' : 'user');
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
        setProfile(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  function handleAuthSuccess(newToken: string, authedUser: AuthUser) {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(authedUser);
    setActiveArea(authedUser.role === 'admin' ? 'admin' : 'user');
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setProfile(null);
    setActiveArea('user');
  }

  return (
    <div className="min-h-dvh pb-16">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/75 backdrop-blur-xl dark:border-white/10 dark:bg-[#09090B]/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#111111] to-[#3F3F46] text-white shadow-sm dark:from-white dark:to-neutral-300 dark:text-[#09090B]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight">هم‌اتاقی</h1>
                <span className="hidden sm:inline-block rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  نسخه آزمایشی
                </span>
              </div>
              <p className="text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                انتخاب هوشمند هم‌اتاقی خوابگاه
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user?.role === 'admin' && (
              <div className="inline-flex rounded-xl border border-black/8 bg-[#F4F4F5] p-0.5 dark:border-white/10 dark:bg-[#18181B]">
                <button
                  type="button"
                  onClick={() => setActiveArea('user')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    activeArea === 'user'
                      ? 'bg-white text-[#111111] shadow-xs dark:bg-[#27272A] dark:text-white'
                      : 'text-[#666666] dark:text-[#A1A1AA]'
                  }`}
                >
                  پنل کاربری
                </button>
                <button
                  type="button"
                  onClick={() => setActiveArea('admin')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    activeArea === 'admin'
                      ? 'bg-white text-[#111111] shadow-xs dark:bg-[#27272A] dark:text-white'
                      : 'text-[#666666] dark:text-[#A1A1AA]'
                  }`}
                >
                  <Shield className="h-3.5 w-3.5" />
                  مدیریت
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/8 bg-white text-[#111111] shadow-2xs hover:bg-[#FAFAFA] dark:border-white/10 dark:bg-[#18181B] dark:text-white dark:hover:bg-[#27272A] cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user && (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="خروج از حساب"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/8 bg-white px-3 text-xs font-semibold text-[#111111] shadow-2xs hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:border-white/10 dark:bg-[#18181B] dark:text-white dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {loadingSession ? (
        <div className="mx-auto mt-20 max-w-md px-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-black/8 bg-white px-4 py-2 text-xs text-[#666666] shadow-xs dark:border-white/10 dark:bg-[#18181B] dark:text-[#A1A1AA]">
            در حال بارگذاری حساب کاربری...
          </div>
        </div>
      ) : !token || !user ? (
        <AuthPage onSuccess={handleAuthSuccess} />
      ) : activeArea === 'admin' && user.role === 'admin' ? (
        <AdminPanel token={token} currentUserId={user.id} />
      ) : (
        <UserPanel
          token={token}
          user={user}
          initialProfile={profile}
          onUserUpdated={setUser}
        />
      )}
    </div>
  );
}

export default App;
