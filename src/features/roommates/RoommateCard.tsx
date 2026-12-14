import {
  Check,
  AlertCircle,
  Building2,
  GraduationCap,
  Send,
} from 'lucide-react';
import type { RankedRoommate } from '../../domain/roommates';

interface RoommateCardProps {
  item: RankedRoommate;
  requestSent?: boolean;
  onSendRequest?: (candidateId: string) => void;
}

function getScoreBadgeClasses(score: number): string {
  if (score >= 80) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60';
  }
  if (score >= 50) {
    return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60';
  }
  return 'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700';
}

export function RoommateCard({
  item,
  requestSent = false,
  onSendRequest,
}: RoommateCardProps) {
  const { candidate, compatibility } = item;

  return (
    <article className="rounded-2xl border border-[#E5E5E5] bg-white p-4 shadow-xs dark:border-[#242424] dark:bg-[#141414]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#1A1A1A] dark:text-white">
            {candidate.displayName}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#666666] dark:text-[#9CA3AF]">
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

        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums ${getScoreBadgeClasses(compatibility.score)}`}
        >
          {compatibility.score}% هم‌خوانی
        </span>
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
            className="inline-flex items-center gap-1 rounded-lg bg-[#F4F4F4] px-2 py-1 text-[11px] font-medium text-[#1A1A1A] dark:bg-[#1F1F1F] dark:text-[#E5E5E5]"
          >
            <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            {label}
          </span>
        ))}
        {compatibility.mismatches.map((label) => (
          <span
            key={`mismatch-${label}`}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E5] px-2 py-1 text-[11px] text-[#666666] dark:border-[#2A2A2A] dark:text-[#9CA3AF]"
          >
            <AlertCircle className="h-3 w-3 text-amber-500" />
            {label}
          </span>
        ))}
      </div>

      {onSendRequest && (
        <div className="mt-3.5 border-t border-[#EFEFEF] pt-3 dark:border-[#242424]">
          <button
            type="button"
            disabled={requestSent}
            onClick={() => onSendRequest(candidate.id)}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer ${
              requestSent
                ? 'bg-[#F4F4F4] text-[#666666] cursor-default dark:bg-[#1F1F1F] dark:text-[#9CA3AF]'
                : 'bg-[#0B0B0B] text-white hover:opacity-90 dark:bg-white dark:text-[#0B0B0B]'
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            {requestSent ? 'درخواست ارسال شد' : 'ارسال درخواست هم‌اتاقی'}
          </button>
        </div>
      )}
    </article>
  );
}
