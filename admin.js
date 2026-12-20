/* ============================================================
   لوحة تحكم محمصات الإيمان
   تسجيل دخول Firebase (Email/Password) + إدارة أصناف Firestore
   كل الاتصالات REST مباشرة — بدون أي مكتبة خارجية
   ============================================================ */

(function () {
  'use strict';

  var CFG = window.FIREBASE_CONFIG || {};
  var API = 'https://firestore.googleapis.com/v1/projects/' +
    encodeURIComponent(CFG.projectId || '') + '/databases/(default)/documents';
  var AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' +
    encodeURIComponent(CFG.apiKey || '');
  var KEY = '?key=' + encodeURIComponent(CFG.apiKey || '');
  var SESSION = 'e1_admin_session';

  var CATS = { nuts: 'مكسرات', dates: 'تمر', seeds: 'لب ومسليات', bars: 'بارات Nuttymax' };
  var products = [];

  var $ = function (id) { return document.getElementById(id); };

  var el = {
    setup: $('setupNotice'), loginView: $('loginView'), dash: $('dashView'),
    loginForm: $('loginForm'), email: $('email'), pass: $('pass'), loginErr: $('loginErr'),
    loginBtn: $('loginBtn'), signOut: $('signOut'),
    list: $('list'), listEmpty: $('listEmpty'), pCount: $('pCount'), dashErr: $('dashErr'),
    modal: $('modal'), mTitle: $('mTitle'), mClose: $('mClose'), cancelBtn: $('cancelBtn'),
    pForm: $('pForm'), pId: $('pId'), pName: $('pName'), pCat: $('pCat'), pOrder: $('pOrder'),
    pImg: $('pImg'), pActive: $('pActive'), wRows: $('wRows'), addW: $('addW'),
    pErr: $('pErr'), saveBtn: $('saveBtn'), toast: $('toast'),
    newBtn: $('newBtn'), refreshBtn: $('refreshBtn')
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
    toast.t = setTimeout(function () { el.toast.classList.remove('on'); }, 2400);
  }
  function err(node, msg) {
    if (!msg) { node.hidden = true; node.textContent = ''; return; }
    node.textContent = msg;
    node.hidden = false;
  }
  function money(n) { return Number(n || 0).toLocaleString('en-US') + ' ج'; }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- الجلسة ---------- */
  function getSession() {
    try {
      var s = JSON.parse(sessionStorage.getItem(SESSION) || 'null');
      if (!s || !s.token || !s.exp || s.exp < Date.now()) return null;
      return s;
    } catch (e) { return null; }
  }
  function setSession(s) {
    if (s) sessionStorage.setItem(SESSION, JSON.stringify(s));
    else sessionStorage.removeItem(SESSION);
  }

  /* ---------- تسجيل الدخول ---------- */
  function login(email, pass) {
    return fetch(AUTH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: pass, returnSecureToken: true })
    }).then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, data: d }; });
    }).then(function (res) {
      if (!res.ok) throw new Error(authMessage(res.data));
      var d = res.data;
      var s = {
        token: d.idToken,
        email: d.email,
        uid: d.localId,
        exp: Date.now() + (Number(d.expiresIn || 3600) - 60) * 1000
      };
      setSession(s);
      return s;
    });
  }
  function authMessage(data) {
    var code = (data && data.error && data.error.message) || '';
    if (code.indexOf('INVALID_LOGIN') >= 0 || code.indexOf('INVALID_PASSWORD') >= 0 ||
        code.indexOf('EMAIL_NOT_FOUND') >= 0) return 'الإيميل أو الباسورد غلط.';
    if (code.indexOf('TOO_MANY') >= 0) return 'محاولات كتير — استنى شوية وجرب تاني.';
    if (code.indexOf('USER_DISABLED') >= 0) return 'الحساب ده متوقف في Firebase.';
    if (code.indexOf('OPERATION_NOT_ALLOWED') >= 0) return 'لازم تفعّل Email/Password من Firebase ← Authentication.';
    if (code.indexOf('API_KEY') >= 0) return 'الـ apiKey في firebase-config.js مش صح.';
    return 'حصل خطأ في الدخول: ' + (code || 'حاول تاني');
  }

  /* ---------- Firestore REST ---------- */
  function authHeader() {
    var s = getSession();
    return s ? { 'Authorization': 'Bearer ' + s.token, 'Content-Type': 'application/json' }
             : { 'Content-Type': 'application/json' };
  }
  function handle(res, data) {
    if (res.ok) return data;
    if (res.status === 401 || res.status === 403) {
      throw new Error('مش مسموح بالكتابة — اتأكد إن UID حسابك متحط في firestore.rules وإن القواعد اتنشرت.');
    }
    var m = (data && data.error && data.error.message) || ('HTTP ' + res.status);
    throw new Error(m);
  }

  function listProducts() {
    return fetch(API + '/products?pageSize=300&key=' + encodeURIComponent(CFG.apiKey), {
      headers: authHeader()
    }).then(function (r) { return r.json().then(function (d) { return handle(r, d); }); })
      .then(function (d) {
        var out = (d.documents || []).map(mapDoc);
        out.sort(function (a, b) { return (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, 'ar'); });
        return out;
      });
  }

  function mapDoc(doc) {
    var f = doc.fields || {};
    var weights = [];
    var arr = f.weights && f.weights.arrayValue && f.weights.arrayValue.values;
    if (arr) arr.forEach(function (v) {
      var m = (v.mapValue && v.mapValue.fields) || {};
      var w = m.w && m.w.stringValue ? m.w.stringValue : '';
      var p = m.p ? Number(m.p.integerValue != null ? m.p.integerValue : m.p.doubleValue || 0) : 0;
      if (w) weights.push({ w: w, p: p });
    });
    return {
      id: (doc.name || '').split('/').pop(),
      name: (f.name && f.name.stringValue) || '',
      cat: (f.cat && f.cat.stringValue) || 'nuts',
      img: (f.img && f.img.stringValue) || '',
      active: f.active ? f.active.booleanValue !== false : true,
      order: f.order ? Number(f.order.integerValue || 0) : 0,
      weights: weights
    };
  }

  function fieldsOf(p) {
    return {
      name: { stringValue: p.name },
      cat: { stringValue: p.cat },
      img: { stringValue: p.img || '' },
      active: { booleanValue: !!p.active },
      order: { integerValue: String(p.order || 0) },
      weights: {
        arrayValue: {
          values: p.weights.map(function (w) {
            return { mapValue: { fields: {
              w: { stringValue: String(w.w) },
              p: { integerValue: String(Number(w.p) || 0) }
            } } };
          })
        }
      }
    };
  }

  function saveProduct(p) {
    var body = JSON.stringify({ fields: fieldsOf(p) });
    if (p.id) {
      return fetch(API + '/products/' + encodeURIComponent(p.id) + KEY, {
        method: 'PATCH', headers: authHeader(), body: body
      }).then(function (r) { return r.json().then(function (d) { return handle(r, d); }); });
    }
    var newId = 'p' + Date.now().toString(36);
    return fetch(API + '/products' + KEY + '&documentId=' + encodeURIComponent(newId), {
      method: 'POST', headers: authHeader(), body: body
    }).then(function (r) { return r.json().then(function (d) { return handle(r, d); }); });
  }

  function deleteProduct(id) {
    return fetch(API + '/products/' + encodeURIComponent(id) + KEY, {
      method: 'DELETE', headers: authHeader()
    }).then(function (r) {
      if (r.ok || r.status === 404) return true;
      return r.json().then(function (d) { return handle(r, d); });
    });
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
  }

  function loadList() {
    err(el.dashErr, '');
    el.list.innerHTML = '<p class="a-empty">جاري التحميل…</p>';
    listProducts().then(function (list) {
      products = list;
      renderList();
    }).catch(function (e) {
      el.list.innerHTML = '';
      err(el.dashErr, 'مش قادر أقرا الأصناف: ' + e.message);
    });
  }

  function renderList() {
    el.pCount.textContent = products.length;
    el.listEmpty.hidden = products.length > 0;

    el.list.innerHTML = products.map(function (p) {
      var ws = p.weights.map(function (w) { return esc(w.w) + ' · ' + money(w.p); }).join('  —  ');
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
    var row = document.createElement('div');
    row.className = 'w-row';
    row.innerHTML = '<input type="text" class="w-w" placeholder="الوزن (مثال: 250 جم)" value="' + esc(w || '') + '">' +
      '<input type="number" class="w-p" min="0" step="1" placeholder="السعر (ج)" value="' + (p == null ? '' : p) + '">' +
      '<button type="button" class="a-icon danger" aria-label="حذف الوزن">✕</button>';
    row.querySelector('button').addEventListener('click', function () {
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
    if (p && p.weights.length) p.weights.forEach(function (w) { weightRow(w.w, w.p); });
    else { weightRow('250 جم', ''); weightRow('500 جم', ''); }

    el.modal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { el.pName.focus(); }, 40);
  }

  function closeEditor() {
    el.modal.hidden = true;
    document.body.style.overflow = '';
  }

  function collect() {
    var weights = [];
    Array.prototype.forEach.call(el.wRows.querySelectorAll('.w-row'), function (row) {
      var w = row.querySelector('.w-w').value.trim();
      var p = Number(row.querySelector('.w-p').value || 0);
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

  /* ---------- الأحداث ---------- */
  el.loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    err(el.loginErr, '');
    var email = el.email.value.trim();
    var pass = el.pass.value;
    if (!email || !pass) { err(el.loginErr, 'اكتب الإيميل والباسورد.'); return; }
    el.loginBtn.disabled = true;
    el.loginBtn.textContent = 'جاري الدخول…';
    login(email, pass).then(function () {
      el.pass.value = '';
      showDash();
      toast('أهلاً بيك 👋');
    }).catch(function (e2) {
      err(el.loginErr, e2.message);
    }).then(function () {
      el.loginBtn.disabled = false;
      el.loginBtn.textContent = 'دخول';
    });
  });

  el.signOut.addEventListener('click', function () {
    setSession(null);
    products = [];
    showLogin();
    toast('تم الخروج');
  });

  el.newBtn.addEventListener('click', function () { openEditor(null); });
  el.refreshBtn.addEventListener('click', loadList);
  el.mClose.addEventListener('click', closeEditor);
  el.cancelBtn.addEventListener('click', closeEditor);
  el.modal.addEventListener('click', function (e) { if (e.target === el.modal) closeEditor(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeEditor(); });
  el.addW.addEventListener('click', function () { weightRow('', ''); });

  el.list.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var item = e.target.closest('.a-item');
    if (!item) return;
    var id = item.getAttribute('data-id');
    var p = null;
    products.forEach(function (x) { if (x.id === id) p = x; });
    if (!p) return;

    if (btn.getAttribute('data-act') === 'edit') openEditor(p);

    if (btn.getAttribute('data-act') === 'del') {
      if (!window.confirm('متأكد إنك عايز تحذف «' + p.name + '»؟ الخطوة دي مش بترجع.')) return;
      deleteProduct(id).then(function () {
        products = products.filter(function (x) { return x.id !== id; });
        renderList();
        toast('تم حذف الصنف');
      }).catch(function (e2) { err(el.dashErr, 'مش قادر أحذف: ' + e2.message); });
    }
  });

  el.pForm.addEventListener('submit', function (e) {
    e.preventDefault();
    err(el.pErr, '');
    var p = collect();
    if (p.name.length < 2) { err(el.pErr, 'اكتب اسم الصنف.'); el.pName.focus(); return; }
    if (!p.weights.length) { err(el.pErr, 'لازم وزن واحد على الأقل (وزن + سعر).'); return; }

    el.saveBtn.disabled = true;
    el.saveBtn.textContent = 'جاري الحفظ…';
    saveProduct(p).then(function () {
      closeEditor();
      toast('تم الحفظ ✅');
      loadList();
    }).catch(function (e2) {
      err(el.pErr, 'مش قادر أحفظ: ' + e2.message);
    }).then(function () {
      el.saveBtn.disabled = false;
      el.saveBtn.textContent = 'حفظ';
    });
  });

  /* ---------- البداية ---------- */
  if (!configured()) {
    el.setup.hidden = false;
    el.loginBtn.disabled = true;
    err(el.loginErr, 'محتاج تحط إعدادات Firebase الأول في firebase-config.js.');
    showLogin();
    return;
  }
  if (getSession()) showDash();
  else showLogin();
})();
