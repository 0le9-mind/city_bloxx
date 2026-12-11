/* City Bloxx — Telegram Mini App (стиль Nokia X2-00). Логіка, малювання, меню. */
(function () {
  'use strict';

  var tg = (window.Telegram && window.Telegram.WebApp) || null;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var t = function (k, v) { return CBI18N.t(k, v); };

  // ---------------------------------------------------------------- константи
  var W = 240, H = 320;
  var cv = $('#cv'), ctx = cv.getContext('2d'), phone = $('#phone');
  var FH = 46, BASEW = 44, PIVOT_Y = -8, ROPE = 90, GRAV = 1100;
  var BASE = { x: 0, w: 80 };

  // 7 видів будинків (за висотою) у кожному місті; колір і форму задає cities.js
  var FLOORS = [5, 7, 9, 11, 13, 15, 17];
  var RES = [6, 9, 12, 15, 18, 21, 24]; // мешканців на поверх при ідеальній вежі
  // чим більше кривих блоків, тим менше мешканців: 0 кривих = 100%, 1 = 95%, 2 = 90%, 3 = 80% ... не менше 40%
  var QUAL = [1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5];
  function qual(bad) { return bad < QUAL.length ? QUAL[bad] : 0.4; }
  var NTY = 7, PER = 4;                // 7 видів, по 4 контейнери кожного
  var PLOTS = [];
  (function () { for (var ty = 0; ty < NTY; ty++) for (var k = 0; k < PER; k++) PLOTS.push(ty); })();
  var TARGET = 4400;  // мешканців, щоб місто вважалось збудованим
  var BADMAX = 2;     // нерівних блоків, після яких дах уже не золотий
  var CITIES = window.CBCITIES;
  var CITY = CITIES[0], CT = [], CV = {};
  // суцільний помаранчевий блок режиму «на рекорд»
  var REC = { id: 'rec', wall: '#f09a2c', dark: '#b4670f', light: '#ffc766', win: '#9fd8ff', frame: '#6a3a08', roof: '#8a4c10', style: 'square' };
  // колір блоків у режимі «на рекорд» (за замовчуванням помаранчевий)
  var RECCOL = ['#f09a2c', '#f4f1ea', '#f4a9cb', '#8a5ab8', '#8a929a', '#8a5a3a', '#4fae4a'];
  function applyRecColor(i) {
    var w = RECCOL[i] || RECCOL[0];
    REC.wall = w; REC.dark = mix(w, '#000000', 0.3); REC.light = mix(w, '#ffffff', 0.35);
    REC.frame = mix(w, '#000000', 0.68); REC.roof = mix(w, '#000000', 0.4);
  }
  function mkTypes(c) {
    return c.c.map(function (w, i) {
      return { id: i, floors: FLOORS[i], wall: w, dark: mix(w, '#000000', 0.3), light: mix(w, '#ffffff', 0.35), win: c.w,
        frame: mix(w, '#000000', 0.68), roof: c.rc || mix(w, '#000000', 0.4), style: c.sd[i], rf: c.rf[i], pat: c.pat };
    });
  }
  function TY(i) { return i === 'rec' ? REC : (CT[i] || CT[0]); }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) {
    var A = hexRgb(a), B = hexRgb(b);
    return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * k); }).join(',') + ')';
  }

  // ---------------------------------------------------------------- стан гравця
  var KEY = 'cb_state_v2';
  function emptyCity() { return PLOTS.map(function () { return null; }); }
  function def() {
    return { v: 1, best: 0, bestH: 0, stars: 0, cur: 0, cs: CITIES.map(emptyCity), rec: null,
      hist: [], settings: { sound: true, vibe: true, lang: 'uk', rec: 0 } };
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY));
      if (o && o.v === 1) {
        var d = def();
        var s = Object.assign(d, o);
        s.settings = Object.assign(def().settings, o.settings || {});
        s.cs = CITIES.map(function (_, i) {
          var a = o.cs && o.cs[i];
          return Array.isArray(a) && a.length === PLOTS.length ? a : emptyCity();
        });
        // старий збережений Київ (по 3 ділянки на колір) переносимо в нові ділянки
        if (Array.isArray(o.plots) && o.plots.length === 12) {
          o.plots.forEach(function (p, i) {
            var idx = Math.floor(i / 3) * PER + i % 3;
            if (p && !s.cs[0][idx]) s.cs[0][idx] = p;
          });
        }
        delete s.plots; delete s.city; delete s.unl;
        s.cur = clamp(s.cur | 0, 0, CITIES.length - 1);
        if (!s.rec || !Array.isArray(s.rec.f) || !s.rec.f.length) s.rec = null;
        if (!Array.isArray(s.hist)) s.hist = [];
        return s;
      }
    } catch (e) {}
    return def();
  }
  var st = load();

  function plots(c) { return st.cs[c == null ? st.cur : c]; }
  function cityRes(c) { var n = 0; plots(c).forEach(function (p) { if (p) n += p[2]; }); return n; }
  function cityDone(c) { return cityRes(c) >= TARGET; }
  function cityUnlocked(c) { return c <= 0 || cityDone(c - 1); }
  function typeUnlocked(ty) {
    if (ty <= 0) return true;
    var pl = plots();
    for (var i = 0; i < PLOTS.length; i++) if (PLOTS[i] === ty - 1 && !pl[i]) return false;
    return true;
  }
  function totalRes() { return cityRes(); }
  function allRes() { var n = 0; st.cs.forEach(function (_, c) { n += cityRes(c); }); return n; }
  function goldCount() { var n = 0; st.cs.forEach(function (pl) { pl.forEach(function (p) { if (p && p[1]) n++; }); }); return n; }
  function doneCount() { var n = 0; st.cs.forEach(function (_, c) { if (cityDone(c)) n++; }); return n; }
  function cname(c) { return CITIES[c].n[Math.max(0, CBI18N.LANGS.indexOf(st.settings.lang))]; }
  function setCity(c) {
    st.cur = c; CITY = CITIES[c]; CT = mkTypes(CITY);
    var sb = CITY.sky[1], sl = mix(sb, '#7f9fbd', 0.3);
    CV = { h1: mix(CITY.gr, '#ffffff', 0.38), h2: mix(CITY.gr, '#ffffff', 0.12), g2: mix(CITY.gr, '#000000', 0.2),
      P: CBScene.palette(sb), sl: [sl, mix(sb, '#7f9fbd', 0.2), mix(sb, '#ffffff', 0.35)] };
  }
  if (!cityUnlocked(st.cur)) st.cur = 0;
  setCity(st.cur);
  st.settings.rec = clamp(st.settings.rec | 0, 0, RECCOL.length - 1);
  applyRecColor(st.settings.rec);

  var user = tg && tg.initDataUnsafe && tg.initDataUnsafe.user || null;
  var uid = (function () {
    if (user) return 'tg_' + user.id;
    var g = null;
    try { g = localStorage.getItem('cb_guest'); } catch (e) {}
    if (!g) {
      g = 'guest_' + Math.random().toString(36).slice(2, 10);
      try { localStorage.setItem('cb_guest', g); } catch (e) {}
    }
    return g;
  })();
  var pname = String(user ? (user.username || user.first_name || 'Player') : 'Guest').slice(0, 24);

  var saveTimer = null;
  function cloudPayload() {
    return {
      name: pname, best: st.best | 0, bestH: st.bestH | 0, stars: st.stars | 0,
      cs2: st.cs.map(function (pl) { return pl.map(function (p) { return p ? p[1] * 100000 + p[0] * 1000 + p[2] : 0; }); }),
      res: allRes(), cities: doneCount(), buildings: st.cs.reduce(function (a, pl) { return a + pl.filter(Boolean).length; }, 0)
    };
  }
  function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function save() {
    saveLocal();
    if (!CBCloud.enabled) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { CBCloud.savePlayer(uid, cloudPayload()); }, 800);
  }
  function flushCloud() {
    if (!CBCloud.enabled) return Promise.resolve(false);
    clearTimeout(saveTimer);
    return CBCloud.savePlayer(uid, cloudPayload());
  }
  async function cloudLoad() {
    var d = await CBCloud.loadPlayer(uid);
    if (!d) { save(); return; }
    var ch = false;
    if ((d.best | 0) > st.best) { st.best = d.best | 0; ch = true; }
    if ((d.bestH | 0) > st.bestH) { st.bestH = d.bestH | 0; ch = true; }
    function arrOf(x) { if (Array.isArray(x)) return x; var o = []; if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { o[+k] = x[k]; }); return o; }
    arrOf(d.cs2).forEach(function (row, c) {
      if (c >= CITIES.length) return;
      arrOf(row).forEach(function (n, i) {
        if (i >= PLOTS.length || !n) return;
        var p = [Math.floor(n / 1000) % 100, Math.floor(n / 100000), n % 1000], cur = st.cs[c][i];
        if (!cur || p[2] > cur[2]) { st.cs[c][i] = p; ch = true; }
      });
    });
    st.stars = goldCount();
    save();
  }

  // ---------------------------------------------------------------- вібрація
  function haptic(kind) {
    if (!st.settings.vibe) return;
    try {
      var hf = tg && tg.HapticFeedback;
      if (hf) {
        if (kind === 'light' || kind === 'medium' || kind === 'heavy') hf.impactOccurred(kind);
        else if (kind === 'success' || kind === 'error') hf.notificationOccurred(kind);
        else if (kind === 'select') hf.selectionChanged();
        return;
      }
      if (navigator.vibrate) {
        navigator.vibrate({ light: 10, medium: 20, heavy: 45, success: [15, 40, 15], error: [60, 40, 90], select: 5 }[kind] || 10);
      }
    } catch (e) {}
  }

  // ---------------------------------------------------------------- розмір екрана
  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight, top = 0, bot = 0;
    if (tg) {
      var a = tg.safeAreaInset || {}, c = tg.contentSafeAreaInset || {};
      top = (a.top || 0) + (c.top || 0); bot = a.bottom || 0;
    }
    vh = Math.max(200, vh - top - bot);
    var s = vw / W, h = vh / s;
    if (h > 540) { h = 540; s = Math.min(s, vh / h); }
    if (h < 280) { s = vh / 280; h = 280; }
    H = Math.round(h);
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    ctx.imageSmoothingEnabled = false;
    phone.style.width = (W * s) + 'px';
    phone.style.height = (H * s) + 'px';
    phone.style.setProperty('--u', s + 'px');
    document.body.style.paddingTop = top + 'px';
    document.body.style.paddingBottom = bot + 'px';
  }

