import { useCallback, useEffect, useMemo, useState } from 'react';
import { Shield, Users, CheckCircle2, FileText, Search } from 'lucide-react';
import {
  ApiError,
  apiClient,
  type AdminOverview,
  type AdminUserItem,
} from '../../api/client';

interface AdminPanelProps {
  token: string;
  currentUserId: number;
}

export function AdminPanel({ token, currentUserId }: AdminPanelProps) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    setError(null);
    try {
      const [ov, us] = await Promise.all([
        apiClient.getAdminOverview(token),
        apiClient.getAdminUsers(token),
      ]);
      setOverview(ov);
      setUsers(us.users);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در دریافت اطلاعات مدیریت.');
    }
  }, [token]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  async function toggleActive(u: AdminUserItem) {
    try {
      await apiClient.updateAdminUser(token, u.id, { isActive: !u.isActive });
      await loadAdminData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در تغییر وضعیت کاربر.');
    }
  }

  async function toggleRole(u: AdminUserItem) {
    try {
      await apiClient.updateAdminUser(token, u.id, {
        role: u.role === 'admin' ? 'student' : 'admin',
      });
      await loadAdminData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در تغییر نقش کاربر.');
    }
  }

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        (u.dormitory || '').toLowerCase().includes(q),
    );
  }, [users, search]);

  return (
    <div className="mx-auto mt-6 max-w-5xl space-y-6 px-4 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#111111] dark:text-white">
            پنل مدیریت سامانه
          </h2>
          <p className="mt-0.5 text-xs text-[#666666] dark:text-[#A1A1AA]">
            پایش وضعیت دانشجویان، پروفایل‌ها و مدیریت دسترسی کاربران
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}

      {overview && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-3xl border border-black/8 bg-white/95 p-4 shadow-2xs dark:border-white/10 dark:bg-[#141417]">
            <div className="flex items-center gap-2 text-xs text-[#666666] dark:text-[#A1A1AA]">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-black/5 dark:bg-white/10">
                <Users className="h-3.5 w-3.5" />
              </span>
              کل کاربران
            </div>
            <div className="mt-3 text-2xl font-bold tabular-nums">
              {overview.totalUsers}
            </div>
          </div>

          <div className="rounded-3xl border border-black/8 bg-white/95 p-4 shadow-2xs dark:border-white/10 dark:bg-[#141417]">
            <div className="flex items-center gap-2 text-xs text-[#666666] dark:text-[#A1A1AA]">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-black/5 dark:bg-white/10">
                <FileText className="h-3.5 w-3.5" />
              </span>
              پروفایل‌های ثبت‌شده
            </div>
            <div className="mt-3 text-2xl font-bold tabular-nums">
              {overview.activeProfiles}
            </div>
          </div>

          <div className="rounded-3xl border border-black/8 bg-white/95 p-4 shadow-2xs dark:border-white/10 dark:bg-[#141417]">
            <div className="flex items-center gap-2 text-xs text-[#666666] dark:text-[#A1A1AA]">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
                <Shield className="h-3.5 w-3.5" />
              </span>
              کل درخواست‌ها
            </div>
            <div className="mt-3 text-2xl font-bold tabular-nums">
              {overview.totalRequests}
            </div>
          </div>

          <div className="rounded-3xl border border-black/8 bg-white/95 p-4 shadow-2xs dark:border-white/10 dark:bg-[#141417]">
            <div className="flex items-center gap-2 text-xs text-[#666666] dark:text-[#A1A1AA]">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
              توافق‌های موفق
            </div>
            <div className="mt-3 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {overview.acceptedMatches}
            </div>
          </div>
        </div>
      )}

      <div className="rounded-3xl border border-black/8 bg-white/95 p-5 shadow-2xs dark:border-white/10 dark:bg-[#141417]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold">فهرست کاربران</h3>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-[#9CA3AF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جست‌وجوی نام، نام کاربری یا خوابگاه..."
              className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] py-2 pr-9 pl-3 text-xs focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-[#EFEFEF] text-[#666666] dark:border-[#242424] dark:text-[#9CA3AF]">
                <th className="py-2.5 font-semibold">کاربر</th>
                <th className="py-2.5 font-semibold">خوابگاه / رشته</th>
                <th className="py-2.5 font-semibold">نقش</th>
                <th className="py-2.5 font-semibold">وضعیت</th>
                <th className="py-2.5 font-semibold">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F4] dark:divide-[#202020]">
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="py-3">
                    <div className="font-bold text-[#1A1A1A] dark:text-white">
                      {u.displayName}
                    </div>
                    <div className="text-[11px] text-[#666666] dark:text-[#9CA3AF]" dir="ltr">
                      @{u.username}
                    </div>
                  </td>
                  <td className="py-3 text-[#444444] dark:text-[#D4D4D8]">
                    <div>{u.dormitory || '—'}</div>
                    <div className="text-[11px] text-[#666666] dark:text-[#9CA3AF]">
                      {u.major || '—'}
                    </div>
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        u.role === 'admin'
                          ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                          : 'bg-[#F4F4F4] text-[#333333] dark:bg-[#1F1F1F] dark:text-[#D4D4D8]'
                      }`}
                    >
                      {u.role === 'admin' ? 'مدیر' : 'دانشجو'}
                    </span>
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        u.isActive
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                      }`}
                    >
                      {u.isActive ? 'فعال' : 'غیرفعال'}
                    </span>
                  </td>
                  <td className="py-3">
                    {u.id === currentUserId ? (
                      <span className="text-[11px] text-[#9CA3AF]">حساب فعلی</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleActive(u)}
                          className="rounded-lg border border-[#E5E5E5] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#FAFAFA] dark:border-[#2A2A2A] dark:hover:bg-[#1F1F1F] cursor-pointer"
                        >
                          {u.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleRole(u)}
                          className="rounded-lg border border-[#E5E5E5] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#FAFAFA] dark:border-[#2A2A2A] dark:hover:bg-[#1F1F1F] cursor-pointer"
                        >
                          {u.role === 'admin' ? 'تبدیل به دانشجو' : 'ارتقا به مدیر'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
