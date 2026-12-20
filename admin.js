/* ============================================================
   لوحة تحكم محمصات الإيمان
   تسجيل دخول Firebase (Email/Password) + إدارة أصناف Firestore
   كل التعامل مع Firebase جوه bridge.js
   ============================================================ */

import { createBridge } from './bridge.js';

const CFG = window.FIREBASE_CONFIG || {};
const bridge = createBridge();
const SESSION_KEY = 'e1_admin_last';

const CATS = { nuts: 'مكسرات', dates: 'تمر', seeds: 'لب ومسليات', bars: 'بارات Nuttymax' };

let products = [];
let authRef = null;
let api = null;

const $ = (id) => document.getElementById(id);

const el = {
  setup: $('setupNotice'), loginView: $('loginView'), dash: $('dashView'),
  loginForm: $('loginForm'), email: $('email'), pass: $('pass'), loginErr: $('loginErr'),
  loginBtn: $('loginBtn'), signOut: $('signOut'),
  list: $('list'), listEmpty: $('listEmpty'), pCount: $('pCount'), dashErr: $('dashErr'),
  modal: $('modal'), mTitle: $('mTitle'), mClose: $('mClose'), cancelBtn: $('cancelBtn'),
  pForm: $('pForm'), pId: $('pId'), pName: $('pName'), pCat: $('pCat'), pOrder: $('pOrder'),
  pImg: $('pImg'), pActive: $('pActive'), wRows: $('wRows'), addW: $('addW'),
  pErr: $('pErr'), saveBtn: $('saveBtn'), toast: $('toast'),
  newBtn: $('newBtn'), refreshBtn: $('refreshBtn'),

  savedBanner: $('savedBanner'), savedText: $('savedText'),

  /* التابات */
  tabProducts: $('tabProducts'), tabSettings: $('tabSettings'),
  paneProducts: $('paneProducts'), paneSettings: $('paneSettings'),

  /* إعدادات المحل */
  shopForm: $('shopForm'), shopErr: $('shopErr'), shopSave: $('shopSave'),
  sName: $('sName'), sNameEn: $('sNameEn'), sTagline: $('sTagline'), sLead: $('sLead'),
  sPhone1: $('sPhone1'), sPhone2: $('sPhone2'), sPhone3: $('sPhone3'), sWhats: $('sWhats'),
  sAddress: $('sAddress'), sAreas: $('sAreas'), sFee: $('sFee'), sHours: $('sHours'), sInsta: $('sInsta')
};

/* القيم الافتراضية لو مستند settings/shop لسه فاضي */
const SHOP_DEFAULTS = {
  name: 'محمصات الإيمان',
  nameEn: 'EL-EMAN NUTS',
  tagline: 'أجود المكسرات لأنفع اللحظات',
  lead: 'من قلب المحمصة لسفرتك: مكسرات مختارة حبة حبة، تمر سعودي رطب، لب ومسليات، وبارات Nuttymax. تحميص على دفعات صغيرة عشان الطعم يوصلك طازة.',
  phones: ['01026055521', '01026055539', '01026055528'],
  whatsapp: '201026055521',
  address: '35 ش سوق أحمد عيد، متفرع من ش جمال عبد الناصر — ميدان المطرية، أمام بوابة 16 حدائق القبة، محافظة القاهرة',
  areas: ['مصر الجديدة', 'مدينة نصر', 'النزهة', 'العبور', 'التجمعات', 'عين شمس', 'المطرية', 'المرج', 'عزبة النخل', 'شبرا مصر', 'شبرا الخيمة', 'وسط البلد', 'العباسية', 'رمسيس', 'روض الفرج', 'حدائق القبة', 'الأميرية'],
  deliveryPrice: 0,
  hours: '',
  instagram: 'https://www.instagram.com/elemannuts'
};

/* ---------- أدوات ---------- */
function configured() {
  return !!(CFG.apiKey && CFG.projectId &&
    String(CFG.apiKey).indexOf('PUT_') !== 0 &&
    String(CFG.projectId).indexOf('PUT_') !== 0);
}
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.toast.classList.remove('on'), 4000);
}
function err(node, msg) {
  if (!msg) { node.hidden = true; node.textContent = ''; return; }
  node.textContent = msg;
  node.hidden = false;
}
function money(n) { return Number(n || 0).toLocaleString('en-US') + ' ج'; }
function showSaved(msg) {
  el.savedText.textContent = msg || 'تم الحفظ — التغييرات ظهرت على الموقع';
  el.savedBanner.hidden = false;
  clearTimeout(showSaved.t);
  showSaved.t = setTimeout(() => { el.savedBanner.hidden = true; }, 4500);
}
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ---------- رسائل الأخطاء ---------- */
function authMessage(e) {
  const code = (e && e.code) || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' || code === 'auth/invalid-email') {
    return 'الإيميل أو الباسورد غلط.';
  }
  if (code === 'auth/too-many-requests') return 'محاولات كتير — استنى شوية وجرب تاني.';
  if (code === 'auth/user-disabled') return 'الحساب ده متوقف في Firebase.';
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
    return 'الدخول بالإيميل مش متفعّل على السيرفر — المسؤول عن الموقع لازم يفعّله الأول.';
  }
  if (code === 'auth/network-request-failed') return 'النت واقع — جرب تاني.';
  return 'مشكلة في الدخول: ' + ((e && e.message) || code || 'حاول تاني');
}

