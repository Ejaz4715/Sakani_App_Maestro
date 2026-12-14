# ملخص العمل: suite الـ Register of interest (SAKANI-1872)

التاريخ: 5 → 9 ديسمبر 2026 · التطبيق: `fi.iwa.sakani` نسخة 4.8.1 (PRE-4.8.1-1361) · الجهاز: Pixel_8 emulator

## 1. الهدف

بناء اختبارات Maestro لميزة **Register of interest** (Account → Preferences → Registered interest / Preference form)
تحت ticket **SAKANI-1872**، على نفس convention باقي الـ services في المشروع.

## 2. اللي اتعمل

الفولدر: `.maestro/services/register-interested/`

| TC | الملف | السيناريو | يكتب بيانات؟ |
|---|---|---|---|
| SAKANI-1872-TC-001 | `register-interested-view-list.yaml` | عرض قايمة الـ Registered interest | لا |
| SAKANI-1872-TC-002 | `register-interested-filter-by-category.yaml` | الفلترة بـ Mega projects / Projects / Brokers / Developers | لا |
| SAKANI-1872-TC-003 | `register-interested-cancel-remove.yaml` | Cancel في وضع الحذف لا يغيّر القايمة | لا |
| SAKANI-1872-TC-004 | `register-interested-remove-item.yaml` | حذف الـ registered interest | **نعم** (`writes-data`) |
| SAKANI-1872-TC-005 | `register-interested-submit-preference-form.yaml` | إرسال الـ Preference form | **نعم** (`writes-data`) |
| SAKANI-1872-E2E-001 | `register-interested-e2e.yaml` | login مرة واحدة ← TC-001 ← TC-002 ← TC-003 ← TC-005 | **نعم** (`writes-data`) |

- الـ E2E **لا يحتوي TC-004** عمداً، لأنه يمسح "Murcia complex project" اللي TC-002 وTC-003 والـ E2E نفسه محتاجينه.
- بعد خطوة Cancel-remove يضغط الـ E2E على Account مباشرة؛ الضغط يرجّع لصفحة Preferences، فالـ flow يضغط
  "Preferences" فقط لو "Preference form" مش ظاهر.
- subflow واحد مشترك للمجموعة: `subflows/open-registered-interest.yaml`.
- `README.md` داخل الفولدر يوثّق الـ suite.
- تنظيف: اتمسحت ملفات مؤقتة وغير مستخدمة (`_tmp-login-check.yaml`, `register-intrest.yaml`, `dismiss-anr.yaml`,
  `anr-watcher.js`).

## 2.1 الـ login

- `.maestro/subflows/login.yaml` (نسخة 4.7.6) **لم يتغيّر**، لأنه مبني على واجهة 4.7.6 ومستخدم في باقي الـ services.
- أُضيف ملف جديد بجواره: `.maestro/subflows/login-4-8-1.yaml`، ويستخدم `clear-overlays.yaml` المشترك بدل تكرار
  منطق Skip / Don't allow / شاشات ما بعد الدخول.
- الفرق بين الواجهتين: في 4.8.1 لا يوجد "Login / Sign up" ولا "Hello, name"، والدخول من تاب Account ← Log in،
  والتابات 5 ("Account Tab 5 of 5").
- **ANCHOR**: متغيّر بيتبعت لـ `clear-overlays.yaml`، وهو النص اللي ينضّف الـ overlays لحد ما يظهر ثم يقف
  (حد أقصى 26 دورة). هنا: `Account (Tab 5 of 5)`.

## 3. النتايج

| Run | النتيجة |
|---|---|
| E2E-001 (مرتين) | PASS |
| TC-001 (منفرد، بعد مسح الـ history) | PASS |
| TC-005 (منفرد) | PASS |
| الـ suite عبر الـ runner، `5 passed, 0 failed, 0 blocked` | TC-003 ✔ · TC-002 ✔ · TC-004 ✔ · TC-005 ✔ · TC-001 ✔ |

