/* City Bloxx — Firebase Realtime Database через REST (без SDK, потрібне лише посилання на базу).
   Якщо посилання порожнє або немає мережі — гра працює локально. */
(function () {
  'use strict';

  var cfg = window.FIREBASE_CONFIG || {};
  var URL = String(cfg.databaseURL || '').trim().replace(/\/+$/, '');
  var C = { enabled: /^https:\/\//.test(URL), online: false, _ready: null };

  function req(path, opt, ms) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 8000);
    opt = opt || {};
    if (ctl) opt.signal = ctl.signal;
    return fetch(URL + path, opt).then(function (r) {
      clearTimeout(tm);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }, function (e) { clearTimeout(tm); throw e; });
  }

  C.init = function () {
    if (!C.enabled) return Promise.resolve(false);
    if (C._ready) return C._ready;
    C._ready = req('/.json?shallow=true').then(function () {
      C.online = true; return true;
    }).catch(function (e) {
      console.warn('[Firebase] недоступний:', e && e.message);
      C._ready = null; C.online = false; return false;
    });
    return C._ready;
  };

  C.savePlayer = async function (id, data) {
    if (!(await C.init())) return false;
    try {
      data.updated = Date.now();
      await req('/players/' + encodeURIComponent(id) + '.json', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      return true;
    } catch (e) { console.warn('[Firebase] save:', e && e.message); return false; }
  };

  C.loadPlayer = async function (id) {
    if (!(await C.init())) return null;
    try { return await req('/players/' + encodeURIComponent(id) + '.json'); }
    catch (e) { console.warn('[Firebase] load:', e && e.message); return null; }
  };

  // повертає масив або null при помилці
  C.top = async function (n) {
    if (!(await C.init())) return null;
    try {
      var all = await req('/players.json');
      var out = [];
      for (var k in (all || {})) {
        var d = all[k];
        if (d && (d.best | 0) > 0) out.push({ id: k, name: String(d.name || '???').slice(0, 24), best: d.best | 0, bestH: d.bestH | 0 });
      }
      out.sort(function (a, b) { return b.best - a.best; });
      return out.slice(0, n || 20);
    } catch (e) { console.warn('[Firebase] top:', e && e.message); return null; }
  };

  window.CBCloud = C;
})();
