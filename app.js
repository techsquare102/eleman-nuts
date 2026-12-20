/* ============================================================
   محمصات الإيمان — E1 Eman Nuts
   الصفحة العامة: عرض الأصناف + السلة + طلب واتساب
   بدون أي مكتبات خارجية — JavaScript عادي
   ============================================================ */

import { createBridge } from './bridge.js';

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

  /* ---------- 2.b) بيانات المحل (بتتعدل من لوحة التحكم) ----------
     دي القيم الافتراضية، وأي حاجة تتكتب في settings/shop في Firestore
     بتاخد مكانها. لو المستند فاضي، الموقع بيشتغل بالقيم دي. */
  var SHOP = {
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

  /* ---------- 3) الحالة ---------- */
  var state = {
    products: [],
    filter: 'all',
    cart: loadCart(),
    sel: {},   // الوزن المختار لكل صنف
    qty: {},   // الكمية المختارة لكل صنف
    shop: SHOP,
    wa: SHOP.whatsapp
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
    sub: document.getElementById('cartSub'),
    delivery: document.getElementById('cartDelivery'),
    deliveryRow: document.getElementById('deliveryRow'),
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

  /* ---------- 6) قراءة الأصناف (Firestore لايف) ---------- */
  var bridge = createBridge();

  function configured() {
    return !!(CFG.apiKey && CFG.projectId &&
      String(CFG.apiKey).indexOf('PUT_') !== 0 &&
      String(CFG.projectId).indexOf('PUT_') !== 0);
  }

  function mapDoc(id, data) {
    var weights = [];
    (data.weights || []).forEach(function (x) {
      if (x && x.w) weights.push({ w: String(x.w), p: Number(x.p) || 0 });
    });
    return {
      id: id,
      name: data.name || 'صنف',
      cat: data.cat || 'nuts',
      img: data.img || '',
      active: data.active !== false,
      order: Number(data.order) || 0,
      weights: weights
    };
  }

  function sortList(list) {
    list.sort(function (a, b) {
      return (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, 'ar');
    });
    return list;
  }

  function applyProducts(list) {
    state.products = list;
    renderChips();
    renderGrid();
    renderCart();
  }

  function subscribeProducts() {
    if (!configured()) { applyProducts(DEMO.slice()); return; }

    /* لو الأصناف موصلتش في 6 ثواني (نت بطيء أو Firestore لسه مش متظبط)
       بنعرض البيانات المؤقتة، والاشتراك بيفضل شغال ويحدّث أول ما توصل. */
    var got = false;
    var fallback = setTimeout(function () {
      if (got) return;
      console.warn('E1: الأصناف اتأخرت — بيانات مؤقتة لحد ما توصل');
      applyProducts(DEMO.slice());
    }, 6000);

    bridge.ensureDb().then(function (x) {
      var fs = x.fs, db = x.db;
      fs.onSnapshot(fs.collection(db, 'products'), function (snap) {
        got = true;
        clearTimeout(fallback);
        var list = [];
        snap.forEach(function (d) {
          var p = mapDoc(d.id, d.data() || {});
          if (p.weights.length) list.push(p);
        });
        sortList(list);
        if (!list.length && CFG.useDemoWhenEmpty !== false) list = DEMO.slice();
        applyProducts(list);
      }, function (err) {
        got = true;
        clearTimeout(fallback);
        console.warn('Firestore: مش قادر أقرا الأصناف — بيانات مؤقتة', err);
        applyProducts(DEMO.slice());
      });
    }).catch(function (e) {
      got = true;
      clearTimeout(fallback);
      console.warn('Firebase مش اتحمّل — بيانات مؤقتة', e);
      applyProducts(DEMO.slice());
    });
  }

  /* ---------- 6.b) بيانات المحل: قراءة وعرض ---------- */
  function digits(v) { return String(v || '').replace(/\D/g, ''); }

  function fmtPhone(v) {
    var d = digits(v);
    if (d.length === 11) return d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7);
    return d;
  }

  function deliveryText(shop) {
    var parts = [];
    if (shop.deliveryPrice > 0) parts.push('التوصيل ' + money(shop.deliveryPrice));
    if (shop.areas && shop.areas.length) parts.push(shop.areas.join('، '));
    return parts.length ? parts.join(' · ') : '';
  }

  function setRow(name, value) {
    var row = document.querySelector('[data-row="' + name + '"]');
    if (!row) return;
    var b = row.querySelector('[data-shop="' + name + '"]');
    if (b) b.textContent = value || '';
    row.hidden = !value;
  }

  function applySettings(raw) {
    var src = raw || {};
    var shop = {
      name: src.name || SHOP.name,
      nameEn: src.nameEn || SHOP.nameEn,
      tagline: src.tagline || SHOP.tagline,
      lead: src.lead || SHOP.lead,
      phones: (src.phones && src.phones.length ? src.phones : SHOP.phones).slice(0, 3),
      whatsapp: digits(src.whatsapp) || SHOP.whatsapp,
      address: src.address || '',
      areas: src.areas || [],
      deliveryPrice: Number(src.deliveryPrice) || 0,
      hours: src.hours || '',
      instagram: src.instagram || SHOP.instagram
    };
    state.shop = shop;
    state.wa = shop.whatsapp;

    /* الاسم والوصف */
    document.querySelectorAll('[data-shop="name"]').forEach(function (n) { n.textContent = shop.name; });
    document.querySelectorAll('[data-shop="nameEn"]').forEach(function (n) { n.textContent = shop.nameEn; });
    document.querySelectorAll('[data-shop="taglineText"]').forEach(function (n) { n.textContent = shop.tagline; });
    document.querySelectorAll('[data-shop="lead"]').forEach(function (n) { n.textContent = shop.lead; });

    /* الشعار الكبير: بنقسمه على سطرين */
    var h1 = document.querySelector('[data-shop="tagline"]');
    if (h1) {
      var words = shop.tagline.split(' ');
      var half = Math.ceil(words.length / 2);
      var l1 = words.slice(0, half).join(' ');
      var l2 = words.slice(half).join(' ');
      h1.innerHTML = '<span class="line1">' + esc(l1) + '</span>' +
        (l2 ? '<br><span class="gold-txt line2">' + esc(l2) + '</span>' : '');
    }

    /* الأرقام */
    for (var i = 0; i < 3; i++) {
      var card = document.querySelector('[data-shop="phone' + (i + 1) + '"]');
      if (!card) continue;
      var num = shop.phones[i];
      if (!num) { card.hidden = true; continue; }
      card.hidden = false;
      var b = card.querySelector('b');
      if (b) b.textContent = fmtPhone(num);
      if (i === 0) {
        card.setAttribute('href', 'https://wa.me/' + digits(num).replace(/^0/, '20'));
        card.querySelector('.cc-ico').textContent = 'واتساب';
        card.querySelector('small').textContent = 'الرقم الأساسي للطلبات';
      } else {
        card.setAttribute('href', 'tel:' + digits(num));
      }
    }

    /* إنستجرام */
    document.querySelectorAll('[data-shop="insta"]').forEach(function (a) {
      if (shop.instagram) { a.hidden = false; a.setAttribute('href', shop.instagram); }
      else { a.hidden = true; }
    });

    /* العنوان / المواعيد / التوصيل */
    setRow('address', shop.address);
    setRow('hours', shop.hours);
    setRow('delivery', deliveryText(shop));

    renderCart();
  }

  function subscribeSettings() {
    if (!configured()) { applySettings(null); return; }
    bridge.ensureDb().then(function (x) {
      var fs = x.fs, db = x.db;
      fs.onSnapshot(fs.doc(db, 'settings', 'shop'), function (snap) {
        applySettings(snap.exists() ? snap.data() : null);
      }, function (e) {
        console.warn('settings: بيانات المحل الافتراضية', e);
        applySettings(null);
      });
    }).catch(function () { applySettings(null); });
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

    var fee = Number(state.shop.deliveryPrice) || 0;
    el.cartEmpty.hidden = state.cart.length > 0;
    if (el.sub) el.sub.textContent = money(total);
    if (el.deliveryRow) el.deliveryRow.hidden = !state.cart.length;
    if (el.delivery) el.delivery.textContent = fee > 0 ? money(fee) : 'حسب المنطقة';
    el.total.textContent = money(total + (state.cart.length ? fee : 0));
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

    var sub = 0;
    var lines = [];
    state.cart.forEach(function (it) {
      var line = it.p * it.qty;
      sub += line;
      lines.push('• ' + it.name + ' — ' + it.w + ' × ' + it.qty + ' = ' + money(line));
    });

    var fee = Number(state.shop.deliveryPrice) || 0;
    var msg = 'طلب جديد من ' + state.shop.name + ':\n\n';
    msg += 'الاسم: ' + name + '\n';
    msg += 'الموبايل: ' + phone + '\n';
    msg += 'العنوان: ' + addr + '\n';
    if (note) msg += 'ملاحظات: ' + note + '\n';
    msg += '\nالأصناف:\n' + lines.join('\n');
    msg += '\n\nالأصناف (بدون توصيل): ' + money(sub);
    msg += '\nالتوصيل: ' + (fee > 0 ? money(fee) : 'حسب المنطقة');
    msg += '\nالإجمالي: ' + money(sub + fee);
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

    var url = 'https://wa.me/' + state.wa + '?text=' + encodeURIComponent(buildMessage());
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
    var hello = 'السلام عليكم، عايز أطلب من ' + state.shop.name + ' 🌰';
    window.open('https://wa.me/' + state.wa + '?text=' + encodeURIComponent(hello), '_blank', 'noopener');
  });

  /* ---------- 11) التشغيل ---------- */
  renderChips();
  if (configured()) {
    /* هياكل فاضية لحد ما الأصناف توصل من Firestore */
    el.empty.hidden = true;
    el.grid.innerHTML = new Array(7).join('<div class="skel"></div>');
  } else {
    state.products = DEMO.slice();
    renderGrid();
  }
  renderCart();
  subscribeSettings();
  subscribeProducts();
})();