// ---------------------------------------------------------------- малювання будівель
  function drawWin(c, x, y, w, h, T, k) {
    var sd = T.style;
    c.fillStyle = T.frame; c.fillRect(x - 1, y - 1, w + 2, h + 2);
    c.fillStyle = (sd === 'hotel' && k % 3 === 1) ? '#27506e' : T.win;
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x, y, w, Math.round(h * 0.3));
    c.fillStyle = 'rgba(0,40,90,.22)'; c.fillRect(x, y + Math.round(h * 0.72), w, h - Math.round(h * 0.72));
    c.fillStyle = T.frame;
    if (sd === 'grid') { c.fillRect(x + Math.round(w / 3), y, 1, h); c.fillRect(x + Math.round(w * 2 / 3), y, 1, h); c.fillRect(x, y + Math.round(h * 0.45), w, 1); }
    else if (sd === 'lattice') {
      c.fillRect(x + Math.round(w / 3), y, 1, h); c.fillRect(x + Math.round(w * 2 / 3), y, 1, h);
      c.fillRect(x, y + Math.round(h / 3), w, 1); c.fillRect(x, y + Math.round(h * 2 / 3), w, 1);
    } else { c.fillRect(x + ((w / 2) | 0), y, 1, h); c.fillRect(x, y + Math.round(h * 0.45), w, 1); }
    if (sd === 'arch') {
      c.fillStyle = T.wall; c.fillRect(x - 1, y - 1, 3, 2); c.fillRect(x + w - 2, y - 1, 3, 2);
      c.fillStyle = T.frame; c.fillRect(x, y, 2, 1); c.fillRect(x + w - 2, y, 1 + 1, 1);
    }
    if (sd === 'shutter') {
      c.fillStyle = T.dark; c.fillRect(x - 4, y - 1, 3, h + 2); c.fillRect(x + w + 1, y - 1, 3, h + 2);
      c.fillStyle = T.light; c.fillRect(x - 4, y - 1, 1, h + 2); c.fillRect(x + w + 1, y - 1, 1, h + 2);
    }
    if (sd === 'arch' || sd === 'square' || sd === 'hotel' || sd === 'shutter') {
      c.fillStyle = T.light; c.fillRect(x - 2, y + h + 1, w + 4, 2);
      c.fillStyle = T.dark; c.fillRect(x - 2, y + h + 3, w + 4, 1);
    }
  }

  function drawFloor(c, x, y, w, h, T, idx) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (w < 1) return;
    var i, k, px;
    c.fillStyle = T.wall; c.fillRect(x, y, w, h);
    if (h < 30) { // маленька версія для панорами міста
      c.fillStyle = T.light; c.fillRect(x, y, w, 1); c.fillRect(x, y, 1, h);
      c.fillStyle = T.dark; c.fillRect(x, y + h - 1, w, 1); c.fillRect(x + w - 1, y, 1, h);
      var mw = Math.max(3, Math.round(h * 0.34)), mh = Math.max(4, Math.round(h * 0.5)), mp = mw + 4;
      var mn = Math.floor(w / mp); if (mn < 1 && w >= mw + 2) mn = 1;
      var ms = x + Math.round((w - (mn * mp - 4)) / 2), my = y + Math.round(h * 0.25);
      for (i = 0; i < mn; i++) {
        c.fillStyle = T.win; c.fillRect(ms + i * mp, my, mw, mh);
        c.fillStyle = T.frame; c.fillRect(ms + i * mp, my + mh, mw, 1);
      }
      return;
    }
    // візерунок стіни залежить від міста
    var pat = T.pat || 'brick';
    if (pat === 'brick') {
      c.fillStyle = 'rgba(0,0,0,.13)';
      for (k = 0, i = y + 5; i < y + h - 4; i += 6, k++) {
        c.fillRect(x + 1, i, w - 2, 1);
        for (px = x + 3 + (k % 2) * 5; px < x + w - 2; px += 10) c.fillRect(px, i + 1, 1, 5);
      }
    } else if (pat === 'stone') {
      c.fillStyle = 'rgba(0,0,0,.10)';
      for (k = 0, i = y + 9; i < y + h - 4; i += 12, k++) {
        c.fillRect(x + 1, i, w - 2, 1);
        for (px = x + 6 + (k % 2) * 10; px < x + w - 2; px += 20) c.fillRect(px, i + 1, 1, 11);
      }
    } else if (pat === 'stripe') {
      c.fillStyle = 'rgba(0,0,0,.10)';
      for (px = x + 4; px < x + w - 3; px += 6) c.fillRect(px, y + 4, 1, h - 8);
    } else if (pat === 'board') {
      c.fillStyle = 'rgba(0,0,0,.10)';
      for (i = y + 6; i < y + h - 4; i += 4) c.fillRect(x + 1, i, w - 2, 1);
    } else if (pat === 'tiles') {
      c.fillStyle = 'rgba(255,255,255,.2)';
      for (k = 0, i = y + 4; i < y + h - 4; i += 6, k++)
        for (px = x + 3 + (k % 2) * 3; px < x + w - 4; px += 6) c.fillRect(px, i, 3, 3);
    }
    // карниз, пояс і бокові грані
    c.fillStyle = T.light; c.fillRect(x, y, w, 3); c.fillRect(x, y, 2, h);
    c.fillStyle = T.dark; c.fillRect(x, y + 3, w, 1); c.fillRect(x, y + h - 3, w, 3); c.fillRect(x + w - 3, y, 3, h);
    var sd = T.style, ww = 12, wh = 22, wy = y + 13;
    if (sd === 'grid') ww = 18;
    if (sd === 'shutter') ww = 10;
    if (sd === 'tower') { ww = 10; wh = 14; }
    if (sd === 'shop') {
      wh = 20; wy = y + 15;
      for (px = x + 2, k = 0; px < x + w - 3; px += 5, k++) {
        c.fillStyle = k % 2 ? '#fff' : '#e23b3b';
        c.fillRect(px, y + 5, Math.min(5, x + w - 3 - px), 7);
      }
      c.fillStyle = T.dark; c.fillRect(x + 2, y + 12, w - 5, 1);
    }
    if (sd === 'ribbon') { // стрічкові вікна по всій ширині
      for (k = 0; k < 2; k++) {
        var ry = y + 8 + k * 18;
        c.fillStyle = T.frame; c.fillRect(x + 4, ry - 1, w - 8, 14);
        c.fillStyle = T.win; c.fillRect(x + 5, ry, w - 10, 12);
        c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x + 5, ry, w - 10, 3);
        c.fillStyle = T.frame;
        for (px = x + 13; px < x + w - 6; px += 8) c.fillRect(px, ry, 1, 12);
      }
      return;
    }
    var pitch = ww + (sd === 'tower' ? 6 : sd === 'shutter' ? 12 : 8);
    var n = Math.floor((w - 10 + pitch - ww) / pitch); if (n < 1 && w >= ww + 6) n = 1;
    var sx0 = x + Math.round((w - (n * pitch - (pitch - ww))) / 2);
    for (i = 0; i < n; i++) {
      if (sd === 'tower') {
        drawWin(c, sx0 + i * pitch, y + 7, ww, wh, T, idx + i);
        drawWin(c, sx0 + i * pitch, y + 25, ww, wh, T, idx + i + 1);
      } else drawWin(c, sx0 + i * pitch, wy, ww, wh, T, idx + i);
    }
  }

  function drawRoof(c, x, y, w, T, gold) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    if (gold) T = Object.assign({}, T, { roof: '#d9a514', dark: '#a8780a', light: '#ffe680' });
    var r, rw, mid = x + ((w / 2) | 0), sd = T.style, top = 6, k, rad, by, bw;
    var rf = T.rf || (sd === 'arch' ? 'gable' : sd === 'tower' ? 'antenna' : 'flat');
    if (rf === 'gable') {
      if (w > 30) { c.fillStyle = T.dark; c.fillRect(x + w - 14, y - 16, 5, 12); c.fillStyle = T.light; c.fillRect(x + w - 14, y - 16, 5, 1); }
      for (r = 0; r < 10; r++) {
        rw = w + 4 - 6 * r;
        if (rw < 6) break;
        c.fillStyle = r % 2 ? T.roof : T.dark;
        c.fillRect(x - 2 + 3 * r, y - 2 - 2 * r, rw, 2);
        top = 2 + 2 * r + 2;
      }
    } else if (rf === 'antenna') {
      c.fillStyle = T.roof; c.fillRect(x + 2, y - 3, Math.max(1, w - 4), 3);
      c.fillStyle = gold ? '#ffe680' : '#cfd6dc'; c.fillRect(mid, y - 18, 2, 15);
      c.fillStyle = '#f33'; c.fillRect(mid - 1, y - 20, 4, 3);
      top = 22;
    } else if (rf === 'pagoda') {
      c.fillStyle = T.dark; c.fillRect(x + 3, y - 10, w - 6, 6);
      c.fillStyle = T.wall; c.fillRect(x + 4, y - 9, w - 8, 4);
      c.fillStyle = T.roof; c.fillRect(x - 5, y - 4, w + 10, 3); c.fillRect(x - 7, y - 6, 3, 2); c.fillRect(x + w + 4, y - 6, 3, 2);
      c.fillStyle = T.light; c.fillRect(x - 5, y - 4, w + 10, 1);
      c.fillStyle = T.roof; c.fillRect(x - 1, y - 13, w + 2, 3); c.fillRect(x - 3, y - 15, 3, 2); c.fillRect(x + w, y - 15, 3, 2);
      c.fillStyle = T.light; c.fillRect(x - 1, y - 13, w + 2, 1);
      c.fillStyle = T.roof; c.fillRect(mid - 2, y - 17, 4, 4);
      c.fillStyle = gold ? '#ffe680' : '#cfd6dc'; c.fillRect(mid, y - 23, 1, 6);
      top = 24;
    } else if (rf === 'dome') {
      rad = Math.min((w / 2 | 0) - 2, 15); by = y - 4;
      c.fillStyle = T.dark; c.fillRect(x + 2, y - 4, w - 4, 4);
      c.fillStyle = T.light; c.fillRect(x + 2, y - 4, w - 4, 1);
      for (k = 0; k <= rad; k++) {
        rw = Math.max(2, Math.round(Math.sqrt(rad * rad - k * k) * 2));
        c.fillStyle = T.roof; c.fillRect(mid - (rw / 2 | 0), by - 1 - k, rw, 1);
        if (rw > 6) { c.fillStyle = T.light; c.fillRect(mid - (rw / 2 | 0) + 2, by - 1 - k, 1, 1); }
      }
      c.fillStyle = T.dark; c.fillRect(mid, by - rad - 6, 1, 5);
      c.fillStyle = gold ? '#ffe680' : '#ffd23f'; c.fillRect(mid - 1, by - rad - 8, 3, 2);
      top = rad + 12;
    } else if (rf === 'spire') {
      c.fillStyle = T.roof; c.fillRect(x - 2, y - 4, w + 4, 4);
      c.fillStyle = T.light; c.fillRect(x - 2, y - 4, w + 4, 1);
      bw = Math.round(w * 0.5);
      for (k = 0; k < 16; k++) {
        rw = Math.max(2, Math.round((1 - k / 16) * (bw + 4)));
        c.fillStyle = k % 2 ? T.roof : T.dark;
        c.fillRect(mid - (rw / 2 | 0), y - 6 - k * 2, rw, 2);
      }
      c.fillStyle = gold ? '#ffe680' : '#cfd6dc'; c.fillRect(mid, y - 42, 1, 6);
      top = 42;
    } else {
      c.fillStyle = T.roof; c.fillRect(x - 2, y - 4, w + 4, 4);
      c.fillStyle = T.light; c.fillRect(x - 2, y - 4, w + 4, 1);
      if (sd === 'grid' || sd === 'ribbon') { c.fillStyle = '#9aa7b0'; c.fillRect(x + w - 16, y - 10, 10, 6); c.fillStyle = '#6c7780'; c.fillRect(x + w - 16, y - 5, 10, 1); }
      else { c.fillStyle = '#8a6a4a'; c.fillRect(x + 8, y - 13, 10, 8); c.fillStyle = '#5a4430'; c.fillRect(x + 9, y - 6, 2, 2); c.fillRect(x + 15, y - 6, 2, 2); }
      top = 14;
    }
    if (gold) drawStar(mid, y - top - 6, '#ffd23f', 2);
  }

  var STAR = ['..#..', '.###.', '#####', '.###.', '.#.#.'];
  function drawStar(x, y, col, s) {
    ctx.fillStyle = col;
    for (var r = 0; r < 5; r++) for (var q = 0; q < 5; q++)
      if (STAR[r].charAt(q) === '#') ctx.fillRect(Math.round(x + (q - 2) * s), Math.round(y + (r - 2) * s), s, s);
  }

  var FONT = '"Trebuchet MS", Verdana, "DejaVu Sans", Arial, sans-serif';
  function tx(s, x, y, col, al, size) {
    size = size || 12;
    ctx.font = 'bold ' + size + 'px ' + FONT;
    ctx.textAlign = al || 'left'; ctx.textBaseline = 'top';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, Math.round(size / 3));
    ctx.strokeStyle = '#0b1d33'; ctx.strokeText(s, x, y);
    ctx.fillStyle = col || '#fff'; ctx.fillText(s, x, y);
  }
  function tw(s, size) { ctx.font = 'bold ' + size + 'px ' + FONT; return Math.ceil(ctx.measureText(s).width); }
  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(8,26,50,.6)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x, y, w, 1);
  }

  // небо, хмари
  var clouds = [], bgStars = [], i0;
  for (i0 = 0; i0 < 7; i0++) clouds.push({ x: rnd(0, W), y: rnd(0, 560), s: rnd(0.7, 1.5), v: rnd(2, 7) });
  for (i0 = 0; i0 < 30; i0++) bgStars.push({ x: rnd(0, W), y: rnd(0, 440) });
  var tNow = 0;

  var skyline = [];
  (function () {
    var x = -20, bw;
    while (x < W * 2) { bw = Math.round(rnd(14, 30)); skyline.push({ x: x, w: bw, h: Math.round(rnd(36, 120)) }); x += bw + Math.round(rnd(0, 4)); }
  })();

  function drawSkyline(base, off, cols) {
    if (base - 130 > H) return;
    var i, b, bx, k, j, c1 = cols ? cols[0] : '#b4d4e6', c2 = cols ? cols[1] : '#c3deec', c3 = cols ? cols[2] : '#d9edf7';
    for (i = 0; i < skyline.length; i++) {
      b = skyline[i]; bx = Math.round(b.x - off);
      if (bx > W || bx + b.w < 0) continue;
      ctx.fillStyle = i % 2 ? c1 : c2;
      ctx.fillRect(bx, Math.round(base - b.h), b.w, b.h + 80);
      ctx.fillStyle = c3;
      for (k = Math.round(base - b.h) + 5; k < base - 4; k += 7)
        for (j = bx + 3; j < bx + b.w - 3; j += 6) ctx.fillRect(j, k, 2, 3);
    }
  }

  // пам'ятки міста на горизонті (повторюються через кожні 240 одиниць)
  function drawLandmarks(base, off) {
    var lm = CITY.lm, step = 240, i, i0 = Math.floor((off - 90) / step), i1 = Math.floor((off + W + 90) / step), kind, wx;
    for (i = i0; i <= i1; i++) {
      kind = lm[((i % lm.length) + lm.length) % lm.length];
      wx = i * step + 100 + (((i * 53) % 60) + 60) % 60;
      CBScene.landmark(ctx, kind, wx - off, base, CV.P);
    }
  }

  function drawSky(top, bot, prog, camY, dt) {
    var n = 14, i;
    for (i = 0; i < n; i++) {
      ctx.fillStyle = mix(top, bot, i / (n - 1));
      ctx.fillRect(0, Math.floor(i * H / n), W, Math.ceil(H / n) + 1);
    }
    for (i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      c.x += c.v * dt; if (c.x > W + 50) c.x = -50;
      var cy = Math.round(((c.y + camY * 0.25) % (H + 60)) - 30), cx = Math.round(c.x), s = c.s * 1.3;
      ctx.fillStyle = '#d2eaf6'; ctx.fillRect(cx + Math.round(2 * s), cy + Math.round(9 * s), Math.round(26 * s), Math.round(3 * s));
      ctx.fillStyle = '#fff';
      ctx.fillRect(cx, cy + Math.round(4 * s), Math.round(30 * s), Math.round(7 * s));
      ctx.fillRect(cx + Math.round(5 * s), cy, Math.round(14 * s), Math.round(9 * s));
      ctx.fillRect(cx + Math.round(14 * s), cy + Math.round(2 * s), Math.round(13 * s), Math.round(8 * s));
    }
  }

  // ---------------------------------------------------------------- люди з парасольками
  var PAL = { R: '#e04a3a', Y: '#f2c14e', n: '#22345c', f: '#f2c9a0', d: '#3a2a1a', k: '#111111', b: '#5a3a22', w: '#ffffff' };
  var MAN = [
    '...RRR...',
    '..RRRRR..',
    '.RRRRRRR.',
    '....d....',
    '..nnnnn..',
    '...fff...',
    '.YnnnnnY.',
    '.nnnYnnn.',
    '.nnnYnnn.',
    '..nnnnn..',
    '..nn.nn..',
    '..nn.nn..',
    '..kk.kk..'
  ];
  var WOMAN = [
    '...YYY...',
    '..YYYYY..',
    '.YYYYYYY.',
    '....d....',
    '...nnn...',
    '..bfffb..',
    '..bnnnb..',
    '..nnYnn..',
    '..nnYnn..',
    '.nnnnnnn.',
    '.nnnnnnn.',
    '..f...f..',
    '..k...k..'
  ];
  function drawPerson(x, y, kind, sc) {
    var rows = kind === 'm' ? MAN : WOMAN, r, q, ch;
    sc = sc || 1;
    x = Math.round(x); y = Math.round(y);
    for (r = 0; r < rows.length; r++)
      for (q = 0; q < 9; q++) {
        ch = rows[r].charAt(q);
        if (ch === '.') continue;
        ctx.fillStyle = PAL[ch]; ctx.fillRect(x + q * sc, y + r * sc, sc, sc);
      }
  }

  function spawnPair(g, idx) {
    if (g.crowd.length > 6) return;
    g.crowd.push({ idx: idx, side: -1, t: 0, dur: 2.3, kind: 'm', ox: -7, done: false });
    g.crowd.push({ idx: idx, side: 1, t: -0.25, dur: 2.5, kind: 'w', ox: 7, done: false });
  }

  function updateCrowd(g, dt) {
    var i, p, f;
    for (i = g.crowd.length - 1; i >= 0; i--) {
      p = g.crowd[i]; p.t += dt;
      if (!p.done && p.t >= p.dur) {
        p.done = true; g.people++;
        f = g.floors[p.idx];
        if (f) addParts(g, f.x + dispAt(g, p.idx, g.floors.length) + p.ox, (p.idx + 1) * FH, 5, 'star');
      }
      if (p.t >= p.dur + 0.35) g.crowd.splice(i, 1);
    }
  }

  function drawCrowd(g, n, sx, sy) {
    var i, p, f, u, e, wx, wy;
    for (i = 0; i < g.crowd.length; i++) {
      p = g.crowd[i];
      f = g.floors[p.idx];
      if (p.t < 0 || !f) continue;
      u = Math.min(1, p.t / p.dur); e = u * u * (3 - 2 * u);
      wx = f.x + dispAt(g, p.idx, n) + p.ox + p.side * 130 * (1 - e) + Math.sin(u * 11) * 5 * (1 - u);
      wy = (p.idx + 1) * FH + 130 * (1 - e) + Math.sin(u * 8) * 2;
      if (p.t > p.dur) ctx.globalAlpha = Math.max(0, 1 - (p.t - p.dur) / 0.35);
      drawPerson(sx(wx) - 9, sy(wy) - 26, p.kind, 2);
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- гра
  var view = 'menu', G = null, paused = false;

  function tierOf(g) { return g.mode === 'city' ? g.type : 'rec'; }

  function show(id) {
    $$('.scr').forEach(function (s) { s.classList.remove('on'); });
    if (id) $('#' + id).classList.add('on');
  }

  function startGame(mode, type, plot, rec) {
    type = type || 0;
    if (plot == null) plot = type * PER;
    if (mode === 'record' && !rec) st.rec = null;
    show(null);
    view = 'game'; paused = false;
    $('#btn-pause').classList.remove('hidden');
    G = {
      mode: mode, type: type, plot: plot, gold: false, roofT: 0, roofLanded: false, floors: [], curW: BASEW, combo: 0, maxCombo: 0, score: 0, perfects: 0,
      lives: 3, target: mode === 'city' ? FLOORS[type] : 0, city: st.cur, bad: 0, best0: st.best,
      state: 'ready', t: 0, ph: -Math.PI / 2, swing: 0, appear: 0, camX: 0, camY: 0,
      shake: 0, sway: 0, swayT: 0, instab: 0, swPh: 0, swAmp: 0, crowd: [], people: 0, parts: [], pieces: [], texts: [], drop: null, miss: null,
      wait: 0, newB: [], over: false
    };
    if (rec) restoreRec(G, rec);
    CBAudio.setTrack(mode === 'city' ? CITY.id : 'classic');
    ensureMusic();
  }

  // збережена гра на рекорд: можна вийти й продовжити з того ж місця
  function saveRec() {
    var g = G;
    if (!g || g.mode !== 'record' || g.over || !g.floors.length) return;
    st.rec = { f: g.floors.map(function (a) { return [Math.round(a.x * 10) / 10, a.w, a.pf ? 1 : 0]; }),
      s: g.score, l: g.lives, p: g.perfects, c: g.combo, mc: g.maxCombo, pe: g.people, i: Math.round(g.instab * 1000) / 1000 };
    saveLocal();
  }
  function restoreRec(g, r) {
    g.floors = r.f.map(function (a) { return { x: a[0], w: a[1], tier: 'rec', pf: !!a[2] }; });
    g.score = r.s | 0; g.lives = clamp(r.l | 0, 1, 3); g.perfects = r.p | 0; g.combo = r.c | 0;
    g.maxCombo = r.mc | 0; g.people = r.pe | 0; g.instab = r.i || 0;
    var n = g.floors.length, last = g.floors[n - 1] || BASE;
    g.camX = last.x; g.camY = Math.max(0, H * 0.66 - ((H - 34) - n * FH));
  }

  function dropBlock() {
    var g = G;
    if (!g || paused || g.state !== 'ready' || g.appear < 1) return;
    var n = g.floors.length, prev = n ? g.floors[n - 1] : BASE;
    var dx = g.swing, top = PIVOT_Y + Math.sqrt(ROPE * ROPE - dx * dx) + 2;
    var ground = H - 34;
    g.drop = { x: prev.x + dx, wy: (ground + g.camY) - (top + FH), vy: 0, w: g.curW, tier: tierOf(g) };
    g.state = 'drop';
    CBAudio.sfx.drop();
  }

  function addText(g, x, wy, s, col) { g.texts.push({ x: x, wy: wy, s: s, col: col || '#fff', life: 1.1 }); }
  function addParts(g, x, wy, n, type) {
    for (var i = 0; i < n; i++) {
      g.parts.push({
        x: x + rnd(-18, 18), wy: wy, vx: rnd(-50, 50) * (type === 'star' ? 1.6 : 1),
        vy: rnd(40, type === 'star' ? 170 : 90), life: rnd(0.5, 0.9), type: type,
        col: type === 'star' ? (Math.random() < 0.5 ? '#ffd23f' : '#fff6a0') : '#d8d0c0'
      });
    }
  }

  // повільне хитання вежі: чим вона вища й нерівніша, тим сильніше; верхні поверхи хитаються найбільше
  function dispAt(g, i, n) {
    if (!n) return 0;
    return g.swAmp * Math.sin(g.swPh) * Math.pow((i + 1) / n, 1.5);
  }

  function land() {
    var g = G, n = g.floors.length, prev = n ? g.floors[n - 1] : BASE, d = g.drop;
    var px = prev.x + (n ? dispAt(g, n - 1, n) : 0); // де верх вежі зараз, з урахуванням хитання
    var bx = d.x, bw = d.w, off = bx - px;
    var ov = Math.min(bx + bw / 2, px + prev.w / 2) - Math.max(bx - bw / 2, px - prev.w / 2);
    g.drop = null;
    // блок суцільний: він або стає на місце, або падає повністю
    if (ov < bw * 0.55) { doMiss(bx, bw, d.tier, off, n * FH); return; }

    var perfect = Math.abs(off) <= (g.mode === 'city' ? 6 : 4);
    if (!perfect) g.bad++;
    var nx = (perfect ? px : bx) - g.swAmp * Math.sin(g.swPh); // положення спокою нового поверху
    g.floors.push({ x: nx, w: bw, tier: d.tier, pf: perfect });
    if (perfect) g.instab *= 0.6;
    else g.instab = Math.min(1, g.instab + 0.12 + Math.abs(off) / (bw / 2) * 0.4);
    var cnt = g.floors.length;

    if (perfect) { g.combo++; g.perfects++; } else g.combo = 0;
    if (g.combo > g.maxCombo) g.maxCombo = g.combo;

    var pts = Math.round((10 + (perfect ? 25 : 0)) * (1 + 0.5 * Math.min(g.combo, 6)));
    g.score += pts;

    var wyTop = cnt * FH;
    addParts(g, nx, wyTop, 6, 'dust');
    if (perfect) {
      addParts(g, nx, wyTop, 12, 'star');
      spawnPair(g, cnt - 1);
      addText(g, nx, wyTop + 10, t('perfect') + (g.combo > 1 ? ' x' + g.combo : ''), '#ffd23f');
      CBAudio.sfx.perfect(g.combo);
      haptic(g.combo >= 3 ? 'heavy' : 'medium');
    } else {
      addText(g, nx, wyTop + 8, '+' + pts, '#fff');
      CBAudio.sfx.land();
      haptic('light');
    }
    g.sway = Math.min(4, g.sway + (perfect ? 0.2 : 0.6 + Math.abs(off) * 0.08));
    g.shake = Math.max(g.shake, perfect ? 1.2 : 0.8);

    if (g.mode === 'city' && cnt >= g.target) {
      // золотий дах: не більше двох нерівних блоків (промах теж рахується)
      g.gold = g.bad <= BADMAX;
      g.state = 'complete'; g.wait = 2.4; g.roofT = 0; g.roofLanded = false;
    } else {
      g.state = 'ready'; g.appear = 0; g.ph = -Math.PI / 2;
      saveRec();
    }
  }

  function spawnPiece(g, x, w, tier, wy, dir) {
    g.pieces.push({ x: x, w: w, wy: wy, vy: 0, vx: dir * 45, rot: 0, vr: dir * 2.2, tier: tier });
  }

  function doMiss(bx, bw, tier, off, wy) {
    var g = G;
    g.lives--; g.bad++; g.combo = 0; g.state = 'miss'; g.wait = 0.9; g.shake = 6;
    saveRec();
    var dir = off >= 0 ? 1 : -1;
    g.miss = { x: bx, w: bw, wy: wy, vy: 60, vx: dir * 70, rot: 0, vr: dir * 3, tier: tier };
    addText(g, bx, wy + 20, t('miss'), '#ff6a6a');
    CBAudio.sfx.miss();
    haptic('heavy'); haptic('error');
  }

  function commitRecord(final) {
    var g = G, isRec = false;
    if (!g || g.mode !== 'record') return false;
    isRec = g.score > g.best0 && g.score > 0;
    if (g.score > st.best) st.best = g.score;
    if (g.floors.length > st.bestH) st.bestH = g.floors.length;
    if (final) {
      if (g.committed) return isRec;
      g.committed = true;
      if (g.score > 0) {
        st.hist.push({ s: g.score, d: Date.now() });
        st.hist.sort(function (a, b) { return b.s - a.s; });
        st.hist = st.hist.slice(0, 5);
      }
    }
    save();
    return isRec;
  }

  function finish(done) {
    var g = G, isRec = false;
    g.state = 'over'; g.over = true;
    $('#btn-pause').classList.add('hidden');
    if (g.mode === 'record') {
      st.rec = null;
      isRec = commitRecord(true);
    } else {
      if (done) {
        var res = Math.round(g.target * RES[g.type] * qual(g.bad)), pl = plots(g.city), old = pl[g.plot], oldRes = old ? old[2] : 0;
        var wasDone = cityDone(g.city), before = [], ty;
        for (ty = 0; ty < NTY; ty++) before[ty] = typeUnlocked(ty);
        if (res > oldRes) pl[g.plot] = [g.target, g.gold ? 1 : 0, res];
        g.res = res; g.gain = Math.max(0, res - oldRes);
        for (ty = 0; ty < NTY; ty++) if (!before[ty] && typeUnlocked(ty)) g.newB.push(ty);
        g.cityDone = !wasDone && cityDone(g.city);
        st.stars = goldCount();
      }
      save();
    }
    if (isRec || done) haptic('success');
    showOver(done, isRec);
    flushCloud();
  }

  function showOver(done, isRec) {
    var g = G;
    var title = g.mode === 'record' ? (isRec ? t('new_record') : t('game_over')) : (g.cityDone ? t('city_done') : done ? (g.gold ? t('roof_gold') : t('roof_plain')) : t('building_failed'));
    $('#ov-title').textContent = title;
    var L = $('#ov-lines'); L.innerHTML = '';
    var add = function (s, cls) { var d = document.createElement('div'); d.textContent = s; if (cls) d.className = cls; L.appendChild(d); };
    if (g.mode === 'record') {
      add(t('score') + ': ' + g.score);
      add(t('floors') + ': ' + g.floors.length);
      add(t('people') + ': ' + g.people);
      add(t('best') + ': ' + st.best);
    } else {
      add(t('floors') + ': ' + g.floors.length + '/' + g.target);
      add(t('uneven') + ': ' + g.bad + (done ? ' · ' + Math.round(qual(g.bad) * 100) + '%' : ''));
      if (done) {
        add(t('res_gain', { n: g.gain }), 'gold');
        add(t('residents') + ': ' + totalRes() + ' / ' + TARGET, 'gold');
        if (g.bad > 0) add(t('quality_hint'));
        if (!g.gold) add(t('star_hint'));
        if (g.newB.length) add('★ ' + t('unlock_type'), 'gold');
        if (g.cityDone) {
          add(t('city_done_sub'), 'gold');
          if (g.city + 1 < CITIES.length) add('★ ' + t('city_unlocked', { n: cname(g.city + 1) }), 'gold');
        }
      }
    }
    $('#ov-city').classList.toggle('hidden', g.mode !== 'city');
    show('scr-over');
  }

  function updateGame(dt) {
    var g = G, i;
    g.t += dt; g.swayT += dt;
    g.sway *= Math.max(0, 1 - dt * 2.2);
    g.shake = Math.max(0, g.shake - dt * 14);
    var n = g.floors.length, prev = n ? g.floors[n - 1] : BASE;
    var hf = clamp((n - 4) / 18, 0, 1);
    g.swAmp += (20 * (0.12 + 0.88 * g.instab) * hf - g.swAmp) * Math.min(1, dt * 1.5);
    g.swPh += dt * Math.PI * 2 / 2.4;
    updateCrowd(g, dt);
    g.instab = Math.max(0, g.instab - dt * 0.02);
    g.camX += (prev.x - g.camX) * Math.min(1, dt * 4);
    var ground = H - 34, topT = H * 0.66;
    var camYT = Math.max(0, topT - (ground - n * FH));
    g.camY += (camYT - g.camY) * Math.min(1, dt * 3);

    if (g.state === 'ready') {
      g.appear = Math.min(1, g.appear + dt * 4);
      var amp, per, ty = g.mode === 'city' ? g.type : 3;
      if (g.mode === 'city') { amp = Math.min(44, 28 + n * 0.7 + ty * 0.8); per = Math.max(2.3, 3.5 - n * 0.05 - ty * 0.12); }
      else { amp = Math.min(46, 29 + n * 0.8); per = Math.max(2.1, 3.3 - n * 0.04); }
      var spd = 1 + 0.2 * Math.sin(g.t * 1.7) * clamp((n - 4) / 10, 0, 1); // кран то прискорюється, то сповільнюється
      g.ph += Math.PI * 2 / per * dt * spd;
      g.swing = Math.sin(g.ph) * amp;
    } else if (g.state === 'drop') {
      var d = g.drop;
      d.vy = Math.min(520, d.vy + GRAV * dt);
      d.wy -= d.vy * dt;
      if (d.wy <= n * FH) { d.wy = n * FH; land(); }
    } else if (g.state === 'miss') {
      var m = g.miss;
      m.vy += GRAV * dt; m.wy -= m.vy * dt; m.x += m.vx * dt; m.rot += m.vr * dt;
      g.wait -= dt;
      if (g.wait <= 0) {
        if (g.lives > 0) { g.state = 'ready'; g.appear = 0; g.ph = -Math.PI / 2; g.miss = null; }
        else finish(false);
      }
    } else if (g.state === 'complete') {
      g.roofT += dt;
      if (!g.roofLanded && g.roofT >= 0.7) {
        g.roofLanded = true; g.shake = 2.5; haptic(g.gold ? 'success' : 'medium');
        var lf = g.floors[n - 1];
        if (g.gold) { CBAudio.sfx.complete(); addParts(g, lf.x, n * FH + 10, 26, 'star'); addText(g, lf.x, n * FH + 34, t('roof_gold'), '#ffd23f'); }
        else { CBAudio.sfx.land(); addText(g, lf.x, n * FH + 26, t('roof_plain'), '#fff'); }
      }
      g.wait -= dt;
      if (g.wait <= 0) finish(true);
    }

    for (i = g.pieces.length - 1; i >= 0; i--) {
      var p = g.pieces[i];
      p.vy += GRAV * dt; p.wy -= p.vy * dt; p.x += p.vx * dt; p.rot += p.vr * dt;
      if (p.wy < -300) g.pieces.splice(i, 1);
    }
    for (i = g.parts.length - 1; i >= 0; i--) {
      var q = g.parts[i];
      q.life -= dt; q.x += q.vx * dt; q.wy += q.vy * dt; q.vy -= (q.type === 'star' ? 220 : 300) * dt;
      if (q.life <= 0) g.parts.splice(i, 1);
    }
    for (i = g.texts.length - 1; i >= 0; i--) {
      var s = g.texts[i];
      s.life -= dt; s.wy += 14 * dt;
      if (s.life <= 0) g.texts.splice(i, 1);
    }
  }

  // сяйво зірочок на блоках, поки вежа складається ідеально
  function drawGlow(x, y, w, i) {
    var k, a, px, py, s;
    ctx.globalAlpha = 0.08 + 0.07 * Math.sin(tNow * 6 + i); ctx.fillStyle = '#fff8c0'; ctx.fillRect(x, y, w, FH); ctx.globalAlpha = 1;
    for (k = 0; k < 4; k++) {
      a = Math.sin(tNow * 5 + i * 1.7 + k * 2.3);
      if (a < 0.2) continue;
      px = x + 4 + ((i * 37 + k * 53) % Math.max(8, w - 8));
      py = y + 4 + ((i * 29 + k * 41) % (FH - 8));
      s = a > 0.7 ? 3 : 2;
      ctx.fillStyle = k % 2 ? '#fff7b0' : '#ffd23f';
      ctx.fillRect(px - s, py, s * 2 + 1, 1); ctx.fillRect(px, py - s, 1, s * 2 + 1);
      ctx.fillStyle = '#fff'; ctx.fillRect(px, py, 1, 1);
    }
  }

  function drawGame(dt) {
    var g = G, i, n = g.floors.length, ground = H - 34;
    var prog = 0;
    ctx.save();
    if (g.shake > 0) ctx.translate(Math.round(rnd(-g.shake, g.shake) * 0.5), Math.round(rnd(-g.shake, g.shake) * 0.5));
    var cz = g.mode === 'city' ? CITY : null;
    drawSky(cz ? cz.sky[0] : '#6fc8f5', cz ? cz.sky[1] : '#e4f6ff', 0, g.camY, dt);

    var gy = Math.round(ground + g.camY);
    var prev = n ? g.floors[n - 1] : BASE;
    function sx(wx) { return Math.round(W / 2 + wx - g.camX); }
    function sy(wy) { return Math.round(ground + g.camY - wy); }

    drawSkyline(ground + g.camY * 0.6, g.camX * 0.25, cz ? CV.sl : null);
    if (cz) drawLandmarks(ground + g.camY * 0.6, g.camX * 0.25);
    if (gy < H) {
      ctx.fillStyle = '#7a4b26'; ctx.fillRect(0, gy, W, H - gy + 1);
      ctx.fillStyle = cz ? cz.gr : '#3fae3f'; ctx.fillRect(0, gy, W, 4);
      ctx.fillStyle = cz ? CV.g2 : '#2b8a2b'; ctx.fillRect(0, gy + 4, W, 1);
      for (var k = -8; k <= 8; k++) {
        var tx0 = sx(k * 83 + 30);
        if (tx0 < -10 || tx0 > W + 10) continue;
        if (cz) { if (!(cz.td && ((k * 37 + 400) % 10) / 10 >= cz.td)) CBScene.tree(ctx, cz.tr, tx0, gy, k); continue; }
        ctx.fillStyle = '#6b4a2a'; ctx.fillRect(tx0, gy - 6, 2, 6);
        ctx.fillStyle = '#2f9a3a'; ctx.fillRect(tx0 - 3, gy - 12, 8, 7);
        ctx.fillStyle = '#46c04f'; ctx.fillRect(tx0 - 2, gy - 12, 4, 3);
      }
      ctx.fillStyle = '#a0a0a8'; ctx.fillRect(sx(-BASE.w / 2), gy - 2, BASE.w, 10);
      ctx.fillStyle = '#6e6e78'; ctx.fillRect(sx(-BASE.w / 2), gy + 6, BASE.w, 2);
      ctx.fillStyle = '#c8c8d0'; ctx.fillRect(sx(-BASE.w / 2), gy - 2, BASE.w, 1);
    }

    // промах / обрізки
    var T;
    if (g.miss) drawRot(g.miss, sx, sy);
    for (i = 0; i < g.pieces.length; i++) drawRot(g.pieces[i], sx, sy);

    // вежа
    var topY = 0, topX = 0, topW = 0;
    var glowFrom = (g.gold && (g.state === 'complete' || g.over)) ? 0 : (g.combo > 0 ? n - g.combo : n);
    for (i = 0; i < n; i++) {
      var f = g.floors[i];
      var sw = g.sway * Math.sin(g.swayT * 14) * (i / Math.max(1, n));
      var fx = Math.round(W / 2 + f.x - g.camX + sw + dispAt(g, i, n) - f.w / 2), fy = Math.round(ground + g.camY - (i + 1) * FH);
      if (fy > H || fy < -FH) continue;
      drawFloor(ctx, fx, fy, f.w, FH, TY(f.tier), i);
      if (i >= glowFrom) drawGlow(fx, fy, f.w, i);
      if (i === n - 1) { topY = fy; topX = fx; topW = f.w; }
    }
    if (g.state === 'complete' || (g.over && g.mode === 'city' && n >= g.target && g.target)) {
      var ru = g.state === 'complete' ? Math.min(1, g.roofT / 0.7) : 1;
      if (n) drawRoof(ctx, topX, topY - Math.round(150 * (1 - ru * ru)), topW, CT[g.type], g.gold);
    }

    // кран і блок
    ctx.fillStyle = '#e0b020'; ctx.fillRect(0, 0, W, 3);
    ctx.fillStyle = '#1a1a1a';
    for (i = 0; i < W; i += 8) ctx.fillRect(i, 0, 4, 3);
    if (g.state === 'ready') {
      var dx = g.swing, pvx = sx(prev.x);
      var bob = PIVOT_Y + Math.sqrt(ROPE * ROPE - dx * dx);
      var ease = 1 - Math.pow(1 - g.appear, 2);
      var by = Math.round(bob + 2 - (1 - ease) * 40);
      var bcx = Math.round(pvx + dx);
      ctx.fillStyle = '#4a3a22'; ctx.fillRect(pvx - 4, 3, 8, 3);
      ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pvx + 0.5, 6); ctx.lineTo(bcx + 0.5, by); ctx.stroke();
      ctx.fillStyle = '#2a2018'; ctx.fillRect(bcx - 3, by - 6, 7, 6); ctx.fillStyle = '#e0b020'; ctx.fillRect(bcx - 1, by - 5, 3, 2);
      drawFloor(ctx, bcx - g.curW / 2, by, g.curW, FH, TY(tierOf(g)), n);
    } else if (g.state === 'drop' && g.drop) {
      var dr = g.drop;
      drawFloor(ctx, sx(dr.x) - dr.w / 2, sy(dr.wy + FH), dr.w, FH, TY(dr.tier), n);
    }

    drawCrowd(g, n, sx, sy);
    // частинки
    for (i = 0; i < g.parts.length; i++) {
      var p = g.parts[i], px = sx(p.x), py = sy(p.wy);
      if (p.type === 'star') drawStar(px, py, p.col, 2);
      else { ctx.fillStyle = p.col; ctx.fillRect(px, py, 2, 2); }
    }
    for (i = 0; i < g.texts.length; i++) {
      var q = g.texts[i];
      ctx.globalAlpha = Math.min(1, q.life * 2);
      tx(q.s, sx(q.x), sy(q.wy), q.col, 'center', 13);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // HUD
    var l1 = t('score') + ' ' + g.score, l2 = t('floors') + ' ' + n + (g.target ? '/' + g.target : '');
    var l3 = g.mode === 'city' ? t('uneven') + ' ' + g.bad + ' · ' + Math.round(qual(g.bad) * 100) + '%' : '';
    var lw = Math.max(tw(l1, 15), tw(l2, 12), l3 ? tw(l3, 12) : 0) + 10, lh = 38 + (l3 ? 15 : 0) + (g.combo > 1 ? 14 : 0);
    panel(3, 3, lw, lh);
    tx(l1, 8, 6, '#fff', 'left', 15);
    tx(l2, 8, 25, '#cfe8ff', 'left', 12);
    if (l3) tx(l3, 8, 40, g.bad > BADMAX ? '#ff8a8a' : g.bad > 0 ? '#ffb86a' : '#9dff9d', 'left', 12);
    if (g.combo > 1) tx('x' + g.combo + ' ★', 8, 40 + (l3 ? 15 : 0), '#ffd23f', 'left', 13);
    var hs = ''; for (i = 0; i < g.lives; i++) hs += '♥';
    var bs = t('best') + ' ' + st.best, rw = Math.max(tw(hs, 15), g.mode === 'record' ? tw(bs, 12) : 0) + 10;
    panel(214 - rw, 3, rw, g.mode === 'record' ? 38 : 24);
    tx(hs, 209, 6, '#ff5a5a', 'right', 15);
    if (g.mode === 'record') tx(bs, 209, 25, '#ffe9a0', 'right', 12);
    else {
      // ліворуч стовпчик квадратиків: по одному на кожен поверх будинку
      for (i = 0; i < g.target; i++) {
        var qy = H - 20 - i * 10;
        ctx.fillStyle = '#000'; ctx.fillRect(4, qy - 1, 10, 10);
        ctx.fillStyle = i < n ? (g.floors[i].pf ? '#ffd23f' : '#a9dcf8') : '#7a8fa0'; ctx.fillRect(5, qy, 8, 8);
      }
      if (g.gold) drawStar(9, H - 20 - g.target * 10 - 4, '#ffd23f', 2);
    }
    var pn = String(g.people); while (pn.length < 3) pn = '0' + pn;
    panel(W - 58, H - 24, 54, 20);
    drawPerson(W - 55, H - 21, 'm');
    tx(pn, W - 8, H - 22, '#fff', 'right', 12);
    if (n === 0 && g.state === 'ready' && !paused) {
      if (Math.floor(tNow * 2) % 2 === 0) tx(t('tap_hint'), W / 2, H - 20, '#fff', 'center', 11);
    }
  }

  function drawRot(o, sx, sy) {
    ctx.save();
    ctx.translate(sx(o.x), sy(o.wy + FH / 2));
    ctx.rotate(o.rot);
    drawFloor(ctx, -o.w / 2, -FH / 2, o.w, FH, TY(o.tier), 0);
    ctx.restore();
  }

  // ---------------------------------------------------------------- місто
  var PLOT = 50, CX0 = 14, CBW = 40;
  var camCity = 0, drag = null, mapToast = null, demoArm = 0;
  function chv() { return clamp(Math.floor((H - 52 - 90) / 21), 6, 12); }
  function plotX0(i) { return CX0 + i * PLOT + (PLOT - CBW) / 2; }
  function plotX(i) { return Math.round(plotX0(i) - camCity); }
  function cityMaxCam() { return Math.max(0, CX0 * 2 + PLOTS.length * PLOT - W); }
  function centerCity() {
    var k = 0, i, pl = plots();
    for (i = 0; i < PLOTS.length; i++) { k = i; if (!pl[i] && typeUnlocked(PLOTS[i])) break; }
    camCity = clamp(plotX0(k) + CBW / 2 - W / 2, 0, cityMaxCam());
  }

  // контейнер на ділянці: світиться кольором будинку, який тут треба збудувати
  function drawContainer(bx, gy, i) {
    var ty = PLOTS[i], T = CT[ty], open = cityUnlocked(st.cur) && typeUnlocked(ty), pulse = 0.5 + 0.5 * Math.sin(tNow * 4 + i), r;
    ctx.fillStyle = '#b8a77a'; ctx.fillRect(bx - 2, gy - 1, CBW + 4, 3);
    if (open) { ctx.globalAlpha = 0.15 + 0.2 * pulse; ctx.fillStyle = T.light; ctx.fillRect(bx - 3, gy - 30, CBW + 6, 31); ctx.globalAlpha = 1; }
    ctx.fillStyle = '#2e353c'; ctx.fillRect(bx + 1, gy - 26, CBW - 2, 26);
    ctx.fillStyle = '#5b6672'; ctx.fillRect(bx + 2, gy - 25, CBW - 4, 24);
    ctx.fillStyle = '#48525d';
    for (r = bx + 6; r < bx + CBW - 4; r += 6) ctx.fillRect(r, gy - 25, 1, 24);
    ctx.fillStyle = '#1b2026'; ctx.fillRect(bx + 8, gy - 20, CBW - 16, 12);
    if (open) {
      ctx.fillStyle = pulse > 0.5 ? T.light : T.wall; ctx.fillRect(bx + 9, gy - 19, CBW - 18, 10);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(bx + 9, gy - 19, CBW - 18, 2);
      tx('▼', bx + CBW / 2, gy - 44 + Math.round(2 * Math.sin(tNow * 5 + i)), T.light, 'center', 11);
    } else { // замок
      ctx.fillStyle = '#8b95a0'; ctx.fillRect(bx + CBW / 2 - 4, gy - 16, 8, 6);
      ctx.fillRect(bx + CBW / 2 - 3, gy - 20, 1, 4); ctx.fillRect(bx + CBW / 2 + 2, gy - 20, 1, 4); ctx.fillRect(bx + CBW / 2 - 3, gy - 20, 6, 1);
    }
  }

  function drawMapHud() {
    var total = totalRes(), p = Math.min(1, total / TARGET), w, open = cityUnlocked(st.cur);
    panel(6, 32, 228, 30);
    tx(t('residents') + ' ' + total + '/' + TARGET, 12, 34, '#fff', 'left', 12);
    ctx.fillStyle = '#000'; ctx.fillRect(11, 50, 218, 9);
    ctx.fillStyle = '#4a5560'; ctx.fillRect(12, 51, 216, 7);
    ctx.fillStyle = total >= TARGET ? '#ffd23f' : '#7dff7d'; ctx.fillRect(12, 51, Math.round(216 * p), 7);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(12, 51, Math.round(216 * p), 2);
    if (!open) tx(t('city_locked'), W / 2, 68, '#ffb86a', 'center', 11);
    else if (total >= TARGET) tx('★ ' + t('city_done') + ' ★', W / 2, 68, '#ffd23f', 'center', 14);
    if (mapToast && mapToast.t > 0) {
      w = tw(mapToast.s, 11) + 14;
      panel(Math.round(W / 2 - w / 2), Math.round(H * 0.34), w, 20);
      tx(mapToast.s, W / 2, Math.round(H * 0.34) + 4, '#fff', 'center', 11);
    }
  }

  function drawCity(dt) {
    var gy = H - 52, i, x, ch = chv();
    drawSky(CITY.sky[0], CITY.sky[1], 0, 0, dt);
    // далекі пагорби (у пустелі дюни), пам'ятки, ближні пагорби
    var dn = CITY.dune;
    for (x = 0; x < W; x += 4) {
      var h1 = dn ? 26 + 14 * Math.sin((x + camCity * 0.3) / 55) + 5 * Math.sin((x + camCity * 0.3) / 23) : 22 + 10 * Math.sin((x + camCity * 0.3) / 38) + 6 * Math.sin((x + camCity * 0.3) / 15);
      ctx.fillStyle = CV.h1; ctx.fillRect(x, Math.round(gy - h1), 4, Math.round(h1));
    }
    drawLandmarks(gy - 12, camCity * 0.5);
    for (x = 0; x < W; x += 4) {
      var h2 = dn ? 14 + 8 * Math.sin((x + camCity * 0.6) / 40 + 2) : 12 + 7 * Math.sin((x + camCity * 0.6) / 26 + 2);
      ctx.fillStyle = CV.h2; ctx.fillRect(x, Math.round(gy - h2), 4, Math.round(h2));
    }
    ctx.fillStyle = CITY.gr; ctx.fillRect(0, gy, W, 6);
    ctx.fillStyle = '#4b4b55'; ctx.fillRect(0, gy + 6, W, 14);
    ctx.fillStyle = '#e8e8a0';
    for (x = -((camCity | 0) % 16); x < W; x += 16) ctx.fillRect(x, gy + 12, 8, 2);
    ctx.fillStyle = '#7a4b26'; ctx.fillRect(0, gy + 20, W, H - gy);

    var td = CITY.td || 1;
    for (i = 0; i < PLOTS.length; i++) { // дерева між будинками
      var tg = plotX(i);
      if (tg > W + 20 || tg + CBW + 20 < 0) continue;
      if (td < 1 && ((i * 37 + 3) % 10) / 10 >= td) continue;
      CBScene.tree(ctx, CITY.tr, tg + CBW + 4, gy + 1, i);
      if (i % 2 === 0) CBScene.tree(ctx, CITY.tr, tg + 16, gy, i + 7);
    }
    var pl = plots();
    for (i = 0; i < PLOTS.length; i++) {
      var bx = plotX(i);
      if (bx > W || bx + CBW < 0) continue;
      var p = pl[i], T = CT[PLOTS[i]], k;
      if (p) {
        for (k = 0; k < p[0]; k++) drawFloor(ctx, bx, gy - (k + 1) * ch, CBW, ch, T, k);
        drawRoof(ctx, bx, gy - p[0] * ch, CBW, T, !!p[1]);
      } else drawContainer(bx, gy, i);
    }
    // транспорт і тварини на дорозі
    var vh = CITY.vh, per = W + 90;
    for (i = 0; i < vh.length; i++) {
      var dir = i % 2 ? -1 : 1, spd = CBScene.speed(vh[i]);
      var vx = (((tNow * spd * dir + i * 83) % per) + per) % per - 45;
      CBScene.veh(ctx, vh[i], vx, gy + (i % 2 ? 12 : 19), dir, tNow, i);
    }
    if (view === 'map') drawMapHud();
  }

  function updateMap() {
    var open = cityUnlocked(st.cur), has = plots().some(Boolean);
    $('#map-info').textContent = (st.cur + 1) + '/' + CITIES.length + '  ' + cname(st.cur) + (open ? '' : '  ✖');
    $('#map-hint').textContent = open ? t('map_tap') : '';
    $('#mp-prev').disabled = st.cur <= 0;
    $('#mp-next').disabled = st.cur >= CITIES.length - 1;
    var dm = $('#mp-demo');
    dm.classList.toggle('hidden', !(open && has && !cityDone(st.cur)));
    dm.textContent = t('demolish');
    demoArm = 0;
    mapToast = null;
  }

  function viewCity(c) {
    c = clamp(c, 0, CITIES.length - 1);
    if (c === st.cur) return;
    setCity(c); saveLocal();
    CBAudio.setTrack(CITY.id); ensureMusic();
    updateMap(); centerCity();
  }

  function demolish() {
    var dm = $('#mp-demo');
    if (!demoArm || Date.now() - demoArm > 3000) {
      demoArm = Date.now(); dm.textContent = t('demolish_ok');
      setTimeout(function () { if (view === 'map' && demoArm) { demoArm = 0; dm.textContent = t('demolish'); } }, 3100);
      return;
    }
    st.cs[st.cur] = emptyCity(); st.stars = goldCount(); save();
    updateMap(); centerCity();
    mapToast = { s: t('demolished'), t: 2 }; haptic('heavy');
  }

  function tapPlot(i) {
    var ty = PLOTS[i], pl = plots()[i];
    if (!cityUnlocked(st.cur)) { mapToast = { s: t('city_locked'), t: 2.4 }; haptic('error'); return; }
    if (!typeUnlocked(ty)) { mapToast = { s: t('plot_locked'), t: 2.4 }; haptic('error'); return; }
    if (pl && pl[2] >= FLOORS[ty] * RES[ty]) { mapToast = { s: t('plot_max'), t: 1.8 }; haptic('light'); return; }
    haptic('medium');
    startGame('city', ty, i);
  }
  function mapTap(e) {
    var rc = cv.getBoundingClientRect(), gy = H - 52, i, bx;
    var lx = (e.clientX - rc.left) * W / rc.width, ly = (e.clientY - rc.top) * H / rc.height;
    for (i = 0; i < PLOTS.length; i++) {
      bx = plotX(i);
      if (lx < bx - 3 || lx > bx + CBW + 3 || ly < gy - (17 * chv() + 45) || ly > gy + 24) continue;
      tapPlot(i); return;
    }
  }

  // ---------------------------------------------------------------- меню та екрани
  function ensureMusic() {
    if (!st.settings.sound) return;
    CBAudio.unlock(); CBAudio.musicStart();
  }

  function updateMenu() {
    $('#m-best').textContent = st.best;
    $('#m-stars').textContent = st.stars;
    var has = !!st.rec;
    $('#m-resume').classList.toggle('hidden', !has);
    if (has) $('#m-resume').textContent = t('continue_game') + ' · ' + st.rec.f.length;
    $('#m-rec').textContent = has ? t('new_game') : t('mode_record');
    buildColors();
    $('#m-cloud').textContent = !CBCloud.enabled || !CBCloud.online ? t('cloud_off') : t('cloud_on');
  }

  function go(n) {
    $('#btn-pause').classList.add('hidden');
    paused = false;
    if (n === 'record') { st.rec = null; startGame('record'); return; }
    if (n === 'menu') {
      if (G && !G.over) { commitRecord(false); saveRec(); }
      view = 'menu'; G = null; CBAudio.setTrack('classic'); updateMenu(); centerCity(); show('scr-menu');
    } else if (n === 'map') {
      if (G && !G.over) { commitRecord(false); saveRec(); }
      view = 'map'; G = null; CBAudio.setTrack(CITY.id); ensureMusic(); updateMap(); centerCity(); show('scr-map');
    }
    else if (n === 'lb') { view = 'menu'; show('scr-lb'); loadLB(); }
    else if (n === 'set') { view = 'menu'; buildSettings(); show('scr-set'); }
  }

  function applyLang() {
    CBI18N.setLang(st.settings.lang);
  }

  function buildColors() {
    var box = $('#m-cols'); box.innerHTML = '';
    RECCOL.forEach(function (c, i) {
      var b = document.createElement('button');
      b.className = 'sw' + (i === st.settings.rec ? ' on' : ''); b.style.background = c;
      b.onclick = function () { st.settings.rec = i; applyRecColor(i); save(); buildColors(); };
      box.appendChild(b);
    });
  }

  function buildSettings() {
    function tog(id, on) {
      var e = $(id); e.textContent = on ? t('on') : t('off'); e.classList.toggle('off', !on);
    }
    tog('#set-sound', st.settings.sound);
    tog('#set-vibe', st.settings.vibe);
    var canFull = !!(tg && tg.requestFullscreen && tg.isVersionAtLeast && tg.isVersionAtLeast('8.0'));
    $('#row-full').classList.toggle('hidden', !canFull);
    if (canFull) tog('#set-full', !!tg.isFullscreen);
    var L = $('#lang-list'); L.innerHTML = '';
    CBI18N.LANGS.forEach(function (code) {
      var b = document.createElement('button');
      b.className = 'lang' + (st.settings.lang === code ? ' sel' : '');
      b.textContent = CBI18N.NAMES[code];
      b.onclick = function () { st.settings.lang = code; save(); applyLang(); buildSettings(); updateMenu(); };
      L.appendChild(b);
    });
  }

  async function loadLB() {
    var list = $('#lb-list'), note = $('#lb-note');
    list.textContent = t('loading'); note.textContent = '';
    var rows = null;
    if (CBCloud.enabled) { await flushCloud(); rows = await CBCloud.top(20); }
    list.innerHTML = '';
    function row(rank, name, val, me) {
      var d = document.createElement('div'); d.className = 'lbrow' + (me ? ' me' : '');
      [rank + '.', name, String(val)].forEach(function (s) { var sp = document.createElement('span'); sp.textContent = s; d.appendChild(sp); });
      list.appendChild(d);
    }
    if (rows) {
      if (!rows.length) list.textContent = t('lb_empty');
      rows.forEach(function (r, i) { row(i + 1, r.name, r.best, r.id === uid); });
      note.textContent = t('cloud_on');
    } else {
      if (!st.hist.length) list.textContent = t('lb_empty');
      st.hist.forEach(function (h, i) { row(i + 1, pname, h.s, true); });
      note.textContent = t('lb_offline');
    }
  }

  // ---------------------------------------------------------------- події
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b || b.disabled) return;
    CBAudio.sfx.click(); haptic('select');
    var go_ = b.getAttribute('data-go');
    if (go_) go(go_);
  });

  $('#m-resume').onclick = function () { if (st.rec) startGame('record', 0, null, st.rec); };
  $('#mp-prev').onclick = function () { viewCity(st.cur - 1); };
  $('#mp-next').onclick = function () { viewCity(st.cur + 1); };
  $('#mp-demo').onclick = demolish;
  $('#set-sound').onclick = function () { st.settings.sound = !st.settings.sound; CBAudio.setSound(st.settings.sound); if (st.settings.sound) ensureMusic(); save(); buildSettings(); };
  $('#set-vibe').onclick = function () { st.settings.vibe = !st.settings.vibe; save(); buildSettings(); haptic('medium'); };
  $('#set-full').onclick = function () {
    try { if (tg.isFullscreen) tg.exitFullscreen(); else tg.requestFullscreen(); } catch (e) {}
    setTimeout(function () { resize(); buildSettings(); }, 400);
  };
  $('#btn-pause').onclick = function () { if (G && !G.over) setPause(true); };
  $('#pa-resume').onclick = function () { setPause(false); };
  $('#pa-menu').onclick = function () { setPause(false); go('menu'); };
  $('#ov-retry').onclick = function () { if (G) startGame(G.mode, G.type, G.plot); };

  function setPause(p) {
    paused = p;
    $('#scr-pause').classList.toggle('on', p);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && view === 'game' && G && !G.over) setPause(true); });

  phone.addEventListener('pointerdown', function (e) {
    ensureMusic();
    if (e.target.closest && e.target.closest('button')) return;
    if (view === 'game') dropBlock();
    else if (view === 'map') {
      drag = { x: e.clientX, cam: camCity, moved: false };
      try { phone.setPointerCapture(e.pointerId); } catch (er) {}
    }
  });
  phone.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var ddx = e.clientX - drag.x;
    if (Math.abs(ddx) > 8) drag.moved = true;
    if (drag.moved) camCity = clamp(drag.cam - ddx / (phone.clientWidth / W), 0, cityMaxCam());
  });
  function endDrag(e) {
    var d = drag; drag = null;
    if (d && !d.moved && e && e.type === 'pointerup' && view === 'map') mapTap(e);
  }
  phone.addEventListener('pointerup', endDrag);
  phone.addEventListener('pointercancel', endDrag);
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') { if (view === 'game') { e.preventDefault(); dropBlock(); } }
  });
  window.addEventListener('resize', resize);

  // ---------------------------------------------------------------- цикл
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now; tNow += dt;
    if (mapToast) mapToast.t -= dt;
    if (view === 'game' && G) {
      if (!paused) updateGame(dt);
      drawGame(paused ? 0 : dt);
    } else drawCity(dt);
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- старт
  if (tg) {
    try {
      tg.ready(); tg.expand();
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      if (tg.setHeaderColor) tg.setHeaderColor('#0d1822');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#0d1822');
      tg.onEvent('viewportChanged', resize);
      tg.onEvent('safeAreaChanged', resize);
      tg.onEvent('contentSafeAreaChanged', resize);
      tg.onEvent('fullscreenChanged', resize);
    } catch (e) {}
  }
  CBAudio.setSound(st.settings.sound);
  applyLang();
  resize();
  st.stars = goldCount();
  updateMenu();
  go('menu');
  requestAnimationFrame(frame);

  CBCloud.init().then(function (ok) {
    if (ok) return cloudLoad();
  }).then(function () { updateMenu(); }).catch(function () { updateMenu(); });

  // для налагодження з консолі
  window.CityBloxx = { startGame: startGame, dropBlock: dropBlock, go: go, state: function () { return G; }, st: st,
    plotPos: function (i) { return { x: plotX(i) + CBW / 2, y: H - 52 - 14 }; }, totalRes: totalRes, TARGET: TARGET,
    cam: function (x) { camCity = clamp(x, 0, cityMaxCam()); }, viewCity: viewCity, cityDone: cityDone, cityUnlocked: cityUnlocked, CITIES: CITIES, plots: plots };
})();
