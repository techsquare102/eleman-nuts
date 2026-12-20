/* ============================================================
   كل التعامل مع Firebase هنا — app.js و admin.js مش عارفين حاجة عنه.
   نسخة الـSDK محلية في ./vendor/ (v12.11.0)، ولو أي ملف محلي مش
   موجود أو فشل تحميله بنقع على CDN بتاع جوجل فورًا.
   الموديولات بتتحمّل وقت الحاجة (dynamic import) مش قبل أول شاشة.
   ============================================================ */

const VERSION = '12.11.0';

const LOCAL = {
  app: './vendor/firebase-app.js',
  auth: './vendor/firebase-auth.js',
  fs: './vendor/firebase-firestore.js'
};
const CDN = {
  app: 'https://www.gstatic.com/firebasejs/' + VERSION + '/firebase-app.js',
  auth: 'https://www.gstatic.com/firebasejs/' + VERSION + '/firebase-auth.js',
  fs: 'https://www.gstatic.com/firebasejs/' + VERSION + '/firebase-firestore.js'
};

const CONFIG = window.FIREBASE_CONFIG || {};

/* تحميل مجموعة الموديولات: المحلي الأول، ولو فشل أي واحد نروح للـCDN بالكامل
   (كل الموديولات من مصدر واحد عشان مايتلخبطوش) */
let mods = null;
let modsPromise = null;
let source = 'local';

async function loadSet(where, needFs) {
  const app = await import(where.app);
  const auth = await import(where.auth);
  const fs = needFs ? await import(where.fs) : null;
  return { app, auth, fs };
}

function ensureMods(needFs) {
  if (mods && (!needFs || mods.fs)) return Promise.resolve(mods);
  /* لو محتاجين Firestore ومش متحمّل: لازم نبدأ تحميل جديد،
     لأن الـpromise القديم خلص بنسخة من غير fs. */
  if (!modsPromise || needFs) {
    modsPromise = (async () => {
      let set;
      try {
        set = await loadSet(LOCAL, needFs);
        source = 'local';
      } catch (e) {
        if (window.console) console.warn('E1: ملفات Firebase المحلية مش متاحة، بجرب الـCDN', e);
        set = await loadSet(CDN, needFs);
        source = 'cdn';
      }
      mods = set;
      return set;
    })().catch((e) => { modsPromise = null; throw e; });
  }
  return modsPromise;
}

export function createBridge() {
  let app = null;
  let auth = null;
  let db = null;
  let dbPromise = null;

  async function ensureApp() {
    const m = await ensureMods(false);
    if (!app) app = m.app.initializeApp(CONFIG);
    return m;
  }

  async function ensureAuth() {
    const m = await ensureApp();
    if (!auth) {
      auth = m.auth.getAuth(app);
      try {
        await m.auth.setPersistence(auth, m.auth.browserLocalPersistence);
      } catch (e) {
        if (window.console) console.warn('E1: مش قادر يحفظ الجلسة', e);
      }
    }
    return { auth, api: m.auth };
  }

  async function ensureDb() {
    if (db) return { db, fs: mods.fs };
    if (!dbPromise) {
      dbPromise = (async () => {
        const m = await ensureMods(true);
        await ensureApp();
        if (!m || !m.fs) throw new Error('موديول Firestore مش متحمّل');
        try {
          db = m.fs.initializeFirestore(app, {
            /* الشبكات اللي بتمنع WebChannel (streaming) على الموبايل بتخلي
               القراءة تفضل ساكتة من غير أي خطأ — long-polling بيحل ده. */
            experimentalForceLongPolling: true
          });
        } catch (e) {
          db = m.fs.getFirestore(app);
        }
        return { db, fs: m.fs };
      })().catch((e) => { dbPromise = null; throw e; });
    }
    return dbPromise;
  }

  return {
    source: () => source,
    ensureAuth,
    ensureDb
  };
}