function dataMessage(e) {
  const code = (e && e.code) || '';
  if (code === 'permission-denied') {
    return 'مش مسموح بالحفظ من الحساب ده — كلم المسؤول عن الموقع يظبط صلاحية حسابك.';
  }
  if (code === 'unavailable') return 'النت واقع شوية — جرب تحفظ تاني بعد لحظة.';
  return 'حصل خطأ: ' + ((e && e.message) || code || 'حاول تاني');
}

/* ---------- الواجهة ---------- */
function showLogin() {
  el.loginView.hidden = false;
  el.dash.hidden = true;
  el.signOut.hidden = true;
}
function showDash() {
  el.loginView.hidden = true;
  el.dash.hidden = false;
  el.signOut.hidden = false;
  loadList();
  loadSettings();
}

async function loadList() {
  err(el.dashErr, '');
  el.list.innerHTML = '<p class="a-empty">جاري التحميل…</p>';
  try {
    const { db, fs } = await bridge.ensureDb();
    const snap = await fs.getDocs(fs.collection(db, 'products'));
    products = [];
    snap.forEach((d) => {
      const x = d.data() || {};
      const weights = [];
      (x.weights || []).forEach((w) => { if (w && w.w) weights.push({ w: String(w.w), p: Number(w.p) || 0 }); });
      products.push({
        id: d.id,
        name: x.name || '',
        cat: x.cat || 'nuts',
        img: x.img || '',
        active: x.active !== false,
        order: Number(x.order) || 0,
        weights: weights
      });
    });
    products.sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, 'ar'));
    renderList();
  } catch (e) {
    el.list.innerHTML = '';
    err(el.dashErr, 'مش قادر أقرا الأصناف: ' + dataMessage(e));
  }
}

