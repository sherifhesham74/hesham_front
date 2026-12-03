# MERGE_REPORT — دمج hesham_front-main + hesham_backend-main

**النتيجة:** مشروع واحد في `hesham-merged/` به `client/` (React 18 CRA) و `server/`
(Express 4 + Mongoose)، جاهز للنشر كخدمة ويب واحدة على Render عبر `render.yaml`.
**المصدر:** `hesham_backend-main/` (Express، PORT 5000) و `hesham_front-main/`
(React 18، react-scripts 5.0.1). لم يُعَد تصميم الواجهة، فقط إصلاحات الـ API.

## 1. ما تم دمجه / What was merged

- `hesham_front-main/` → `client/` (مع `public/` و `src/` و `package-lock.json` كما هي).
- `hesham_backend-main/` → `server/` (`index.js` هو نقطة الدخول، مع `routes/` و
  `models/` و `controllers/` و `middleware/`).
- ملفات جديدة في الجذر: `package.json` (scripts: `install-all` / `build` /
  `start: node server/index.js` / `dev` عبر concurrently، engines Node 20.x)،
  `render.yaml`، `.gitignore`، `.env.example`، `README.md`، وهذا التقرير.
- ملفات جديدة في الخادم: `server/config/cloudinary.js`، `server/utils/imageUpload.js`.
- ملفات جديدة في الواجهة: `client/src/api.js`، `client/.env.example`.

## 2. كل الملفات المعدَّلة / Files changed

**الواجهة (`client/src/`) — إزالة كل العناوين المكتوبة يدويًا:**
- `api.js` (جديد): axios instance بـ `baseURL = REACT_APP_API_URL || ""`،
  و `resolveImage()` للصور (رابط Cloudinary كما هو / ملف محلي → `/uploads/...`).
- كل ملفات `src/**/*.jsx` التي كانت تنادي `http://localhost:5000/...` (11 ملفًا،
  29 موضعًا) أو `https://hesham-backend.onrender.com/...` (لوحة التحكم وتسجيل
  الدخول، 8 ملفات): صارت مسارات نسبية (`/newcars` …) وتستعمل `api` بدل `axios`
  مباشرة. `footer.jsx`: روابط `localhost:3000/cars` → `/cars` و `/accessories`.
- `App.js`: `loadStripe()` يُستدعى فقط عند وجود `REACT_APP_STRIPE_KEY`،
  وإلا `stripePromise = null` (مقبول في `<Elements>`) بدل `loadStripe(undefined)`.
- `components/payment_page/payment.jsx`: حراسة `if (!stripe || !element)` برسالة
  "Stripe is not configured" قبل محاولة الدفع؛ و `/payments` صار نسبيًا.
- `components/{accessory_details/accdetails, carShop/carshop, car_details/carDetails,
  cart/cart, home_page/cards}.jsx`: صور `http://localhost:5000/${...}` صارت
  `resolveImage(...)` (تشمل صور المالك/المعرض الخام).
- `client/package.json`: الاسم `hesham-client` + `"proxy": "http://localhost:5000"`
  حتى تعمل المسارات النسبية في وضع التطوير (`npm start`).

**الخادم (`server/`) — إصلاحات حرجة:**
- `index.js` (أُعيد كتابته): أُضيف `const path = require('path')` (كان مستعملًا
  دون استيراد في الـ catch-all المكسور)، `PORT` من البيئة (افتراضي 5000)،
  `/api/health`، خدمة `client/build` ثابتة في الإنتاج، و SPA fallback
  `app.get('*')` **بعد** كل مسارات الـ API (القديم كان `app.get('/*')` يشير
  إلى `path/to/your/index.html` غير الموجود ويبتلع الـ API)، CORS مقيَّد بـ
  `CLIENT_URL` (أو `localhost:3000` في التطوير) بدل `cors()` المفتوح، واتصال
  MongoDB غير حاجب: بدون `MONGO_URI` يبدأ الخادم ويحذّر فقط.
