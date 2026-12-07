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

    var TYPES = [
    { id: 'blue',   floors: 5,  wall: '#6fb8ec', dark: '#3f86bd', light: '#a9dcf8', win: '#ffe9a0', frame: '#1f4a70', roof: '#2f6a9a', style: 'square' },
    { id: 'red',    floors: 7,  wall: '#d9473b', dark: '#9c2a24', light: '#f27a63', win: '#8fd0ff', frame: '#5a1c18', roof: '#7a2a22', style: 'arch' },
    { id: 'green',  floors: 9,  wall: '#4fae4a', dark: '#2f7a30', light: '#86d878', win: '#a8e0ff', frame: '#1d4a1e', roof: '#2f6a2e', style: 'grid' },
    { id: 'orange', floors: 11, wall: '#f09a2c', dark: '#b4670f', light: '#ffc766', win: '#9fd8ff', frame: '#6a3a08', roof: '#8a4c10', style: 'tower' }
  ];
  // суцільний помаранчевий блок режиму «на рекорд»
  var REC = { id: 'rec', wall: '#f09a2c', dark: '#b4670f', light: '#ffc766', win: '#9fd8ff', frame: '#6a3a08', roof: '#8a4c10', style: 'square' };
  function TY(i) { return i === 'rec' ? REC : (TYPES[i] || TYPES[0]); }

  // 12 ділянок міста (по 3 на колір). Новий колір відкривається, коли збудовані всі ділянки попереднього.
  var PLOTS = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3];
  var RES = [4, 6, 8, 10]; // мешканців на поверх (звичайний дах дає 60%)
  var TARGET = 640;        // сума мешканців, після якої місто збудоване

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) {
    var A = hexRgb(a), B = hexRgb(b);
    return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * k); }).join(',') + ')';
  }

  // ---------------------------------------------------------------- стан гравця
  var KEY = 'cb_state_v2';
  function def() {
    return { v: 1, best: 0, bestH: 0, stars: 0, plots: PLOTS.map(function () { return null; }),
      hist: [], settings: { sound: true, vibe: true, lang: 'uk' } };
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY));
      if (o && o.v === 1) {
        var d = def();
        var s = Object.assign(d, o);
        s.settings = Object.assign(def().settings, o.settings || {});
        if (!Array.isArray(s.plots) || s.plots.length !== PLOTS.length) s.plots = def().plots;
        delete s.city; delete s.unl;
        if (!Array.isArray(s.hist)) s.hist = [];
        return s;
      }
    } catch (e) {}
    return def();
  }
  var st = load();

  function typeUnlocked(ty) {
    if (ty <= 0) return true;
    for (var i = 0; i < PLOTS.length; i++) if (PLOTS[i] === ty - 1 && !st.plots[i]) return false;
    return true;
  }
  function totalRes() { var n = 0; st.plots.forEach(function (p) { if (p) n += p[2]; }); return n; }
  function goldCount() { var n = 0; st.plots.forEach(function (p) { if (p && p[1]) n++; }); return n; }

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
      plots2: st.plots.map(function (p) { return p ? p[1] * 100000 + p[0] * 1000 + p[2] : 0; }),
      res: totalRes(), buildings: st.plots.filter(Boolean).length
    };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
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
    if (Array.isArray(d.plots2)) {
      d.plots2.forEach(function (n, i) {
        if (i >= PLOTS.length || !n) return;
        var p = [Math.floor(n / 1000) % 100, Math.floor(n / 100000), n % 1000], cur = st.plots[i];
        if (!cur || p[2] > cur[2]) { st.plots[i] = p; ch = true; }
      });
    }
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
    if (sd === 'grid') { c.fillRect(x + Math.round(w / 3), y, 1, h); c.fillRect(x + Math.round(w * 2 / 3), y, 1, h); }
    else c.fillRect(x + ((w / 2) | 0), y, 1, h);
    c.fillRect(x, y + Math.round(h * 0.45), w, 1);
    if (sd === 'arch') {
      c.fillStyle = T.wall; c.fillRect(x - 1, y - 1, 3, 2); c.fillRect(x + w - 2, y - 1, 3, 2);
      c.fillStyle = T.frame; c.fillRect(x, y, 2, 1); c.fillRect(x + w - 2, y, 2, 1);
    }
    if (sd === 'arch' || sd === 'square' || sd === 'hotel') {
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
    // цегляна кладка
    c.fillStyle = 'rgba(0,0,0,.13)';
    for (k = 0, i = y + 5; i < y + h - 4; i += 6, k++) {
      c.fillRect(x + 1, i, w - 2, 1);
      for (px = x + 3 + (k % 2) * 5; px < x + w - 2; px += 10) c.fillRect(px, i + 1, 1, 5);
    }
    // карниз, пояс і бокові грані
    c.fillStyle = T.light; c.fillRect(x, y, w, 3); c.fillRect(x, y, 2, h);
    c.fillStyle = T.dark; c.fillRect(x, y + 3, w, 1); c.fillRect(x, y + h - 3, w, 3); c.fillRect(x + w - 3, y, 3, h);
    var sd = T.style, ww = 12, wh = 22, wy = y + 13;
    if (sd === 'grid') ww = 18;
    if (sd === 'tower') { ww = 10; wh = 14; }
    if (sd === 'shop') {
      wh = 20; wy = y + 15;
      for (px = x + 2, k = 0; px < x + w - 3; px += 5, k++) {
        c.fillStyle = k % 2 ? '#fff' : '#e23b3b';
        c.fillRect(px, y + 5, Math.min(5, x + w - 3 - px), 7);
      }
      c.fillStyle = T.dark; c.fillRect(x + 2, y + 12, w - 5, 1);
    }
    var pitch = ww + (sd === 'tower' ? 6 : 8);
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
    var r, rw, mid = x + ((w / 2) | 0), sd = T.style, top = 6;
    if (sd === 'arch') {
      if (w > 30) { c.fillStyle = T.dark; c.fillRect(x + w - 14, y - 16, 5, 12); c.fillStyle = T.light; c.fillRect(x + w - 14, y - 16, 5, 1); }
      for (r = 0; r < 10; r++) {
        rw = w + 4 - 6 * r;
        if (rw < 6) break;
        c.fillStyle = r % 2 ? T.roof : T.dark;
        c.fillRect(x - 2 + 3 * r, y - 2 - 2 * r, rw, 2);
        top = 2 + 2 * r + 2;
      }
    } else if (sd === 'tower') {
      c.fillStyle = T.roof; c.fillRect(x + 2, y - 3, Math.max(1, w - 4), 3);
      c.fillStyle = gold ? '#ffe680' : '#cfd6dc'; c.fillRect(mid, y - 18, 2, 15);
      c.fillStyle = '#f33'; c.fillRect(mid - 1, y - 20, 4, 3);
      top = 22;
    } else {
      c.fillStyle = T.roof; c.fillRect(x - 2, y - 4, w + 4, 4);
      c.fillStyle = T.light; c.fillRect(x - 2, y - 4, w + 4, 1);
      if (sd === 'grid') { c.fillStyle = '#9aa7b0'; c.fillRect(x + w - 16, y - 10, 10, 6); c.fillStyle = '#6c7780'; c.fillRect(x + w - 16, y - 5, 10, 1); }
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

  function drawSkyline(base, off) {
    if (base - 130 > H) return;
    var i, b, bx, k, j;
    for (i = 0; i < skyline.length; i++) {
      b = skyline[i]; bx = Math.round(b.x - off);
      if (bx > W || bx + b.w < 0) continue;
      ctx.fillStyle = i % 2 ? '#b4d4e6' : '#c3deec';
      ctx.fillRect(bx, Math.round(base - b.h), b.w, b.h + 80);
      ctx.fillStyle = '#d9edf7';
      for (k = Math.round(base - b.h) + 5; k < base - 4; k += 7)
        for (j = bx + 3; j < bx + b.w - 3; j += 6) ctx.fillRect(j, k, 2, 3);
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

  function startGame(mode, type, plot) {
    type = type || 0;
    if (plot == null) plot = PLOTS.indexOf(type);
    show(null);
    view = 'game'; paused = false;
    $('#btn-pause').classList.remove('hidden');
    G = {
      mode: mode, type: type, plot: plot, gold: false, roofT: 0, roofLanded: false, floors: [], curW: BASEW, combo: 0, maxCombo: 0, score: 0, perfects: 0,
      lives: 3, target: mode === 'city' ? TYPES[type].floors : 0,
      state: 'ready', t: 0, ph: -Math.PI / 2, swing: 0, appear: 0, camX: 0, camY: 0,
      shake: 0, sway: 0, swayT: 0, instab: 0, swPh: 0, swAmp: 0, crowd: [], people: 0, parts: [], pieces: [], texts: [], drop: null, miss: null,
      wait: 0, newB: [], over: false
    };
    ensureMusic();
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
    if (ov < bw * 0.5) { doMiss(bx, bw, d.tier, off, n * FH); return; }

    var perfect = Math.abs(off) <= 4;
    var nx = (perfect ? px : bx) - g.swAmp * Math.sin(g.swPh); // положення спокою нового поверху
    g.floors.push({ x: nx, w: bw, tier: d.tier, pf: perfect });
    if (perfect) g.instab *= 0.6;
    else g.instab = Math.min(1, g.instab + 0.1 + Math.abs(off) / (bw / 2) * 0.35);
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
      // золотий дах: без втрачених життів і хоча б половина поверхів влучена ідеально
      g.gold = g.lives === 3 && g.perfects >= Math.ceil(g.target / 2);
      g.state = 'complete'; g.wait = 2.4; g.roofT = 0; g.roofLanded = false;
    } else {
      g.state = 'ready'; g.appear = 0; g.ph = -Math.PI / 2;
    }
  }

  function spawnPiece(g, x, w, tier, wy, dir) {
    g.pieces.push({ x: x, w: w, wy: wy, vy: 0, vx: dir * 45, rot: 0, vr: dir * 2.2, tier: tier });
  }

  function doMiss(bx, bw, tier, off, wy) {
    var g = G;
    g.lives--; g.combo = 0; g.state = 'miss'; g.wait = 0.9; g.shake = 6;
    var dir = off >= 0 ? 1 : -1;
    g.miss = { x: bx, w: bw, wy: wy, vy: 60, vx: dir * 70, rot: 0, vr: dir * 3, tier: tier };
    addText(g, bx, wy + 20, t('miss'), '#ff6a6a');
    CBAudio.sfx.miss();
    haptic('heavy'); haptic('error');
  }

  function commitRecord() {
    var g = G, isRec = false;
    if (!g || g.mode !== 'record' || g.committed) return false;
    g.committed = true;
    if (g.score > st.best) { st.best = g.score; isRec = g.score > 0; }
    if (g.floors.length > st.bestH) st.bestH = g.floors.length;
    if (g.score > 0) {
      st.hist.push({ s: g.score, d: Date.now() });
      st.hist.sort(function (a, b) { return b.s - a.s; });
      st.hist = st.hist.slice(0, 5);
    }
    save();
    return isRec;
  }

  function finish(done) {
    var g = G, earned = 0, isRec = false;
    g.state = 'over'; g.over = true;
    $('#btn-pause').classList.add('hidden');
    if (g.mode === 'record') {
      isRec = commitRecord();
    } else {
      if (done) {
        var res = Math.round(g.target * RES[g.type] * (g.gold ? 1 : 0.6)), old = st.plots[g.plot], oldRes = old ? old[2] : 0;
        var before = TYPES.map(function (_, ty) { return typeUnlocked(ty); });
        if (res > oldRes) st.plots[g.plot] = [g.target, g.gold ? 1 : 0, res];
        g.res = res; g.gain = Math.max(0, res - oldRes);
        TYPES.forEach(function (_, ty) { if (!before[ty] && typeUnlocked(ty)) g.newB.push(ty); });
        st.stars = goldCount();
      }
      save();
    }
    if (isRec || done) haptic('success');
    showOver(done, isRec, earned);
    flushCloud();
  }

  function showOver(done, isRec, earned) {
    var g = G;
    var cityDone = g.mode === 'city' && done && totalRes() >= TARGET;
    var title = g.mode === 'record' ? (isRec ? t('new_record') : t('game_over')) : (cityDone ? t('city_done') : done ? (g.gold ? t('roof_gold') : t('roof_plain')) : t('building_failed'));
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
      add(t('people') + ': ' + g.people);
      if (done) {
        add(t('res_gain', { n: g.gain }), 'gold');
        add(t('residents') + ': ' + totalRes() + ' / ' + TARGET, 'gold');
        if (!g.gold) add(t('star_hint'));
        if (cityDone) add(t('city_done_sub'), 'gold');
      }
    }
    g.newB.forEach(function (i) { add('★ ' + t('new_building') + ' ' + t('tp_' + TYPES[i].id), 'gold'); });
    $('#ov-city').classList.toggle('hidden', g.mode !== 'city');
    show('scr-over');
  }

  function updateGame(dt) {
    var g = G, i;
    g.t += dt; g.swayT += dt;
    g.sway *= Math.max(0, 1 - dt * 2.2);
    g.shake = Math.max(0, g.shake - dt * 14);
    var n = g.floors.length, prev = n ? g.floors[n - 1] : BASE;
    var hf = clamp((n - 4) / 22, 0, 1);
    g.swAmp += (14 * (0.12 + 0.88 * g.instab) * hf - g.swAmp) * Math.min(1, dt * 1.5);
    g.swPh += dt * Math.PI * 2 / 2.4;
    updateCrowd(g, dt);
    g.instab = Math.max(0, g.instab - dt * 0.02);
    g.camX += (prev.x - g.camX) * Math.min(1, dt * 4);
    var ground = H - 34, topT = H * 0.66;
    var camYT = Math.max(0, topT - (ground - n * FH));
    g.camY += (camYT - g.camY) * Math.min(1, dt * 3);

    if (g.state === 'ready') {
      g.appear = Math.min(1, g.appear + dt * 4);
      var amp = Math.min(40, 27 + n * 0.6);
      var per = g.mode === 'city' ? Math.max(2.8, 3.6 - n * 0.04) : Math.max(2.5, 3.4 - n * 0.03);
      g.ph += Math.PI * 2 / per * dt;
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
    drawSky('#6fc8f5', '#e4f6ff', 0, g.camY, dt);

    var gy = Math.round(ground + g.camY);
    var prev = n ? g.floors[n - 1] : BASE;
    function sx(wx) { return Math.round(W / 2 + wx - g.camX); }
    function sy(wy) { return Math.round(ground + g.camY - wy); }

    drawSkyline(ground + g.camY * 0.6, g.camX * 0.25);
    if (gy < H) {
      ctx.fillStyle = '#7a4b26'; ctx.fillRect(0, gy, W, H - gy + 1);
      ctx.fillStyle = '#3fae3f'; ctx.fillRect(0, gy, W, 4);
      ctx.fillStyle = '#2b8a2b'; ctx.fillRect(0, gy + 4, W, 1);
      for (var k = -8; k <= 8; k++) {
        var tx0 = sx(k * 83 + 30);
        if (tx0 < -10 || tx0 > W + 10) continue;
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
      if (n) drawRoof(ctx, topX, topY - Math.round(150 * (1 - ru * ru)), topW, TYPES[g.type], g.gold);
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
    var l3 = g.mode === 'city' ? '★ ' + g.perfects + '/' + Math.ceil(g.target / 2) : '';
    var lw = Math.max(tw(l1, 15), tw(l2, 12), l3 ? tw(l3, 12) : 0) + 10, lh = 38 + (l3 ? 15 : 0) + (g.combo > 1 ? 14 : 0);
    panel(3, 3, lw, lh);
    tx(l1, 8, 6, '#fff', 'left', 15);
    tx(l2, 8, 25, '#cfe8ff', 'left', 12);
    if (l3) tx(l3, 8, 40, g.perfects >= Math.ceil(g.target / 2) ? '#ffd23f' : '#ffe9a0', 'left', 12);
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
  var PLOT = 50, CX0 = 14, CH = 12, CBW = 40;
  var camCity = 0, drag = null, mapToast = null;
  function plotX0(i) { return CX0 + i * PLOT + (PLOT - CBW) / 2; }
  function plotX(i) { return Math.round(plotX0(i) - camCity); }
  function cityMaxCam() { return Math.max(0, CX0 * 2 + PLOTS.length * PLOT - W); }
  function centerCity() {
    var k = 0, i;
    for (i = 0; i < PLOTS.length; i++) { k = i; if (!st.plots[i] && typeUnlocked(PLOTS[i])) break; }
    camCity = clamp(plotX0(k) + CBW / 2 - W / 2, 0, cityMaxCam());
  }

  // контейнер на ділянці: світиться кольором будинку, який тут треба збудувати
  function drawContainer(bx, gy, i) {
    var ty = PLOTS[i], T = TYPES[ty], open = typeUnlocked(ty), pulse = 0.5 + 0.5 * Math.sin(tNow * 4 + i), r;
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
    var total = totalRes(), p = Math.min(1, total / TARGET), w;
    panel(70, 6, 164, 36);
    tx(t('residents') + ' ' + total + '/' + TARGET, 76, 8, '#fff', 'left', 12);
    ctx.fillStyle = '#000'; ctx.fillRect(75, 27, 154, 10);
    ctx.fillStyle = '#4a5560'; ctx.fillRect(76, 28, 152, 8);
    ctx.fillStyle = total >= TARGET ? '#ffd23f' : '#7dff7d'; ctx.fillRect(76, 28, Math.round(152 * p), 8);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(76, 28, Math.round(152 * p), 2);
    if (total >= TARGET) tx('★ ' + t('city_done') + ' ★', W / 2, 52, '#ffd23f', 'center', 14);
    if (mapToast && mapToast.t > 0) {
      w = tw(mapToast.s, 11) + 14;
      panel(Math.round(W / 2 - w / 2), Math.round(H * 0.32), w, 20);
      tx(mapToast.s, W / 2, Math.round(H * 0.32) + 4, '#fff', 'center', 11);
    }
  }

  function drawCity(dt) {
    var gy = H - 52, i, x;
    drawSky('#6fc8f5', '#e4f6ff', 0, 0, dt);
    // пагорби
    for (x = 0; x < W; x += 4) {
      var h1 = 22 + 10 * Math.sin((x + camCity * 0.3) / 38) + 6 * Math.sin((x + camCity * 0.3) / 15);
      ctx.fillStyle = '#8fd48f'; ctx.fillRect(x, Math.round(gy - h1), 4, Math.round(h1));
      var h2 = 12 + 7 * Math.sin((x + camCity * 0.6) / 26 + 2);
      ctx.fillStyle = '#62b862'; ctx.fillRect(x, Math.round(gy - h2), 4, Math.round(h2));
    }
    ctx.fillStyle = '#3fae3f'; ctx.fillRect(0, gy, W, 6);
    ctx.fillStyle = '#4b4b55'; ctx.fillRect(0, gy + 6, W, 14);
    ctx.fillStyle = '#e8e8a0';
    for (x = -((camCity | 0) % 16); x < W; x += 16) ctx.fillRect(x, gy + 12, 8, 2);
    ctx.fillStyle = '#7a4b26'; ctx.fillRect(0, gy + 20, W, H - gy);

    for (i = 0; i < PLOTS.length; i++) {
      var bx = plotX(i);
      if (bx > W || bx + CBW < 0) continue;
      var pl = st.plots[i], T = TYPES[PLOTS[i]], k;
      if (pl) {
        for (k = 0; k < pl[0]; k++) drawFloor(ctx, bx, gy - (k + 1) * CH, CBW, CH, T, k);
        drawRoof(ctx, bx, gy - pl[0] * CH, CBW, T, !!pl[1]);
      } else drawContainer(bx, gy, i);
    }
    // машинки
    for (i = 0; i < 2; i++) {
      var dir = i ? -1 : 1, cx = ((tNow * 26 * dir + i * 120) % (W + 40) + (W + 40)) % (W + 40) - 20;
      var cy = gy + (i ? 8 : 14);
      ctx.fillStyle = i ? '#3a6ad8' : '#d83a3a'; ctx.fillRect(Math.round(cx), cy, 12, 4);
      ctx.fillRect(Math.round(cx) + 3, cy - 2, 6, 2);
      ctx.fillStyle = '#111'; ctx.fillRect(Math.round(cx) + 1, cy + 3, 3, 2); ctx.fillRect(Math.round(cx) + 8, cy + 3, 3, 2);
    }
    if (view === 'map') drawMapHud();
  }

  function updateMap() {
    $('#map-info').textContent = '';
    $('#map-hint').textContent = t('map_tap');
    mapToast = null;
  }

  function tapPlot(i) {
    var ty = PLOTS[i], pl = st.plots[i];
    if (!typeUnlocked(ty)) { mapToast = { s: t('plot_locked'), t: 2.4 }; haptic('error'); return; }
    if (pl && pl[1]) { mapToast = { s: t('roof_gold'), t: 1.6 }; haptic('light'); return; }
    haptic('medium');
    startGame('city', ty, i);
  }
  function mapTap(e) {
    var rc = cv.getBoundingClientRect(), gy = H - 52, i, bx;
    var lx = (e.clientX - rc.left) * W / rc.width, ly = (e.clientY - rc.top) * H / rc.height;
    for (i = 0; i < PLOTS.length; i++) {
      bx = plotX(i);
      if (lx < bx - 3 || lx > bx + CBW + 3 || ly < gy - 175 || ly > gy + 24) continue;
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
    $('#m-cloud').textContent = !CBCloud.enabled || !CBCloud.online ? t('cloud_off') : t('cloud_on');
  }

  function go(n) {
    $('#btn-pause').classList.add('hidden');
    paused = false;
    if (n === 'record') { startGame('record'); return; }
    if (n === 'menu') {
      if (G && !G.over) commitRecord();
      view = 'menu'; G = null; updateMenu(); centerCity(); show('scr-menu');
    } else if (n === 'map') { view = 'map'; if (G && !G.over) commitRecord(); G = null; updateMap(); centerCity(); show('scr-map'); }
    else if (n === 'lb') { view = 'menu'; show('scr-lb'); loadLB(); }
    else if (n === 'set') { view = 'menu'; buildSettings(); show('scr-set'); }
  }

  function applyLang() {
    CBI18N.setLang(st.settings.lang);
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
      b.onclick = function () { st.settings.lang = code; save(); applyLang(); buildSettings(); };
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
  go('menu');
  requestAnimationFrame(frame);

  CBCloud.init().then(function (ok) {
    if (ok) return cloudLoad();
  }).then(function () { updateMenu(); }).catch(function () { updateMenu(); });

  // для налагодження з консолі
  window.CityBloxx = { startGame: startGame, dropBlock: dropBlock, go: go, state: function () { return G; }, st: st,
    plotPos: function (i) { return { x: plotX(i) + CBW / 2, y: H - 52 - 14 }; }, totalRes: totalRes, TARGET: TARGET };
})();
