/* ============================================================
   إعدادات Firebase — الملف الوحيد اللي بيتعدّل
   ------------------------------------------------------------
   خطوات بسيطة:
   1) اعمل مشروع على https://console.firebase.google.com
   2) Authentication ← Sign-in method ← Email/Password ← Enable
      وبعدين Users ← Add user (إيميل وباسورد الأدمن)
   3) Firestore Database ← Create database (Production mode)
      وبعدين Rules ← الصق محتوى firestore.rules
   4) Project settings ← Your apps ← Web app ← انسخ apiKey و projectId
      وحطهم تحت مكان القيم المؤقتة
   ------------------------------------------------------------
   لحد ما تحط القيم الحقيقية، الموقع بيشتغل ببيانات تجريبية
   من app.js ومش بيعمل أي طلب على النت.
   ============================================================ */

window.FIREBASE_CONFIG = {
  apiKey: "PUT_YOUR_API_KEY_HERE",
  projectId: "PUT_YOUR_PROJECT_ID_HERE"
};