- كل مسارات `routes/*.js` التسعة التي ترفع صورًا (accessories، accessories_shop،
  cars_shop، carsnew، carsneww، carsused، carsusedd، maintain، schools):
  أُزيلت كتل `cloudinary.config()` المكتوبة يدويًا وصارت تستعمل
  `config/cloudinary.js`؛ واستُبدل معالج POST المكسور بمعالج async يستعمل
  `resolveImage(req)` — يقبل ملف FormData (`req.files.image` من لوحة التحكم)،
  أو base64/data-URL، أو رابطًا جاهزًا، ويحفظ المنشور حتى بدون Cloudinary.
- `middleware/multer.js`: الوجهة `server/uploads/` (تُنشأ تلقائيًا)، أسماء ملفات
  معقَّمة، حد 10MB، صور فقط. `server/uploads/.gitkeep` جديد.
- `middleware/authMiddleware.js`: أُعيد كتابته — السر من `JWT_SECRET`/`SECRET`
  بدل `"hardcoded JWT secret"` المكتوبة يدويًا، ويرجع `401 JSON` بدل `res.redirect("/login")`.
- `controllers/*.js`: `createToken` يستعمل `JWT_SECRET || SECRET` ويرمي خطأً واضحًا
  إن لم يُضبط السر (قبلها كان `jwt.sign` بسر `undefined`).
- `models/carsnew.js` و `carsneww.js`: أُزيل `const { array } = require("../middleware/multer")`
  (غير موجود). `models/cars_shop.js`: أُزيل استيراد `webidl-conversions` (ليست
  ضمن الاعتماديات). `models/*`: أُضيف `const` مفقود؟ لا — بقيت كما هي.
- `routes/user.js`: معالج POST كان ينهار بـ `file.filename` عند عدم رفع ملف؛
  صار `req.file ? req.file.filename : req.body.image || null` مع `try/catch`.
- `routes/*.js`: كتل `catch` في `GET /:id` كانت ترجع `res.json(post)` حيث `post`
  غير معرّف داخل الـ catch (ReferenceError) — صارت `500 { error }`. (مسار
  النجاح `res.json(post)` لم يُمس.)
- `server/index.js`: مسارات لم تكن موجودة أصلًا لكن الواجهة تناديها:
  `GET /cart` → `[]`، `DELETE /cart/:id` → `{ok:true}`، `POST /cart` → `501`،
  `POST /payments` → `501` (Stripe غير مُنفَّذ في الخادم)، و 404 JSON لأي طلب
  غير-GET غير مطابق (بدل HTML).
- `server/package.json`: الاسم `hesham-server`، scripts (`start`/`dev`)،
  engines Node 20.x، و **`bcrypt` (native) → `bcryptjs` (pure JS، نفس الـ API)**
  لأن bcrypt بلا prebuilds لـ Node 22/24 ويفشل بناؤه غالبًا — وكل
  `require("bcrypt")` في `models/` و `controllers/` صار `bcryptjs`.

## 3. الأسرار المُزالة / Secrets removed (⚠️ اعتبرها مسرّبة وغيّرها)

- رابط MongoDB Atlas كاملًا مع اسم المستخدم وكلمة السر (`mongodb://<user>:<password>@...` — credentials removed, must be rotated)
  من `index.js` → صار `process.env.MONGO_URI` فقط، ولا يوجد أي URI حقيقي في المشروع.
- مفاتيح Cloudinary (`cloud_name` / `api_key` / `api_secret`) كانت مكررة في **9 ملفات
  routes** → صارت من `CLOUDINARY_*` في البيئة فقط.
- سر JWT المكتوب يدويًا `"hardcoded JWT secret"` في `authMiddleware.js` → من البيئة.
- كود Stripe المُعلَّق في `index.js` القديم أُزيل؛ الدفع معطَّل صراحةً حتى تُضبط
  `STRIPE_SECRET_KEY` / `REACT_APP_STRIPE_KEY` ويُنفَّذ `/payments` في الخادم.
