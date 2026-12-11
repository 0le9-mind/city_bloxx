/* City Bloxx — Web Audio синтезатор: м'які ефекти + спокійна мелодія (без mp3) */
(function () {
  'use strict';

  var ctx = null, master = null, musicIn = null, musicLP = null, musicG = null, sfxG = null, noiseBuf = null;
  var soundOn = true, playing = false, timer = null, nextT = 0, step = 0;
  var STEP = 0.375; // одна восьма, приблизно 80 уд/хв

  var SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function freq(n) {
    var m = /^([A-G])([#b]?)(\d)$/.exec(n);
    if (!m) return 0;
    var s = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 440 * Math.pow(2, ((parseInt(m[3], 10) + 1) * 12 + s - 69) / 12);
  }

  // Мелодія: 16 тактів по 8 восьмих. '-' подовжує попередню ноту, '.' пауза.
  var MEL = [
    'E5 - - - G5 - - -',
    'A5 - - - G5 - E5 -',
    'C5 - - - D5 - E5 -',
    'D5 - - - - - - -',
    'E5 - G5 - C6 - - -',
    'B5 - - - G5 - - -',
    'A5 - - - F5 - E5 -',
    'D5 - - - - - . .',
    'A5 - - - C6 - - -',
    'B5 - - - D6 - - -',
    'G5 - - - E5 - D5 -',
    'C5 - E5 - A5 - - -',
    'A5 - - - G5 - F5 -',
    'D5 - - - B4 - - -',
    'C5 - E5 - G5 - - -',
    'E5 - - - - - . .'
  ];
  // Прогресія: C Am F G | C Em F G | F G Em Am | F G C C
  var BARS = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'];
  var BASS = { C: 'C3', Am: 'A2', F: 'F2', G: 'G2', Em: 'E2' };
  var PAD = { C: ['E4', 'G4', 'B4'], Am: ['E4', 'G4', 'C5'], F: ['C4', 'E4', 'A4'], G: ['B3', 'D4', 'E4'], Em: ['G4', 'B4', 'D5'] };
  var ARP = { C: ['C4', 'E4', 'G4'], Am: ['A3', 'C4', 'E4'], F: ['F3', 'A3', 'C4'], G: ['G3', 'B3', 'D4'], Em: ['E3', 'G3', 'B3'] };
  var ARP_PAT = [0, 2, 1, 2];

  function parse(bars) {
    var ev = [], s = 0, last = null;
    bars.forEach(function (b) {
      b.split(/\s+/).forEach(function (tk) {
        if (tk === '-') { if (last) last.len++; }
        else if (tk === '.') { last = null; }
        else { last = { f: freq(tk), len: 1 }; ev[s] = last; }
        s++;
      });
    });
    return ev;
  }
  var MELEV = parse(MEL);
  var TOTAL = MEL.length * 8;

  function init() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.75; master.connect(ctx.destination);
      sfxG = ctx.createGain(); sfxG.gain.value = 0.8; sfxG.connect(master);

      // шина музики: м'який фільтр + легка луна для плавності
      musicG = ctx.createGain(); musicG.gain.value = 0.3; musicG.connect(master);
      musicIn = ctx.createGain();
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.3; musicLP = lp; if (cur !== 'classic') lp.frequency.value = 1500;
      var dl = ctx.createDelay(1.0); dl.delayTime.value = 0.5;
      var fb = ctx.createGain(); fb.gain.value = 0.3;
      var wet = ctx.createGain(); wet.gain.value = 0.35;
      musicIn.connect(lp); lp.connect(musicG);
      lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(musicG);

      var len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf = buf;
      return true;
    } catch (e) { ctx = null; return false; }
  }

  // короткий ударний тон для ефектів
  function tone(f, t, d, type, vol, dest, slideTo) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + d + 0.03);
  }

  // м'який тон для музики: плавне наростання і довгий спад
  function soft(f, t, d, type, vol, dest, att, rel) {
    att = att || 0.02; rel = rel || 0.4;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * 0.6), t + Math.max(att + 0.01, d * 0.7));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + rel);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + d + rel + 0.05);
  }

  function noise(t, d, vol, dest, hp) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuf;
    f.type = 'highpass'; f.frequency.value = hp || 1000;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t); s.stop(t + d + 0.02);
  }

  function playStep(i, t) {
    var s8 = i % 8, bar = Math.floor(i / 8) % BARS.length, ch = BARS[bar];
    if (s8 === 0) {
      soft(freq(BASS[ch]), t, STEP * 7, 'sine', 0.32, musicIn, 0.05, 0.6);
      PAD[ch].forEach(function (n) { soft(freq(n), t, STEP * 7.4, 'sine', 0.07, musicIn, 0.6, 0.9); });
    }
    if (s8 % 2 === 0) soft(freq(ARP[ch][ARP_PAT[s8 / 2]]), t, STEP * 2, 'sine', 0.06, musicIn, 0.015, 0.6);
    var m = MELEV[i];
    if (m) {
      var d = m.len * STEP;
      soft(m.f, t, d, 'sine', 0.13, musicIn, 0.03, 0.8);
      soft(m.f * 2, t, d * 0.6, 'sine', 0.025, musicIn, 0.03, 0.5);
    }
  }

  // ---------------------------------------------------------------- мелодії міст
  // Нота = ступінь гами (1..), ' вище, , нижче; '-' подовжує, '.' пауза. 8 тактів: A (0-3) + B (4-7).
  var SC = {
    maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], hmin: [0, 2, 3, 5, 7, 8, 11], dor: [0, 2, 3, 5, 7, 9, 10],
    phd: [0, 1, 4, 5, 7, 8, 10], bha: [0, 1, 4, 5, 7, 8, 11], mix: [0, 2, 4, 5, 7, 9, 10], rast: [0, 2, 3.5, 5, 7, 9, 10.5], bay: [0, 1.5, 3, 5, 7, 8, 10], pM: [0, 2, 4, 7, 9], pm: [0, 3, 5, 7, 10],
    ins: [0, 1, 5, 7, 8], slen: [0, 2.4, 4.8, 7.2, 9.6]
  };
  var QUAL = { M: [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], p: [0, 7] };
  var TR = {
    kyiv: { bpm: 72, root: 62, sc: 'dor', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { pad: 1, arp: 1, bs: [0] },
      prog: '0m 0m 10M 0m 5M 0m 10M 0m',
      mel: ['1 - 3 - 5 - 3 -', '4 - 3 - 2 - 1 -', ',7 - 2 - 4 - 2 -', '1 - - - - - . .', '4 - 6 - 8 - 6 -', '5 - 3 - 1 - 3 -', ',7 - 2 - 4 - 2 -', '1 - 3 - 1 - - -'] },
    warsaw: { bpm: 72, root: 57, sc: 'hmin', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0], ch: [2, 4] },
      prog: '0m 0m 5m 7 0m 8M 7 0m',
      mel: ['3 - 5 - 8 -', '6 - 5 - 3 -', '4 - 6 - 8 -', '7 - 5 - 2 -', '8 - 10 - 8 -', '6 - 8 - 10 -', '9 - 7 - 5 -', '8 - - - - -'] },
    prague: { bpm: 78, root: 60, sc: 'maj', m: 6, lead: { w: 'sine' }, acc: { bs: [0], ch: [2, 4], pad: 1 },
      prog: '0M 0M 5M 7 0M 9m 7 0M',
      mel: ['3 - 5 - 8 -', '8 - 5 - 3 -', '4 - 6 - 8 -', '7 - 5 - 2 -', '5 - 8 - 10 -', '10 - 8 - 6 -', '5 - 7 - 9 -', '8 - - - - -'] },
    munich: { bpm: 84, root: 60, sc: 'maj', m: 8, lead: { w: 'square', vol: 0.06 }, acc: { bs: [0, 4], ch: [2, 6] },
      prog: '0M 0M 5M 7 0M 5M 7 0M',
      mel: ['5 - 5 - 8 - 5 -', '3 - 5 - 8 - - -', '6 - 6 - 8 - 6 -', '7 - 5 - 2 - 5 -', '8 - 10 - 8 - 5 -', '6 - 8 - 6 - 4 -', '7 - 9 - 7 - 5 -', '8 - - - - - . .'] },
    london: { bpm: 66, root: 60, sc: 'maj', m: 8, lead: { w: 'sine', bell: 1 }, acc: { pad: 1, bs: [0, 4] },
      prog: '0M 5M 0M 7 9m 5M 7 0M',
      mel: ['8 - 7 - 5 - 3 -', '4 - 6 - 8 - 6 -', '5 - 3 - 1 - 3 -', '7 - 5 - 2 - 5 -', '6 - 8 - 10 - 8 -', '4 - 6 - 8 - 6 -', '7 - 9 - 7 - 5 -', '8 - - - - - - -'] },
    paris: { bpm: 86, root: 62, sc: 'maj', m: 6, lead: { w: 'sawtooth', vol: 0.045, det: 9 }, acc: { bs: [0], ch: [2, 4] },
      prog: '0M 9m 5M 7 0M 5M 7 0M',
      mel: ['5 - 3 - 1 -', '6 - 8 - 10 -', '4 - 6 - 8 -', '5 - 7 - 9 -', '8 - 10 - 8 -', '6 - 8 - 6 -', '7 - 5 - 7 -', '8 - - - - -'] },
    madrid: { bpm: 92, root: 57, sc: 'phd', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0], ch: [3, 6] },
      prog: '0m 10M 8M 7M 0m 10M 8M 7M',
      mel: ['5 - 8 - 6 - 5 -', '5 - 4 - 2 - 4 -', '6 - 8 - 4 - 6 -', '5 - 5 - 6 - 5 -', '8 - 9 - 8 - 6 -', '7 - 6 - 5 - 4 -', '6 - 5 - 4 - 5 -', '5 - - - - - . .'] },
    lisbon: { bpm: 60, root: 57, sc: 'hmin', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0], arp: 1 },
      prog: '0m 5m 7 0m 8M 10M 7 0m',
      mel: ['5 - 3 - 1 - 3 -', '4 - 6 - 8 - 6 -', '7 - 5 - 2 - 5 -', '1 - - - 3 - 5 -', '6 - 8 - 10 - 8 -', '2 - 4 - 2 - 4 -', '7 - 5 - 2 - 5 -', '8 - - - - - . .'] },
    rome: { bpm: 90, root: 62, sc: 'maj', m: 6, lead: { w: 'triangle', pl: 1, trem: 1 }, acc: { bs: [0, 3], ch: [1, 2, 4, 5] },
      prog: '0M 0M 5M 7 0M 0M 7 0M',
      mel: ['5 3 5 8 5 3', '3 5 8 10 8 5', '4 6 8 6 4 6', '5 7 9 7 5 7', '8 10 8 5 3 5', '3 5 8 5 3 1', '7 9 11 9 7 5', '8 - - - - -'] },
    newyork: { bpm: 84, root: 60, sc: 'maj', m: 8, sw: 1, lead: { w: 'sine', pl: 1 }, acc: { bs: [0, 2, 4, 6], walk: 1, ch: [3, 7] },
      prog: '0M7 9m7 2m7 7 0M7 9m7 2m7 7',
      mel: ['5 - 7 - 8 - 7 -', '6 - 8 - 10 - 8 -', '9 - 8 - 6 - 4 -', '7 - 5 - 4 - 2 -', '3 - 5 - 7 - 8 -', '10 - 8 - 6 - 5 -', '4 - 6 - 8 - 6 -', '7 - - - - - . .'] },
    joburg: { bpm: 84, root: 60, sc: 'pM', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3, 6], ch: [2, 5] },
      prog: '0M 5M 0M 7 0M 5M 0M 7',
      mel: ['3 - 4 5 - 4 3 -', '4 5 6 - 5 - 4 -', '3 - 4 - 5 - 3 -', '2 - 3 - 1 - - -', '5 - 6 7 - 6 5 -', '6 - 7 8 - 7 6 -', '5 - 4 - 3 - 4 -', '3 - - - 1 - - -'] },
    rabat: { bpm: 76, root: 57, sc: 'phd', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { dr: 1, ch: [3, 6] },
      prog: '0p 0p 5p 0p 0p 0p 10p 0p',
      mel: ['5 - 4 - 3 - 2 -', '1 - 2 - 3 - 4 -', '5 - - - 6 - 5 -', '4 - 3 - 2 - 1 -', '8 - 7 - 6 - 5 -', '4 - 5 - 6 - 7 -', '8 - - - 7 - 6 -', '5 - 3 - 1 - - -'] },
    dakar: { bpm: 88, root: 60, sc: 'pM', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 4] },
      prog: '0M 5M 0M 5M 0M 7 5M 0M',
      mel: ['1 3 4 3 5 4 3 1', '2 4 5 4 6 5 4 2', '1 3 4 3 5 4 3 1', '2 3 4 5 4 3 2 -', '3 4 5 6 7 6 5 4', '4 5 6 7 8 7 6 5', '5 4 3 2 3 4 3 2', '1 - 3 - 1 - - -'] },
    shanghai: { bpm: 72, root: 62, sc: 'pM', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { pad: 1, arp: 1, bs: [0] },
      prog: '0p 7p 0p 9p 0p 2p 7p 0p',
      mel: ['3 - 4 - 5 - 4 3', '2 - 3 - 4 - - -', '6 - 5 - 4 - 5 -', '3 - 2 - 1 - - -', '4 - 5 - 6 - 7 -', '8 - 7 - 6 - 5 -', '4 - 5 4 3 - 2 -', '1 - - - - - . .'] },
    toronto: { bpm: 76, root: 60, sc: 'maj', m: 8, lead: { w: 'sine', pl: 1 }, acc: { pad: 1, arp: 1, bs: [0] },
      prog: '0M 7 9m 5M 0M 7 5M 0M',
      mel: ['5 - 8 - 5 - 3 -', '7 - 5 - 2 - 5 -', '6 - 8 - 10 - 8 -', '4 - 6 - 8 - 6 -', '8 - 5 - 3 - 5 -', '5 - 7 - 9 - 7 -', '6 - 8 - 6 - 4 -', '5 - 3 - 1 - - -'] },
    kyoto: { bpm: 66, root: 62, sc: 'ins', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { dr: 1 },
      prog: '0p 0p 7p 0p 0p 0p 5p 0p',
      mel: ['1 - - - 3 - 2 -', '1 - - - - - . .', '3 - 4 - 5 - 4 -', '3 - - - 2 - 1 -', '6 - - - 5 - 4 -', '3 - 4 - 3 - 2 -', '1 - 2 - 3 - 4 -', '1 - - - - - . .'] },
    melbourne: { bpm: 70, root: 57, sc: 'pm', m: 8, lead: { w: 'sine' }, acc: { dr: 'dg' },
      prog: '0p 0p 0p 0p 0p 0p 0p 0p',
      mel: ['1 - 2 - 3 - 2 -', '1 - - - - - . .', '3 - 4 - 5 - 4 -', '3 - 2 - 1 - - -', '4 - 5 - 6 - 5 -', '4 - 3 - 2 - 3 -', '2 - 1 - 2 - 3 -', '1 - - - - - . .'] },
    wellington: { bpm: 66, root: 60, sc: 'pM', m: 8, lead: { w: 'sine', vol: 0.15 }, acc: { pad: 1, bs: [0], padv: 0.1 },
      prog: '0M 0M 5M 0M 7 0M 5M 0M',
      mel: ['3 - - - 4 - 5 -', '4 - - - 3 - - -', '3 - 4 - 5 - 6 -', '5 - - - 4 - - -', '5 - - - 6 - 7 -', '8 - - - 7 - - -', '6 - 5 - 4 - 3 -', '1 - - - - - - -'] },
    jakarta: { bpm: 72, root: 60, sc: 'slen', m: 8, lead: { w: 'sine', bell: 1 }, acc: { gong: 1 },
      prog: '0p 0p 0p 0p 0p 0p 0p 0p',
      mel: ['1 - 2 - 3 - 5 -', '4 - 3 - 2 - 1 -', '3 - 5 - 6 - 5 -', '4 - 3 - 2 - 1 -', '5 - 4 - 3 - 2 -', '3 - 4 - 5 - 6 -', '7 - 6 - 5 - 3 -', '1 - - - - - . .'] },
    delhi: { bpm: 68, root: 57, sc: 'bha', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { dr: 'tp' },
      prog: '0p 0p 0p 0p 0p 0p 0p 0p',
      mel: ['1 - 2 - 3 - 2 -', '1 - - - 3 - 4 -', '5 - - - 4 - 3 -', '2 - 1 - 2 - 3 -', '5 - 6 - 5 - 4 -', '3 - 4 - 5 - 6 -', '7 - 8 - 7 - 6 -', '5 - 3 - 1 - - -'] },
    mexico: { bpm: 92, root: 60, sc: 'maj', m: 6, lead: { w: 'square', vol: 0.05, third: 1 }, acc: { bs: [0, 3], ch: [1, 2, 4, 5] },
      prog: '0M 0M 7 0M 5M 0M 7 0M',
      mel: ['5 - 8 10 - 8', '8 - 5 3 - 5', '5 - 7 9 - 7', '8 - 5 3 - 1', '4 - 6 8 - 6', '5 - 8 10 - 8', '9 - 7 5 - 7', '8 - - - - -'] },
    saopaulo: { bpm: 80, root: 60, sc: 'maj', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3], ch: [3, 6] },
      prog: '0M7 5M7 2m7 7 0M7 9m7 2m7 7',
      mel: ['5 - 7 - 8 - 7 -', '6 - 8 - 10 - 8 -', '9 - 8 - 6 - 4 -', '7 - 5 - 4 - 2 -', '3 - 5 - 7 - 8 -', '10 - 8 - 6 - 5 -', '4 - 6 - 8 - 6 -', '7 - 5 - 7 - - -'] },
    buenosaires: { bpm: 84, root: 57, sc: 'hmin', m: 8, lead: { w: 'sawtooth', vol: 0.045, det: 7 }, acc: { bs: [0, 3, 4, 6], ch: [2, 6] },
      prog: '0m 5m 0m 7 0m 5m 7 0m',
      mel: ['5 - 5 8 - 7 8 -', '6 - 6 8 - 6 4 -', '8 - 8 10 - 8 5 -', '7 - 5 2 - 5 7 -', '10 - 8 - 5 - 3 -', '4 - 6 - 8 - 6 -', '7 - 9 - 7 - 5 -', '8 - - - - - . .'] },
    istanbul: { bpm: 80, root: 62, sc: 'phd', m: 9, lead: { w: 'triangle', pl: 1 }, acc: { dr: 1, bs: [0, 4] },
      prog: '0p 0p 5p 0p 0p 10p 7p 0p',
      mel: ['5 - 4 - 3 - 4 - 5', '6 - 5 - 4 - 3 - -', '2 - 3 - 4 - 3 - 2', '1 - - - 2 - 3 - -', '5 - 6 - 7 - 8 - 7', '6 - 5 - 4 - 5 - 6', '5 - 4 - 3 - 2 - 3', '1 - - - - - - . .'] },
    athens: { bpm: 76, root: 62, sc: 'mix', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 4], ch: [2, 6], pad: 1 },
      prog: '0M 10M 5M 0M 0M 10M 5M 0M',
      mel: ['5 - 3 - 1 - 3 -', ',7 - 2 - 4 - 2 -', '4 - 6 - 8 - 6 -', '5 - 3 - 1 - - -', '3 - 5 - 8 - 5 -', '7 - 4 - 2 - ,7 -', '6 - 4 - 6 - 8 -', '5 - 3 - 1 - - -'] },
    sharm: { bpm: 72, root: 55, sc: 'min', m: 8, lead: { w: 'sine' }, acc: { pad: 1, bs: [0, 3, 4] },
      prog: '0m 0m 5m 0m 10M 8M 7 0m',
      mel: ['5 - - - 3 - 1 -', '2 - 3 - 4 - 3 -', '5 - 4 - 6 - 5 -', '3 - 2 - 1 - - -', '7 - 9 - 7 - 5 -', '6 - 8 - 10 - 8 -', '5 - 7 - 5 - 4 -', '1 - - - - - . .'] },
    damascus: { bpm: 72, root: 55, sc: 'rast', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3], pad: 1 },
      prog: '0p 0p 5p 0p 7p 5p 7p 0p',
      mel: ['1 - 3 - 5 -', '4 - 3 - 2 -', '3 - 4 - 5 -', '4 - 3 - 1 -', '5 - 6 - 8 -', '7 - 6 - 5 -', '4 - 5 - 6 -', '5 - 3 - 1 -'] },
    riyadh: { bpm: 70, root: 57, sc: 'bay', m: 8, lead: { w: 'sine' }, acc: { dr: 1, bs: [0, 4] },
      prog: '0p 0p 5p 0p 0p 5p 0p 0p',
      mel: ['1 - - - 2 - 3 -', '4 - 3 - 2 - 1 -', '3 - 4 - 5 - 4 -', '3 - 2 - 1 - - -', '5 - - - 6 - 5 -', '4 - 5 - 6 - 8 -', '7 - 6 - 5 - 4 -', '3 - 2 - 1 - - -'] },
    casablanca: { bpm: 68, root: 55, sc: 'dor', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3], ch: [2, 5], pad: 1 },
      prog: '0m 0m 5M 0m 10M 0m 5M 0m',
      mel: ['5 - 3 - 1 -', '2 - 3 - 5 -', '4 - 6 - 8 -', '5 - 3 - 1 -', '7 - 9 - 11 -', '5 - 3 - 5 -', '4 - 6 - 4 -', '1 - - - - -'] },
    telaviv: { bpm: 76, root: 59, sc: 'phd', m: 8, lead: { w: 'sine', det: 1 }, acc: { bs: [0, 4], ch: [2, 6], pad: 1 },
      prog: '0M 0M 5m 7 0M 5m 7 0M',
      mel: ['5 - 4 - 3 - 2 -', '3 - 4 - 5 - 3 -', '6 - 5 - 4 - 6 -', '5 - 3 - 2 - 3 -', '8 - 7 - 6 - 5 -', '4 - 5 - 6 - 8 -', '7 - 6 - 5 - 4 -', '3 - - - 1 - - -'] },
    amsterdam: { bpm: 72, root: 60, sc: 'maj', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3], ch: [2, 5], pad: 1 },
      prog: '0M 5M 0M 7 0M 5M 7 0M',
      mel: ['5 - 8 - 7 -', '6 - 5 - 3 -', '4 - 6 - 8 -', '7 - 5 - 3 -', '8 - 10 - 8 -', '9 - 8 - 6 -', '7 - 5 - 4 -', '1 - - - - -'] },
    budapest: { bpm: 74, root: 57, sc: 'hmin', m: 8, lead: { w: 'sine', det: 1 }, acc: { bs: [0, 4], ch: [2, 6], pad: 1 },
      prog: '0m 0m 5m 0m 7 0m 5m 0m',
      mel: ['5 - 7 - 8 - 7 -', '6 - 5 - 4 - 3 -', '4 - 5 - 6 - 7 -', '8 - - - 5 - - -', '10 - 9 - 8 - 7 -', '6 - 7 - 8 - 6 -', '5 - 4 - 3 - 4 -', '1 - - - - - . .'] },
    copenhagen: { bpm: 70, root: 62, sc: 'maj', m: 8, lead: { w: 'sine', det: 1 }, acc: { bs: [0, 4], ch: [2, 6], pad: 1 },
      prog: '0M 5M 9m 5M 0M 10M 7 0M',
      mel: ['5 - 3 - 5 - 8 -', '7 - 5 - 4 - 2 -', '3 - 4 - 5 - 6 -', '5 - 3 - 1 - - -', '8 - 7 - 8 - 10 -', '9 - 7 - 5 - 4 -', '5 - 4 - 2 - 4 -', '1 - - - - - . .'] },
    willemstad: { bpm: 84, root: 60, sc: 'maj', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3, 4, 7], ch: [2, 6], dr: 'dg' },
      prog: '0M7 0M7 5M7 5M7 7 7 0M7 0M7',
      mel: ['5 - 8 - 7 5 3 -', '4 - 6 - 5 3 1 -', '5 - 8 - 7 5 3 -', '2 - 4 - 3 - - -', '8 - 10 - 9 8 6 -', '7 - 9 - 8 6 4 -', '5 - 6 - 7 - 2 -', '1 - - - - - . .'] },
    nassau: { bpm: 80, root: 57, sc: 'pM', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3], ch: [1, 2, 4, 5], dr: 'tp' },
      prog: '0M 0M 5M 0M 0M 5M 7 0M',
      mel: ['3 - 5 3 - 1', '2 - 3 - 1 -', '3 - 5 6 - 5', '3 - 2 - 1 -', '6 - 8 6 - 5', '3 - 5 - 3 -', '2 - 3 2 - 1', '1 - - - - -'] },
    honolulu: { bpm: 66, root: 55, sc: 'pM', m: 6, lead: { w: 'sine', det: 1 }, acc: { bs: [0, 3], ch: [2, 5], pad: 1 },
      prog: '0M 0M 5M 5M 7 7 0M 0M',
      mel: ['3 - 5 - 6 -', '5 - 3 - 2 -', '1 - 2 - 3 -', '2 - - - 1 -', '6 - 8 - 9 -', '8 - 6 - 5 -', '3 - 5 - 3 -', '1 - - - - -'] },
    geneva: { bpm: 68, root: 58, sc: 'maj', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3], ch: [1, 2, 4, 5], arp: 1 },
      prog: '0M 5M 0M 7 0M 9m 5M 7',
      mel: ['1 - 3 - 5 -', '8 - 7 - 5 -', '6 - 8 - 6 -', '5 - 3 - 2 -', '3 - 5 - 8 -', '10 - 9 - 7 -', '8 - 6 - 4 -', '5 - 1 - - -'] },
    monaco: { bpm: 72, root: 62, sc: 'maj', m: 6, lead: { w: 'sine', det: 1 }, acc: { bs: [0, 3], ch: [1, 2, 4, 5], arp: 1 },
      prog: '0M 5M 0M 7 0M 9m 5M 0M',
      mel: ['5 - 8 5 - 3', '4 - 6 4 - 2', '3 - 5 3 - 1', '2 - 4 - 7 -', '8 - 10 8 - 6', '7 - 9 7 - 5', '6 - 5 4 - 2', '1 - - - - -'] },
    sanmarino: { bpm: 66, root: 57, sc: 'dor', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 4], pad: 1 },
      prog: '0m 0m 3M 0m 0m 6M 7 0m',
      mel: ['1 - 3 - 5 - 3 -', '2 - 4 - 6 - 4 -', '3 - 5 - 7 - 5 -', '4 - 3 - 2 - 1 -', '5 - 7 - 8 - 7 -', '6 - 5 - 4 - 3 -', '4 - 3 - 2 - 4 -', '1 - - - - - . .'] },
    sanjose: { bpm: 78, root: 60, sc: 'maj', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3], ch: [1, 2, 4, 5] },
      prog: '0M 0M 5M 0M 5M 7 0M 0M',
      mel: ['3 - 5 3 - 1', '2 - 4 2 - 1', '3 - 5 6 - 5', '3 - 2 - 1 -', '5 - 8 5 - 3', '4 - 6 4 - 2', '3 - 4 - 2 -', '1 - - - - -'] },
    tegucigalpa: { bpm: 74, root: 55, sc: 'mix', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 4], ch: [2, 6] },
      prog: '0M 10M 0M 10M 0M 5M 7 0M',
      mel: ['5 - 4 - 3 - 4 -', '5 - 6 - 5 - - -', '8 - 7 - 6 - 7 -', '5 - 4 - 3 - - -', '3 - 4 - 5 - 6 -', '7 - 6 - 5 - 4 -', '3 - 2 - 3 - 4 -', '1 - - - - - . .'] },
    bogota: { bpm: 80, root: 57, sc: 'dor', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { dr: 'dg', bs: [0, 4], ch: [2, 6] },
      prog: '0m 0m 3M 3M 0m 6M 7 0m',
      mel: ['5 - 5 6 5 - 3 -', '1 - 3 - 5 - - -', '8 - 8 7 8 - 5 -', '3 - 5 - 3 - - -', '5 - 6 - 8 - 7 -', '6 - 5 - 3 - 1 -', '2 - 3 - 4 - 2 -', '1 - - - - - . .'] },
    baghdad: { bpm: 66, root: 57, sc: 'rast', m: 8, lead: { w: 'sine', det: 1 }, acc: { dr: 1, bs: [0, 4], pad: 1 },
      prog: '0p 0p 3p 0p 0p 5p 0p 0p',
      mel: ['5 - 4 - 3 - 4 -', '5 - 6 - 5 - - -', '8 - 7 - 6 - 5 -', '4 - 3 - 2 - 3 -', '5 - 6 - 7 - 8 -', '9 - 8 - 7 - 6 -', '5 - 4 - 3 - 2 -', '1 - - - - - . .'] },
    dubai: { bpm: 72, root: 55, sc: 'phd', m: 8, lead: { w: 'sine', det: 1 }, acc: { bs: [0, 4], ch: [2, 6], pad: 1, arp: 1 },
      prog: '0M 0M 5m 0M 7 7 0M 0M',
      mel: ['1 - 3 - 5 - 8 -', '7 - 5 - 4 - 3 -', '4 - 5 - 6 - 8 -', '7 - 6 - 5 - - -', '8 - 10 - 9 - 8 -', '7 - 8 - 6 - 5 -', '4 - 3 - 2 - 3 -', '1 - - - - - . .'] },
    seoul: { bpm: 70, root: 57, sc: 'pM', m: 6, lead: { w: 'sine', det: 1 }, acc: { bs: [0, 3], ch: [2, 5], pad: 1 },
      prog: '0M 0M 5M 0M 0M 5M 7 0M',
      mel: ['3 - 5 - 4 3', '2 - 3 - 1 -', '3 - 5 - 6 5', '4 - 3 - 2 -', '5 - 6 - 8 6', '5 - 3 - 2 -', '3 - 2 1 - 2', '1 - - - - -'] },
    bangkok: { bpm: 72, root: 57, sc: 'slen', m: 8, lead: { w: 'triangle', pl: 1 }, acc: { dr: 'tp', bs: [0, 4], pad: 1 },
      prog: '0p 0p 0p 0p 0p 0p 0p 0p',
      mel: ['2 - 3 - 4 - 3 -', '2 - 1 - 2 - - -', '4 - 5 - 6 - 5 -', '4 - 3 - 2 - - -', '5 - 6 - 7 - 6 -', '5 - 4 - 3 - 4 -', '3 - 2 - 1 - 2 -', '1 - - - - - . .'] },
    oslo: { bpm: 72, root: 57, sc: 'min', m: 6, lead: { w: 'sine', det: 1 }, acc: { bs: [0, 3], ch: [1, 4], pad: 1 },
      prog: '0m 0m 3M 5m 0m 6M 7 0m',
      mel: ['5 - 4 3 - 2', '1 - 3 - 5 -', '6 - 5 4 - 3', '2 - 3 - 5 -', '8 - 7 6 - 5', '6 - 5 - 3 -', '4 - 3 2 - 3', '1 - - - - -'] },
    brussels: { bpm: 76, root: 60, sc: 'maj', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3], ch: [1, 2, 4, 5] },
      prog: '0M 0M 5M 7 0M 3m 5M 0M',
      mel: ['3 - 5 3 - 1', '5 - 7 5 - 4', '3 - 4 5 - 3', '2 - 4 - 7 -', '8 - 7 8 - 10', '9 - 8 6 - 4', '5 - 4 2 - 4', '1 - - - - -'] },
    nuuk: { bpm: 62, root: 57, sc: 'pm', m: 8, lead: { w: 'sine', det: 1 }, acc: { bs: [0, 4], pad: 1 },
      prog: '0m 0m 0m 0m 3M 3M 0m 0m',
      mel: ['1 - - - 3 - - -', '2 - - - 1 - - -', '3 - - - 5 - - -', '4 - 3 - 2 - - -', '5 - - - 8 - - -', '7 - 5 - 4 - - -', '3 - 4 - 2 - - -', '1 - - - - - . .'] },
    honiara: { bpm: 80, root: 60, sc: 'pM', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { bs: [0, 3], ch: [1, 2, 4, 5] },
      prog: '0M 0M 5M 5M 0M 7 5M 0M',
      mel: ['5 - 3 5 - 3', '2 - 1 2 - 3', '5 - 6 5 - 3', '2 - 3 - 1 -', '8 - 6 8 - 6', '5 - 3 5 - 6', '5 - 3 2 - 3', '1 - - - - -'] },
    dhaka: { bpm: 68, root: 57, sc: 'bha', m: 8, lead: { w: 'sine', det: 1 }, acc: { dr: 'tp', bs: [0, 4], pad: 1 },
      prog: '0p 0p 0p 0p 0p 0p 0p 0p',
      mel: ['1 - 2 - 3 - 4 -', '5 - - - 4 - 3 -', '2 - 3 - 4 - 5 -', '6 - - - 5 - - -', '8 - 7 - 6 - 5 -', '4 - 5 - 4 - 3 -', '2 - 3 - 2 - 1 -', '1 - - - - - . .'] },
    dili: { bpm: 78, root: 59, sc: 'mix', m: 6, lead: { w: 'triangle', pl: 1 }, acc: { dr: 'tp', bs: [0, 3], ch: [2, 5] },
      prog: '0M 0M 10M 0M 5M 10M 7 0M',
      mel: ['5 - 4 5 - 6', '5 - 3 - 1 -', '4 - 3 4 - 5', '4 - 2 - 1 -', '8 - 7 8 - 10', '9 - 8 - 6 -', '7 - 5 - 4 -', '1 - - - - -'] }
  };

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var COMP = {};
  function comp(id) {
    if (COMP[id]) return COMP[id];
    var T = TR[id]; if (!T) return null;
    var sc = SC[T.sc], L = sc.length, ev = [], s = 0, last = null;
    T.mel.forEach(function (bar) {
      bar.split(/\s+/).forEach(function (tk) {
        if (tk === '-') { if (last) last.len++; }
        else if (tk === '.') last = null;
        else {
          var m = /^([,']*)(\d+)$/.exec(tk), sh = 0, i;
          for (i = 0; i < m[1].length; i++) sh += m[1][i] === "'" ? 1 : -1;
          var idx = parseInt(m[2], 10) - 1, oc = Math.floor(idx / L);
          var nm = T.root + 12 + sc[idx % L] + 12 * (oc + sh);
          while (nm > 79) nm -= 12; // без різких високих нот
          last = { m: nm, len: 1 }; ev[s] = last;
        }
        s++;
      });
    });
    var ch = T.prog.split(/\s+/).map(function (c) {
      var m = /^(-?\d+)(M7|m7|M|m|7|p)?$/.exec(c), r = T.root + parseInt(m[1], 10);
      var qa = QUAL[m[2] || '7'];
      return { r: r, tones: qa.map(function (q) { return r + 12 + q; }), raw: qa };
    });
    if (!T.acc.pad && !T.acc.dr && !T.acc.gong) T.acc.pad = 1; // тепла «струнна» підкладка робить звучання більш класичним
    return (COMP[id] = { T: T, step: 60 / Math.min(T.bpm, 76) / 2, spb: T.m, total: T.mel.length * T.m, ev: ev, ch: ch });
  }

  function leadNote(C, m, t, d, up) {
    var L = C.T.lead, f = mtof(Math.min(79, m + (up ? 12 : 0))), v = L.pl ? 0.1 : 0.085, k;
    if (L.bell) {
      soft(f, t, Math.min(d, 1.4), 'sine', v, musicIn, 0.012, 1.8);
      soft(f * 2.76, t, 0.3, 'sine', v * 0.06, musicIn, 0.01, 0.5);
    } else if (L.pl) { // м'яке щипання (арфа, гітара, кото): повільніша атака, без яскравих обертонів
      soft(f, t, Math.min(d, 0.5), 'sine', v, musicIn, 0.012, 1.1);
      soft(f, t, Math.min(d, 0.4), 'triangle', v * 0.35, musicIn, 0.012, 0.8);
    } else { // м'який «смичковий»/«флейтовий» звук
      soft(f, t, d, 'sine', v, musicIn, 0.07, 0.9);
      soft(f * Math.pow(2, (L.det ? 5 : 3) / 1200), t, d, 'triangle', v * 0.3, musicIn, 0.09, 0.9);
    }
    if (L.third) soft(f * Math.pow(2, 4 / 12), t, Math.min(d, 0.6), 'sine', v * 0.5, musicIn, 0.05, 0.6);
  }

  function playTrack(C, i, t) {
    var T = C.T, A = T.acc || {}, STP = C.step, s = i % C.spb, bar = Math.floor(i / C.spb) % T.mel.length;
    var ch = C.ch[bar % C.ch.length], up = Math.floor(i / C.total) % 2 === 1 && bar >= 4;
    if (T.sw && s % 2 === 1) t += STP * 0.2;
    if (A.bs && A.bs.indexOf(s) >= 0) {
      var bn = ch.r - 12;
      if (A.walk) bn = ch.r - 12 + [0, ch.raw[1], ch.raw[2], ch.raw[1]][A.bs.indexOf(s) % 4];
      soft(mtof(bn), t, STP * 1.7, 'sine', 0.22, musicIn, 0.03, 0.5);
    }
    if (A.ch && A.ch.indexOf(s) >= 0) ch.tones.forEach(function (n) { soft(mtof(n), t, STP * 0.9, 'sine', 0.028, musicIn, 0.03, 0.5); });
    if (A.pad && s === 0) ch.tones.slice(0, 3).forEach(function (n) { soft(mtof(n), t, STP * (C.spb - 0.6), 'sine', A.padv || 0.05, musicIn, 0.7, 1.0); });
    if (A.arp && s % 2 === 0) soft(mtof(ch.tones[(s / 2) % ch.tones.length] - 12), t, STP * 2, 'sine', 0.04, musicIn, 0.03, 0.7);
    if (A.dr === 1 && s === 0) {
      soft(mtof(ch.r - 12), t, STP * C.spb, 'sine', 0.26, musicIn, 0.3, 0.8);
      soft(mtof(ch.r - 5), t, STP * C.spb, 'sine', 0.09, musicIn, 0.5, 0.8);
    }
    if (A.dr === 'dg' && s % 2 === 0) {
      soft(mtof(T.root - 24), t, STP * 1.8, 'sine', 0.16, musicIn, 0.08, 0.4);
    }
    if (A.dr === 'tp' && s % 2 === 0) {
      var seq = [T.root - 17, T.root - 12, T.root - 12, T.root - 24], q = (s / 2) % 4;
      soft(mtof(seq[q]), t, 1.2, 'sine', 0.07, musicIn, 0.03, 1.2);
    }
    if (A.gong && s === 0) {
      soft(mtof(T.root - 12), t, STP * 5, 'sine', 0.18, musicIn, 0.02, 2.2);
    }
    var e = C.ev[i];
    if (e) leadNote(C, e.m, t, e.len * STP, up);
  }

  var cur = 'classic';

  function sched() {
    if (!ctx || !playing) return;
    while (nextT < ctx.currentTime + 0.3) {
      var C = cur === 'classic' ? null : comp(cur);
      if (C) { playTrack(C, step % C.total, nextT); nextT += C.step; }
      else { playStep(step % TOTAL, nextT); nextT += STEP; }
      step++;
    }
  }

  function arp(notes, gap, type, vol) {
    var now = ctx.currentTime;
    notes.forEach(function (n, i) { tone(freq(n), now + i * gap, gap * 2.2, type || 'square', vol || 0.16, sfxG); });
  }

  function ok() { return ctx && soundOn; }

  var A = {
    unlock: function () {
      if (!init()) return;
      if (ctx.state === 'suspended') ctx.resume();
    },
    setSound: function (on) {
      soundOn = !!on;
      if (!soundOn) A.musicStop(); else if (ctx) A.musicStart();
    },
    musicStart: function () {
      if (!soundOn || !ctx || playing) return;
      if (ctx.state === 'suspended') ctx.resume();
      playing = true; nextT = ctx.currentTime + 0.1; step = 0;
      timer = setInterval(sched, 80);
    },
    setTrack: function (id) {
      if (!TR[id]) id = 'classic';
      if (id === cur) return;
      cur = id; step = 0;
      if (ctx && musicLP) musicLP.frequency.setTargetAtTime(id === 'classic' ? 2600 : 1500, ctx.currentTime, 0.1);
      if (ctx && playing) nextT = ctx.currentTime + 0.15;
    },
    musicStop: function () {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
    },
    sfx: {
      click: function () { if (!ok()) return; tone(880, ctx.currentTime, 0.05, 'square', 0.1, sfxG); },
      drop: function () { if (!ok()) return; tone(520, ctx.currentTime, 0.2, 'square', 0.1, sfxG, 160); },
      land: function () {
        if (!ok()) return; var n = ctx.currentTime;
        tone(130, n, 0.14, 'triangle', 0.45, sfxG, 55);
        noise(n, 0.07, 0.2, sfxG, 1500);
      },
      perfect: function (combo) {
        if (!ok()) return;
        var sh = Math.min(combo || 0, 5);
        var base = ['C6', 'E6', 'G6', 'C7'];
        var now = ctx.currentTime;
        base.forEach(function (n, i) { tone(freq(n) * Math.pow(2, sh / 12), now + i * 0.06, 0.16, 'square', 0.12, sfxG); });
        tone(130, now, 0.12, 'triangle', 0.35, sfxG, 60);
      },
      miss: function () {
        if (!ok()) return; var n = ctx.currentTime;
        tone(420, n, 0.5, 'sawtooth', 0.14, sfxG, 50);
        noise(n, 0.4, 0.22, sfxG, 500);
      },
      unlock: function () { if (!ok()) return; arp(['G5', 'C6', 'E6', 'G6', 'C7'], 0.09, 'square', 0.13); },
      complete: function () { if (!ok()) return; arp(['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'], 0.07, 'square', 0.13); }
    }
  };

  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) { try { ctx.suspend(); } catch (e) {} }
    else if (soundOn) { try { ctx.resume(); } catch (e) {} }
  });

  window.CBAudio = A;
})();
