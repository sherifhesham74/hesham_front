# Hesham Sultan — مشروع موحّد (Frontend + Backend في خدمة واحدة على Render)

# Hesham Sultan — merged project (React frontend + Express/Mongoose API in one Render service)

## البنية / Structure

```
hesham-merged/
├── client/            # React 18 (Create React App) — الواجهة
│   ├── public/
│   ├── src/
│   │   ├── api.js     # axios instance + resolveImage() — baseURL من REACT_APP_API_URL أو "" (same-origin)
│   │   ├── App.js     # Stripe يُفعَّل فقط عند وجود REACT_APP_STRIPE_KEY
│   │   └── components/
│   └── .env.example
├── server/            # Express 4 + Mongoose — الـ API
│   ├── index.js       # نقطة الدخول: /api/health + كل المسارات القديمة + خدمة client/build
│   ├── config/cloudinary.js   # إعدادات Cloudinary من متغيرات البيئة فقط
│   ├── utils/imageUpload.js   # resolveImage(): ملف FormData / base64 / رابط جاهز
│   ├── routes/        # users, admins, carsshops, newcars, newwcars, usedcars,
│   │                  # useddcars, schools, maintains, accessShops, accessories
│   ├── models/ controllers/ middleware/   # multer -> server/uploads
│   └── uploads/.gitkeep
├── package.json       # scripts: build / start / dev / install-all
├── render.yaml        # خدمة ويب واحدة على Render
├── .env.example       # كل المتغيرات المطلوبة (بدون أي أسرار حقيقية)
└── MERGE_REPORT.md    # تقرير الدمج الكامل: ما تم تغييره وما بقي عليك
```

## التشغيل محليًا / Run locally

```bash
npm run install-all   # تثبيت اعتماديات server + client
npm run dev           # server على 5000 + client على 3000 (proxy إلى 5000)
# أو للإنتاج محليًا:
npm run build         # يبني client/build
npm start             # node server/index.js — يخدم الـ API والواجهة معًا
```

الـ API يعمل بدون قاعدة بيانات (يبدأ ويرد على `/api/health` بـ `db: disconnected`)،
لكن مسارات البيانات ترجع خطأ حتى تضبط `MONGO_URI`.

## النشر على Render / Deploy on Render

1. ارفع هذا المجلد إلى GitHub (تأكد أن `.env` و `node_modules/` و `client/build/` غير مرفوعة).
2. في Render: **New → Web Service → من الريبو**، أو استخدم `render.yaml` (Blueprint).
3. `Build Command: npm run build` — `Start Command: npm start` (موجودة في `render.yaml`).
4. في **Environment** اضبط المتغيرات من `.env.example` — وأهمها:
   `MONGO_URI` ، `JWT_SECRET` ، `CLIENT_URL` (رابط الخدمة نفسه)،
   واختياريًا `CLOUDINARY_*` و `STRIPE_SECRET_KEY` / `REACT_APP_STRIPE_KEY`.
5. **أعد توليد كل الأسرار القديمة** (انظر MERGE_REPORT.md): كلمة سر MongoDB و Cloudinary
   كانت مكتوبة داخل الكود، ويجب اعتبارها مسرّبة وتغييرها.

## ملاحظات مهمة / Notes

- مسارات الـ API كما هي بدون بادئة `/api` (توافق خلفي): `/newcars` ، `/users/login` …
  الواجهة تناديها بمسارات نسبية (same-origin)، و `REACT_APP_API_URL` اختياري
  فقط لو الـ API على نطاق مختلف.
- `carsshops/login` و `/cart` و `/payments` **لم تكن موجودة أصلًا في الـ backend**:
  `/cart` يرد `[]`، و `/payments` يرد `501` حتى تُنفَّذ Stripe.
  تسجيل دخول معارض السيارات غير مفعّل لأن موديل `cars_shop` لا يحوي بريد/كلمة سر.
- `newwcars` و `useddcars` موديلات مكررة من `newcars` / `usedcars` لكنها **مستعملة فعلًا**
  في لوحة التحكم (`admin6` / `admin7` / `dashboard`)، فبقيت كما هي ولم تُحذف.
- الصور: روابط Cloudinary الكاملة تُعرض كما هي، وأسماء الملفات المحلية تُعرض
  من `/uploads/...` عبر `resolveImage()` في `client/src/api.js`.