- لا توجد أسرار في المشروع المدمج (تم التحقق بـ grep عن القيم القديمة: نظيف).
- **المطلوب منك فورًا:** غيّر كلمة سر مستخدم MongoDB، وأعد توليد مفاتيح Cloudinary
  (API key/secret)، لأنها كانت في كود أُرسل/نُشر سابقًا.

## 4. ما لم يُحذف عمدًا / Deliberately kept

- كل المسارات الأصلية محفوظة بنفس أسمائها وبدون بادئة `/api` (توافق خلفي).
- `newwcars` / `useddcars` موديلات مكررة من `newcars` / `usedcars`، لكن الواجهة
  تستعملها فعلًا (`admin6` → `/useddcars`، `admin7` → `/newwcars`، و `dashboard`
  ينشر فيها)، فبقيت مساراتها وموديلاتها كما هي.
- `carsshops/login` و `accessShops` login/signup: تسجيل دخول معارض السيارات
  مُعلَّق في الكود الأصلي لأن موديل `cars_shop` لا يحوي حقول بريد/كلمة سر ولا
  دوال `signup`/`login`؛ و `accessories_shop` يستدعي `signup`/`login` معلَّقة
  في موديله — هذه المسارات سترد خطأ وقت التشغيل، ولم أخترع لها منطقًا.
  (انظر "ما بقي عليك" أدناه.)

## 5. التحقق / Verification — تم بعد موافقة المستخدم (2026-12-03)

- `node --check` على كل ملفات `server/`: **سليم**.
- `npm install` في `server/`: **نجح** (261 حزمة، bcryptjs بدل bcrypt).
- `npm install --legacy-peer-deps` في `client/`: **نجح** (2572 حزمة، تحذيرات deprecation فقط).
- `npm run build` في `client/`: **فشل أول مرة ثم نجح بعد إصلاحين** (انظر أدناه) — خرج:
  `File sizes after gzip: 172.95 kB main JS, 34.79 kB CSS`، و `build/index.html` موجود.
  - الإصلاح 1: الكود كان يستدعي `resolveImage(...)` في 5 ملفات دون استيرادها
    (`accdetails.jsx`, `carshop.jsx`, `carDetails.jsx`, `cart.jsx`, `cards.jsx`) —
    أُضيف `import api, { resolveImage } from "../../api";`.
  - الإصلاح 2: `nav.jsx` كان فيه سطور `// <img .../>` داخل JSX (تعليق JS غير صالح
    داخل JSX) — حُذفت السطور المعلَّقة الثلاثة.
  - الإصلاح 3 (وقائي لـ Render): سكربت بناء الواجهة صار
    `CI=false react-scripts build` لأن Render يضبط `CI=true` فيحول تحذيرات
    ESLint القديمة (متغيرات غير مستخدمة) إلى فشل بناء؛ أُعيد البناء مع
    `CI=true` في البيئة و**نجح**.
  - تحذيرات ESLint المتبقية (متغيرات غير مستخدمة، `href`، إلخ) قديمة ولم تُمس.
- **Smoke test للخادم** (`PORT=5000 NODE_ENV=production node server/index.js`، بدون
  `MONGO_URI` — كما سيكون قبل ضبط المتغيرات على Render):
  - `GET /` → **200 text/html** — صفحة React (SPA) تُقدَّم من `client/build`.
    (أُصلح خطأ كان يجعل `/` يرد JSON بدل الصفحة: معالِج `/` كان قبل static middleware.)
  - `GET /api/health` → **200** `{"ok":true,"status":"ok","db":"disconnected","uptime":3}`.
  - `GET /cars` (مسار SPA) → **200 text/html**.
  - `GET /cart` → **200** `[]`.
  - `POST /nope` → **404** `{"error":"Not found: /nope"}` (JSON لا HTML).
  - `GET /newcars` بدون DB → **200 `{}` في 0.007 ثانية** (خطأ مونغوز يُعاد كـ JSON فارغ —
    سلوك route الأصلي `res.json(error)`؛ لم يُغيَّر).
  - **مشكلة وُجدت وأُصلحت أثناء التيست:** بدون DB كانت طلبات البيانات تعلّق إلى الأبد
    لأن Mongoose يخزّن الاستعلامات (buffering) بلا اتصال؛ أُضيف
    `mongoose.set("bufferCommands", false)` في `server/index.js` فصارت تفشل فورًا.
    أول `curl /newcars` قبل الإصلاح علّق أكثر من دقيقتين.
  - السيرفر أُوقف بعد التيست والبورت 5000 صار حرًا.
