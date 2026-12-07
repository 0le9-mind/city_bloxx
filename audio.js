/* City Bloxx — Web Audio синтезатор: м'які ефекти + спокійна мелодія (без mp3) */
(function () {
  'use strict';

  var ctx = null, master = null, musicIn = null, musicG = null, sfxG = null, noiseBuf = null;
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
      musicG = ctx.createGain(); musicG.gain.value = 0.36; musicG.connect(master);
      musicIn = ctx.createGain();
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.3;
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

  function sched() {
    if (!ctx || !playing) return;
    while (nextT < ctx.currentTime + 0.3) {
      playStep(step % TOTAL, nextT);
      nextT += STEP; step++;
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
