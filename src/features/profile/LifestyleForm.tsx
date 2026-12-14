import type { LifestyleProfile } from '../../domain/compatibility';
import {
  LIFESTYLE_FIELDS,
  type LifestyleFieldKey,
} from '../../domain/roommates';

interface LifestyleFormProps {
  profile: LifestyleProfile;
  onChange: (next: LifestyleProfile) => void;
}

export function LifestyleForm({ profile, onChange }: LifestyleFormProps) {
  function updateField<K extends LifestyleFieldKey>(
    key: K,
    value: LifestyleProfile[K],
  ) {
    onChange({ ...profile, [key]: value });
  }

  return (
    <section
      aria-labelledby="lifestyle-form-heading"
      className="rounded-2xl border border-[#E5E5E5] bg-white p-5 shadow-xs dark:border-[#242424] dark:bg-[#141414]"
    >
      <div className="mb-5">
        <h2
          id="lifestyle-form-heading"
          className="text-base font-bold text-[#1A1A1A] dark:text-white"
        >
          پروفایل سبک زندگی من
        </h2>
        <p className="mt-1 text-xs text-[#666666] dark:text-[#9CA3AF]">
          گزینه‌های واقعی خودت را انتخاب کن تا درصد هم‌خوانی با هم‌اتاقی‌ها زنده محاسبه شود.
        </p>
      </div>

      <div className="space-y-4">
        {LIFESTYLE_FIELDS.map((field) => (
          <div key={field.key} className="space-y-2">
            <span className="block text-xs font-semibold text-[#333333] dark:text-[#D4D4D8]">
              {field.title}
            </span>
            <div
              role="group"
              aria-label={field.title}
              className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              {field.options.map((opt) => {
                const isSelected = profile[field.key] === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => updateField(field.key, opt.value)}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium text-center cursor-pointer ${
                      isSelected
                        ? 'border-[#0B0B0B] bg-[#0B0B0B] text-white dark:border-white dark:bg-white dark:text-[#0B0B0B]'
                        : 'border-[#E5E5E5] bg-[#FAFAFA] text-[#333333] hover:border-[#BDBDBD] dark:border-[#2A2A2A] dark:bg-[#1C1C1C] dark:text-[#E5E5E5] dark:hover:border-[#444444]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-[#333333] dark:text-[#D4D4D8]">
              رشته و مقطع (اختیاری)
            </span>
            <input
              type="text"
              value={profile.major ?? ''}
              onChange={(e) => onChange({ ...profile, major: e.target.value })}
              placeholder="مثلاً: مهندسی نرم‌افزار"
              className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-xs text-[#1A1A1A] placeholder:text-[#9CA3AF] focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C] dark:text-white dark:focus:border-white"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-[#333333] dark:text-[#D4D4D8]">
              توضیح کوتاه (اختیاری)
            </span>
            <input
              type="text"
              value={profile.bio ?? ''}
              onChange={(e) => onChange({ ...profile, bio: e.target.value })}
              placeholder="مثلاً: صبح‌ها کلاس دارم"
              className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-xs text-[#1A1A1A] placeholder:text-[#9CA3AF] focus:border-[#0B0B0B] focus:outline-none dark:border-[#2A2A2A] dark:bg-[#1C1C1C] dark:text-white dark:focus:border-white"
            />
          </label>
        </div>
      </div>
    </section>
  );
}
