/* ============================================================
   إعدادات Firebase — الملف الوحيد اللي بيتعدّل
   ------------------------------------------------------------
   المشروع: eleman-nuts (Firebase Console ← Project settings)
   القيم دي بتاعة الويب app بتاع المشروع.
   ------------------------------------------------------------
   ملاحظة: UID حساب الأدمن مش هنا — مكانه في ملف firestore.rules
   (المتغير adminUid) وده اللي بيحمي الكتابة على الداتا.
   ============================================================ */

window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyAvo7r2t1lGR72Nw7v7HaDi_meXzVWj9q0",
  authDomain: "eleman-nuts.firebaseapp.com",
  projectId: "eleman-nuts",
  storageBucket: "eleman-nuts.firebasestorage.app",
  messagingSenderId: "562391457346",
  appId: "1:562391457346:web:5cc061b320eb4c287517db",

  /* أول ما تضيف أصنافك من لوحة التحكم، خليها false
     (وهي true معناها: لو قاعدة الأصناف فاضية، الموقع يعرض بيانات تجريبية) */
  useDemoWhenEmpty: true
};
