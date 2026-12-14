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
    <div className="min-h-dvh pb-12">
      <header className="sticky top-0 z-10 border-b border-[#E5E5E5] bg-[#f4f4f4]/90 backdrop-blur-md dark:border-[#222222] dark:bg-[#0B0B0B]/90">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B0B0B] text-white dark:bg-white dark:text-[#0B0B0B]">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">هم‌اتاقی</h1>
              <p className="text-[11px] text-[#666666] dark:text-[#9CA3AF]">
                انتخاب هوشمند هم‌اتاقی خوابگاه
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user?.role === 'admin' && (
              <div className="hidden sm:inline-flex rounded-xl border border-[#E5E5E5] bg-white p-0.5 dark:border-[#262626] dark:bg-[#161616]">
                <button
                  type="button"
                  onClick={() => setActiveArea('user')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    activeArea === 'user'
                      ? 'bg-[#0B0B0B] text-white dark:bg-white dark:text-[#0B0B0B]'
                      : 'text-[#666666] dark:text-[#9CA3AF]'
                  }`}
                >
                  پنل کاربری
                </button>
                <button
                  type="button"
                  onClick={() => setActiveArea('admin')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    activeArea === 'admin'
                      ? 'bg-[#0B0B0B] text-white dark:bg-white dark:text-[#0B0B0B]'
                      : 'text-[#666666] dark:text-[#9CA3AF]'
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
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E5E5] bg-white text-[#1A1A1A] hover:bg-[#FAFAFA] dark:border-[#262626] dark:bg-[#161616] dark:text-white dark:hover:bg-[#202020] cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user && (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="خروج از حساب"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-white px-3 text-xs font-semibold text-[#1A1A1A] hover:bg-[#FAFAFA] dark:border-[#262626] dark:bg-[#161616] dark:text-white dark:hover:bg-[#202020] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {loadingSession ? (
        <div className="mx-auto mt-16 max-w-md px-4 text-center text-xs text-[#666666] dark:text-[#9CA3AF]">
          در حال بارگذاری حساب کاربری...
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
