/* Sesler tarayicida uretilir, ses dosyasi indirilmez. */
(function () {
  'use strict';
  var ac = null, out, noise, crowd, mute = false;
  try { mute = localStorage.getItem('kt-sessiz') === '1'; } catch (e) {}
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A(); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = mute ? 0 : .5; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(); crowd = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .6; crowd.gain.value = 0; s.connect(f); f.connect(crowd); crowd.connect(out); s.start();
  }
  function tone(f0, f1, d, v, type, at) {
    var t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d);
  }
  function hiss(fr, d, v) {
    var t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = fr;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d);
  }
  function pea(at, d) { for (var i = 0; i < 2; i++) { var t = ac.currentTime + at, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 2300 + i * 130; l.frequency.value = 34; lg.gain.value = 90; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(.05, t); g.gain.setValueAtTime(.05, t + d - .04); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(out); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d); } }
  var last = {};
  window.KafaSound = {
    init: init,
    crowd: function (on) { if (ac) crowd.gain.linearRampToValueAtTime(on ? .05 : 0, ac.currentTime + .4); },
    play: function (k) {
      if (!ac || mute) return; var n = ac.currentTime; if (n - (last[k] || -1) < .06) return; last[k] = n;
      if (k === 'kick') { tone(190, 60, .14, .7); hiss(900, .06, .4); }
      else if (k === 'head') { tone(330, 130, .12, .5); }
      else if (k === 'bounce') tone(150, 70, .09, .25);
      else if (k === 'post') { tone(900, 860, .3, .22, 'triangle'); tone(1370, 1320, .22, .12, 'triangle'); }
      else if (k === 'super') { tone(120, 900, .3, .4, 'sawtooth'); hiss(1600, .4, .6); }
      else if (k === 'block') { tone(130, 45, .3, .8); hiss(400, .2, .6); }
      else if (k === 'whistle') pea(0, .35);
      else if (k === 'gold') { pea(0, .2); pea(.28, .4); }
      else if (k === 'end') { pea(0, .22); pea(.32, .22); pea(.64, .7); }
      else if (k === 'goal') { crowd.gain.cancelScheduledValues(n); crowd.gain.setValueAtTime(.05, n); crowd.gain.linearRampToValueAtTime(.55, n + .2); crowd.gain.linearRampToValueAtTime(.05, n + 2.4); [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, .22, .16, 'square', i * .11); }); }
    },
    muted: function () { return mute; },
    toggle: function () { mute = !mute; try { localStorage.setItem('kt-sessiz', mute ? '1' : '0'); } catch (e) {} if (ac) out.gain.value = mute ? 0 : .5; return mute; }
  };
})();
