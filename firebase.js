/* City Bloxx — Firebase (Firestore) з м'яким fallback: якщо конфіг порожній або немає мережі — гра працює локально */
(function () {
  'use strict';

  var cfg = window.FIREBASE_CONFIG || {};
  var V = '10.12.2';
  var C = { enabled: !!(cfg.apiKey && cfg.projectId), online: false, db: null, _ready: null };

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res;
      s.onerror = function () { rej(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }

  function timeout(p, ms) {
    return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); })]);
  }

  C.init = function () {
    if (!C.enabled) return Promise.resolve(false);
    if (C._ready) return C._ready;
    C._ready = timeout((async function () {
      if (!window.firebase) {
        await loadScript('https://www.gstatic.com/firebasejs/' + V + '/firebase-app-compat.js');
        await loadScript('https://www.gstatic.com/firebasejs/' + V + '/firebase-firestore-compat.js');
      }
      if (!firebase.apps.length) firebase.initializeApp(cfg);
      C.db = firebase.firestore();
      C.online = true;
      return true;
    })(), 8000).catch(function (e) {
      console.warn('[Firebase] недоступний:', e && e.message);
      C._ready = null; C.online = false;
      return false;
    });
    return C._ready;
  };

  C.savePlayer = async function (id, data) {
    if (!(await C.init())) return false;
    try {
      var d = Object.assign({}, data, { updated: firebase.firestore.FieldValue.serverTimestamp() });
      await timeout(C.db.collection('players').doc(id).set(d, { merge: true }), 8000);
      return true;
    } catch (e) { console.warn('[Firebase] save:', e && e.message); return false; }
  };

  C.loadPlayer = async function (id) {
    if (!(await C.init())) return null;
    try {
      var s = await timeout(C.db.collection('players').doc(id).get(), 8000);
      return s.exists ? s.data() : null;
    } catch (e) { console.warn('[Firebase] load:', e && e.message); return null; }
  };

  // повертає масив або null при помилці
  C.top = async function (n) {
    if (!(await C.init())) return null;
    try {
      var q = await timeout(C.db.collection('players').orderBy('best', 'desc').limit(n || 20).get(), 8000);
      var out = [];
      q.forEach(function (doc) {
        var d = doc.data();
        if ((d.best | 0) > 0) out.push({ id: doc.id, name: String(d.name || '???').slice(0, 24), best: d.best | 0, bestH: d.bestH | 0 });
      });
      return out;
    } catch (e) { console.warn('[Firebase] top:', e && e.message); return null; }
  };

  window.CBCloud = C;
})();
