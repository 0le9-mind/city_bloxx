/* City Bloxx — краєвиди міст: пам'ятки на горизонті, дерева, транспорт і тварини на дорозі.
   Усе малюється прямокутниками на canvas (піксель-арт), без картинок. */
(function () {
  'use strict';
  function hx(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mix(a, b, t) {
    var A = hx(a), B = hx(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }
  function R(c, x, y, w, h) { if (w > 0 && h > 0) c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function tri(c, cx, by, w, h) { for (var k = 0; k < h; k++) R(c, cx - Math.max(1, Math.round(w * (k + 1) / h)) / 2, by - h + k, Math.max(1, Math.round(w * (k + 1) / h)), 1); }
  function dome(c, cx, by, r) { for (var k = 0; k <= r; k++) { var rw = Math.round(Math.sqrt(r * r - k * k) * 2) + 1; R(c, cx - rw / 2, by - k, rw, 1); } }
  function disc(c, cx, cy, r) { for (var k = -r; k <= r; k++) { var rw = Math.round(Math.sqrt(r * r - k * k) * 2) + 1; R(c, cx - rw / 2, cy + k, rw, 1); } }
  function line(c, x0, y0, x1, y1) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0, i; for (i = 0; i <= n; i++) R(c, x0 + (x1 - x0) * i / (n || 1), y0 + (y1 - y0) * i / (n || 1), 1, 1); }

  // палітра далеких силуетів з кольору неба
  function palette(skyBottom) {
    var col = mix(skyBottom, '#5f7f9f', 0.42);
    return {
      col: col, hi: mix(skyBottom, '#8fb0cc', 0.4), dk: mix(skyBottom, '#3f5a78', 0.5), skyc: skyBottom,
      gold: mix('#e0b43a', skyBottom, 0.2), red: mix('#c8402f', skyBottom, 0.3), sand: mix('#d8b878', skyBottom, 0.28),
      rock: mix('#a8705a', skyBottom, 0.35), green: mix('#3fa88a', skyBottom, 0.3), pink: mix('#e8a0b0', skyBottom, 0.3)
    };
  }

  var L = {
    sophia: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 24, by - 24, 48, 24); R(c, x - 7, by - 36, 14, 12); R(c, x - 20, by - 30, 8, 6); R(c, x + 12, by - 30, 8, 6); R(c, x + 26, by - 40, 8, 40);
      c.fillStyle = P.gold; dome(c, x, by - 36, 8); dome(c, x - 16, by - 30, 5); dome(c, x + 16, by - 30, 5); dome(c, x + 30, by - 40, 5); dome(c, x - 29, by - 24, 4);
      c.fillStyle = P.hi; R(c, x, by - 50, 1, 6); R(c, x - 1, by - 48, 3, 1);
    },
    pkultury: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 22, by - 22, 44, 22); R(c, x - 11, by - 42, 22, 20); R(c, x - 8, by - 62, 16, 20); R(c, x - 5, by - 76, 10, 14); tri(c, x, by - 76, 5, 22);
      c.fillStyle = P.hi; R(c, x - 2, by - 56, 4, 4); R(c, x - 2, by - 36, 4, 4);
    },
    spires: function (c, x, by, P) {
      var o = [-30, -14, 0, 15, 31], h = [34, 54, 70, 46, 30], i;
      c.fillStyle = P.col; R(c, x - 42, by - 14, 84, 14);
      for (i = 0; i < 5; i++) { R(c, x + o[i] - 4, by - h[i] + 20, 8, h[i] - 20); tri(c, x + o[i], by - h[i] + 20, 10, 22); }
      c.fillStyle = P.hi; for (i = 0; i < 5; i++) R(c, x + o[i], by - h[i] + 26, 1, 3);
    },
    frauen: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 20, by - 30, 40, 30); tri(c, x, by - 30, 40, 10);
      [-12, 12].forEach(function (o) { R(c, x + o - 6, by - 58, 12, 28); dome(c, x + o, by - 58, 7); R(c, x + o, by - 70, 1, 6); });
      c.fillStyle = P.hi; R(c, x - 14, by - 46, 3, 4); R(c, x + 10, by - 46, 3, 4);
    },
    bigben: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 6, by - 64, 12, 64); R(c, x - 7, by - 50, 14, 14); tri(c, x, by - 64, 12, 18); R(c, x + 7, by - 22, 54, 22); R(c, x + 20, by - 30, 6, 8); tri(c, x + 23, by - 30, 6, 8);
      c.fillStyle = P.hi; disc(c, x, by - 44, 4); c.fillStyle = P.dk; R(c, x, by - 47, 1, 3); R(c, x, by - 44, 2, 1);
    },
    lneye: function (c, x, by, P) {
      var a, cy = by - 30;
      c.fillStyle = P.col;
      for (a = 0; a < 6.283; a += 0.07) R(c, x + 24 * Math.cos(a), cy + 24 * Math.sin(a), 2, 2);
      c.fillStyle = P.hi; for (a = 0; a < 3.1416; a += 0.52) line(c, x - 24 * Math.cos(a), cy - 24 * Math.sin(a), x + 24 * Math.cos(a), cy + 24 * Math.sin(a));
      c.fillStyle = P.dk; line(c, x - 10, by, x, cy); line(c, x + 10, by, x, cy); R(c, x - 2, cy - 2, 4, 4);
    },
    eiffel: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.col;
      for (k = 0; k < 84; k++) { hw = 2 + 26 * Math.pow(1 - k / 84, 1.9); R(c, x - hw, by - k, 3, 1); R(c, x + hw - 2, by - k, 3, 1); }
      R(c, x - 16, by - 26, 32, 3); R(c, x - 8, by - 54, 16, 3); R(c, x - 2, by - 84, 5, 4); R(c, x, by - 100, 1, 16);
      c.fillStyle = P.hi; for (k = 0; k < 24; k += 6) R(c, x - 3, by - 28 - k, 1, 1);
    },
    alcala: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 24, by - 26, 48, 26); R(c, x - 26, by - 30, 52, 4); R(c, x - 5, by - 38, 10, 8); tri(c, x, by - 38, 10, 5);
      c.fillStyle = P.dk; R(c, x - 5, by - 18, 10, 18); dome(c, x, by - 18, 5); R(c, x - 16, by - 12, 6, 12); dome(c, x - 13, by - 12, 3); R(c, x + 10, by - 12, 6, 12); dome(c, x + 13, by - 12, 3);
    },
    bridge: function (c, x, by, P) {
      var j, p;
      c.fillStyle = P.hi; R(c, x - 64, by - 12, 128, 3);
      c.fillStyle = P.red; R(c, x - 34, by - 58, 3, 58); R(c, x + 32, by - 58, 3, 58); R(c, x - 36, by - 40, 7, 2); R(c, x + 30, by - 40, 7, 2);
      for (j = -64; j <= 64; j += 2) { p = (j + 33) / 66; if (j >= -33 && j <= 33) R(c, x + j, by - 58 + 40 * (1 - Math.pow(Math.abs(j) / 33, 2)) * 0.9 + 4, 1, 1); }
      for (j = -62; j < -34; j += 4) R(c, x + j, by - 12 - (34 + j) * 0.0 - 6, 1, 6);
      for (j = 36; j < 62; j += 4) R(c, x + j, by - 18, 1, 6);
    },
    belem: function (c, x, by, P) {
      var k;
      c.fillStyle = P.col; R(c, x - 10, by - 26, 20, 26); R(c, x + 6, by - 38, 7, 12); tri(c, x + 9, by - 38, 9, 7);
      for (k = 0; k < 5; k++) R(c, x - 10 + k * 4.4, by - 30, 3, 4);
      c.fillStyle = P.dk; R(c, x - 3, by - 14, 6, 14);
    },
    colosseum: function (c, x, by, P) {
      var j, r;
      c.fillStyle = P.col; R(c, x - 36, by - 28, 72, 28); c.fillStyle = P.hi; R(c, x - 36, by - 30, 72, 2);
      c.fillStyle = P.dk;
      for (r = 0; r < 3; r++) for (j = 0; j < 11; j++) R(c, x - 33 + j * 6.4, by - 24 + r * 8, 3, 5);
    },
    stpeter: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 20, by - 22, 40, 22); R(c, x - 9, by - 34, 18, 12); dome(c, x, by - 34, 11); R(c, x, by - 52, 1, 6); R(c, x - 2, by - 50, 5, 1);
      c.fillStyle = P.hi; for (var j = 0; j < 6; j++) R(c, x - 17 + j * 7, by - 18, 2, 14);
    },
    esb: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 30, by - 38, 14, 38); R(c, x + 18, by - 32, 12, 32); R(c, x - 10, by - 56, 20, 56); R(c, x - 7, by - 72, 14, 16); R(c, x - 4, by - 84, 8, 12); R(c, x - 1, by - 100, 2, 16);
      c.fillStyle = P.hi; R(c, x - 6, by - 50, 2, 40); R(c, x - 27, by - 34, 2, 28);
    },
    liberty: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 7, by - 14, 14, 14); tri(c, x, by - 14, 11, 24); R(c, x - 2, by - 42, 5, 5);
      R(c, x + 3, by - 52, 1, 12); R(c, x + 2, by - 55, 3, 3); R(c, x - 4, by - 44, 2, 2); R(c, x + 3, by - 44, 2, 2);
      c.fillStyle = P.gold; R(c, x + 2, by - 56, 3, 2);
    },
    hilltower: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 2, by - 84, 4, 84); disc(c, x, by - 76, 6); R(c, x - 8, by - 76, 16, 2); R(c, x, by - 104, 1, 20); R(c, x - 5, by - 10, 10, 10);
      c.fillStyle = P.hi; R(c, x - 3, by - 78, 6, 1);
    },
    dump: function (c, x, by, P) {
      c.fillStyle = P.sand; tri(c, x, by, 84, 26); c.fillStyle = P.hi; tri(c, x - 12, by - 6, 30, 12);
    },
    hassantower: function (c, x, by, P) {
      var k;
      c.fillStyle = P.col; R(c, x - 10, by - 58, 20, 58); R(c, x - 8, by - 64, 16, 6);
      for (k = 0; k < 7; k++) R(c, x + 18 + k * 5, by - 12 - (k % 3), 2, 12 + (k % 3));
      c.fillStyle = P.hi; for (k = 0; k < 5; k++) R(c, x - 3, by - 8 - k * 10, 2, 5), R(c, x + 2, by - 8 - k * 10, 2, 5);
    },
    statue: function (c, x, by, P) {
      c.fillStyle = P.sand; tri(c, x, by, 80, 28);
      c.fillStyle = P.col; R(c, x - 5, by - 36, 10, 10); R(c, x - 3, by - 58, 6, 24); disc(c, x, by - 62, 3); R(c, x, by - 76, 2, 14); R(c, x - 9, by - 50, 5, 3); R(c, x - 9, by - 54, 3, 5);
    },
    pearl: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 9, by - 44, 2, 44); R(c, x + 7, by - 44, 2, 44); R(c, x - 1, by - 80, 3, 80); disc(c, x, by - 44, 10); disc(c, x, by - 80, 6); R(c, x, by - 106, 1, 20);
      c.fillStyle = P.hi; R(c, x - 4, by - 48, 3, 3); R(c, x - 2, by - 83, 2, 2); c.fillStyle = P.pink; disc(c, x, by - 60, 3);
    },
    jinmao: function (c, x, by, P) {
      var k;
      c.fillStyle = P.col; for (k = 0; k < 9; k++) R(c, x - 9 + k * 0.7, by - 12 * (k + 1), 18 - k * 1.4, 12);
      R(c, x, by - 122, 1, 14); c.fillStyle = P.hi; for (k = 0; k < 8; k++) R(c, x - 5, by - 12 * (k + 1) - 1, 10, 1);
    },
    cntower: function (c, x, by, P) {
      c.fillStyle = P.col; tri(c, x, by, 18, 34); R(c, x - 1, by - 96, 3, 66); R(c, x - 8, by - 82, 16, 5); R(c, x - 5, by - 87, 10, 5); R(c, x, by - 118, 1, 32);
      c.fillStyle = P.hi; R(c, x - 6, by - 80, 12, 1);
    },
    pagoda5: function (c, x, by, P) {
      var k, w;
      c.fillStyle = P.col;
      for (k = 0; k < 5; k++) { w = 32 - 4 * k; R(c, x - w / 2 - 3, by - 14 * k - 5, w + 6, 3); R(c, x - w / 2 + 3, by - 14 * k - 14, w - 6, 9); }
      R(c, x, by - 84, 1, 12); c.fillStyle = P.dk; for (k = 0; k < 5; k++) R(c, x - 1, by - 14 * k - 12, 3, 5);
    },
    torii: function (c, x, by, P) {
      c.fillStyle = P.red; R(c, x - 12, by - 34, 3, 34); R(c, x + 9, by - 34, 3, 34); R(c, x - 17, by - 38, 34, 3); R(c, x - 14, by - 31, 28, 2); R(c, x - 19, by - 40, 4, 2); R(c, x + 15, by - 40, 4, 2);
    },
    flinders: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 34, by - 22, 68, 22); dome(c, x - 18, by - 22, 9); R(c, x - 18, by - 36, 1, 5); R(c, x + 14, by - 44, 8, 44); tri(c, x + 18, by - 44, 10, 10);
      c.fillStyle = P.hi; disc(c, x + 18, by - 36, 2); for (var k = 0; k < 8; k++) R(c, x - 30 + k * 8, by - 14, 3, 8);
    },
    eureka: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 7, by - 86, 14, 86); c.fillStyle = P.gold; R(c, x - 7, by - 98, 14, 12); c.fillStyle = P.hi; R(c, x - 5, by - 80, 2, 70); R(c, x - 1, by - 104, 2, 6);
    },
    hillhouses: function (c, x, by, P) {
      var k, cols = [P.pink, P.sand, P.green, P.hi, P.gold, P.red];
      c.fillStyle = P.col; tri(c, x, by, 170, 54);
      for (k = 0; k < 18; k++) {
        var hx0 = x - 62 + (k * 37) % 124, hy = by - 8 - ((k * 23) % 34) + (Math.abs(hx0 - x) > 50 ? 12 : 0);
        c.fillStyle = cols[k % 6]; R(c, hx0, hy - 6, 7, 6); c.fillStyle = P.dk; tri(c, hx0 + 3.5, hy - 6, 9, 3);
      }
    },
    monas: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.hi; R(c, x - 18, by - 5, 36, 5); R(c, x - 11, by - 11, 22, 6);
      for (k = 0; k < 60; k++) { hw = 3.2 - k * 0.025; R(c, x - hw, by - 11 - k, hw * 2, 1); }
      R(c, x - 8, by - 44, 16, 3); c.fillStyle = P.gold; disc(c, x, by - 78, 4); tri(c, x, by - 74, 6, 9);
    },
    indiagate: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 17, by - 42, 34, 42); R(c, x - 19, by - 47, 38, 5); R(c, x - 4, by - 54, 8, 7);
      c.fillStyle = P.dk; R(c, x - 7, by - 26, 14, 26); dome(c, x, by - 26, 7);
    },
    redfort: function (c, x, by, P) {
      var k;
      c.fillStyle = P.rock; R(c, x - 48, by - 24, 96, 24); for (k = 0; k < 24; k++) R(c, x - 48 + k * 4, by - 28, 2, 4);
      c.fillStyle = P.hi; dome(c, x - 20, by - 24, 6); dome(c, x + 20, by - 24, 6); R(c, x - 21, by - 36, 2, 5); R(c, x + 19, by - 36, 2, 5);
      c.fillStyle = P.dk; R(c, x - 5, by - 14, 10, 14); dome(c, x, by - 14, 5);
    },
    angel: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 10, by - 10, 20, 10); R(c, x - 6, by - 16, 12, 6); R(c, x - 3, by - 68, 6, 52); R(c, x - 5, by - 72, 10, 4);
      c.fillStyle = P.gold; R(c, x - 1, by - 86, 3, 14); R(c, x - 9, by - 82, 19, 2); R(c, x - 8, by - 80, 3, 5); R(c, x + 6, by - 80, 3, 5); disc(c, x, by - 88, 2);
    },
    teotihuacan: function (c, x, by, P) {
      var k;
      c.fillStyle = P.sand; for (k = 0; k < 5; k++) R(c, x - 36 + 5 * k, by - 7 * (k + 1), 72 - 10 * k, 7);
      c.fillStyle = P.hi; for (k = 0; k < 5; k++) R(c, x - 36 + 5 * k, by - 7 * (k + 1), 72 - 10 * k, 1);
    },
    xbridge: function (c, x, by, P) {
      var k, j, p;
      c.fillStyle = P.hi; R(c, x - 64, by - 12, 128, 3);
      c.fillStyle = P.col;
      for (k = 0; k <= 74; k++) { p = k / 74; R(c, x - 14 + 24 * p, by - 12 - k, 3, 1); R(c, x + 12 - 24 * p, by - 12 - k, 3, 1); }
      c.fillStyle = P.dk;
      for (j = 0; j < 8; j++) { line(c, x - 2, by - 64 + j * 2, x - 14 - j * 6, by - 12); line(c, x + 2, by - 64 + j * 2, x + 14 + j * 6, by - 12); }
    },
    obelisk: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.col; for (k = 0; k < 84; k++) { hw = 5 - 3 * k / 84; R(c, x - hw, by - k, hw * 2, 1); } tri(c, x, by - 84, 4, 7);
      c.fillStyle = P.pink; R(c, x + 26, by - 16, 44, 16); R(c, x + 28, by - 20, 40, 4);
    },
    mosque: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 28, by - 24, 56, 24); R(c, x - 13, by - 34, 26, 12); dome(c, x, by - 34, 15); dome(c, x - 22, by - 24, 9); dome(c, x + 22, by - 24, 9); R(c, x, by - 54, 1, 6);
      [-42, -33, 33, 42].forEach(function (o) { R(c, x + o - 1, by - 58, 3, 58); R(c, x + o - 2, by - 48, 5, 2); tri(c, x + o, by - 58, 5, 11); });
      c.fillStyle = P.hi; for (var k = 0; k < 6; k++) R(c, x - 22 + k * 8, by - 14, 3, 8);
    },
    galata: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 7, by - 50, 14, 50); R(c, x - 9, by - 55, 18, 5); tri(c, x, by - 55, 18, 15); c.fillStyle = P.hi; R(c, x - 3, by - 40, 2, 6); R(c, x + 2, by - 40, 2, 6);
    },
    parthenon: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.sand; for (k = 0; k < 24; k++) { hw = 44 - k * 0.6; R(c, x - hw, by - k, hw * 2, 1); }
      c.fillStyle = P.col; R(c, x - 28, by - 27, 56, 3);
      for (k = 0; k < 10; k++) R(c, x - 26 + k * 5.7, by - 44, 2, 17);
      R(c, x - 29, by - 47, 58, 3); tri(c, x, by - 47, 60, 9);
    },
    pyramids: function (c, x, by, P) {
      c.fillStyle = P.sand; tri(c, x, by, 74, 50); tri(c, x + 50, by, 48, 32); tri(c, x - 44, by, 36, 23);
      c.fillStyle = P.rock; for (var k = 0; k < 50; k++) R(c, x + 1, by - 50 + k, (k * 37 / 50) | 0, 1);
    },
    rocks: function (c, x, by, P) {
      c.fillStyle = P.rock; tri(c, x, by, 110, 58); tri(c, x + 56, by, 74, 40); tri(c, x - 58, by, 72, 36); c.fillStyle = P.sand; tri(c, x, by, 40, 18);
    },
    umayyad: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 38, by - 18, 76, 18); R(c, x - 12, by - 26, 24, 8); dome(c, x, by - 26, 11); R(c, x + 30, by - 58, 6, 58); R(c, x + 29, by - 62, 8, 4); tri(c, x + 33, by - 62, 8, 10); R(c, x - 36, by - 42, 6, 24); tri(c, x - 33, by - 42, 8, 9);
      c.fillStyle = P.hi; R(c, x - 20, by - 10, 3, 6); R(c, x + 16, by - 10, 3, 6);
    },
    qasioun: function (c, x, by, P) {
      c.fillStyle = P.rock; tri(c, x, by, 200, 46); c.fillStyle = P.sand; tri(c, x + 20, by, 80, 24);
    },
    kingdom: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.col; R(c, x - 10, by - 102, 20, 102);
      c.fillStyle = P.skyc; for (k = 0; k < 20; k++) { hw = Math.round(5 * Math.sqrt(1 - k / 20)); R(c, x - hw, by - 102 + k, hw * 2, 1); }
      c.fillStyle = P.hi; R(c, x - 8, by - 76, 2, 60);
    },
    faisal: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 5, by - 74, 10, 74); R(c, x - 8, by - 20, 16, 20); c.fillStyle = P.gold; disc(c, x, by - 62, 6); c.fillStyle = P.col; R(c, x, by - 104, 1, 30); tri(c, x, by - 74, 8, 12);
    },
    hassan2: function (c, x, by, P) {
      var k;
      c.fillStyle = P.col; R(c, x - 9, by - 88, 18, 88); R(c, x - 7, by - 94, 14, 6); R(c, x - 58, by - 22, 46, 22); c.fillStyle = P.green; tri(c, x, by - 94, 10, 12);
      c.fillStyle = P.dk; for (k = 0; k < 7; k++) R(c, x - 54 + k * 6, by - 16, 3, 8);
      c.fillStyle = P.hi; R(c, x - 3, by - 70, 2, 8); R(c, x + 2, by - 70, 2, 8);
    },
    azrieli: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 10, by - 90, 20, 90); R(c, x - 9, by - 92, 18, 2); R(c, x + 16, by - 72, 18, 72); tri(c, x + 25, by - 72, 18, 9); R(c, x + 38, by - 72, 18, 72);
      R(c, x - 48, by - 30, 10, 30); tri(c, x - 43, by - 30, 12, 8);
      c.fillStyle = P.hi; disc(c, x - 43, by - 22, 2); R(c, x - 6, by - 80, 2, 60);
    },
    westerkerk: function (c, x, by, P) {
      var k;
      c.fillStyle = P.col; R(c, x - 22, by - 26, 44, 26); tri(c, x - 8, by - 26, 28, 10); R(c, x + 6, by - 62, 12, 36); R(c, x + 5, by - 68, 14, 6); R(c, x + 8, by - 76, 8, 8); tri(c, x + 12, by - 76, 8, 12);
      c.fillStyle = P.gold; R(c, x + 4, by - 70, 16, 2); c.fillStyle = P.hi; R(c, x + 10, by - 56, 2, 8); for (k = 0; k < 4; k++) R(c, x - 18 + k * 8, by - 16, 3, 8);
      c.fillStyle = P.col; [[-46, 22], [-38, 30], [-30, 24]].forEach(function (o) { R(c, x + o[0], by - o[1], 7, o[1]); tri(c, x + o[0] + 3.5, by - o[1], 7, 4); });
    },
    windmill: function (c, x, by, P) {
      var a = 0.5, i;
      c.fillStyle = P.col; for (i = 0; i < 26; i++) R(c, x - 7 + i * 0.12, by - i, 14 - i * 0.24, 1); tri(c, x, by - 26, 10, 6);
      c.fillStyle = P.dk; for (i = 0; i < 4; i++) { line(c, x, by - 24, x + 22 * Math.cos(a + i * 1.5708), by - 24 + 22 * Math.sin(a + i * 1.5708)); }
      c.fillStyle = P.hi; R(c, x - 1, by - 8, 2, 8);
    },
    parliament: function (c, x, by, P) {
      var k;
      c.fillStyle = P.col; R(c, x - 54, by - 20, 108, 20); R(c, x - 18, by - 28, 36, 8); R(c, x - 9, by - 40, 18, 12); dome(c, x, by - 40, 12); R(c, x, by - 62, 1, 10);
      c.fillStyle = P.dk; for (k = 0; k < 12; k++) R(c, x - 50 + k * 9, by - 16, 3, 9);
      [-48, -32, 32, 48].forEach(function (o) { R(c, x + o - 2, by - 34, 5, 14); tri(c, x + o, by - 34, 7, 12); });
      c.fillStyle = P.red; dome(c, x, by - 44, 6);
    },
    chainbridge: function (c, x, by, P) {
      var k;
      c.fillStyle = P.col; R(c, x - 40, by - 8, 80, 3); [-22, 22].forEach(function (o) { R(c, x + o - 3, by - 38, 6, 38); R(c, x + o - 4, by - 40, 8, 3); });
      c.fillStyle = P.dk; for (k = -22; k <= 22; k += 2) R(c, x + k, by - 36 + Math.round(Math.pow(k / 22, 2) * 22), 2, 1);
      for (k = -22; k <= 22; k += 6) R(c, x + k, by - 14 - Math.round(0), 1, 6);
      for (k = 0; k <= 18; k++) { R(c, x - 22 - k * 1.2, by - 36 + Math.round(k * 1.5), 2, 1); R(c, x + 22 + k * 1.2, by - 36 + Math.round(k * 1.5), 2, 1); }
    },
    roundtower: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 8, by - 46, 16, 46); R(c, x - 10, by - 50, 20, 4); R(c, x - 6, by - 58, 12, 8); tri(c, x, by - 58, 12, 12);
      c.fillStyle = P.green; tri(c, x, by - 58, 12, 12); c.fillStyle = P.hi; R(c, x - 1, by - 38, 2, 6); R(c, x - 1, by - 24, 2, 6);
      c.fillStyle = P.col; R(c, x + 18, by - 22, 36, 22); tri(c, x + 36, by - 22, 38, 10); R(c, x + 48, by - 40, 4, 18); tri(c, x + 50, by - 40, 6, 10);
    },
    pontoon: function (c, x, by, P) {
      var k;
      c.fillStyle = P.col; R(c, x - 50, by - 6, 100, 3); for (k = 0; k < 6; k++) R(c, x - 46 + k * 18, by - 3, 10, 3);
      c.fillStyle = P.red; R(c, x - 34, by - 18, 22, 12); c.fillStyle = P.hi; R(c, x - 34, by - 15, 22, 2); R(c, x - 20, by - 10, 3, 4);
      c.fillStyle = P.gold; R(c, x + 6, by - 14, 18, 8); R(c, x + 12, by - 22, 6, 8); R(c, x + 30, by - 12, 14, 6); c.fillStyle = P.pink; R(c, x + 30, by - 18, 14, 6);
    },
    govhouse: function (c, x, by, P) {
      var k;
      c.fillStyle = P.pink; R(c, x - 36, by - 24, 72, 24); R(c, x - 22, by - 34, 44, 10); tri(c, x, by - 34, 46, 10);
      c.fillStyle = P.hi; for (k = 0; k < 6; k++) R(c, x - 20 + k * 8, by - 24, 3, 18); R(c, x - 30, by - 18, 4, 8); R(c, x + 26, by - 18, 4, 8);
      c.fillStyle = P.col; R(c, x + 44, by - 28, 6, 28); tri(c, x + 47, by - 28, 8, 8); R(c, x + 46, by - 33, 2, 5);
    },
    diamondhead: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.rock; for (k = 0; k < 44; k++) { hw = 70 * Math.pow(1 - k / 44, 0.8) + (k > 36 ? 0 : 0); R(c, x - hw * 0.5, by - k, hw * 0.9 + 14, 1); }
      c.fillStyle = P.green; for (k = 0; k < 14; k++) R(c, x - 36 + k * 4, by - 14 - (k % 3), 3, 2);
      c.fillStyle = P.sand; R(c, x - 40, by - 3, 100, 3);
    },
    jetdeau: function (c, x, by, P) {
      var k;
      c.fillStyle = P.col; R(c, x - 40, by - 2, 80, 2); R(c, x - 16, by - 5, 32, 3);
      c.fillStyle = P.hi; for (k = 0; k < 60; k++) { R(c, x + (k % 3) - 1, by - 5 - k, 2, 1); }
      for (k = 0; k < 16; k++) { R(c, x - 2 - k * 0.7, by - 56 + k * 0.7 + (k * k) / 14, 1, 2); R(c, x + 2 + k * 0.7, by - 56 + k * 0.7 + (k * k) / 14, 1, 2); }
      c.fillStyle = P.hi; disc(c, x, by - 62, 3);
    },
    monaco: function (c, x, by, P) {
      c.fillStyle = P.rock; tri(c, x + 20, by, 120, 30); c.fillStyle = P.sand; R(c, x - 6, by - 36, 52, 12); R(c, x + 6, by - 46, 12, 10); tri(c, x + 12, by - 46, 14, 8); R(c, x + 34, by - 52, 6, 20); tri(c, x + 37, by - 52, 8, 8);
      c.fillStyle = P.col; R(c, x - 58, by - 18, 44, 18); R(c, x - 50, by - 28, 8, 10); R(c, x - 32, by - 28, 8, 10); tri(c, x - 46, by - 28, 10, 6); tri(c, x - 28, by - 28, 10, 6);
      c.fillStyle = P.hi; R(c, x - 54, by - 12, 3, 6); R(c, x - 44, by - 12, 3, 6); R(c, x - 34, by - 12, 3, 6); R(c, x - 24, by - 12, 3, 6);
    },
    titano: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.rock; for (k = 0; k < 40; k++) { hw = 58 - k * 0.9; R(c, x - hw, by - k, hw * 2, 1); }
      c.fillStyle = P.col; [[-22, 18, 10], [2, 26, 12], [26, 16, 9]].forEach(function (o) { R(c, x + o[0] - o[2] / 2, by - 40 - o[1], o[2], o[1]); R(c, x + o[0] - o[2] / 2 - 1, by - 42 - o[1], o[2] + 2, 3); for (var j = 0; j < o[2] + 2; j += 3) R(c, x + o[0] - o[2] / 2 - 1 + j, by - 45 - o[1], 2, 3); });
      R(c, x - 40, by - 44, 80, 4);
    },
    teatro: function (c, x, by, P) {
      var k;
      c.fillStyle = P.sand; R(c, x - 38, by - 22, 76, 22); R(c, x - 20, by - 30, 40, 8); tri(c, x, by - 30, 44, 8); dome(c, x, by - 38, 10);
      c.fillStyle = P.col; for (k = 0; k < 6; k++) R(c, x - 18 + k * 7, by - 22, 3, 18);
      c.fillStyle = P.rock; tri(c, x + 62, by, 90, 56); c.fillStyle = P.dk; tri(c, x + 62, by - 40, 22, 16);
    },
    picacho: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.green; for (k = 0; k < 50; k++) { hw = 70 - k * 1.1; R(c, x - hw, by - k, hw * 2, 1); }
      c.fillStyle = P.hi; R(c, x - 1, by - 66, 2, 14); R(c, x - 6, by - 62, 12, 2);
      c.fillStyle = P.sand; R(c, x - 90, by - 22, 26, 22); dome(c, x - 77, by - 22, 8); R(c, x - 90, by - 30, 5, 8); R(c, x - 70, by - 30, 5, 8);
    },
    monserrate: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.rock; for (k = 0; k < 60; k++) { hw = 90 - k * 1.2; R(c, x - hw, by - k, hw * 2, 1); }
      c.fillStyle = P.hi; R(c, x - 6, by - 72, 12, 12); tri(c, x, by - 72, 14, 8); R(c, x, by - 84, 1, 6); R(c, x - 2, by - 82, 5, 1);
      c.fillStyle = P.col; R(c, x + 80, by - 70, 12, 70); R(c, x + 70, by - 50, 10, 50);
    },
    shaheed: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.col; R(c, x - 36, by - 6, 72, 6);
      c.fillStyle = P.green; for (k = 0; k < 30; k++) { hw = Math.round(Math.sqrt(900 - k * k) * 0.62); R(c, x - 30 + (k > 22 ? 4 : 0) - hw * 0.0, by - 6 - k, 1, 1); R(c, x - hw, by - 6 - k, hw, 1); R(c, x + 2, by - 6 - k, hw, 1); }
      c.fillStyle = P.skyc; R(c, x, by - 36, 2, 30);
      c.fillStyle = P.col; R(c, x + 50, by - 82, 8, 82); R(c, x + 46, by - 44, 16, 6); disc(c, x + 54, by - 52, 5); R(c, x + 53, by - 100, 2, 18);
    },
    burj: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.col; for (k = 0; k < 110; k++) { hw = 8 - Math.floor(k / 14) + (k < 14 ? 0 : 0); hw = Math.max(1, 8 - Math.floor(k * 7.2 / 110)); R(c, x - hw, by - k, hw * 2, 1); }
      R(c, x, by - 122, 1, 12); c.fillStyle = P.hi; R(c, x - 1, by - 100, 1, 90);
      c.fillStyle = P.col; R(c, x + 48, by - 14, 4, 14); for (k = 0; k < 24; k++) R(c, x + 50 + k, by - 16 - Math.round(k * 0.0) - Math.round(34 * Math.sin(k / 24 * 1.5708)) + 18, 1, 16); 
      c.fillStyle = P.hi; R(c, x + 52, by - 8, 20, 2);
    },
    namsan: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.green; for (k = 0; k < 28; k++) { hw = 64 - k * 1.7; R(c, x - hw, by - k, hw * 2, 1); }
      c.fillStyle = P.col; R(c, x - 1, by - 82, 3, 54); R(c, x - 4, by - 56, 9, 4); R(c, x - 6, by - 52, 13, 8); R(c, x - 2, by - 90, 1, 8);
      c.fillStyle = P.hi; R(c, x - 4, by - 50, 9, 2);
      c.fillStyle = P.red; R(c, x - 62, by - 16, 22, 3); R(c, x - 58, by - 20, 14, 4); R(c, x - 54, by - 24, 6, 4); R(c, x - 62, by - 13, 3, 13); R(c, x - 44, by - 13, 3, 13);
    },
    watarun: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.col; for (k = 0; k < 62; k++) { hw = 9 - Math.round(k * 0.11) - (k > 46 ? Math.round((k - 46) * 0.4) : 0); R(c, x - hw, by - k, hw * 2, 1); }
      R(c, x, by - 72, 1, 10); R(c, x - 1, by - 70, 3, 1);
      c.fillStyle = P.hi; for (k = 0; k < 5; k++) { R(c, x - 4, by - 14 - k * 9, 2, 2); R(c, x + 3, by - 14 - k * 9, 2, 2); }
      c.fillStyle = P.col; [[-30, 30], [30, 30]].forEach(function (o) { R(c, x + o[0] - 3, by - o[1], 6, o[1]); tri(c, x + o[0], by - o[1], 8, 14); });
      c.fillStyle = P.gold; R(c, x - 40, by - 4, 80, 2);
    },
    opera: function (c, x, by, P) {
      var k;
      c.fillStyle = P.hi; R(c, x - 62, by - 4, 124, 4);
      c.fillStyle = P.col; for (k = 0; k < 44; k++) R(c, x - 54 + k * 1.6, by - 4 - k * 0.7, 18 + k * 0.2, 1);
      c.fillStyle = P.skyc; R(c, x - 52, by - 12, 3, 8); R(c, x - 46, by - 12, 3, 8); R(c, x - 40, by - 12, 3, 8);
      c.fillStyle = P.col; R(c, x + 18, by - 22, 38, 18); R(c, x + 40, by - 34, 16, 12);
      c.fillStyle = P.dk; R(c, x + 24, by - 14, 3, 8); R(c, x + 32, by - 14, 3, 8);
    },
    atomium: function (c, x, by, P) {
      var pts = [[0, 78], [-22, 56], [22, 56], [-22, 30], [22, 30], [0, 8], [0, 44]], i;
      c.fillStyle = P.dk;
      line(c, x, by - 78, x - 22, by - 56); line(c, x, by - 78, x + 22, by - 56); line(c, x - 22, by - 56, x - 22, by - 30); line(c, x + 22, by - 56, x + 22, by - 30);
      line(c, x - 22, by - 30, x, by - 8); line(c, x + 22, by - 30, x, by - 8); line(c, x - 22, by - 56, x + 22, by - 56); line(c, x - 22, by - 30, x + 22, by - 30); line(c, x, by - 78, x, by - 8);
      c.fillStyle = P.hi; for (i = 0; i < pts.length; i++) disc(c, x + pts[i][0], by - pts[i][1], 5);
      c.fillStyle = P.col; R(c, x - 34, by - 6, 8, 6); R(c, x + 28, by - 6, 8, 6);
    },
    sermitsiaq: function (c, x, by, P) {
      c.fillStyle = P.dk; tri(c, x, by, 150, 78); tri(c, x + 80, by, 90, 40);
      c.fillStyle = '#f4f8ff'; tri(c, x, by - 56, 52, 22); tri(c, x + 80, by - 26, 28, 14);
      c.fillStyle = P.hi; R(c, x - 70, by - 3, 170, 3);
    },
    isles: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.green; for (k = 0; k < 34; k++) { hw = 56 - k * 1.5; R(c, x - hw, by - k, hw * 2, 1); }
      for (k = 0; k < 24; k++) { hw = 36 - k * 1.4; R(c, x + 70 - hw, by - k, hw * 2, 1); }
      c.fillStyle = P.dk; R(c, x - 20, by - 38, 1, 4); R(c, x - 8, by - 34, 1, 4); R(c, x + 14, by - 30, 1, 4);
    },
    dhakapar: function (c, x, by, P) {
      c.fillStyle = P.col; R(c, x - 42, by - 22, 84, 22); R(c, x - 18, by - 44, 36, 22); R(c, x - 52, by - 30, 12, 30); R(c, x + 40, by - 30, 12, 30);
      c.fillStyle = P.skyc; disc(c, x, by - 30, 8); disc(c, x - 46, by - 18, 3); disc(c, x + 46, by - 18, 3); R(c, x - 32, by - 14, 10, 10); R(c, x + 22, by - 14, 10, 10);
      c.fillStyle = P.hi; R(c, x - 40, by - 24, 80, 2);
    },
    cristo: function (c, x, by, P) {
      var k, hw;
      c.fillStyle = P.green; for (k = 0; k < 44; k++) { hw = 70 - k * 1.5; R(c, x - hw, by - k, hw * 2, 1); }
      c.fillStyle = P.hi; R(c, x - 3, by - 74, 6, 8); R(c, x - 2, by - 66, 4, 22); R(c, x - 8, by - 62, 16, 2); R(c, x - 5, by - 46, 10, 4);
      c.fillStyle = P.col; tri(c, x + 100, by, 70, 26);
    },
    alps: function (c, x, by, P) {
      c.fillStyle = P.dk; tri(c, x - 30, by, 110, 56); tri(c, x + 40, by, 130, 76); tri(c, x + 110, by, 90, 44);
      c.fillStyle = '#f4f8ff'; tri(c, x + 40, by - 54, 36, 22); tri(c, x - 30, by - 36, 26, 20); tri(c, x + 110, by - 26, 22, 18);
    }
  };

  // ---------------------------------------------------------------- дерева
  function trunk(c, x, gy, h, w, col) { c.fillStyle = col || '#6b4a2a'; R(c, x, gy - h, w || 2, h); }
  var T = {
    bush: function (c, x, gy) { trunk(c, x, gy, 6); c.fillStyle = '#2f9a3a'; R(c, x - 3, gy - 12, 8, 7); c.fillStyle = '#46c04f'; R(c, x - 2, gy - 12, 4, 3); },
    round: function (c, x, gy, s, col, hi) {
      trunk(c, x, gy, 9); c.fillStyle = col || '#3a9a44'; disc(c, x + 1, gy - 14, 6); c.fillStyle = hi || '#5cc060'; R(c, x - 2, gy - 18, 3, 2); R(c, x + 3, gy - 15, 2, 2);
    },
    chestnut: function (c, x, gy, s) {
      var k; trunk(c, x, gy, 9); c.fillStyle = '#2f8a3a'; disc(c, x + 1, gy - 14, 7); R(c, x - 6, gy - 12, 14, 4); c.fillStyle = '#4cb054'; R(c, x - 3, gy - 19, 4, 2);
      c.fillStyle = '#fff4f4'; for (k = 0; k < 5; k++) { R(c, x - 5 + k * 3 + (s % 2), gy - 21 + (k % 2) * 3 - (k === 2 ? 1 : 0), 2, 4); }
      c.fillStyle = '#f4b6c8'; R(c, x - 4 + (s % 3), gy - 19, 1, 2); R(c, x + 4, gy - 17, 1, 2);
    },
    oak: function (c, x, gy) { trunk(c, x, gy, 10, 3); c.fillStyle = '#2a7a38'; disc(c, x + 1, gy - 15, 8); R(c, x - 8, gy - 13, 18, 4); c.fillStyle = '#4aa050'; R(c, x - 4, gy - 21, 4, 2); },
    plane: function (c, x, gy) { trunk(c, x, gy, 10); c.fillStyle = '#4a9a48'; R(c, x - 5, gy - 20, 12, 10); c.fillStyle = '#6cb868'; R(c, x - 5, gy - 20, 12, 2); },
    umbrella: function (c, x, gy) { trunk(c, x, gy, 15); c.fillStyle = '#3a8a48'; R(c, x - 8, gy - 20, 18, 4); R(c, x - 5, gy - 23, 12, 3); c.fillStyle = '#5cae60'; R(c, x - 5, gy - 23, 6, 1); },
    cypress: function (c, x, gy) { var k, w; trunk(c, x, gy, 4); c.fillStyle = '#2a6a3a'; for (k = 0; k < 20; k++) { w = Math.round(2 + 3 * Math.sin(Math.PI * (k + 2) / 23)); R(c, x + 1 - w / 2, gy - 4 - k, w, 1); } },
    olive: function (c, x, gy) { trunk(c, x, gy, 6, 3, '#7a6a52'); c.fillStyle = '#8fa56a'; disc(c, x + 1, gy - 10, 6); R(c, x - 6, gy - 9, 14, 3); c.fillStyle = '#b6c88e'; R(c, x - 3, gy - 14, 3, 2); },
    palm: function (c, x, gy, s) {
      var k, o = [[-1, -1], [1, -1], [-2, 0], [2, 0], [-1, 1], [1, 1]];
      c.fillStyle = '#8a6a3a'; for (k = 0; k < 15; k++) R(c, x + Math.round(Math.sin(k / 6) * 1.5), gy - k, 2, 1);
      c.fillStyle = '#2f9a48'; for (k = 0; k < 6; k++) { R(c, x + 2 + o[k][0] * 3, gy - 16 + o[k][1] * 2, 3, 1); R(c, x + 2 + o[k][0] * 5, gy - 16 + o[k][1] * 3 + (k > 3 ? 1 : 0), 3, 1); }
      R(c, x - 3, gy - 17, 9, 2); c.fillStyle = '#6a4a22'; R(c, x + 1, gy - 15, 2, 2);
    },
    date: function (c, x, gy) { T.palm(c, x, gy); c.fillStyle = '#d98a2a'; R(c, x, gy - 14, 1, 2); R(c, x + 3, gy - 14, 1, 2); },
    baobab: function (c, x, gy) { c.fillStyle = '#8a6a4a'; R(c, x - 3, gy - 13, 8, 13); R(c, x - 4, gy - 3, 10, 3); R(c, x - 6, gy - 15, 2, 4); R(c, x + 5, gy - 16, 2, 5); c.fillStyle = '#4a9a48'; R(c, x - 8, gy - 19, 6, 4); R(c, x - 2, gy - 21, 6, 5); R(c, x + 4, gy - 19, 6, 4); },
    bamboo: function (c, x, gy) { var k; for (k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#5aa860' : '#7ac078'; R(c, x + k * 2, gy - 16 + k * 2, 1, 16 - k * 2); c.fillStyle = '#4a9a58'; R(c, x + k * 2 - 1, gy - 16 + k * 2, 3, 2); R(c, x + k * 2, gy - 11 + k * 2, 3, 1); } },
    willow: function (c, x, gy) { var k; trunk(c, x, gy, 9); c.fillStyle = '#7ab048'; disc(c, x + 1, gy - 14, 6); for (k = -6; k <= 7; k += 2) R(c, x + k, gy - 12, 1, 6 + (k % 3)); },
    maple: function (c, x, gy) { trunk(c, x, gy, 9); c.fillStyle = '#d9552f'; disc(c, x + 1, gy - 14, 6); c.fillStyle = '#f08a3a'; R(c, x - 3, gy - 18, 3, 2); R(c, x + 3, gy - 16, 2, 2); },
    sakura: function (c, x, gy) { trunk(c, x, gy, 9, 2, '#5a3a2a'); c.fillStyle = '#f4b6c8'; disc(c, x + 1, gy - 14, 7); c.fillStyle = '#fbd8e2'; R(c, x - 4, gy - 18, 3, 2); R(c, x + 3, gy - 14, 2, 2); c.fillStyle = '#e88aa8'; R(c, x - 1, gy - 12, 2, 2); },
    eucalyptus: function (c, x, gy) { trunk(c, x, gy, 14, 2, '#cfc8b4'); c.fillStyle = '#6a9a8a'; R(c, x - 4, gy - 22, 10, 3); R(c, x - 5, gy - 19, 12, 3); R(c, x - 3, gy - 16, 4, 4); c.fillStyle = '#8ab8a6'; R(c, x - 2, gy - 22, 3, 1); },
    jacaranda: function (c, x, gy) { trunk(c, x, gy, 9); c.fillStyle = '#a07ad0'; disc(c, x + 1, gy - 14, 7); c.fillStyle = '#c4a4ea'; R(c, x - 3, gy - 19, 3, 2); R(c, x + 3, gy - 14, 2, 2); },
    acacia: function (c, x, gy) { trunk(c, x, gy, 12, 2); R(c, x - 3, gy - 12, 3, 1); c.fillStyle = '#6aa048'; R(c, x - 9, gy - 17, 20, 3); R(c, x - 6, gy - 19, 14, 2); },
    cactus: function (c, x, gy) { c.fillStyle = '#3a8a4a'; R(c, x, gy - 17, 4, 17); R(c, x - 5, gy - 11, 5, 2); R(c, x - 5, gy - 15, 2, 6); R(c, x + 4, gy - 8, 5, 2); R(c, x + 7, gy - 13, 2, 7); c.fillStyle = '#5ab068'; R(c, x + 1, gy - 17, 1, 15); },
    fern: function (c, x, gy) { var k; trunk(c, x, gy, 10, 2, '#5a4a32'); c.fillStyle = '#3a8a48'; for (k = -6; k <= 6; k += 2) R(c, x + 1 + k, gy - 12 - Math.round(3 - Math.abs(k) / 2) + (Math.abs(k) > 4 ? 3 : 0), 2, 2); c.fillStyle = '#5ab060'; R(c, x - 3, gy - 13, 8, 2); },
    ipe: function (c, x, gy) { trunk(c, x, gy, 9); c.fillStyle = '#f0c42a'; disc(c, x + 1, gy - 14, 6); c.fillStyle = '#ffe070'; R(c, x - 3, gy - 18, 3, 2); },
    divi: function (c, x, gy) { var k; c.fillStyle = '#6b4a2a'; R(c, x, gy - 8, 2, 8); R(c, x + 1, gy - 10, 3, 3); c.fillStyle = '#4a9a3a'; R(c, x - 6, gy - 13, 16, 3); R(c, x - 3, gy - 15, 10, 2); c.fillStyle = '#6cba52'; R(c, x - 3, gy - 15, 5, 1); },
    pine: function (c, x, gy) { var k, w; trunk(c, x, gy, 4); c.fillStyle = '#2a6a3a'; for (k = 0; k < 4; k++) { w = 12 - k * 2; R(c, x + 1 - w / 2, gy - 6 - k * 4, w, 4); } c.fillStyle = '#3a8a4a'; R(c, x - 1, gy - 22, 3, 2); },
    poplar: function (c, x, gy) { var k; trunk(c, x, gy, 5); c.fillStyle = '#4a9a48'; for (k = 0; k < 20; k++) R(c, x - 1 + (k % 5 === 0 ? -1 : 0), gy - 5 - k, 4 + (k % 5 === 0 ? 1 : 0), 1); }
  };
  // дерева з додатковим кольором: назва → [функція, колір крони, світлий відтінок]
  function tree(c, kind, x, gy, seed) {
    x = Math.round(x); gy = Math.round(gy);
    var f = T[kind] || T.bush;
    f(c, x, gy, seed | 0);
  }

  // ---------------------------------------------------------------- транспорт і тварини
  var V = {
    car: { sp: 26, h: 9, draw: function (c, t, col) {
      c.fillStyle = col; R(c, -8, -5, 16, 4); R(c, -5, -8, 10, 3); c.fillStyle = '#bfe6ff'; R(c, -4, -7, 3, 2); R(c, 0, -7, 4, 2);
      c.fillStyle = '#111'; R(c, -6, -2, 3, 2); R(c, 3, -2, 3, 2); c.fillStyle = '#ffe9a0'; R(c, 8, -4, 1, 1);
    } },
    taxi: { sp: 26, h: 9, draw: function (c) { V.car.draw(c, 0, '#f2c230'); c.fillStyle = '#222'; R(c, -1, -10, 3, 2); } },
    bus: { sp: 20, h: 13, draw: function (c, t, col) {
      c.fillStyle = col; R(c, -13, -13, 26, 12); c.fillStyle = '#bfe6ff'; R(c, -11, -11, 5, 3); R(c, -4, -11, 5, 3); R(c, 3, -11, 5, 3); R(c, -11, -6, 5, 3); R(c, -4, -6, 5, 3); R(c, 3, -6, 5, 3);
      c.fillStyle = '#111'; R(c, -9, -2, 4, 2); R(c, 5, -2, 4, 2);
    } },
    tram: { sp: 18, h: 13, draw: function (c, t, col) {
      c.fillStyle = col; R(c, -15, -9, 30, 8); c.fillStyle = '#fff'; R(c, -15, -5, 30, 1); c.fillStyle = '#bfe6ff'; for (var k = -13; k < 12; k += 6) R(c, k, -8, 4, 3);
      c.fillStyle = '#222'; R(c, -3, -12, 1, 3); R(c, -7, -12, 9, 1); R(c, -12, -2, 4, 2); R(c, 8, -2, 4, 2);
    } },
    minibus: { sp: 22, h: 10, draw: function (c, t, col) {
      c.fillStyle = '#f4f4f4'; R(c, -9, -9, 18, 8); c.fillStyle = col; R(c, -9, -5, 18, 2); c.fillStyle = '#bfe6ff'; R(c, -7, -8, 4, 3); R(c, -1, -8, 4, 3); R(c, 5, -8, 3, 3);
      c.fillStyle = '#111'; R(c, -6, -2, 3, 2); R(c, 4, -2, 3, 2);
    } },
    tuktuk: { sp: 20, h: 10, draw: function (c) {
      c.fillStyle = '#2f9a4a'; R(c, -5, -7, 10, 5); c.fillStyle = '#f2c230'; R(c, -6, -10, 9, 3); c.fillStyle = '#bfe6ff'; R(c, 1, -7, 3, 2);
      c.fillStyle = '#111'; R(c, -5, -2, 3, 2); R(c, 3, -2, 2, 2);
    } },
    scooter: { sp: 24, h: 11, draw: function (c) {
      c.fillStyle = '#d83a3a'; R(c, -5, -5, 10, 2); R(c, 3, -8, 1, 4); c.fillStyle = '#22345c'; R(c, -2, -10, 3, 5); c.fillStyle = '#f2c9a0'; R(c, -2, -13, 3, 3);
      c.fillStyle = '#111'; R(c, -5, -3, 3, 3); R(c, 3, -3, 3, 3);
    } },
    bike: { sp: 12, h: 14, draw: function (c, t, col) {
      c.fillStyle = '#111'; R(c, -5, -4, 3, 3); R(c, 3, -4, 3, 3); c.fillStyle = '#555'; R(c, -4, -5, 8, 1); R(c, 1, -8, 1, 4);
      c.fillStyle = col; R(c, -2, -11, 3, 5); c.fillStyle = '#f2c9a0'; R(c, -2, -14, 3, 3); c.fillStyle = '#c8802a'; R(c, -2, -15, 3, 1);
    } },
    camel: { sp: 9, h: 14, walk: 1, draw: function (c, t) {
      var k, ph;
      c.fillStyle = '#c8a064'; R(c, -8, -10, 13, 5); R(c, -2, -13, 4, 3); R(c, 4, -14, 2, 7); R(c, 5, -16, 4, 3); R(c, -9, -9, 1, 3);
      c.fillStyle = '#a8804a'; R(c, 8, -15, 1, 1);
      for (k = 0; k < 4; k++) { ph = Math.sin(t * 5 + k * 1.6) * 1.4; R(c, -7 + k * 3.5 + ph, -5, 1, 5); }
    } },
    elephant: { sp: 7, h: 17, walk: 1, draw: function (c, t) {
      var k, ph;
      c.fillStyle = '#8a8f98'; R(c, -10, -14, 17, 10); R(c, 6, -17, 7, 9); R(c, 12, -11, 2, 9); R(c, 11, -3, 3, 2); R(c, -11, -12, 1, 6);
      c.fillStyle = '#6e737c'; R(c, 5, -16, 3, 6);
      c.fillStyle = '#d83a3a'; R(c, -5, -15, 9, 2); c.fillStyle = '#f2c230'; R(c, -5, -15, 9, 1);
      c.fillStyle = '#fff'; R(c, 12, -8, 3, 1);
      c.fillStyle = '#8a8f98';
      for (k = 0; k < 4; k++) { ph = Math.sin(t * 3 + k * 1.6) * 1.2; R(c, -9 + k * 4.5 + ph, -4, 3, 4); }
    } },
    cow: { sp: 5, h: 9, walk: 1, draw: function (c, t) {
      var k, ph;
      c.fillStyle = '#f4f4f0'; R(c, -6, -8, 11, 5); R(c, 5, -9, 4, 4); c.fillStyle = '#222'; R(c, -3, -8, 3, 2); R(c, 1, -6, 2, 2); R(c, 8, -9, 1, 1);
      c.fillStyle = '#c8b898'; R(c, 5, -11, 1, 2); R(c, 8, -11, 1, 2); R(c, -7, -7, 1, 4);
      c.fillStyle = '#e8e0d0'; for (k = 0; k < 4; k++) { ph = Math.sin(t * 3 + k * 1.6); R(c, -5 + k * 3 + ph, -3, 1, 3); }
    } },
    sheep: { sp: 5, h: 8, walk: 1, draw: function (c, t) {
      var k, ph; c.fillStyle = '#f2f2ee'; R(c, -5, -7, 9, 5); R(c, -4, -8, 6, 1); c.fillStyle = '#3a3a3a'; R(c, 4, -7, 3, 3);
      for (k = 0; k < 4; k++) { ph = Math.sin(t * 4 + k * 1.6); R(c, -4 + k * 2.5 + ph, -2, 1, 2); }
    } },
    kangaroo: { sp: 14, h: 16, hop: 1, draw: function (c, t) {
      c.fillStyle = '#c88a50'; R(c, -3, -10, 5, 7); R(c, 1, -14, 3, 4); R(c, 3, -14, 1, 1); R(c, -7, -4, 5, 1); R(c, -2, -3, 2, 3); R(c, 2, -8, 2, 2); c.fillStyle = '#a8683a'; R(c, 0, -17, 1, 3);
    } }
  };
  var CARCOL = ['#d83a3a', '#3a6ad8', '#e8c23a', '#3aa86a', '#9a5ad8'];
  function veh(c, kind, x, y, dir, t, idx) {
    var v = V[kind] || V.car, col = kind === 'bus' ? (idx % 2 ? '#3a6ad8' : '#d83a3a') : kind === 'tram' ? (idx % 2 ? '#f2c230' : '#d83a3a') : kind === 'minibus' ? ['#2f7ad8', '#e8a020'][idx % 2] : CARCOL[idx % CARCOL.length];
    var hop = v.hop ? -Math.abs(Math.sin(t * 4 + idx)) * 5 : 0;
    c.save(); c.translate(Math.round(x), Math.round(y + hop)); c.scale(dir, 1);
    v.draw(c, t, col);
    c.restore();
  }
  function speed(kind) { return (V[kind] || V.car).sp; }

  window.CBScene = { palette: palette, landmark: function (c, kind, x, by, P) { var f = L[kind]; if (f) f(c, Math.round(x), Math.round(by), P); },
    tree: tree, veh: veh, speed: speed, mix: mix, kinds: Object.keys(L) };
})();
