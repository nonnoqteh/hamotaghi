<div align="center">

# 🏠 هم‌اتاقی | Hamotaghi

**پلتفرم هوشمند انتخاب هم‌اتاقی خوابگاه دانشجویی**  
✨ *خداحافظی با قرعه‌کشی شانسی و گروه‌های شلوغ تلگرامی — هم‌اتاقی هم‌فاز خودت رو علمی پیدا کن!*

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Node_24-003B57?style=flat-square&logo=sqlite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Ready-5A0FC8?style=flat-square&logo=pwa&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)

</div>

---

## 🎯 چرا «هم‌اتاقی»؟

پیدا کردن هم‌اتاقی مناسب در خوابگاه یکی از بزرگ‌ترین دغدغه‌های دانشجویان است. **هم‌اتاقی** با ترکیب طراحی مینیمال و فارسی/RTL (الهام‌گرفته از **پلنرجو**) و تجربه آزمون تعاملی (الهام‌گرفته از **16Personalities**) کمک می‌کند پیش از انتخاب اتاق، عادت‌های واقعی زندگی مشترک را بسنجید.

---

## ✨ امکانات کلیدی

- 🧠 **آزمون سبک زندگی (16Personalities-style):** ۵ گزاره کلیدی روی طیف ۵درجه‌ای لیکرت با نوار پیشرفت و تولید **تیپ ۴حرفی خوابگاهی** (مثل `EQOP` — *سحرخیزِ منظم*).
- 📊 **امتیاز هم‌خوانی هوشمند (0–100%):** محاسبه دقیق هم‌خوانی در ۵ بُعد (`برنامه خواب`، `حساسیت به صدا`، `نظم و نظافت`، `وضعیت سیگار` و `رفت‌وآمد مهمان`) همراه با برچسب نقاط اشتراک و تفاوت.
- 🚫 **فیلترهای خط قرمز (Dealbreakers) و صفحه‌بندی سمت سرور:** فیلتر بر اساس نوع خوابگاه (**پسرانه / دخترانه**)، نام خوابگاه/بلوک، حداقل درصد هم‌خوانی و **فقط غیرسیگاری**.
- 🔒 **حریم خصوصی تا تأیید دوطرفه:** آیدی تلگرام دانشجویان تا زمانی که درخواست هم‌اتاقی به‌صورت دوطرفه `accepted` نشود، مخفی می‌ماند.
- 📝 **توافق‌نامه هم‌اتاقی (Roommate Agreement):** بلافاصله پس از پذیرش درخواست، دو طرف می‌توانند قوانین اتاق (ساعت سکوت، برنامه نظافت، قانون مهمان و هزینه‌های مشترک) را ثبت و ویرایش کنند.
- 🛡️ **اعتماد و ایمنی (Trust & Safety):** نشان آبی **تأیید دانشجویی** توسط ادمین، قابلیت **گزارش تخلف** و **بلاک کردن کاربر**.
- 👑 **پنل مدیریت ادمین:** آمار لحظه‌ای، جست‌وجو و مدیریت وضعیت/نقش کاربران و بررسی گزارش‌های تخلف.
- 📱 **آماده نصب روی موبایل (PWA):** پشتیبانی کامل از حالت روشن و تاریک 🌗، تایپوگرافی وزیرمتن و نصب به‌عنوان وب‌اپلیکیشن.

---

## 🏗️ معماری پروژه

پروژه از معماری **لایه‌بندی‌شده** با جداسازی کامل منطق خالص دامنه (`src/domain/`) از رابط کاربری و سرور پیروی می‌کند:

```mermaid
flowchart LR
  subgraph Client["🎨 فرانت‌اند (React + Vite + Tailwind v4)"]
    UI["Features UI (Auth / UserPanel / AdminPanel)"]
    Domain["Pure Domain (compatibility / quiz / roommates)"]
    API["Typed API Client (src/api/client.ts)"]
    UI --> Domain
    UI --> API
  end

  subgraph Server["⚙️ بک‌اند (Express 5 + Node 24)"]
    Routes["API v1 + Rate Limiter (server/app.mjs)"]
    Auth["JWT + bcryptjs"]
    DB["SQLite (server/db/database.mjs)"]
    Routes --> Auth
    Routes --> DB
  end

  API -- "/api/v1/* (JSON Envelope)" --> Routes
```

### ساختار پوشه‌ها