- **الـ zip:** أُنشئ `hesham-merged.zip` بعد حذف `client/build/` و `node_modules/`
  من `client/` و `server/`، ويحتوي مجلد `hesham-merged/` فقط (بلا `node_modules` أو
  `build/` أو `.env` أو `.git`).
- لم يُختبر: اتصال بقاعدة بيانات حقيقية (لا توجد بيانات اعتماد صالحة بعد إزالة
  الـ URI المسرّب)، ولا Cloudinary ولا Stripe — يلزم ضبطها على Render أولًا.

## 5b. إعادة التصميم / Visual redesign (2026-12-03)

الموقع في الحقيقة موقع محاماة عربي (هشام سلطان | المحامي بالنقض)، لا معرض
سيارات على الصفحة الرئيسية — لذلك التصميم الجديد بهوية مكتب محاماة عصرية،
ولم يتغيّر أي محتوى أو رابط أو مسار (routes)، فقط الشكل.

**الوضع قبل التصميم (من فحص الكود + فحص بصري للموقع الحي):**
- عنوان التبويب "React App"، ولا يوجد شعار في الهيدر.
- الهيرو كان carousel بـ react-slick بخلفيات Facebook CDN ميتة (لا صورة تظهر
  أبدًا) وأزرار Previous/Next لا تعمل — يظهر شريط وردي شاحب فارغ ثم لوحة كحلية.
- قسم الخدمات كتلة كحلية فارغة ضخمة فيها بطاقتان صغيرتان فقط، وتحت كل عنوان
  يظهر حرفيًا `//` مع أيقونة صورة مكسورة 16×16.
- برتقالي صارخ (`orangered` / `#f29524` / `#fa6400`) في كل مكان، عناوين 70–80px
  بـ `!important`، بطاقات تتحول كلها للبرتقالي عند الـ hover، ظلال سوداء قاسية،
  Bootstrap 4 من CDN يتعارض مع Bootstrap 5 من npm، وjQuery محمّل بلا داعٍ.
- صناديق بعرض ثابت 400px وهوامش سالبة (`margin-left: -170px`) تسبب overflow
  أفقي على الموبايل، ولا يوجد سطر حقوق نشر في الفوتر.

**ما تغيّر — ملف بملف:**
- `client/src/theme.css` (جديد، ~25KB): نظام تصميم كامل يُستورد أخيرًا في
  `index.js` فيتغلب على كل CSS القديم. لوحة ألوان: كحلي `#0e1e3a`/`#16294d`/
  `#1e3a6e` + ذهبي `#c9a227`/`#e3b93c`، خلفية `#f5f6f9`، متغيرات للـ radius
  (12–20px) والظلال الناعمة، خط Cairo/Tajawal.
- `client/public/index.html`: `lang="ar"`، العنوان "هشام سلطان | المحامي
  بالنقض"، وصف عربي، `theme-color` كحلي، خطا Cairo/Tajawal من Google Fonts،
  **حُذف** Bootstrap 4 CDN وjQuery وFont Awesome 5 المكرر (بقي FA 6 فقط).
- `client/src/index.css` + `src/App.css`: قاعدة عربية حديثة، `overflow-x`
  ممنوع، إخفاء أي `<img src="">`، وحُذف boilerplate الـ CRA (شعار دوّار ولوحة
  داكنة بملء الشاشة).
- `src/components/home_page/carSlider.jsx`: أُلغي الـ carousel المكسور
  واستُبدل بهيرو ثابت — تدرّج كحلي + توهج ذهبي + شعار الميزان الذهبي
  (`public/logoo.png`، شفاف) + نفس النص والزر "رقم الهاتف" (tel:01000192918).
  لم يعد في الـ build أي مرجع لـ `scontent`/`fbcdn` (تحقق بـ grep = 0).
