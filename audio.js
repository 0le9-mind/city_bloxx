/* City Bloxx — Web Audio синтезатор: ефекти + чіптюн-мелодія (без mp3) */
(function () {
  'use strict';

  var ctx = null, master = null, musicG = null, sfxG = null, noiseBuf = null;
  var soundOn = true, playing = false, timer = null, nextT = 0, step = 0;
  var STEP = 0.2; // одна восьма, ~150 bpm у вісімках

  var SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function freq(n) {
    var m = /^([A-G])([#b]?)(\d)$/.exec(n);
    if (!m) return 0;
    var s = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 440 * Math.pow(2, ((parseInt(m[3], 10) + 1) * 12 + s - 69) / 12);
  }

  // Мелодія: 8 тактів по 8 восьмих. '-' подовжує попередню ноту, '.' пауза.
  var MEL = [
    'E5 G5 E5 C5 D5 E5 G5 -',
    'A5 G5 E5 C5 E5 - D5 -',
    'F5 A5 F5 C5 D5 F5 A5 -',
    'G5 F5 E5 D5 D5 B4 G4 .',
    'E5 G5 C6 G5 E5 G5 C6 -',
    'A5 C6 A5 E5 C5 E5 A5 -',
    'F5 A5 C6 A5 F5 E5 D5 C5',
    'D5 E5 D5 B4 C5 - . .'
  ];
  var ROOT = ['C3', 'A2', 'F2', 'G2', 'C3', 'A2', 'F2', 'G2'];
  var FIFTH = ['G3', 'E3', 'C3', 'D3', 'G3', 'E3', 'C3', 'D3'];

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
      master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
      musicG = ctx.createGain(); musicG.gain.value = 0.32; musicG.connect(master);
      sfxG = ctx.createGain(); sfxG.gain.value = 0.9; sfxG.connect(master);
      var len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf = buf;
      return true;
    } catch (e) { ctx = null; return false; }
  }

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
    var s8 = i % 8, bar = Math.floor(i / 8) % 8;
    var m = MELEV[i];
    if (m) tone(m.f, t, Math.max(0.08, m.len * STEP * 0.92), 'square', 0.1, musicG);
    if (s8 === 0 || s8 === 4) tone(ROOT[bar] ? freq(ROOT[bar]) : 100, t, STEP * 1.8, 'triangle', 0.3, musicG);
    if (s8 === 2 || s8 === 6) tone(freq(FIFTH[bar]), t, STEP * 1.6, 'triangle', 0.24, musicG);
    if (s8 === 0 || s8 === 4) tone(150, t, 0.12, 'sine', 0.3, musicG, 45);
    if (s8 % 2 === 1) noise(t, 0.04, 0.05, musicG, 7000);
  }

  function sched() {
    if (!ctx || !playing) return;
    while (nextT < ctx.currentTime + 0.25) {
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
      timer = setInterval(sched, 60);
    },
    musicStop: function () {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
    },
    sfx: {
      click: function () { if (!ok()) return; tone(880, ctx.currentTime, 0.05, 'square', 0.12, sfxG); },
      drop: function () { if (!ok()) return; tone(520, ctx.currentTime, 0.2, 'square', 0.12, sfxG, 160); },
      land: function () {
        if (!ok()) return; var n = ctx.currentTime;
        tone(130, n, 0.14, 'triangle', 0.45, sfxG, 55);
        noise(n, 0.07, 0.22, sfxG, 1500);
      },
      perfect: function (combo) {
        if (!ok()) return;
        var sh = Math.min(combo || 0, 5);
        var base = ['C6', 'E6', 'G6', 'C7'];
        var now = ctx.currentTime;
        base.forEach(function (n, i) { tone(freq(n) * Math.pow(2, sh / 12), now + i * 0.06, 0.16, 'square', 0.14, sfxG); });
        tone(130, now, 0.12, 'triangle', 0.35, sfxG, 60);
      },
      miss: function () {
        if (!ok()) return; var n = ctx.currentTime;
        tone(420, n, 0.5, 'sawtooth', 0.16, sfxG, 50);
        noise(n, 0.4, 0.25, sfxG, 500);
      },
      unlock: function () { if (!ok()) return; arp(['G5', 'C6', 'E6', 'G6', 'C7'], 0.09, 'square', 0.15); },
      complete: function () { if (!ok()) return; arp(['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'], 0.07, 'square', 0.15); }
    }
  };

  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) { try { ctx.suspend(); } catch (e) {} }
    else if (soundOn) { try { ctx.resume(); } catch (e) {} }
  });

  window.CBAudio = A;
})();
