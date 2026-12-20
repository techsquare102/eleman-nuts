# محمصات الإيمان — E1 Eman Nuts

موقع البراند (صفحة عامة) + لوحة تحكم للأصناف.

- الصفحة العامة: `index.html`
- الستايل: `style.css`
- منطق الموقع (السلة + طلب واتساب): `app.js`
- إعدادات Firebase: `firebase-config.js` ← الملف الوحيد اللي بيتعدّل
- قواعد Firestore: `firestore.rules`

الموقع كله HTML/CSS/JS عادي: **مفيش أي مكتبة خارجية ولا خطوط من النت**،
فبيفتح بسرعة وبيشتغل حتى لو النت ضعيف.

## 1) صور المنتجات

- حط الصور في فولدر `images/` في نفس الريبو (مثال: `images/cashew.jpg`).
- وبعدين في لوحة التحكم حط في خانة «رابط الصورة»: `images/cashew.jpg`
  (أو أي لينك صورة كامل يبدأ بـ `https://`).
- لحد ما تحط صورة، الكارت بيظهر بشكل أنيق بلون القسم بدل الصورة.

## 2) ربط Firebase (خطوة بخطوة)

1. اعمل مشروع جديد على https://console.firebase.google.com
2. **Authentication** ← Sign-in method ← فعّل **Email/Password**.
   وبعدين Users ← **Add user** واعمل إيميل وباسورد للأدمن.
3. **Firestore Database** ← Create database (Production mode).
4. **Project settings** ← Your apps ← Web app (`</>`) ← انسخ `apiKey` و `projectId`
   وحطهم في `firebase-config.js`.
5. من Firestore ← Rules ← الصق محتوى `firestore.rules` (بعد ما تحط الـ UID بتاع الأدمن)
   واضغط Publish.
   الـ UID موجود في Authentication ← Users ← عمود User UID.

بعد الخطوات دي، أي تعديل من لوحة التحكم بيظهر على الموقع فورًا.

## 3) الأسعار

الأسعار اللي في `app.js` (قسم `DEMO`) **بيانات مؤقتة** للعرض،
وبتتغيّر من لوحة التحكم أو من Firestore. راجعها قبل ما تعمل share للموقع.

## 4) تشغيل محلي

الموقع ملفات ستاتيك — افتح `index.html` في المتصفح مباشرة،
أو من الطرفية:

```bash
python3 -m http.server 8080
```