- `src/components/home_page/services.jsx`: حُذف السطران `// <img .../>`
  اللذان كانا يطبعان `//` ويعرضان صورة مكسورة. القسم ضُغط (padding أقل) والبطاقتان
  أكبر ومتوازنتين (flex، حتى 420px) مع hover رفع وظل.
- `src/components/nav.jsx`: شعار الميزان الذهبي بجانب الاسم، شريط sticky أبيض
  زجاجي (blur + ظل خفيف)، روابط بحجم معقول (1rem) مع حالة active ذهبية.
- `src/components/footer.jsx`: سطر حقوق نشر `© {سنة} هشام سلطان | المحامي
  بالنقض — جميع الحقوق محفوظة`، زر فيسبوك دائري ذهبي، والعناوين/الروابط بألوان
  متناسقة. بيانات التواصل كما هي دون تغيير.
- `src/components/home_page/newCard.jsx`: حُذف `<img src="">` الفارغ.
- التصميم العام في `theme.css`: أزرار موحدة (كحلي أساسي، ذهبي للـ hover والعكس
  للذهبي)، بطاقات بيضاء بزوايا 20px وظل ناعم وhover رفع بدون قلب برتقالي،
  صور `object-fit: cover` بارتفاع موحد، عناوين بـ `clamp()` متجاوبة، نماذج
  دخول/تسجيل/لوحة تحكم ببطاقات بيضاء وحقول بحواف 12px وحلقة تركيز ذهبية،
  جداول إدارية برأس كحلي وصفوف hover بلون ذهبي فاتح، سلة ودفع بنفس النظام،
  بانرات الصفحات الداخلية بتدرج كحلي وحد ذهبي سفلي، وإصلاح overflow الموبايل
  (البطاقات والـ Total والنماذج بعرض مرن، والصور المخفية غير الضرورية على الشاشات الصغيرة).

**التحقق بعد التصميم (2026-12-03):**
- `CI=false npm run build` في `client/`: نجح. CSS ‏37.89KB gzip (كان 34.79KB)،
  وJS ‏158.04KB gzip (كان ~173KB). كلاسات `hero__title` و`site-nav__logo`
  و`footer-copyright` وخط Cairo موجودة في الـ build، والعنوان الجديد في
  `build/index.html`، ولا مرجع لـ `scontent` في CSS/JS المبنيين.
- Smoke test محلي (PORT=5000، بدون MONGO_URI): `GET /` 200 HTML،
  `GET /cars` 200 HTML، `GET /api/health` 200 `{"ok":true,"db":"disconnected"}`.
- لم يُختبر بصريًا بلقطة شاشة (لا أداة لقطات متاحة) — التحقق من الـ build
  والـ CSS والـ smoke test فقط، والتصميم يُراجَع بصريًا بعد النشر.

**⚠️ مهم — لماذا لم يتغيّر شكل الموقع الحي بعد؟**
التغيير المحلي وحده لا يغيّر الرابط الحي أبدًا. لازم: `git push` للملفات
المحدَّثة إلى GitHub ← Render يعيد البناء تلقائيًا (أو Manual Deploy) ← انتظر
اكتمال الـ build ← افتح الرابط مع Hard Refresh (`Ctrl+Shift+R` / `Cmd+Shift+R`)
ومسح الكاش. إن ظهر الشكل القديم بعدها، فالسبب كاش المتصفح أو أن الـ Deploy
لم يكتمل بعد — راجع Deploy Logs في Render.

## 6. ما بقي عليك / Remaining for the user (Render)

اضبط في Render → Environment (أو `.env` محليًا من `.env.example`):
1. `MONGO_URI` — رابط Atlas جديد بمستخدم/كلمة سر جديدة.
2. `JWT_SECRET` — سلسلة عشوائية طويلة (أو اترك `generateValue` في `render.yaml`).
3. `CLIENT_URL` — رابط الخدمة على Render (مثل `https://hesham-sultan.onrender.com`).
4. اختياري: `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` /
   `CLOUDINARY_UPLOAD_PRESET` — بدونها تُحفظ المنشورات بلا صورة مستضافة.