الـ dashboard: `report-dashboard/dashboard.html` (النتايج المدموجة في `test-results/merged-results.json`).

## 4. مشاكل حصلت وحلولها

| المشكلة | السبب | الحل |
|---|---|---|
| الـ run يتوقف في النص | الـ Maestro driver على الـ emulator يموت (`gRPC UNAVAILABLE`) | `adb shell am force-stop dev.mobile.maestro` + `adb forward --remove-all` قبل كل run |
| الـ login يفشل بعد Confirm | الـ emulator **بدون إنترنت فعلي** (3G مع علامة تعجب، `ping` فاشل)، فـ Nafath ما ردّتش | التأكد من `adb shell ping google.com` قبل التشغيل |
| الـ runner يتخطّى كل الـ TCs (`UNRESOLVED`) | خطوة `services-session.yaml` (تجهيز الـ runner) تستخدم `login.yaml` القديم وتفشل على 4.8.1 | تشغيل الـ runner بـ `--no-session-setup` |
| Maestro Studio يقفل الـ sessions | lock على `~/.maestro/sessions` | إغلاق Studio قبل التشغيل |
| بطء الـ login | `clear-overlays.yaml` يفحص ~12 شرط في كل دورة + انتظارات 3–5 ثواني + موافقة Nafath 1–3 دقايق | لم يُعدَّل (الملف مشترك)؛ خيار مفتوح |

## 5. طرق التشغيل

**TC واحد (بدون dashboard):**
```bash
maestro test .maestro/services/register-interested/register-interested-view-list.yaml
```

**الـ suite كلها (5 TCs، كل واحد لوحده) + dashboard:**
```bash
node report-dashboard/run-and-report.js --service register-interested --include-tags functional --include-e2e --yes-i-understand-this-changes-business-data --no-session-setup
```
- الـ runner **يكمّل** باقي الـ TCs لو واحد فشل؛ لا يوقف.
- الـ E2E خارج هذا الأمر لأن tag `functional` غير موجود عليه.
- كل TC يعمل `launchApp` مع `clearState: true`، فلا حاجة لقفل التطبيق يدوياً.

**قبل أي تشغيل:** إغلاق Maestro Studio، التأكد من إنترنت الـ emulator، وعدم لمس الشاشة أثناء الـ run.

## 6. تحذيرات على البيانات (حساب 1119880072 على PRE)

- TC-004 **يمسح** "Murcia complex project" ← سجّله يدوياً قبل أي تشغيل لـ TC-002 / TC-003 / E2E.
- TC-005 والـ E2E **يحفظان** الـ Preference form (Bedroom "5") على الحساب.
- آخر تشغيل للـ suite شغّل TC-004، فـ Murcia **محذوف حالياً** ما لم يُسجَّل يدوياً.

## 7. مخاطر معروفة

- `clear-overlays.yaml` يقفل الـ coach sheet بـ `back`، وده قد يخرج من التطبيق على 4.8.1 (لم يظهر في الـ runs الناجحة).
- نص "Account" موجود خلف الـ overlay، فالـ ANCHOR قد يُستوفى مبكراً.
- TC-002 وTC-003 يعتمدان على بيانات الحساب (Murcia).
- `health-check` موجود على TC-001 فقط (سؤال مفتوح: هل يُضاف لـ TC-002 / TC-003 مثل باقي الـ services؟).
- لم يتحقق تشغيل TC-002 وTC-003 بعد تسجيل Murcia يدوياً بالـ runner بعد حذفه؛ نجحا في آخر تشغيل قبل TC-004.

## 8. النقاط المفتوحة

1. تسجيل Murcia يدوياً بعد TC-004.
2. قرار تعديل `clear-overlays.yaml` لتسريعه (مشترك مع باقي الـ services).
3. إضافة `health-check` لـ TC-002 / TC-003؟
4. الـ commit: الفرع `12-06-2026` موجود والملفات الجديدة (`register-interested/`، `.maestro/subflows/login-4-8-1.yaml`،
   هذا الملف) **لم يُعمل لها commit**.
