/* ============================================================
   محمصات الإيمان — E1 Eman Nuts
   الصفحة العامة: عرض الأصناف + السلة + طلب واتساب
   بدون أي مكتبات خارجية — JavaScript عادي
   ============================================================ */

(function () {
  'use strict';

  /* ---------- 1) الإعدادات ---------- */
  var CFG = window.FIREBASE_CONFIG || {};
  var WA_NUMBER = document.body.getAttribute('data-wa') || '201026055521';

  var CATS = [
    { id: 'nuts',  label: 'مكسرات' },
    { id: 'dates', label: 'تمر' },
    { id: 'seeds', label: 'لب ومسليات' },
    { id: 'bars',  label: 'بارات Nuttymax' }
  ];

  /* ---------- 2) بيانات تجريبية ----------
     دي البيانات اللي بتظهر لحد ما يتم ربط Firebase.
     بعد الربط، الأصناف بتيجي من Firestore لايف،
     ودي بتفضل احتياطي لو النت قطع.
     عشان تغيّر الصور الحقيقية: يا إما تعدّل من صفحة الأدمن،
     يا إما تحط مسار الصورة في img (مثال: "images/cashew.jpg"). */
  var DEMO = [
    { id: 'cashew',  name: 'كاجو محمص',            cat: 'nuts',  img: '', active: true,
      weights: [{ w: '250 جم', p: 185 }, { w: '500 جم', p: 355 }, { w: '1 كجم', p: 680 }] },
    { id: 'pistachio', name: 'فستق حلبي',          cat: 'nuts',  img: '', active: true,
      weights: [{ w: '250 جم', p: 230 }, { w: '500 جم', p: 440 }, { w: '1 كجم', p: 840 }] },
    { id: 'almond',  name: 'لوز مقشر',             cat: 'nuts',  img: '', active: true,
      weights: [{ w: '250 جم', p: 135 }, { w: '500 جم', p: 255 }, { w: '1 كجم', p: 490 }] },
    { id: 'hazelnut', name: 'بندق محمص',           cat: 'nuts',  img: '', active: true,
      weights: [{ w: '250 جم', p: 150 }, { w: '500 جم', p: 285 }, { w: '1 كجم', p: 550 }] },
    { id: 'peanut',  name: 'سوداني محمص',          cat: 'nuts',  img: '', active: true,
      weights: [{ w: '250 جم', p: 55 }, { w: '500 جم', p: 100 }, { w: '1 كجم', p: 190 }] },
    { id: 'dates-saudi', name: 'تمر سعودي رطب',    cat: 'dates', img: '', active: true,
      weights: [{ w: '500 جم', p: 120 }, { w: '1 كجم', p: 225 }] },
    { id: 'seeds-syrian', name: 'لب سوري',         cat: 'seeds', img: '', active: true,
      weights: [{ w: '250 جم', p: 80 }, { w: '500 جم', p: 150 }] },
    { id: 'seeds-pumpkin', name: 'لب أبيض (قرع)',  cat: 'seeds', img: '', active: true,
      weights: [{ w: '250 جم', p: 95 }, { w: '500 جم', p: 180 }] },
    { id: 'crunchy', name: 'خلطة مقرمشات',         cat: 'seeds', img: '', active: true,
      weights: [{ w: '250 جم', p: 65 }, { w: '500 جم', p: 120 }] },
    { id: 'nuttymax', name: 'Nuttymax بار تمر ومكسرات', cat: 'bars', img: '', active: true,
      weights: [{ w: 'القطعة', p: 35 }, { w: 'علبة 12 قطعة', p: 390 }] }
  ];

  /* ---------- 3) الحالة ---------- */
  var state = {
    products: [],
    filter: 'all',
    cart: loadCart(),
    sel: {},   // الوزن المختار لكل صنف
    qty: {}    // الكمية المختارة لكل صنف
  };

  /* ---------- 4) عناصر الصفحة ---------- */
  var el = {
    grid: document.getElementById('grid'),
    chips: document.getElementById('chips'),
    empty: document.getElementById('empty'),
    count: document.getElementById('cartCount'),
    drawer: document.getElementById('drawer'),
    overlay: document.getElementById('overlay'),
    items: document.getElementById('cartItems'),
    cartEmpty: document.getElementById('cartEmpty'),
    total: document.getElementById('cartTotal'),
    toast: document.getElementById('toast'),
    err: document.getElementById('formErr')
  };

  /* ---------- 5) أدوات مساعدة ---------- */
  function money(n) {
    return Number(n || 0).toLocaleString('en-US') + ' ج';
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function catLabel(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i].label;
    return 'أصناف';
  }
  function catIcon(cat) {
    return cat === 'bars' ? '#barIcon' : '#nutIcon';
  }
  function loadCart() {
    try {
      var raw = localStorage.getItem('e1_cart_v1');
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveCart() {
    try { localStorage.setItem('e1_cart_v1', JSON.stringify(state.cart)); } catch (e) {}
  }
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-on');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { el.toast.classList.remove('is-on'); }, 2200);
  }

  /* ---------- 6) قراءة الأصناف ---------- */
  function firestoreReady() {
    return !!(CFG.apiKey && CFG.projectId &&
      String(CFG.apiKey).indexOf('PUT_') !== 0 &&
      String(CFG.projectId).indexOf('PUT_') !== 0);
  }

  function fsText(v) { return v && v.stringValue ? v.stringValue : ''; }
  function fsNum(v) {
    if (!v) return 0;
    if (v.integerValue != null) return Number(v.integerValue);
    if (v.doubleValue != null) return Number(v.doubleValue);
    return 0;
  }

  function mapDoc(doc) {
    var f = doc.fields || {};
    var weights = [];
    var arr = f.weights && f.weights.arrayValue && f.weights.arrayValue.values;
    if (arr) {
      arr.forEach(function (item) {
        var m = (item.mapValue && item.mapValue.fields) || {};
        var w = fsText(m.w);
        var p = fsNum(m.p);
        if (w) weights.push({ w: w, p: p });
      });
    }
    return {
      id: (doc.name || '').split('/').pop(),
      name: fsText(f.name) || 'صنف',
      cat: fsText(f.cat) || 'nuts',
      img: fsText(f.img),
      active: f.active ? f.active.booleanValue !== false : true,
      order: fsNum(f.order),
      weights: weights
    };
  }

  function loadProducts() {
    if (!firestoreReady()) return Promise.resolve(DEMO.slice());
    var url = 'https://firestore.googleapis.com/v1/projects/' +
      encodeURIComponent(CFG.projectId) +
      '/databases/(default)/documents/products?pageSize=300&key=' +
      encodeURIComponent(CFG.apiKey);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      var list = (data.documents || []).map(mapDoc).filter(function (p) { return p.weights.length; });
      if (!list.length) return DEMO.slice();
      list.sort(function (a, b) { return (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, 'ar'); });
      return list;
    }).catch(function (e) {
      console.warn('Firestore غير متاح — بنعرض البيانات التجريبية', e);
      return DEMO.slice();
    });
  }

  /* ---------- 7) رسم الصفحة ---------- */
  function renderChips() {
    var seen = {};
    state.products.forEach(function (p) { seen[p.cat] = true; });
    var html = '<button class="chip' + (state.filter === 'all' ? ' is-on' : '') + '" data-cat="all" role="tab">الكل</button>';
    CATS.forEach(function (c) {
      if (!seen[c.id]) return;
      html += '<button class="chip' + (state.filter === c.id ? ' is-on' : '') + '" data-cat="' + c.id + '" role="tab">' + esc(c.label) + '</button>';
    });
    el.chips.innerHTML = html;
  }

  function renderGrid() {
    var list = state.products.filter(function (p) {
      return p.active !== false && (state.filter === 'all' || p.cat === state.filter);
    });
    el.empty.hidden = list.length > 0;

    el.grid.innerHTML = list.map(function (p) {
      var si = state.sel[p.id] || 0;
      if (si >= p.weights.length) si = 0;
      var w = p.weights[si] || { w: '', p: 0 };
      var q = state.qty[p.id] || 1;

      var media = p.img
        ? '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.style.display=\'none\'">'
        : '<div class="ph cat-' + esc(p.cat) + '"><svg aria-hidden="true"><use href="' + catIcon(p.cat) + '"/></svg><span>صورة الصنف</span></div>';

      var weights = p.weights.map(function (x, i) {
        return '<button type="button" class="w' + (i === si ? ' is-on' : '') + '" data-act="w" data-id="' + esc(p.id) + '" data-i="' + i + '">' +
          esc(x.w) + '<em>' + money(x.p) + '</em></button>';
      }).join('');

      return '<article class="card">' +
        '<div class="card-media">' + media +
          '<span class="card-tag">' + esc(catLabel(p.cat)) + '</span>' +
        '</div>' +
        '<div class="card-body">' +
          '<h3>' + esc(p.name) + '</h3>' +
          '<div class="weights">' + weights + '</div>' +
          '<div class="card-foot">' +
            '<div class="qty">' +
              '<button type="button" data-act="minus" data-id="' + esc(p.id) + '" aria-label="تقليل">−</button>' +
              '<span>' + q + '</span>' +
              '<button type="button" data-act="plus" data-id="' + esc(p.id) + '" aria-label="زيادة">+</button>' +
            '</div>' +
            '<button type="button" class="add" data-act="add" data-id="' + esc(p.id) + '">أضف للسلة</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function renderCart() {
    var total = 0, count = 0;
    el.items.innerHTML = state.cart.map(function (it, i) {
      var line = it.p * it.qty;
      total += line; count += it.qty;
      return '<div class="ci">' +
        '<b>' + esc(it.name) + '</b>' +
        '<div class="ci-price">' + money(line) + '</div>' +
        '<div class="ci-meta">' + esc(it.w) + ' × ' + it.qty + '</div>' +
        '<div class="ci-side">' +
          '<div class="qty">' +
            '<button type="button" data-cact="minus" data-i="' + i + '" aria-label="تقليل">−</button>' +
            '<span>' + it.qty + '</span>' +
            '<button type="button" data-cact="plus" data-i="' + i + '" aria-label="زيادة">+</button>' +
          '</div>' +
          '<button type="button" class="ci-del" data-cact="del" data-i="' + i + '" aria-label="حذف">✕</button>' +
        '</div>' +
      '</div>';
    }).join('');

    el.cartEmpty.hidden = state.cart.length > 0;
    el.total.textContent = money(total);
    el.count.textContent = count;
    el.count.hidden = count === 0;
    saveCart();
  }

  /* ---------- 8) السلة ---------- */
  function openDrawer() {
    el.drawer.classList.add('is-on');
    el.drawer.setAttribute('aria-hidden', 'false');
    el.overlay.hidden = false;
    requestAnimationFrame(function () { el.overlay.classList.add('is-on'); });
    document.body.classList.add('locked');
  }
  function closeDrawer() {
    el.drawer.classList.remove('is-on');
    el.drawer.setAttribute('aria-hidden', 'true');
    el.overlay.classList.remove('is-on');
    document.body.classList.remove('locked');
    setTimeout(function () { el.overlay.hidden = true; }, 260);
  }

  function addToCart(id) {
    var p = null;
    for (var i = 0; i < state.products.length; i++) if (state.products[i].id === id) p = state.products[i];
    if (!p) return;
    var si = state.sel[id] || 0;
    var w = p.weights[si];
    if (!w) return;
    var qty = state.qty[id] || 1;

    var found = null;
    for (var j = 0; j < state.cart.length; j++) {
      if (state.cart[j].id === id && state.cart[j].w === w.w) found = state.cart[j];
    }
    if (found) found.qty += qty;
    else state.cart.push({ id: id, name: p.name, w: w.w, p: w.p, qty: qty });

    state.qty[id] = 1;
    renderCart();
    renderGrid();
    toast('تمت إضافة ' + p.name + ' للسلة');
  }

  /* ---------- 9) الطلب على واتساب ---------- */
  function buildMessage() {
    var name = (document.getElementById('cName').value || '').trim();
    var phone = (document.getElementById('cPhone').value || '').trim();
    var addr = (document.getElementById('cAddr').value || '').trim();
    var note = (document.getElementById('cNote').value || '').trim();

    var total = 0;
    var lines = [];
    state.cart.forEach(function (it) {
      var line = it.p * it.qty;
      total += line;
      lines.push('• ' + it.name + ' — ' + it.w + ' × ' + it.qty + ' = ' + money(line));
    });

    var msg = 'طلب جديد من محمصات الإيمان:\n\n';
    msg += 'الاسم: ' + name + '\n';
    msg += 'الموبايل: ' + phone + '\n';
    msg += 'العنوان: ' + addr + '\n';
    if (note) msg += 'ملاحظات: ' + note + '\n';
    msg += '\nالأصناف:\n' + lines.join('\n');
    msg += '\n\nالإجمالي: ' + money(total);
    return msg;
  }

  function sendOrder() {
    if (!state.cart.length) {
      toast('السلة فاضية — اختار صنف الأول');
      return;
    }
    var nameEl = document.getElementById('cName');
    var phoneEl = document.getElementById('cPhone');
    var addrEl = document.getElementById('cAddr');
    var bad = null;

    if ((nameEl.value || '').trim().length < 2) bad = { el: nameEl, msg: 'اكتب اسمك الأول.' };
    else if ((phoneEl.value || '').replace(/\D/g, '').length < 10) bad = { el: phoneEl, msg: 'اكتب رقم موبايل صحيح (11 رقم).' };
    else if ((addrEl.value || '').trim().length < 6) bad = { el: addrEl, msg: 'اكتب العنوان بالتفصيل عشان التوصيل.' };

    if (bad) {
      el.err.textContent = bad.msg;
      el.err.hidden = false;
      bad.el.focus();
      return;
    }
    el.err.hidden = true;

    var url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(buildMessage());
    window.open(url, '_blank', 'noopener');
  }

  /* ---------- 10) الأحداث ---------- */
  el.grid.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var id = t.getAttribute('data-id');
    var act = t.getAttribute('data-act');

    if (act === 'w') {
      state.sel[id] = Number(t.getAttribute('data-i'));
      renderGrid();
    } else if (act === 'plus') {
      state.qty[id] = Math.min(99, (state.qty[id] || 1) + 1);
      renderGrid();
    } else if (act === 'minus') {
      state.qty[id] = Math.max(1, (state.qty[id] || 1) - 1);
      renderGrid();
    } else if (act === 'add') {
      addToCart(id);
    }
  });

  el.chips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    state.filter = b.getAttribute('data-cat');
    renderChips();
    renderGrid();
  });

  el.items.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cact]');
    if (!b) return;
    var i = Number(b.getAttribute('data-i'));
    var act = b.getAttribute('data-cact');
    if (!state.cart[i]) return;
    if (act === 'plus') state.cart[i].qty = Math.min(99, state.cart[i].qty + 1);
    if (act === 'minus') state.cart[i].qty = Math.max(1, state.cart[i].qty - 1);
    if (act === 'del') state.cart.splice(i, 1);
    renderCart();
  });

  document.getElementById('cartOpen').addEventListener('click', openDrawer);
  document.getElementById('cartClose').addEventListener('click', closeDrawer);
  el.overlay.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
  document.getElementById('waOrder').addEventListener('click', sendOrder);

  document.getElementById('heroWa').addEventListener('click', function () {
    if (state.cart.length) { openDrawer(); return; }
    var hello = 'السلام عليكم، عايز أطلب من محمصات الإيمان 🌰';
    window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(hello), '_blank', 'noopener');
  });

  /* ---------- 11) التشغيل ---------- */
  state.products = DEMO.slice();
  renderChips();
  renderGrid();
  renderCart();

  loadProducts().then(function (list) {
    state.products = list;
    renderChips();
    renderGrid();
    renderCart();
  });
})();