function renderList() {
  el.pCount.textContent = products.length;
  el.listEmpty.hidden = products.length > 0;

  el.list.innerHTML = products.map((p) => {
    const ws = p.weights.map((w) => esc(w.w) + ' · ' + money(w.p)).join('  —  ');
    return '<div class="a-item' + (p.active ? '' : ' off') + '" data-id="' + esc(p.id) + '">' +
      '<b>' + esc(p.name) +
        '<span class="a-pill' + (p.active ? '' : ' off') + '">' + (p.active ? 'متاح' : 'متوقف') + '</span>' +
      '</b>' +
      '<div class="a-meta">' + esc(CATS[p.cat] || p.cat) + ' · ' + (ws || 'بدون أوزان') + '</div>' +
      '<div class="a-item-actions">' +
        '<button class="a-icon" data-act="edit" title="تعديل" aria-label="تعديل">✎</button>' +
        '<button class="a-icon danger" data-act="del" title="حذف" aria-label="حذف">🗑</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

/* ---------- محرر الصنف ---------- */
function weightRow(w, p) {
  const row = document.createElement('div');
  row.className = 'w-row';
  row.innerHTML = '<input type="text" class="w-w" placeholder="الوزن (مثال: 250 جم)" value="' + esc(w || '') + '">' +
    '<input type="number" class="w-p" min="0" step="1" placeholder="السعر (ج)" value="' + (p == null ? '' : p) + '">' +
    '<button type="button" class="a-icon danger" aria-label="حذف الوزن">✕</button>';
  row.querySelector('button').addEventListener('click', () => {
    if (el.wRows.children.length > 1) row.remove();
  });
  el.wRows.appendChild(row);
}

function openEditor(p) {
  err(el.pErr, '');
  el.mTitle.textContent = p ? 'تعديل الصنف' : 'صنف جديد';
  el.pId.value = p ? p.id : '';
  el.pName.value = p ? p.name : '';
  el.pCat.value = p ? p.cat : 'nuts';
  el.pOrder.value = p && p.order ? p.order : '';
  el.pImg.value = p ? p.img : '';
  el.pActive.checked = p ? p.active : true;

  el.wRows.innerHTML = '';
  if (p && p.weights.length) p.weights.forEach((w) => weightRow(w.w, w.p));
  else { weightRow('250 جم', ''); weightRow('500 جم', ''); }

  el.modal.hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(() => el.pName.focus(), 40);
}

function closeEditor() {
  el.modal.hidden = true;
  document.body.style.overflow = '';
}

function collect() {
  const weights = [];
  Array.prototype.forEach.call(el.wRows.querySelectorAll('.w-row'), (row) => {
    const w = row.querySelector('.w-w').value.trim();
    const p = Number(row.querySelector('.w-p').value || 0);
    if (w) weights.push({ w: w, p: p });
  });
  return {
    id: el.pId.value || '',
    name: el.pName.value.trim(),
    cat: el.pCat.value,
    img: el.pImg.value.trim(),
    active: el.pActive.checked,
    order: Number(el.pOrder.value || 0),
    weights: weights
  };
}

async function saveProduct(p) {
  const { db, fs } = await bridge.ensureDb();
  const data = {
    name: p.name,
    cat: p.cat,
    img: p.img,
    active: p.active,
    order: p.order,
    weights: p.weights
  };
  if (p.id) {
    await fs.updateDoc(fs.doc(db, 'products', p.id), data);
  } else {
    await fs.addDoc(fs.collection(db, 'products'), data);
  }
}

async function removeProduct(id) {
  const { db, fs } = await bridge.ensureDb();
  await fs.deleteDoc(fs.doc(db, 'products', id));
}

/* ---------- إعدادات المحل ---------- */
function switchTab(which) {
  const onProducts = which === 'products';
  el.tabProducts.classList.toggle('is-on', onProducts);
  el.tabSettings.classList.toggle('is-on', !onProducts);
  el.paneProducts.hidden = !onProducts;
  el.paneSettings.hidden = onProducts;
}

function fillSettings(d) {
  const x = Object.assign({}, SHOP_DEFAULTS, d || {});
  const phones = (x.phones && x.phones.length ? x.phones : SHOP_DEFAULTS.phones);
  el.sName.value = x.name || '';
  el.sNameEn.value = x.nameEn || '';
  el.sTagline.value = x.tagline || '';
  el.sLead.value = x.lead || '';
  el.sPhone1.value = phones[0] || '';
  el.sPhone2.value = phones[1] || '';
  el.sPhone3.value = phones[2] || '';
  el.sWhats.value = x.whatsapp || '';
  el.sAddress.value = x.address || '';
  el.sAreas.value = (x.areas || []).join('، ');
  el.sFee.value = x.deliveryPrice || '';
  el.sHours.value = x.hours || '';
  el.sInsta.value = x.instagram || '';
}

async function loadSettings() {
  err(el.shopErr, '');
  try {
    const { db, fs } = await bridge.ensureDb();
    const snap = await fs.getDoc(fs.doc(db, 'settings', 'shop'));
    fillSettings(snap.exists() ? snap.data() : null);
  } catch (e) {
    err(el.shopErr, 'مش قادر أقرا الإعدادات: ' + dataMessage(e));
  }
}

function readSettings() {
  const phones = [el.sPhone1.value, el.sPhone2.value, el.sPhone3.value]
    .map((v) => v.replace(/[^0-9+]/g, '').trim())
    .filter(Boolean);
  const areas = el.sAreas.value.split(/[،,]/).map((v) => v.trim()).filter(Boolean);
  return {
    name: el.sName.value.trim(),
    nameEn: el.sNameEn.value.trim(),
    tagline: el.sTagline.value.trim(),
    lead: el.sLead.value.trim(),
    phones: phones,
    whatsapp: el.sWhats.value.replace(/\D/g, ''),
    address: el.sAddress.value.trim(),
    areas: areas,
    deliveryPrice: Number(el.sFee.value || 0),
    hours: el.sHours.value.trim(),
    instagram: el.sInsta.value.trim()
  };
}

async function saveSettings(payload) {
  const { db, fs } = await bridge.ensureDb();
  await fs.setDoc(fs.doc(db, 'settings', 'shop'), payload, { merge: true });
}

/* ---------- الأحداث ---------- */
el.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  err(el.loginErr, '');
  const email = el.email.value.trim();
  const pass = el.pass.value;
  if (!email || !pass) { err(el.loginErr, 'اكتب الإيميل والباسورد.'); return; }

  el.loginBtn.disabled = true;
  el.loginBtn.textContent = 'جاري الدخول…';
  try {
    const a = await bridge.ensureAuth();
    authRef = a.auth; api = a.api;
    const cred = await api.signInWithEmailAndPassword(authRef, email, pass);
    el.pass.value = '';
    try { localStorage.setItem(SESSION_KEY, cred.user.email || email); } catch (x) {}
    toast('أهلاً بيك 👋');
  } catch (e2) {
    err(el.loginErr, authMessage(e2));
  } finally {
    el.loginBtn.disabled = false;
    el.loginBtn.textContent = 'دخول';
  }
});

el.signOut.addEventListener('click', async () => {
  try {
    if (!api) { const a = await bridge.ensureAuth(); authRef = a.auth; api = a.api; }
    await api.signOut(authRef);
  } catch (e) { /* مش مشكلة */ }
  try { localStorage.removeItem(SESSION_KEY); } catch (x) {}
  products = [];
  showLogin();
  toast('تم الخروج');
});

el.newBtn.addEventListener('click', () => openEditor(null));
el.refreshBtn.addEventListener('click', loadList);
el.mClose.addEventListener('click', closeEditor);
el.cancelBtn.addEventListener('click', closeEditor);
el.modal.addEventListener('click', (e) => { if (e.target === el.modal) closeEditor(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeEditor(); });
el.addW.addEventListener('click', () => weightRow('', ''));

el.list.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const item = e.target.closest('.a-item');
  if (!item) return;
  const id = item.getAttribute('data-id');
  const p = products.find((x) => x.id === id);
  if (!p) return;

  if (btn.getAttribute('data-act') === 'edit') openEditor(p);

  if (btn.getAttribute('data-act') === 'del') {
    if (!window.confirm('متأكد إنك عايز تحذف «' + p.name + '»؟ الخطوة دي مش بترجع.')) return;
    try {
      await removeProduct(id);
      products = products.filter((x) => x.id !== id);
      renderList();
      toast('تم حذف الصنف');
      showSaved('تم حذف الصنف من الموقع');
    } catch (e2) {
      err(el.dashErr, 'مش قادر أحذف: ' + dataMessage(e2));
    }
  }
});