| مسیر | توضیح |
|---|---|
| `src/domain/` | منطق خالص دامنه (محاسبه هم‌خوانی، آزمون لیکرت، فیلتر و رتبه‌بندی) بدون وابستگی به React/شبکه |
| `src/api/` | کلاینت HTTP تایپ‌شده با قالب یکتای پاسخ و مدیریت خطا (`ApiError`) |
| `src/features/` | ماژول‌های رابط کاربری: `auth/`، `profile/`، `roommates/`، `user/` و `admin/` |
| `server/` | سرور Express 5، میان‌افزار احراز هویت JWT، Rate Limiter و پایگاه داده `node:sqlite` |
| `tests/` | تست‌های واحد و یکپارچه‌سازی با Vitest (۲۲ تست فعال) |
| `docs/` | مستندات معماری (`adr/`، `constitution.md`، `contract.md`) و چک‌لیست انتشار |

---

## 🚀 راه‌اندازی سریع (توسعه محلی)

### پیش‌نیازها
- **Node.js 24+** (برای پشتیبانی بومی از `node:sqlite`)
- **npm**

### نصب و اجرا
```bash
# ۱. دریافت مخزن و نصب وابستگی‌ها
git clone https://github.com/nonnoqteh/hamotaghi.git
cd hamotaghi
npm install

# ۲. اجرای سرور بک‌اند (پورت 3001)
npm run dev:server

# ۳. در یک ترمینال دیگر: اجرای فرانت‌اند (پورت 5173)
npm run dev
```

سپس مرورگر را روی `http://localhost:5173/` باز کنید 🎉

> 🔑 **حساب مدیر پیش‌فرض برای تست محلی:**  
> نام کاربری: `admin` | رمز عبور: `Admin1234!`  
> *(برای تست دانشجویی می‌توانید حساب جدید بسازید یا از حساب‌های نمونه مثل `mahdi_k` با رمز `Student1234!` استفاده کنید.)*

---

## 🧪 تست و بررسی کیفیت کد

```bash
npm run build        # 🏗️ بیلد نهایی TypeScript + Vite + PWA
npm run lint         # 🧹 بررسی ESLint روی فرانت‌اند و سرور
npm run typecheck    # 🔎 بررسی سخت‌گیرانه تایپ‌ها
npm run test         # ✅ اجرای کامل ۲۲ تست Vitest
npm run mutate       # 🧬 تست جهش (Stryker) روی منطق دامنه
```

---

## 🐳 استقرار نهایی (Production & Docker)

در محیط Production، تنظیم متغیر `JWT_SECRET` (حداقل ۱۶ کاراکتر تصادفی) **اجباری** است؛ سرور به‌طور خودکار از بالا آمدن با کلید پیش‌فرض جلوگیری می‌کند.

### روش ۱: Docker Compose (پیشنهادی)
```bash
# ۱. ساخت فایل .env و قرار دادن کلید امن
echo "JWT_SECRET=your-very-strong-random-secret-key" > .env

# ۲. بیلد و اجرای کانتینر
docker compose up -d --build
```
اپلیکیشن روی `http://localhost:3001` اجرا می‌شود و دیتابیس SQLite به‌صورت پایدار در `./data` ذخیره خواهد شد.

### روش ۲: اجرای مستقیم با Node.js
```bash
npm run build
NODE_ENV=production JWT_SECRET="your-very-strong-random-secret-key" npm start
```

---

## 🔌 خلاصه مسیرهای API (`/api/v1`)

- `GET /api/v1/health` — بررسی سلامت سرویس
- `POST /api/v1/auth/register` و `POST /api/v1/auth/login` — ثبت‌نام و ورود (دارای Rate Limiter)
- `GET` / `PUT /api/v1/profile/me` — مشاهده و ویرایش پروفایل سبک زندگی
- `GET /api/v1/roommates` — لیست هم‌اتاقی‌ها با فیلتر و صفحه‌بندی (`gender`, `dormitory`, `nonSmokingOnly`, `limit`, `offset`)
- `POST` / `GET` / `PATCH /api/v1/requests` — ارسال (با پیام معرفی)، مشاهده و پذیرش/رد درخواست
- `GET` / `PUT /api/v1/requests/:id/agreement` — توافق‌نامه قوانین اتاق برای درخواست‌های تأییدشده
- `POST /api/v1/reports` و `POST` / `DELETE /api/v1/blocks` — گزارش تخلف و بلاک کردن کاربر
- `GET /api/v1/admin/*` و `PATCH /api/v1/admin/*` — آمار، مدیریت/تأیید کاربران و بررسی گزارش‌ها (مختص ادمین)

---

## 📄 مجوز

منتشرشده تحت مجوز **MIT** — جزئیات در فایل [LICENSE](LICENSE).
