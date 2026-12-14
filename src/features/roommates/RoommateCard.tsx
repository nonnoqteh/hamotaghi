import { useState } from 'react';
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
  onSendRequest?: (candidateId: string, introMessage: string) => void;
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
  const [composing, setComposing] = useState(false);
  const [introMessage, setIntroMessage] = useState('');

  function handleConfirmSend() {
    if (!onSendRequest) return;
    onSendRequest(candidate.id, introMessage.trim());
    setComposing(false);
    setIntroMessage('');
  }

  return (
    <article className="rounded-2xl border border-[#E5E5E5] bg-white p-4 shadow-xs dark:border-[#242424] dark:bg-[#141414]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#1A1A1A] dark:text-white">
              {candidate.displayName}
            </h3>
            {candidate.gender && (
              <span className="rounded-full bg-[#F4F4F4] px-2 py-0.5 text-[10px] font-medium text-[#555555] dark:bg-[#1F1F1F] dark:text-[#A3A3A3]">
                {candidate.gender === 'female' ? 'دخترانه' : 'پسرانه'}
              </span>
            )}
          </div>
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
          {requestSent ? (
            <div className="rounded-xl bg-[#F4F4F4] py-2 text-center text-xs font-semibold text-[#666666] dark:bg-[#1F1F1F] dark:text-[#9CA3AF]">
              درخواست ارسال شد
            </div>
          ) : composing ? (
            <div className="space-y-2">
              <input
                type="text"
                maxLength={300}
                value={introMessage}
                onChange={(e) => setIntroMessage(e.target.value)}
                placeholder="پیام معرفی کوتاه (اختیاری)..."
                className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-xs focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleConfirmSend}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B0B0B] py-2 text-xs font-semibold text-white hover:opacity-90 dark:bg-white dark:text-[#0B0B0B] cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  تأیید و ارسال
                </button>
                <button
                  type="button"
                  onClick={() => setComposing(false)}
                  className="rounded-xl border border-[#E5E5E5] px-3 py-2 text-xs font-semibold text-[#666666] dark:border-[#2A2A2A] dark:text-[#A3A3A3] cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setComposing(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B0B0B] py-2 text-xs font-semibold text-white hover:opacity-90 dark:bg-white dark:text-[#0B0B0B] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              ارسال درخواست هم‌اتاقی
            </button>
          )}
        </div>
      )}
    </article>
  );
}