el.pForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  err(el.pErr, '');
  const p = collect();
  if (p.name.length < 2) { err(el.pErr, 'اكتب اسم الصنف.'); el.pName.focus(); return; }
  if (!p.weights.length) { err(el.pErr, 'لازم وزن واحد على الأقل (وزن + سعر).'); return; }

  el.saveBtn.disabled = true;
  el.saveBtn.textContent = 'جاري الحفظ…';
  try {
    await saveProduct(p);
    closeEditor();
    toast('تم الحفظ ✅');
    showSaved(p.id ? 'تم تعديل الصنف' : 'تمت إضافة الصنف — ظهر على الموقع');
    loadList();
  } catch (e2) {
    err(el.pErr, 'مش قادر أحفظ: ' + dataMessage(e2));
  } finally {
    el.saveBtn.disabled = false;
    el.saveBtn.textContent = 'حفظ';
  }
});

/* ---------- تابات وإعدادات ---------- */
el.tabProducts.addEventListener('click', () => switchTab('products'));
el.tabSettings.addEventListener('click', () => switchTab('settings'));

el.shopForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  err(el.shopErr, '');
  const payload = readSettings();
  if (!payload.name) { err(el.shopErr, 'اكتب اسم المحل.'); el.sName.focus(); return; }
  if (payload.whatsapp.length < 10) { err(el.shopErr, 'رقم واتساب الطلبات ناقص.'); el.sWhats.focus(); return; }

  el.shopSave.disabled = true;
  el.shopSave.textContent = 'جاري الحفظ…';
  try {
    await saveSettings(payload);
    toast('تم حفظ الإعدادات ✅');
    showSaved('تم حفظ الإعدادات — التغييرات ظهرت على الموقع');
  } catch (e2) {
    err(el.shopErr, 'مش قادر أحفظ: ' + dataMessage(e2));
  } finally {
    el.shopSave.disabled = false;
    el.shopSave.textContent = 'حفظ الإعدادات';
  }
});

/* ---------- البداية ---------- */
(async function boot() {
  if (!configured()) {
    el.setup.hidden = false;
    el.loginBtn.disabled = true;
    err(el.loginErr, 'محتاج تحط إعدادات Firebase الأول في firebase-config.js.');
    showLogin();
    return;
  }
  try {
    const a = await bridge.ensureAuth();
    authRef = a.auth; api = a.api;
    /* لو فيه جلسة محفوظة من قبل، الداشبورد بيفتح على طول */
    api.onAuthStateChanged(authRef, (user) => {
      if (user) showDash();
      else showLogin();
    });
  } catch (e) {
    err(el.loginErr, 'Firebase مش اتحمّل — اتأكد من النت وجرب تحديث الصفحة.');
    showLogin();
  }
})();