5. اختياري: `STRIPE_SECRET_KEY` + `REACT_APP_STRIPE_KEY` — بدونها الدفع معطَّل،
   ويجب تنفيذ `/payments` في الخادم (الكود القديم كان مثالًا معلَّقًا فقط).
6. التحقق اكتمل محليًا (البناء + smoke test + zip). انشر `render.yaml` كـ Blueprint
   أو خدمة ويب يدوية بنفس الأوامر، ثم افتح `https://hesham-sultan.onrender.com/api/health`.
7. لاحقًا (اختياري): توحيد `carsnew`/`carsneww` و `carsused`/`carsusedd` بعد نقل
   البيانات، وإصلاح تسجيل دخول معارض السيارات بإضافة حقول بريد/كلمة سر ودوال
   `signup`/`login` في موديل `cars_shop` (و `accessories_shop`).

## 7. ملفات لم تُضمَّن / Excluded

- `node_modules/` و `client/build/` — حُذفت قبل إنشاء الـ zip (تُبنى على Render)،
  و `.gitignore` يستثنيها، وأي `.env` حقيقي (لا يوجد).

## 8. إصلاح صفحة /admin (مذكرات النقض) + قاعدة البيانات + أسماء الروابط (2026-12-03)

### 8a. لماذا كانت صفحة /admin بيضاء تمامًا (وليس مجرد جدول فارغ)
فحص بصري للموقع الحي أكد: الصفحة بيضاء بالكامل — لا عنوان ولا زر ولا نافبار
ولا فوتر. أي أن مكوّن Admin كان **يُسقط تطبيق React كله** (crash)، لا أنه
يرجع قائمة فارغة. الأسباب (مثبتة بتشغيل الكود):
- مع عدم اتصال قاعدة البيانات، `GET /newcars` كان يرجع `{}` عبر
  `res.json(error)` مع status ‏200. الكود القديم عمل `setnewcars({})` ثم
  `[...newcars]` — وهذا يرمي `TypeError: data is not iterable` ويسقط التطبيق.
- `car.color.toLowerCase()` يرمي `TypeError` عندما يكون `color` غير معرّف.
- فلتر `car.owner?._id === id` مع `/admin` بلا `:id` يجعل `id` غير معرّف
  فيكون الفلتر فارغًا دائمًا حتى لو وُجدت بيانات.
- `filteredCars !== []` دائمًا `true` و `filteredCars === []` دائمًا `false`
  (مقارنة هوية مصفوفات)، فحالة "لا توجد مذكرات" لم تظهر أبدًا.
- `navigate(/dashboard/${id})` كان يذهب إلى `/dashboard/undefined`.

### 8b. إصلاح /admin و Admin2–Admin7
- `client/src/components/dashboard_page/admin.jsx` أُعيد كتابته: يجلب
  `/newcars` **و** `/usedcars` معًا (`Promise.allSettled`)، وحالات تحميل
  وخطأ واضحة بالعربية، ويعرض **كل** المذكرات عندما لا يوجد `:id` في المسار،
  ويفلتر بالمالك فقط عند وجوده. البحث يطابق الاسم/الوصف/التاريخ بأمان
  (`?.` وحقول اختيارية)، وحالة الفراغ الصحيحة: "لا توجد مذكرات نقض بعد"
  أو "لا توجد نتائج مطابقة لبحثك" عند البحث. زر الإضافة يذهب إلى
  `/add-file` (أو `/add-file/:id` عند وجود id). رابط التحميل يستخدم
  `resolveImage()` فيعمل مع روابط Cloudinary ومع ملفات `/uploads/...`.
- `admin2.jsx`–`admin7.jsx`: نفس إصلاحات الفلتر والبحث الآمن وحالة الفراغ
  وزر الإضافة ونفس العناوين دون تغيير (أحكام النقض، الحفظ، سجل القضايا،
  جدول الجلسات، سجل الموكلين، سجل التوكيلات). Admin6 لم يكن فيه فلتر المالك
  أصلًا فأُضيف له نفس المنطق الآمن.
