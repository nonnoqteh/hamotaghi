# قرارداد عمومی هم‌اتاقی (Public Contract — v1)

## ۱. قالب یکتای پاسخ و خطا (Response & Error Envelope)
تمام endpointهای `/api/v1/*` از یک قالب ثابت پیروی می‌کنند:

### پاسخ موفق
```json
{
  "ok": true,
  "data": {}
}
```

### پاسخ خطا (یک قالب در همه‌جا)
```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "پیام قابل فهم برای کاربر",
    "details": {}
  }
}
```
کدهای خطای استاندارد: `VALIDATION_ERROR` (400)، `UNAUTHORIZED` (401)، `FORBIDDEN` (403)، `NOT_FOUND` (404)، `CONFLICT` (409)، `INTERNAL_ERROR` (500).

## ۲. سطح عمومی دامنه (`src/domain/compatibility.ts`)
- `LifestyleProfile`: شامل `sleepSchedule` (`early` | `normal` | `late`), `studyNoiseTolerance` (`quiet` | `moderate` | `flexible`), `cleanliness` (`strict` | `average` | `relaxed`), `smoking` (`no` | `outside` | `yes`), `guests` (`rare` | `sometimes` | `often`) و فیلدهای اختیاری (`major`, `bio`).
- `calculateCompatibility(a: LifestyleProfile, b: LifestyleProfile): CompatibilityResult`
  - خروجی: `{ score: number (0..100), matches: string[], mismatches: string[] }`

## ۳. مسیرهای API نسخه ۱ (`/api/v1`)
- `GET /api/v1/health` — بررسی سلامت سرویس
- `POST /api/v1/auth/register` — ثبت‌نام با نام کاربری، رمز عبور و نام نمایشی
- `POST /api/v1/auth/login` — ورود و دریافت توکن JWT
- `GET /api/v1/profile/me` — دریافت پروفایل کاربر جاری (نیازمند JWT)
- `PUT /api/v1/profile/me` — ایجاد/ویرایش پروفایل خوابگاه و سبک زندگی (نیازمند JWT)
- `GET /api/v1/roommates` — لیست متقاضیان هم‌خوابگاه با فیلتر (خوابگاه، جنسیت، مقطع) و امتیاز هم‌خوانی
- `POST /api/v1/requests` — ارسال درخواست هم‌اتاقی به کاربر هدف
- `GET /api/v1/requests` — لیست درخواست‌های ارسالی و دریافتی
- `PATCH /api/v1/requests/:id` — پذیرش یا رد درخواست دریافتی؛ پس از `accepted`، شناسه ارتباطی (مثلاً آیدی تلگرام) برای دو طرف نمایش داده می‌شود.

## ۴. قانون نسخه‌گذاری (Versioning Rule)
- تغییر در مسیر `/api/v1/*` که فیلد اجباری اضافه کند، فیلدی را حذف کند، نوع داده را تغییر دهد یا معنای کد خطا را عوض کند **Breaking Change** محسوب می‌شود و نیازمند نسخه جدید (`/api/v2`) است.
- افزودن فیلد اختیاری به پاسخ یا مسیر جدید بدون تغییر رفتار قبلی، غیرشکننده (Non-breaking) است.
