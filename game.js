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
  var FH = 14, BASEW = 64, PIVOT_Y = -8, ROPE = 100, GRAV = 1100;
  var BASE = { x: 0, w: 96 };

  // needH — скільки поверхів у режимі на рекорд відкривають тип; needS — зірок у режимі міста
  var TYPES = [
    { id: 'house',     floors: 5,  needH: 0,  needS: 0,   wall: '#c8553d', dark: '#8f3a2a', light: '#e8806a', win: '#8fd3ff', roof: '#5a2a22' },
    { id: 'apartment', floors: 7,  needH: 5,  needS: 8,   wall: '#e6d79a', dark: '#b3a468', light: '#f6ecc0', win: '#5aa2e6', roof: '#7a6a3a' },
    { id: 'office',    floors: 9,  needH: 10, needS: 22,  wall: '#7f9cbf', dark: '#566f8f', light: '#a9c3e0', win: '#d9f1ff', roof: '#3e5470' },
    { id: 'shop',      floors: 8,  needH: 15, needS: 45,  wall: '#e08a2e', dark: '#a8601a', light: '#f5b25c', win: '#fff3a8', roof: '#7a3f12' },
    { id: 'hotel',     floors: 11, needH: 20, needS: 80,  wall: '#b469b0', dark: '#7d3e7a', light: '#d79ad3', win: '#ffe36e', roof: '#4a2048' },
    { id: 'tower',     floors: 14, needH: 30, needS: 130, wall: '#46566b', dark: '#2a3544', light: '#6d819b', win: '#5ef0ff', roof: '#1d2530' }
  ];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) {
    var A = hexRgb(a), B = hexRgb(b);
    return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * k); }).join(',') + ')';
  }

  // ---------------------------------------------------------------- стан гравця
  var KEY = 'cb_state_v1';
  function def() {
    return { v: 1, best: 0, bestH: 0, stars: 0, city: [], unl: [true, false, false, false, false, false],
      hist: [], settings: { sound: true, vibe: true, lang: 'uk' } };
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY));
      if (o && o.v === 1) {
        var d = def();
        var s = Object.assign(d, o);
        s.settings = Object.assign(def().settings, o.settings || {});
        if (!Array.isArray(s.unl) || s.unl.length < TYPES.length) s.unl = def().unl;
        if (!Array.isArray(s.city)) s.city = [];
        if (!Array.isArray(s.hist)) s.hist = [];
        return s;
      }
    } catch (e) {}
    return def();
  }
  var st = load();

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
      city: st.city.slice(0, 60).map(function (c) { return c[0] * 100 + c[1]; }),
      buildings: st.city.length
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
    if ((d.stars | 0) > st.stars) { st.stars = d.stars | 0; ch = true; }
    if (Array.isArray(d.city) && d.city.length > st.city.length) {
      st.city = d.city.map(function (n) { return [Math.floor(n / 100), n % 100]; });
      ch = true;
    }
    checkUnlocks(0);
    save();
  }

  function checkUnlocks(h) {
    var out = [], bh = Math.max(st.bestH, h || 0);
    for (var i = 1; i < TYPES.length; i++) {
      if (!st.unl[i] && (bh >= TYPES[i].needH || st.stars >= TYPES[i].needS)) { st.unl[i] = true; out.push(i); }
    }
    return out;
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
    if (h > 440) { h = 440; s = Math.min(s, vh / h); }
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
  function drawFloor(c, x, y, w, h, T, idx) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    if (w < 1) return;
    c.fillStyle = T.wall; c.fillRect(x, y, w, h);
    c.fillStyle = T.light; c.fillRect(x, y, w, 1); c.fillRect(x, y, 1, h);
    c.fillStyle = T.dark; c.fillRect(x, y + h - 1, w, 1); c.fillRect(x + w - 1, y, 1, h);
    var ww = Math.max(3, Math.round(h * 0.42)), wh = Math.max(3, Math.round(h * 0.42));
    var gap = ww + Math.max(3, Math.round(h * 0.4)), wy = y + Math.round(h * 0.3), px, k = 0, yy;
    switch (T.id) {
      case 'office':
        c.fillStyle = T.win; c.fillRect(x + 2, wy - 1, Math.max(1, w - 4), wh + 1);
        c.fillStyle = T.dark;
        for (px = x + 2 + gap; px < x + w - 3; px += gap) c.fillRect(px, wy - 1, 1, wh + 1);
        break;
      case 'shop':
        for (px = x + 1; px < x + w - 1; px += 3) {
          c.fillStyle = (((px - x) / 3) | 0) % 2 ? '#fff' : '#d83a3a';
          c.fillRect(px, y + 1, Math.min(3, x + w - 1 - px), 3);
        }
        c.fillStyle = T.win;
        for (px = x + 3; px + ww <= x + w - 3; px += gap + 2) c.fillRect(px, y + 5, ww + 2, Math.max(2, h - 8));
        break;
      case 'tower':
        c.fillStyle = T.win;
        for (px = x + 2; px + 2 <= x + w - 2; px += 4)
          for (yy = y + 2; yy + 2 <= y + h - 2; yy += 4) c.fillRect(px, yy, 2, 2);
        break;
      case 'hotel':
        for (px = x + 3; px + ww <= x + w - 3; px += gap) {
          c.fillStyle = ((idx + k) % 3 === 0) ? T.dark : T.win; c.fillRect(px, wy, ww, wh); k++;
        }
        break;
      case 'apartment':
        for (px = x + 3; px + ww <= x + w - 3; px += gap) {
          c.fillStyle = T.win; c.fillRect(px, wy, ww, wh);
          c.fillStyle = T.dark; c.fillRect(px - 1, wy + wh, ww + 2, 1);
        }
        break;
      default:
        for (px = x + 3; px + ww <= x + w - 3; px += gap) {
          c.fillStyle = T.win; c.fillRect(px, wy, ww, wh);
          c.fillStyle = T.light; c.fillRect(px + ((ww / 2) | 0), wy, 1, wh); c.fillRect(px, wy + ((wh / 2) | 0), ww, 1);
        }
    }
  }

  function drawRoof(c, x, y, w, T) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    if (T.id === 'house') {
      for (var r = 0; r < 7; r++) {
        var rw = w + 2 - 2 * r;
        if (rw <= 0) break;
        c.fillStyle = r % 2 ? T.roof : '#7a3428';
        c.fillRect(x - 1 + r, y - 1 - r, rw, 1);
      }
    } else if (T.id === 'tower') {
      c.fillStyle = T.roof; c.fillRect(x + 2, y - 2, Math.max(1, w - 4), 2);
      c.fillStyle = '#bbb'; c.fillRect(x + ((w / 2) | 0), y - 12, 1, 10);
      c.fillStyle = '#f33'; c.fillRect(x + ((w / 2) | 0) - 1, y - 13, 3, 2);
    } else {
      c.fillStyle = T.roof; c.fillRect(x - 1, y - 2, w + 2, 2);
      if (T.id === 'hotel') { c.fillStyle = '#ffe36e'; c.fillRect(x + ((w / 2) | 0) - 4, y - 6, 8, 4); c.fillStyle = '#4a2048'; c.fillRect(x + ((w / 2) | 0) - 3, y - 5, 6, 2); }
      if (T.id === 'office') { c.fillStyle = '#9aa'; c.fillRect(x + w - 8, y - 5, 4, 3); }
    }
  }

  var STAR = ['..#..', '.###.', '#####', '.###.', '.#.#.'];
  function drawStar(x, y, col, s) {
    ctx.fillStyle = col;
    for (var r = 0; r < 5; r++) for (var q = 0; q < 5; q++)
      if (STAR[r].charAt(q) === '#') ctx.fillRect(Math.round(x + (q - 2) * s), Math.round(y + (r - 2) * s), s, s);
  }

  function tx(s, x, y, col, al, size) {
    ctx.font = 'bold ' + (size || 10) + 'px "Courier New",monospace';
    ctx.textAlign = al || 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#000'; ctx.fillText(s, x + 1, y + 1);
    ctx.fillStyle = col || '#fff'; ctx.fillText(s, x, y);
  }

  // небо, хмари
  var clouds = [], bgStars = [], i0;
  for (i0 = 0; i0 < 7; i0++) clouds.push({ x: rnd(0, W), y: rnd(0, 440), s: rnd(0.7, 1.5), v: rnd(2, 7) });
  for (i0 = 0; i0 < 30; i0++) bgStars.push({ x: rnd(0, W), y: rnd(0, 440) });
  var tNow = 0;

  function drawSky(top, bot, prog, camY, dt) {
    var n = 12, i;
    for (i = 0; i < n; i++) {
      ctx.fillStyle = mix(top, bot, i / (n - 1));
      ctx.fillRect(0, Math.floor(i * H / n), W, Math.ceil(H / n) + 1);
    }
    if (prog > 0.4) {
      ctx.globalAlpha = Math.min(1, (prog - 0.4) * 2);
      ctx.fillStyle = '#fff';
      for (i = 0; i < bgStars.length; i++) {
        var yy = (bgStars[i].y + camY * 0.1) % H;
        ctx.fillRect(Math.round(bgStars[i].x), Math.round(yy), 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = 1 - prog * 0.7;
    ctx.fillStyle = '#fff';
    for (i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      c.x += c.v * dt; if (c.x > W + 40) c.x = -40;
      var cy = Math.round(((c.y + camY * 0.25) % (H + 40)) - 20), cx = Math.round(c.x), s = c.s;
      ctx.fillRect(cx, cy + Math.round(4 * s), Math.round(26 * s), Math.round(6 * s));
      ctx.fillRect(cx + Math.round(4 * s), cy, Math.round(14 * s), Math.round(8 * s));
      ctx.fillRect(cx + Math.round(12 * s), cy + Math.round(2 * s), Math.round(12 * s), Math.round(8 * s));
    }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- гра
  var view = 'menu', G = null, paused = false;

  function tierOf(g, i) {
    if (g.mode === 'city') return g.type;
    var tr = 0;
    for (var k = 0; k < TYPES.length; k++) if (i >= TYPES[k].needH) tr = k;
    return tr;
  }

  function show(id) {
    $$('.scr').forEach(function (s) { s.classList.remove('on'); });
    if (id) $('#' + id).classList.add('on');
  }

  function startGame(mode, type) {
    type = type || 0;
    show(null);
    view = 'game'; paused = false;
    $('#btn-pause').classList.remove('hidden');
    G = {
      mode: mode, type: type, floors: [], curW: BASEW, combo: 0, maxCombo: 0, score: 0, perfects: 0,
      lives: mode === 'city' ? 3 : 1, target: mode === 'city' ? TYPES[type].floors : 0,
      state: 'ready', t: 0, ph: -Math.PI / 2, swing: 0, appear: 0, camX: 0, camY: 0,
      shake: 0, sway: 0, swayT: 0, parts: [], pieces: [], texts: [], drop: null, miss: null,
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
    g.drop = { x: prev.x + dx, wy: (ground + g.camY) - (top + FH), vy: 0, w: g.curW, tier: tierOf(g, n) };
    g.state = 'drop';
    CBAudio.sfx.drop();
  }

  function addText(g, x, wy, s, col) { g.texts.push({ x: x, wy: wy, s: s, col: col || '#fff', life: 1.1 }); }
  function addParts(g, x, wy, n, type) {
    for (var i = 0; i < n; i++) {
      g.parts.push({
        x: x + rnd(-10, 10), wy: wy, vx: rnd(-50, 50) * (type === 'star' ? 1.6 : 1),
        vy: rnd(40, type === 'star' ? 170 : 90), life: rnd(0.5, 0.9), type: type,
        col: type === 'star' ? (Math.random() < 0.5 ? '#ffd23f' : '#fff6a0') : '#d8d0c0'
      });
    }
  }

  function land() {
    var g = G, n = g.floors.length, prev = n ? g.floors[n - 1] : BASE, d = g.drop;
    var bw = d.w, bx = d.x, half = bw / 2;
    var pl = prev.x - prev.w / 2, pr = prev.x + prev.w / 2;
    var l = Math.max(bx - half, pl), r = Math.min(bx + half, pr), ov = r - l, off = bx - prev.x;
    g.drop = null;
    if (ov < 8) { doMiss(bx, bw, d.tier, off, n * FH); return; }

    var perfect = Math.abs(off) <= 3, nx, nw;
    var inside = bx - half >= pl - 0.01 && bx + half <= pr + 0.01;
    if (perfect) { nx = prev.x; nw = bw; }
    else if (inside) { nx = bx; nw = bw; }
    else {
      nx = (l + r) / 2; nw = ov;
      if (bx - half < l - 0.01) spawnPiece(g, (bx - half + l) / 2, l - (bx - half), d.tier, n * FH, -1);
      if (bx + half > r + 0.01) spawnPiece(g, (r + bx + half) / 2, bx + half - r, d.tier, n * FH, 1);
    }
    g.floors.push({ x: nx, w: nw, tier: d.tier });
    g.curW = nw;
    var cnt = g.floors.length;

    if (perfect) {
      g.combo++; g.perfects++;
      if (g.combo >= 2) g.curW = Math.min(BASEW, nw + 4);
    } else g.combo = 0;
    if (g.combo > g.maxCombo) g.maxCombo = g.combo;

    var base = 10 * (d.tier + 1);
    var pts = Math.round((base + (perfect ? 25 : 0)) * (1 + 0.5 * Math.min(g.combo, 6)));
    g.score += pts;

    var wyTop = cnt * FH;
    addParts(g, nx, wyTop, 6, 'dust');
    if (perfect) {
      addParts(g, nx, wyTop, 12, 'star');
      addText(g, nx, wyTop + 10, t('perfect') + (g.combo > 1 ? ' x' + g.combo : ''), '#ffd23f');
      CBAudio.sfx.perfect(g.combo);
      haptic(g.combo >= 3 ? 'heavy' : 'medium');
    } else {
      addText(g, nx, wyTop + 8, '+' + pts, '#fff');
      CBAudio.sfx.land();
      haptic('light');
    }
    g.sway = Math.min(3, g.sway + (perfect ? 0.3 : Math.min(2.5, Math.abs(off) * 0.15) + 0.5));
    g.shake = Math.max(g.shake, perfect ? 1.2 : 0.8);

    var nu = checkUnlocks(g.mode === 'record' ? cnt : 0);
    nu.forEach(function (i) {
      g.newB.push(i);
      addText(g, nx, wyTop + 26, t('new_building') + ' ' + t('tp_' + TYPES[i].id), '#7dff7d');
      CBAudio.sfx.unlock();
      haptic('success');
    });

    if (g.mode === 'city' && cnt >= g.target) {
      g.state = 'complete'; g.wait = 1.5;
      CBAudio.sfx.complete(); haptic('success');
      addParts(g, nx, wyTop + 6, 16, 'star');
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

  function addBuilding(type, floors) {
    if (st.city.length >= 60) {
      var mi = 0, mv = 1e9;
      st.city.forEach(function (c, i) { var v = c[1] * (c[0] + 2); if (v < mv) { mv = v; mi = i; } });
      st.city.splice(mi, 1);
    }
    st.city.push([type, floors]);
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
    checkUnlocks(0);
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
      earned = g.perfects + (done ? Math.ceil(g.target / 2) + (g.lives === 3 ? 2 : 0) : 0);
      if (done) addBuilding(g.type, g.target);
      st.stars += earned;
      checkUnlocks(0).forEach(function (i) { g.newB.push(i); });
      save();
    }
    if (isRec || done) haptic('success');
    showOver(done, isRec, earned);
    flushCloud();
  }

  function showOver(done, isRec, earned) {
    var g = G;
    var title = g.mode === 'record' ? (isRec ? t('new_record') : t('game_over')) : (done ? t('building_done') : t('building_failed'));
    $('#ov-title').textContent = title;
    var L = $('#ov-lines'); L.innerHTML = '';
    var add = function (s, cls) { var d = document.createElement('div'); d.textContent = s; if (cls) d.className = cls; L.appendChild(d); };
    if (g.mode === 'record') {
      add(t('score') + ': ' + g.score);
      add(t('floors') + ': ' + g.floors.length);
      add(t('best') + ': ' + st.best);
    } else {
      add(t('floors') + ': ' + g.floors.length + '/' + g.target);
      add('★ ' + t('earned_stars') + ': +' + earned, 'gold');
    }
    g.newB.forEach(function (i) { add('★ ' + t('new_building') + ' ' + t('tp_' + TYPES[i].id), 'gold'); });
    $('#ov-city').classList.toggle('hidden', !(g.mode === 'city' && done));
    show('scr-over');
  }

  function updateGame(dt) {
    var g = G, i;
    g.t += dt; g.swayT += dt;
    g.sway *= Math.max(0, 1 - dt * 2.2);
    g.shake = Math.max(0, g.shake - dt * 14);
    var n = g.floors.length, prev = n ? g.floors[n - 1] : BASE;
    g.camX += (prev.x - g.camX) * Math.min(1, dt * 4);
    var ground = H - 34, topT = H * 0.58;
    var camYT = Math.max(0, topT - (ground - n * FH));
    g.camY += (camYT - g.camY) * Math.min(1, dt * 3);

    if (g.state === 'ready') {
      g.appear = Math.min(1, g.appear + dt * 4);
      var amp = Math.min(84, 50 + n * 1.2);
      var per = g.mode === 'city' ? Math.max(1.5, 2.5 - n * 0.04) : Math.max(1.05, 2.3 - n * 0.03);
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

  function drawGame(dt) {
    var g = G, i, n = g.floors.length, ground = H - 34;
    var prog = g.mode === 'record' ? Math.min(1, n / 40) : 0;
    ctx.save();
    if (g.shake > 0) ctx.translate(Math.round(rnd(-g.shake, g.shake) * 0.5), Math.round(rnd(-g.shake, g.shake) * 0.5));
    drawSky(mix('#5ec1f2', '#101a4a', prog), mix('#c9efff', '#3a4f8f', prog), prog, g.camY, dt);

    var gy = Math.round(ground + g.camY);
    var prev = n ? g.floors[n - 1] : BASE;
    function sx(wx) { return Math.round(W / 2 + wx - g.camX); }
    function sy(wy) { return Math.round(ground + g.camY - wy); }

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
    for (i = 0; i < n; i++) {
      var f = g.floors[i];
      var sw = g.sway * Math.sin(g.swayT * 14) * (i / Math.max(1, n));
      var fx = Math.round(W / 2 + f.x - g.camX + sw - f.w / 2), fy = Math.round(ground + g.camY - (i + 1) * FH);
      if (fy > H || fy < -FH) continue;
      drawFloor(ctx, fx, fy, f.w, FH, TYPES[f.tier], i);
      if (i === n - 1) { topY = fy; topX = fx; topW = f.w; }
    }
    if (g.state === 'complete' || (g.over && g.mode === 'city' && n >= g.target && g.target)) {
      if (n) drawRoof(ctx, topX, topY, topW, TYPES[g.type]);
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
      ctx.fillStyle = '#2a2018'; ctx.fillRect(bcx - 2, by - 3, 5, 3);
      drawFloor(ctx, bcx - g.curW / 2, by, g.curW, FH, TYPES[tierOf(g, n)], n);
    } else if (g.state === 'drop' && g.drop) {
      var dr = g.drop;
      drawFloor(ctx, sx(dr.x) - dr.w / 2, sy(dr.wy + FH), dr.w, FH, TYPES[dr.tier], n);
    }

    // частинки
    for (i = 0; i < g.parts.length; i++) {
      var p = g.parts[i], px = sx(p.x), py = sy(p.wy);
      if (p.type === 'star') drawStar(px, py, p.col, 2);
      else { ctx.fillStyle = p.col; ctx.fillRect(px, py, 2, 2); }
    }
    for (i = 0; i < g.texts.length; i++) {
      var q = g.texts[i];
      ctx.globalAlpha = Math.min(1, q.life * 2);
      tx(q.s, sx(q.x), sy(q.wy), q.col, 'center', 10);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // HUD
    tx(t('score') + ' ' + g.score, 4, 6);
    tx(t('floors') + ' ' + n + (g.target ? '/' + g.target : ''), 4, 18, '#cde');
    if (g.combo > 1) tx('x' + g.combo + ' ★', 4, 30, '#ffd23f');
    if (g.mode === 'city') {
      var hs = ''; for (i = 0; i < g.lives; i++) hs += '♥';
      tx(hs, W - 28, 7, '#ff5a5a', 'right', 11);
    } else tx(t('best') + ' ' + st.best, W - 28, 7, '#cde', 'right', 9);
    if (n === 0 && g.state === 'ready' && !paused) {
      if (Math.floor(tNow * 2) % 2 === 0) tx(t('tap_hint'), W / 2, H - 14, '#fff', 'center', 8);
    }
  }

  function drawRot(o, sx, sy) {
    ctx.save();
    ctx.translate(sx(o.x), sy(o.wy + FH / 2));
    ctx.rotate(o.rot);
    drawFloor(ctx, -o.w / 2, -FH / 2, o.w, FH, TYPES[o.tier], 0);
    ctx.restore();
  }

  // ---------------------------------------------------------------- місто
  var PLOT = 44, CX0 = 14, CH = 9, CBW = 34;
  var camCity = 0, drag = null;
  function cityMaxCam() { return Math.max(0, CX0 * 2 + Math.max(st.city.length + 1, 5) * PLOT - W); }
  function centerCity() { camCity = clamp(CX0 + st.city.length * PLOT - W / 2 + PLOT / 2, 0, cityMaxCam()); }

  function drawCity(dt) {
    var gy = H - 52, i, x;
    drawSky('#5ec1f2', '#d6f3ff', 0, 0, dt);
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

    for (i = 0; i <= st.city.length && i < 60; i++) {
      var bx = Math.round(CX0 + i * PLOT - camCity + (PLOT - CBW) / 2);
      if (bx > W || bx + CBW < 0) continue;
      if (i < st.city.length) {
        var b = st.city[i], T = TYPES[b[0]] || TYPES[0], k;
        for (k = 0; k < b[1]; k++) drawFloor(ctx, bx, gy - (k + 1) * CH, CBW, CH, T, k);
        drawRoof(ctx, bx, gy - b[1] * CH, CBW, T);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        for (x = 0; x < CBW; x += 4) { ctx.fillRect(bx + x, gy - 2, 2, 1); ctx.fillRect(bx + x, gy - 26, 2, 1); }
        for (var yy = 0; yy < 26; yy += 4) { ctx.fillRect(bx, gy - 2 - yy, 1, 2); ctx.fillRect(bx + CBW - 1, gy - 2 - yy, 1, 2); }
        tx('+', bx + CBW / 2, gy - 20, '#fff', 'center', 12);
      }
    }
    // машинки
    for (i = 0; i < 2; i++) {
      var dir = i ? -1 : 1, cx = ((tNow * 26 * dir + i * 120) % (W + 40) + (W + 40)) % (W + 40) - 20;
      var cy = gy + (i ? 8 : 14);
      ctx.fillStyle = i ? '#3a6ad8' : '#d83a3a'; ctx.fillRect(Math.round(cx), cy, 12, 4);
      ctx.fillRect(Math.round(cx) + 3, cy - 2, 6, 2);
      ctx.fillStyle = '#111'; ctx.fillRect(Math.round(cx) + 1, cy + 3, 3, 2); ctx.fillRect(Math.round(cx) + 8, cy + 3, 3, 2);
    }
  }

  function cityPop() {
    var p = 0;
    st.city.forEach(function (c) { p += c[1] * ((c[0] || 0) + 2) * 3; });
    return p;
  }
  function updateMap() {
    $('#map-info').textContent = t('pop') + ': ' + cityPop() + '\n★ ' + st.stars + '  ' + t('buildings') + ': ' + st.city.length;
    $('#map-info').style.whiteSpace = 'pre-line';
    $('#map-hint').textContent = st.city.length ? t('swipe_hint') : t('city_empty');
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
    } else if (n === 'pick') { view = 'menu'; if (G && !G.over) commitRecord(); G = null; buildPick(); show('scr-pick'); }
    else if (n === 'map') { view = 'map'; G = null; updateMap(); centerCity(); show('scr-map'); }
    else if (n === 'lb') { view = 'menu'; show('scr-lb'); loadLB(); }
    else if (n === 'set') { view = 'menu'; buildSettings(); show('scr-set'); }
  }

  function buildPick() {
    var L = $('#pick-list'); L.innerHTML = '';
    TYPES.forEach(function (T, i) {
      var un = st.unl[i];
      var b = document.createElement('button');
      b.className = 'card' + (un ? '' : ' lock');
      var sw = document.createElement('span'); sw.className = 'sw';
      sw.style.background = T.wall; sw.style.borderColor = T.dark;
      var ct = document.createElement('span'); ct.className = 'ct';
      var nm = document.createElement('b'); nm.textContent = (un ? '' : '🔒 ') + t('tp_' + T.id);
      var ds = document.createElement('small');
      ds.textContent = un ? t('floors_n', { n: T.floors }) : t('locked_need', { h: T.needH, s: T.needS });
      ct.appendChild(nm); ct.appendChild(ds);
      b.appendChild(sw); b.appendChild(ct);
      if (un) b.onclick = function () { startGame('city', i); }; else b.disabled = true;
      L.appendChild(b);
    });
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
  $('#ov-retry').onclick = function () { if (G) startGame(G.mode, G.type); };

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
      drag = { x: e.clientX, cam: camCity };
      try { phone.setPointerCapture(e.pointerId); } catch (er) {}
    }
  });
  phone.addEventListener('pointermove', function (e) {
    if (!drag) return;
    camCity = clamp(drag.cam - (e.clientX - drag.x) / (phone.clientWidth / W), 0, cityMaxCam());
  });
  function endDrag() { drag = null; }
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
  checkUnlocks(0);
  go('menu');
  requestAnimationFrame(frame);

  CBCloud.init().then(function (ok) {
    if (ok) return cloudLoad();
  }).then(function () { updateMenu(); }).catch(function () { updateMenu(); });

  // для налагодження з консолі
  window.CityBloxx = { startGame: startGame, dropBlock: dropBlock, go: go, state: function () { return G; }, st: st };
})();
