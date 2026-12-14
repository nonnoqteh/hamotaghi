import { useState } from 'react';
import {
  Check,
  AlertCircle,
  BadgeCheck,
  Ban,
  Building2,
  Flag,
  GraduationCap,
  Send,
} from 'lucide-react';
import type { RankedRoommate } from '../../domain/roommates';

interface RoommateCardProps {
  item: RankedRoommate;
  requestSent?: boolean;
  onSendRequest?: (candidateId: string, introMessage: string) => void;
  onReport?: (candidateId: string, reason: string) => void;
  onBlock?: (candidateId: string) => void;
}

function getScoreBadgeClasses(score: number): string {
  if (score >= 80) {
    return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
  }
  if (score >= 50) {
    return 'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
  }
  return 'bg-neutral-500/10 text-neutral-600 border-neutral-500/20 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700';
}

function getProgressBarColor(score: number): string {
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-neutral-400';
}

export function RoommateCard({
  item,
  requestSent = false,
  onSendRequest,
  onReport,
  onBlock,
}: RoommateCardProps) {
  const { candidate, compatibility } = item;
  const [composing, setComposing] = useState(false);
  const [introMessage, setIntroMessage] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const initial = candidate.displayName.trim().charAt(0) || 'د';

  function handleConfirmSend() {
    if (!onSendRequest) return;
    onSendRequest(candidate.id, introMessage.trim());
    setComposing(false);
    setIntroMessage('');
  }

  function handleConfirmReport() {
    if (!onReport || reportReason.trim().length < 3) return;
    onReport(candidate.id, reportReason.trim());
    setReporting(false);
    setReportReason('');
  }

  return (
    <article className="group rounded-3xl border border-black/8 bg-white/95 p-4 sm:p-5 shadow-2xs transition-all hover:border-black/15 hover:shadow-md hover:shadow-black/[0.03] dark:border-white/10 dark:bg-[#141417]/95 dark:hover:border-white/20 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F4F4F5] to-[#E4E4E7] text-sm font-bold text-[#111111] dark:from-[#27272A] dark:to-[#18181B] dark:text-white">
            {initial}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                {candidate.displayName}
              </h3>
              {candidate.isVerified && (
                <span
                  title="دانشجوی تأییدشده"
                  className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300"
                >
                  <BadgeCheck className="h-3 w-3" />
                  تأییدشده
                </span>
              )}
              {candidate.gender && (
                <span className="rounded-full bg-[#F4F4F5] px-2 py-0.5 text-[10px] font-medium text-[#555555] dark:bg-[#1F1F23] dark:text-[#A1A1AA]">
                  {candidate.gender === 'female' ? 'دخترانه' : 'پسرانه'}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#666666] dark:text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                {candidate.dormitory}
              </span>
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                {candidate.major}
              </span>
            </div>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums ${getScoreBadgeClasses(compatibility.score)}`}
        >
          {compatibility.score}% هم‌خوانی
        </span>
      </div>

      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[#F4F4F5] dark:bg-[#232329]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${getProgressBarColor(compatibility.score)}`}
          style={{ width: `${compatibility.score}%` }}
        />
      </div>

      {candidate.bio && (
        <p className="mt-3 text-xs leading-relaxed text-[#444444] dark:text-[#D4D4D8]">
          {candidate.bio}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {compatibility.matches.map((label) => (
          <span
            key={`match-${label}`}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/8 px-2.5 py-1 text-[11px] font-medium text-emerald-800 dark:bg-emerald-500/12 dark:text-emerald-300"
          >
            <Check className="h-3 w-3" />
            {label}
          </span>
        ))}
        {compatibility.mismatches.map((label) => (
          <span
            key={`mismatch-${label}`}
            className="inline-flex items-center gap-1 rounded-xl border border-black/8 px-2.5 py-1 text-[11px] text-[#666666] dark:border-white/10 dark:text-[#A1A1AA]"
          >
            <AlertCircle className="h-3 w-3 text-amber-500" />
            {label}
          </span>
        ))}
      </div>

      {(onSendRequest || onReport) && (
        <div className="mt-3.5 border-t border-black/5 pt-3 dark:border-white/10 space-y-2">
          {reporting ? (
            <div className="space-y-2 animate-fade-up">
              <input
                type="text"
                maxLength={400}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="دلیل گزارش تخلف (حداقل ۳ کاراکتر)..."
                className="w-full rounded-xl border border-red-200 bg-red-50/40 px-3 py-2 text-xs focus:border-red-500 focus:outline-none dark:border-red-900/50 dark:bg-red-950/20"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={reportReason.trim().length < 3}
                  onClick={handleConfirmReport}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  ثبت گزارش
                </button>
                <button
                  type="button"
                  onClick={() => setReporting(false)}
                  className="rounded-xl border border-black/10 px-3 py-2 text-xs font-semibold text-[#666666] dark:border-white/10 dark:text-[#A1A1AA] cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </div>
          ) : composing ? (
            <div className="space-y-2 animate-fade-up">
              <input
                type="text"
                maxLength={300}
                value={introMessage}
                onChange={(e) => setIntroMessage(e.target.value)}
                placeholder="پیام معرفی کوتاه (اختیاری)..."
                className="w-full rounded-xl border border-black/10 bg-[#FAFAFA] px-3 py-2 text-xs focus:border-[#111111] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#1C1C21]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleConfirmSend}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#111111] py-2 text-xs font-semibold text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  تأیید و ارسال
                </button>
                <button
                  type="button"
                  onClick={() => setComposing(false)}
                  className="rounded-xl border border-black/10 px-3 py-2 text-xs font-semibold text-[#666666] hover:bg-[#FAFAFA] dark:border-white/10 dark:text-[#A1A1AA] cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {onSendRequest &&
                (requestSent ? (
                  <div className="flex-1 rounded-xl bg-[#F4F4F5] py-2 text-center text-xs font-semibold text-[#666666] dark:bg-[#1F1F23] dark:text-[#A1A1AA]">
                    درخواست ارسال شد
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setComposing(true)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#111111] py-2 text-xs font-semibold text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-neutral-200 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    ارسال درخواست هم‌اتاقی
                  </button>
                ))}
              {onReport && (
                <button
                  type="button"
                  title="گزارش تخلف"
                  aria-label="گزارش تخلف"
                  onClick={() => setReporting(true)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black/8 text-[#666666] hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-white/10 dark:text-[#A1A1AA] dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                </button>
              )}
              {onBlock && (
                <button
                  type="button"
                  title="بلاک کردن کاربر"
                  aria-label="بلاک کردن کاربر"
                  onClick={() => onBlock(candidate.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black/8 text-[#666666] hover:border-neutral-400 hover:bg-neutral-100 hover:text-[#111111] dark:border-white/10 dark:text-[#A1A1AA] dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                >
                  <Ban className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
