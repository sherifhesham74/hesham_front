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

## قاعدة البيانات — لازم تتعمل على Render / Database checklist

السيرفر لا يستطيع الاتصال بأي قاعدة بيانات من هنا: لا يوجد `MONGO_URI`
حقيقي في الكود (القديم كان مسرّبًا ويجب تدويره)، ولا وصول إلى Render/Atlas من هنا.
على Render افعل هذه الثلاثة:

1. **`MONGO_URI`** — في Atlas: Database Access ← غيّر كلمة سر مستخدم قاعدة
   البيانات (القديمة مسرّبة) ← Database ← Connect ← Drivers ← انسخ رابط الاتصال
   الجديد وضعه في Render → Environment → `MONGO_URI`.
2. **Network Access في Atlas** — أضف `0.0.0.0/0` (Allow access from anywhere)،
   وإلا لن يصل خادم Render إلى Atlas أبدًا.
3. **التحقق** — افتح `https://hesham-sultan.onrender.com/api/health`:
   `db: "connected"` تعني أن كل شيء يعمل؛ `db: "disconnected"` تعني أن
   `MONGO_URI` غير مضبوط أو أن Network Access يمنع الاتصال. صفحة
   `/cassation-memos` تعرض نفس التحذير بوضوح عندما تكون قاعدة البيانات
   غير متصلة.

رفع الملفات يعمل بدون Cloudinary: عند غياب مفاتيح Cloudinary يُحفظ الملف
محليًا في `server/uploads/` ويُعرض من `/uploads/...`.

## خريطة الروابط / URL map (الجديد ← القديم)

كل الروابط القديمة ما زالت تعمل (تحويل تلقائي للجديد).

| الصفحة | الرابط الجديد | الرابط القديم |
|---|---|---|
| مذكرات النقض | `/cassation-memos` | `/admin` |
| أحكام النقض | `/cassation-judgments` | `/admin2` |
| الحفظ | `/archive` | `/admin3` |
| سجل القضايا | `/cases-register` | `/admin4` |
| جدول الجلسات | `/hearings-schedule` | `/admin5` |
| سجل الموكلين | `/clients-register` | `/admin6` |
| سجل التوكيلات | `/powers-of-attorney` | `/admin7` |
| إضافة ملف | `/add-file` | `/dashboard` |
| التشريعات | `/legislations` | `/cars` |
| تفاصيل تشريع | `/legislation/:id` | `/cardetails/:id` |
| مبادئ وأحكام | `/principles-judgments` | `/accessories` |
| تفاصيل مبدأ | `/principle/:id` | `/accessorydetails/:id` |

| الـ API | الاسم الجديد | الاسم القديم |
|---|---|---|
| مذكرات النقض (مدمجة) | `GET /memos` | `GET /newcars` + `GET /usedcars` |
| أحكام النقض | `/judgments` | `/usedcars` |
| الحفظ | `/archive` | `/maintains` |
| سجل القضايا | `/cases` | `/schools` |
| جدول الجلسات | `/hearings` | `/accessories` |
| سجل الموكلين | `/clients` | `/useddcars` |
| سجل التوكيلات | `/powers` | `/newwcars` |

لم تُغيَّر أسماء الريبو على GitHub ولا اسم الخدمة على Render.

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