- كل ملفات admin: حماية `Array.isArray` على كل `response.data` قبل الدمج.

### 8c. قاعدة البيانات ورفع الملفات — تدقيق كامل للمسار
أخطاء حقيقية كانت تمنع حفظ أي مذكرة حتى مع اتصال قاعدة البيانات:
- **القاتل الأول — `owner: "undefined"`:** نموذج الإضافة في `/dashboard`
  (بلا `:id`) كان يرسل `formData.append("owner", undefined)` فيتحول إلى
  النص `"undefined"`، وخادم `POST /newcars` كان يحذف `owner` فقط عند
  `""`، فيفشل الحفظ بـ `Cast to ObjectId failed` (مثبت بتشغيل Mongoose).
  الإصلاح من الجهتين: النموذج لا يرسل `owner` إلا عند وجود id، والخادم
  يحذف `owner` عندما يكون فارغًا أو `"undefined"`/`"null"` أو ObjectId
  غير صالح — في كل مسارات POST.
- **الملف كان يُسقط بصمت:** `resolveImage` كان يرجع `null` عند غياب
  Cloudinary فيُحفظ المنشور بلا ملف مع رسالة نجاح. الآن عند غياب
  Cloudinary يُحفظ الملف محليًا في `server/uploads/` (data URL أو buffer)
  ويُرجع `/uploads/<name>`، وعند وجود Cloudinary يُرفع إليها كما قبل.
- **أخطاء مخفية:** كل `GET /` في المسارات كان يرجع `res.json(error)`
  (أي `{}` مع 200) عند الفشل — الآن `500 + []` للقوائم و
  `500 + {error}` للعنصر الواحد والحذف والتعديل. كل `POST` يرجع الآن
  `201 + المستند المحفوظ` (بعد `await save()`)، و`admin.js` كان
  `save()` بلا `await` فأُصلح. حقل `image` في النموذج Array فيُحفظ الآن
  كمصفوفة `[url]`. رسائل نجاح النموذج كانت تظهر حتى عند فشل الحفظ —
  الآن النجاح يظهر فقط بعد نجاح الطلب، والفشل يعرض رسالة خطأ واضحة.
- صفحة `/admin` (وكل صفحات admin) تعرض الآن حالة قاعدة البيانات من
  `/api/health`: عند `disconnected` يظهر "قاعدة البيانات غير متصلة -
  راجع MONGO_URI في إعدادات Render وتأكد من السماح لـ 0.0.0.0/0 في
  Network Access على Atlas".
- **لا يوجد `MONGO_URI` حقيقي في الكود أو الـ zip أو هذا التقرير.**
  المطلوب على Render (انظر README § قاعدة البيانات): `MONGO_URI` جديد
  بعد تدوير كلمة السر في Atlas، و Network Access ‏`0.0.0.0/0`، والتحقق
  عبر `/api/health` (`db: "connected"`).

### 8d. أسماء روابط نظيفة (القديم يعمل كتحويل)
الواجهة: `/cassation-memos` و `/cassation-judgments` و `/archive` و
`/cases-register` و `/hearings-schedule` و `/clients-register` و
`/powers-of-attorney` و `/add-file` و `/legislations` و `/legislation/:id`
و `/principles-judgments` و `/principle/:id` — والمسارات القديمة
(`/admin`…`/admin7` و `/dashboard` و `/cars` و `/cardetails` و
`/accessories` و `/accessorydetails`) تحوّل إليها تلقائيًا (`Navigate`).
روابط النافبار والفوتر والصفحة الرئيسية والدفع والسلة حُدّثت للأسماء
الجديدة. الـ API: `/memos` (مدمجة: newcars+usedcars) و `/judgments` و
`/archive` و `/cases` و `/hearings` و `/clients` و `/powers` بجانب
المسارات القديمة. لم تُغيَّر أسماء الريبو أو خدمة Render. الخريطة الكاملة
في README.
