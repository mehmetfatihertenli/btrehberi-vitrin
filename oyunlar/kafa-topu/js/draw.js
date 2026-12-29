/* Saha, tribun, oyuncu ve efekt cizimleri. Hepsi canvas ile cizilir, resim dosyasi yoktur. */
(function () {
  'use strict';
  var K = window.KafaSim, SIDE = K.SIDE, TEAM = K.TEAM, VW = 1280, VH = 720, TAU = Math.PI * 2;
  var INK = '#1b2430';
  var RED = '#d7191f';
  // a: zemin, b: cubuk, arm: kol, say: yazi rengi
  var KIT = [
    { name: 'Sarı-Kırmızı', a: '#d3202a', b: '#ffc21a', arm: '#ffc21a', shorts: '#ffffff', say: '#ffc21a' },
    { name: 'Sarı-Lacivert', a: '#15275e', b: '#ffe01f', arm: '#ffe01f', shorts: '#ffffff', say: '#ffe01f' },
    { name: 'Siyah-Beyaz', a: '#1a1a1e', b: '#ffffff', arm: '#1a1a1e', shorts: '#1a1a1e', say: '#ffffff' },
    { name: 'Bordo-Mavi', a: '#7a1734', b: '#4fb0e8', arm: '#4fb0e8', shorts: '#7a1734', say: '#7cc8f5' },
    { name: 'Yeşil-Beyaz', a: '#0c7a3e', b: '#ffffff', arm: '#ffffff', shorts: '#ffffff', say: '#ffffff' }
  ];
  var CHARS = [
    { skin: '#f3c09a', hair: '#4a2c1a', style: 'short' },
    { skin: '#e8ac80', hair: '#1d1714', style: 'tail' },
    { skin: '#c98a5c', hair: '#17120f', style: 'curly' },
    { skin: '#f8d0b0', hair: '#d9912f', style: 'spiky' },
    { skin: '#f3c09a', hair: '#8a3a1e', style: 'braids' },
    { skin: '#8f5a3a', hair: '#15100e', style: 'mohawk' },
    { skin: '#f0b88f', hair: '#2b1d15', style: 'long', glasses: true },
    { skin: '#e0a077', hair: '#33221a', style: 'band' }
  ];

  function oval(g, x, y, rx, ry, a) { g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, TAU); }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function paint(g, fill, w) { g.fillStyle = fill; g.fill(); if (w !== 0) { g.lineWidth = w || 3; g.strokeStyle = INK; g.stroke(); } }

  /* ---- Kafa: merkez (0,0), yaricap 40. view: front | back | side (saga bakar) ---- */
  function hairBehind(g, c, view) {
    var s = c.style, bx = view === 'side' ? -12 : 0;
    if (s === 'long' && view !== 'back') { rr(g, -44 + bx, -20, 88, 68, 22); paint(g, c.hair); }
    if (s === 'braids' && view !== 'back') [-1, 1].forEach(function (k) {
      if (view === 'side' && k > 0) return;
      for (var i = 0; i < 3; i++) { oval(g, k * 42 + bx * .4, 14 + i * 13, 9 - i, 9); paint(g, c.hair, 2.5); }
    });
    if (s === 'tail' && view === 'side') { oval(g, -48, 2, 13, 27, .5); paint(g, c.hair); }
    if (s === 'tail' && view === 'front') { oval(g, 24, -40, 12, 17, .7); paint(g, c.hair); }
  }
  function spikes(g, from, to, n, len) {
    for (var i = 0; i <= n; i++) {
      var a = from + (to - from) * i / n, m = a - (to - from) / n / 2;
      if (i) g.lineTo(Math.cos(m) * 38, Math.sin(m) * 38);
      g.lineTo(Math.cos(a) * (40 + len), Math.sin(a) * (40 + len));
    }
  }
  function hairTop(g, c, view) {
    var s = c.style, i, a;
    if (view === 'back') {
      if (s === 'mohawk') {
        g.save(); oval(g, 0, 0, 40, 40); g.clip(); g.globalAlpha = .28; g.fillStyle = c.hair; g.fillRect(-45, -45, 90, 62); g.restore();
        g.beginPath(); g.moveTo(-9, 24); g.lineTo(-13, -44); g.lineTo(-6, -58); g.lineTo(0, -48); g.lineTo(7, -58); g.lineTo(13, -44); g.lineTo(9, 24); g.closePath(); paint(g, c.hair); return;
      }
      if (s === 'curly') {
        for (i = 0; i < 14; i++) { a = Math.PI * .86 + i / 13 * Math.PI * 1.28; oval(g, Math.cos(a) * 36, Math.sin(a) * 36, 13, 13); paint(g, c.hair); }
        oval(g, 0, -4, 38, 34); paint(g, c.hair, 0);
        g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2.5;
        for (i = 0; i < 9; i++) { g.beginPath(); g.arc(-22 + (i % 3) * 22, -24 + Math.floor(i / 3) * 18, 6, .4, 4); g.stroke(); }
        return;
      }
      g.beginPath();
      if (s === 'spiky') { g.moveTo(-41, 12); spikes(g, Math.PI * 1.02, Math.PI * 1.98, 8, 13); g.lineTo(41, 12); }
      else g.arc(0, 0, 42, Math.PI * .92, Math.PI * .08);
      if (s === 'long') { g.lineTo(43, 40); g.quadraticCurveTo(0, 58, -43, 40); }
      else { g.quadraticCurveTo(34, 30, 20, 27); g.lineTo(10, 32); g.lineTo(0, 27); g.lineTo(-10, 32); g.lineTo(-20, 27); g.quadraticCurveTo(-34, 30, -40, 12); }
      g.closePath(); paint(g, c.hair);
      g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 3; g.beginPath(); g.arc(-4, -4, 29, Math.PI * 1.1, Math.PI * 1.5); g.stroke();
      if (s === 'tail') { oval(g, 0, -20, 10, 7); paint(g, RED); g.beginPath(); g.moveTo(-9, -16); g.quadraticCurveTo(-20, 16, 0, 44); g.quadraticCurveTo(20, 16, 9, -16); g.closePath(); paint(g, c.hair); }
      if (s === 'braids') [-1, 1].forEach(function (k) { for (i = 0; i < 4; i++) { oval(g, k * 22, 14 + i * 12, 10 - i, 8); paint(g, c.hair, 2.5); } });
      if (s === 'band') { g.beginPath(); g.moveTo(-42, -14); g.quadraticCurveTo(0, -4, 42, -14); g.lineTo(42, -2); g.quadraticCurveTo(0, 9, -42, -2); g.closePath(); paint(g, RED); }
      return;
    }
    g.save(); if (view === 'side') g.rotate(-.42);
    if (s === 'mohawk') {
      g.beginPath(); g.moveTo(-20, -34); g.lineTo(-22, -56); g.lineTo(-9, -49); g.lineTo(0, -63); g.lineTo(9, -49); g.lineTo(22, -56); g.lineTo(20, -34); g.quadraticCurveTo(0, -26, -20, -34); g.closePath(); paint(g, c.hair);
    } else if (s === 'curly') {
      for (i = 0; i < 9; i++) { a = Math.PI * 1.03 + i / 8 * Math.PI * .94; oval(g, Math.cos(a) * 37, Math.sin(a) * 37 - 2, 12, 12); paint(g, c.hair); }
      for (i = 0; i < 5; i++) { oval(g, -24 + i * 12, -27, 10, 9); paint(g, c.hair, 0); }
    } else {
      g.beginPath();
      if (s === 'spiky') { g.moveTo(-41, -6); spikes(g, Math.PI * 1.06, Math.PI * 1.94, 7, 14); g.lineTo(41, -6); g.lineTo(26, -20); g.lineTo(14, -12); g.lineTo(2, -21); g.lineTo(-12, -12); g.lineTo(-26, -20); }
      else {
        g.arc(0, 0, 42, Math.PI * .98, Math.PI * .02);
        if (s === 'short') { g.quadraticCurveTo(34, -22, 12, -24); g.quadraticCurveTo(-14, -10, -34, -20); }
        else if (s === 'band') g.quadraticCurveTo(0, -34, -42, 3);
        else { g.quadraticCurveTo(32, -20, 4, -30); g.quadraticCurveTo(-28, -20, -42, 3); }
      }
      g.closePath(); paint(g, c.hair);
      if (s === 'band') { g.beginPath(); g.moveTo(-41, -10); g.quadraticCurveTo(0, -30, 41, -10); g.lineTo(41, -20); g.quadraticCurveTo(0, -42, -41, -20); g.closePath(); paint(g, RED); }
    }
    g.restore();
  }
  function head(g, char, view, mood, blink) {
    var c = CHARS[char % CHARS.length], sx = view === 'side' ? 13 : 0, i;
    hairBehind(g, c, view);
    if (view !== 'side') [-1, 1].forEach(function (k) { oval(g, k * 40, 3, 8, 11); paint(g, c.skin); });
    oval(g, 0, 0, 40, 40); paint(g, c.skin, 3.5);
    if (view === 'back') { hairTop(g, c, view); return; }
    // yanak golgesi
    g.save(); oval(g, 0, 0, 38, 38); g.clip(); g.fillStyle = 'rgba(120,40,20,.13)'; oval(g, -14, 26, 60, 22); g.fill(); g.restore();
    if (view === 'side') { oval(g, -17, 4, 8, 11); paint(g, c.skin); g.beginPath(); g.arc(-17, 4, 4, 1.2, 4.6); g.lineWidth = 2; g.stroke(); }
    var ex = view === 'side' ? [2, 25] : [-14, 14], ey = -1;
    for (i = 0; i < 2; i++) {
      var w = view === 'side' && i ? 7.5 : 9.5;
      if (blink || mood === 'stun') {
        g.lineWidth = 3.5; g.strokeStyle = INK; g.beginPath();
        if (mood === 'stun') { g.moveTo(ex[i] - 6, ey - 6); g.lineTo(ex[i] + 6, ey + 6); g.moveTo(ex[i] + 6, ey - 6); g.lineTo(ex[i] - 6, ey + 6); }
        else { g.moveTo(ex[i] - 7, ey); g.lineTo(ex[i] + 7, ey); }
        g.stroke();
      } else {
        oval(g, ex[i], ey, w, 12); paint(g, '#fff', 2.5);
        oval(g, ex[i] + (view === 'side' ? 3 : 0), ey + 2, 5, 6.5); g.fillStyle = INK; g.fill();
        oval(g, ex[i] + 2 + (view === 'side' ? 3 : 0), ey - 1, 1.8, 2.2); g.fillStyle = '#fff'; g.fill();
      }
      // kas: oyunda kararli, golde sevincli, gol yiyince uzgun
      var t = mood === 'sad' ? -4 : mood === 'happy' ? 0 : 4, k = i ? 1 : -1;
      g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = c.hair; g.beginPath(); g.moveTo(ex[i] + k * 9, ey - 16 - (mood === 'happy' ? 3 : 0) - t * .4); g.lineTo(ex[i] - k * 7, ey - 16 - (mood === 'happy' ? 3 : 0) + t * .8); g.stroke();
    }
    if (c.glasses) { g.lineWidth = 3; g.strokeStyle = '#d6402f'; ex.forEach(function (x) { rr(g, x - 12, ey - 12, 24, 25, 9); g.stroke(); }); g.beginPath(); g.moveTo(ex[0] + 12, ey - 2); g.lineTo(ex[1] - 12, ey - 2); g.stroke(); }
    oval(g, sx + (view === 'side' ? 6 : 0), 12, 5, 4); g.fillStyle = 'rgba(120,50,25,.45)'; g.fill();
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath();
    if (mood === 'happy') { g.arc(sx, 18, 11, 0, Math.PI); g.closePath(); paint(g, '#7d1f22'); g.fillStyle = '#fff'; g.fillRect(sx - 8, 19, 16, 4); }
    else if (mood === 'sad') { g.arc(sx, 31, 9, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else if (mood === 'stun') { oval(g, sx, 25, 6, 7); paint(g, '#7d1f22'); }
    else { g.moveTo(sx - 9, 23); g.quadraticCurveTo(sx + 1, 28, sx + 9, 21); g.stroke(); }
    hairTop(g, c, view);
  }

  function num(g, n, y, size, col) {
    g.font = size + 'px "Paytone One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * .3; g.strokeStyle = '#14141a'; g.strokeText(n, 0, y); g.fillStyle = col || '#fff'; g.fillText(n, 0, y);
  }
  /* Oyuncu: ayak (0,0), toplam boy 124, kafa merkezi -84 */
  function player(g, o) {
    var k = KIT[o.kit || 0], v = o.view, sw = Math.sin(o.walk || 0) * (o.move || 0), c = CHARS[o.char % CHARS.length], bob = Math.abs(Math.cos(o.walk || 0)) * 2 * (o.move || 0);
    g.save(); g.lineJoin = 'round';
    if (v === 'side') {
      var kick = o.kick > 0 ? Math.sin(Math.min(1, (2 - o.kick) / 2 + .25) * Math.PI) : 0;
      shoe(g, -10 - sw * 11, -7 + Math.min(0, sw * 5), 0, k);
      body(g, k, c, o, -bob);
      g.save(); g.translate(8 + sw * 11 + kick * 30, -7 - Math.max(0, sw * 5) - kick * 22); g.rotate(-kick * .9); shoe(g, 0, 0, 0, k); g.restore();
    } else {
      shoeV(g, -11, -5 - Math.max(0, sw * 9), v); shoeV(g, 11, -5 - Math.max(0, -sw * 9), v);
      body(g, k, c, o, -bob);
    }
    g.translate(0, -84 - bob); if (o.tilt) g.rotate(o.tilt);
    head(g, o.char, v, o.mood, o.blink);
    if (o.mood === 'stun') for (var i = 0; i < 3; i++) { var a = o.t * 5 + i * TAU / 3; star(g, Math.cos(a) * 34, -48 + Math.sin(a) * 9, 8); }
    g.restore();
  }
  function body(g, k, c, o, y) {
    g.save(); g.translate(0, y);
    [-1, 1].forEach(function (s) { g.save(); g.translate(s * 24, -40); g.rotate(-s * (.45 + (o.arms || 0))); rr(g, -7, -2, 14, 17, 6); paint(g, k.arm, 2.5); oval(g, 0, 19, 6, 6); paint(g, c.skin, 2.5); g.restore(); });
    rr(g, -21, -22, 42, 14, 5); paint(g, k.shorts, 2.5);
    g.beginPath(); g.moveTo(-22, -52); g.lineTo(22, -52); g.lineTo(25, -18); g.quadraticCurveTo(0, -12, -25, -18); g.closePath(); paint(g, k.a);
    g.save(); g.clip(); g.fillStyle = k.b; g.fillRect(-18, -52, 9, 42); g.fillRect(9, -52, 9, 42); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(-26, -52, 52, 12); g.restore(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    if (o.num) num(g, o.num, -28, o.view === 'side' ? 21 : 24);
    g.restore();
  }
  function shoe(g, x, y, a, k) { g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-12, -7); g.lineTo(4, -7); g.quadraticCurveTo(20, -5, 20, 6); g.lineTo(-12, 6); g.closePath(); paint(g, '#20242c', 2.5); g.fillStyle = k.b; g.fillRect(-10, 3, 28, 3); g.restore(); }
  function shoeV(g, x, y) { oval(g, x, y, 10, 8); paint(g, '#20242c', 2.5); }
  function star(g, x, y, r) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); paint(g, '#ffd21f', 2); }

  function ball(g, x, y, r, rot, sup) {
    g.save(); g.translate(x, y);
    if (sup) { var gr = g.createRadialGradient(0, 0, r * .5, 0, 0, r * 2.1); gr.addColorStop(0, 'rgba(255,190,40,.95)'); gr.addColorStop(1, 'rgba(255,70,0,0)'); g.fillStyle = gr; oval(g, 0, 0, r * 2.1, r * 2.1); g.fill(); }
    oval(g, 0, 0, r, r); g.fillStyle = '#fff'; g.fill();
    g.save(); g.clip(); g.rotate(rot); g.fillStyle = INK; pent(g, 0, 0, r * .4, 0);
    for (var i = 0; i < 5; i++) { var a = i * TAU / 5 - Math.PI / 2; pent(g, Math.cos(a) * r * .98, Math.sin(a) * r * .98, r * .36, a); g.strokeStyle = INK; g.lineWidth = r * .08; g.beginPath(); g.moveTo(Math.cos(a) * r * .4, Math.sin(a) * r * .4); g.lineTo(Math.cos(a) * r * .7, Math.sin(a) * r * .7); g.stroke(); }
    g.restore();
    g.fillStyle = 'rgba(10,20,50,.16)'; g.beginPath(); g.arc(0, 0, r, .1, 2.6); g.quadraticCurveTo(r * .1, r * .5, r, r * .1); g.fill();
    oval(g, 0, 0, r, r); g.lineWidth = Math.max(2, r * .13); g.strokeStyle = INK; g.stroke(); g.restore();
  }
  function pent(g, x, y, r, a) { g.beginPath(); for (var i = 0; i < 5; i++) { var b = a + i * TAU / 5 - Math.PI / 2; g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.closePath(); g.fill(); }

  /* ---- Perspektif (takim maci) ---- */
  function proj(x, y, z) { var s = 2500 / (y + 2286); return { x: 640 + x * s, y: -648 + 939 * s - (z || 0) * s * .86, s: s }; }
  var CROWD = ['#ffffff', '#ff6a63', '#ffffff', '#f3dcdc', '#3b2a2e', '#e8393f', '#ffd0cc', '#5a4a50'], SK = ['#f3c09a', '#e0a077', '#c98a5c', '#8f5a3a', '#f8d0b0'];
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function fan(g, x, y, s, rnd) {
    if (rnd() < .12) return;
    var c = CROWD[Math.floor(rnd() * CROWD.length)], k = SK[Math.floor(rnd() * SK.length)], up = rnd() < .2;
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, s * .72, s * .8, 0, Math.PI, 0); g.fill(); g.fillRect(x - s * .72, y - 1, s * 1.44, s * .5);
    if (up) { g.strokeStyle = c; g.lineWidth = s * .3; g.beginPath(); g.moveTo(x - s * .55, y - s * .2); g.lineTo(x - s * .9, y - s * 1.7); g.moveTo(x + s * .55, y - s * .2); g.lineTo(x + s * .9, y - s * 1.7); g.stroke(); }
    g.fillStyle = k; g.beginPath(); g.arc(x, y - s * 1.1, s * .52, 0, TAU); g.fill();
    g.fillStyle = rnd() < .5 ? '#2b1d15' : '#5a3a22'; g.beginPath(); g.arc(x, y - s * 1.2, s * .52, Math.PI, 0); g.fill();
  }
  function poly(g, pts, fill) { g.beginPath(); pts.forEach(function (p) { g.lineTo(p.x, p.y); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } }

  function teamBack(g, gw) {
    var W = TEAM.W / 2, Q = TEAM.L / 2, i, k, rnd = seeded(77);
    g.fillStyle = '#76141a'; g.fillRect(0, 0, VW, VH);
    // Uzak tribun
    for (k = 13; k >= 0; k--) {
      var fy = Q + 95 + k * 22, fz = 34 + k * 26, a = proj(-900, fy, fz), b = proj(900, fy, fz), lo = proj(0, fy, fz - 30);
      g.fillStyle = k % 2 ? '#8a1a20' : '#9c2229'; g.fillRect(0, a.y, VW, lo.y - a.y + 14);
      for (i = -26; i <= 26; i++) { var f = proj(i * 27 + (k % 2) * 13, fy, fz); fan(g, f.x, f.y, 9.5, rnd); }
    }
    // Yan tribunler
    [-1, 1].forEach(function (s) {
      for (k = 11; k >= 0; k--) {
        var x = s * (W + 92 + k * 27), z = 30 + k * 21, n1 = proj(x, -Q - 90, z), f1 = proj(x, Q + 95, z), f0 = proj(x, Q + 95, z - 34), n0 = proj(x, -Q - 90, z - 34);
        poly(g, [n1, f1, f0, n0], k % 2 ? '#84181e' : '#962027');
        for (i = 0; i < 31; i++) { var p = proj(x, Q + 80 - i * 36, z); if (p.x > -20 && p.x < VW + 20) fan(g, p.x, p.y, 10.5 * p.s, rnd); }
      }
    });
    // Reklam panolari yerine takim renkleri
    var e = 62, h = 50;
    poly(g, [proj(-W - e, Q + 70), proj(W + e, Q + 70), proj(W + e, Q + 70, h), proj(-W - e, Q + 70, h)], '#fff');
    var c = proj(0, Q + 70, h / 2); g.font = '21px "Paytone One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = RED;
    var gl = proj(gw / 2, Q).x - 640 + 12, gr2 = proj(W + e, Q + 70).x - 640 - 10, tw = g.measureText('btrehberilab.com.tr').width;
    if (tw > gr2 - gl) g.font = Math.floor(21 * (gr2 - gl) / tw) + 'px "Paytone One", sans-serif';
    [-1, 1].forEach(function (s) { g.fillText('btrehberilab.com.tr', c.x + s * (gl + gr2) / 2, c.y + 1); });
    [-1, 1].forEach(function (s) { 
      // Kenarda yazisiz, ince kirmizi-beyaz pano
      for (i = 0; i < 10; i++) { var y0 = Q + 70 - i * 116, y1 = y0 - 116; poly(g, [proj(s * (W + e), y0), proj(s * (W + e), y1), proj(s * (W + e), y1, 34), proj(s * (W + e), y0, 34)], i % 2 ? '#fff' : RED); }
    });
    // Cim: kenar payi ve seritler
    poly(g, [proj(-W - 60, Q + 68), proj(W + 60, Q + 68), proj(W + 60, -Q - 80), proj(-W - 60, -Q - 80)], '#3f8a2b');
    for (i = 0; i < 12; i++) { var s0 = -Q + i * TEAM.L / 12, s1 = s0 + TEAM.L / 12; poly(g, [proj(-W - 34, s0), proj(W + 34, s0), proj(W + 34, s1), proj(-W - 34, s1)], i % 2 ? '#5fae38' : '#4a9a2f'); }
    var gr = g.createLinearGradient(0, 190, 0, 700); gr.addColorStop(0, 'rgba(10,50,20,.22)'); gr.addColorStop(.5, 'rgba(255,255,160,.10)'); gr.addColorStop(1, 'rgba(10,50,10,.12)');
    poly(g, [proj(-W - 60, Q + 68), proj(W + 60, Q + 68), proj(W + 60, -Q - 80), proj(-W - 60, -Q - 80)], gr);
    for (i = 0; i < 2600; i++) { var gp = proj((rnd() - .5) * (TEAM.W + 110), (rnd() - .5) * (TEAM.L + 110)); g.fillStyle = rnd() < .5 ? 'rgba(20,80,20,.16)' : 'rgba(230,255,150,.14)'; g.fillRect(gp.x, gp.y, 2 * gp.s, 3 * gp.s); }
    // Cizgiler
    g.strokeStyle = 'rgba(255,255,255,.93)'; g.lineWidth = 3.2; g.lineJoin = 'round';
    function line(pts, close) { g.beginPath(); pts.forEach(function (q) { var p = proj(q[0], q[1]); g.lineTo(p.x, p.y); }); if (close) g.closePath(); g.stroke(); }
    function arc(cx, cy, r, a0, a1) { var o = []; for (var t = 0; t <= 40; t++) { var a = a0 + (a1 - a0) * t / 40; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } line(o); }
    line([[-W, -Q], [W, -Q], [W, Q], [-W, Q]], true); line([[-W, 0], [W, 0]]); arc(0, 0, 105, 0, TAU);
    [-1, 1].forEach(function (s) {
      var bw = Math.min(W - 24, gw / 2 + 92), sw = Math.min(W - 60, gw / 2 + 34);
      line([[-bw, s * Q], [-bw, s * (Q - 165)], [bw, s * (Q - 165)], [bw, s * Q]]); line([[-sw, s * Q], [-sw, s * (Q - 62)], [sw, s * (Q - 62)], [sw, s * Q]]);
      var o = []; for (var t = 0; t <= 24; t++) { var a = Math.PI * (.12 + .76 * t / 24); o.push([Math.cos(a) * 92, s * (Q - 165 + 32 - Math.sin(a) * 92)]); } line(o.filter(function (q) { return s * q[1] <= Q - 165; }));
      arc(-W, s * Q, 20, s > 0 ? -Math.PI / 2 : 0, s > 0 ? 0 : Math.PI / 2); arc(W, s * Q, 20, s > 0 ? Math.PI : Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI);
    });
    var sp = proj(0, 0); oval(g, sp.x, sp.y, 6, 4); g.fillStyle = '#fff'; g.fill();
  }
  function teamGoal(g, gw, y, shake) {
    var near = y < 0, d = near ? -30 : 44, h = TEAM.GH, w = gw / 2, i, j;
    function P(x, dd, z) { return proj(x, y + dd, z); }
    function L(a, b) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
    var sag = shake ? Math.sin(shake * 40) * shake * 14 : 0;
    g.lineWidth = 1.2; g.strokeStyle = near ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.6)';
    var nx = Math.round(gw / 16), nz = 8;
    for (i = 0; i <= nx; i++) { var x = -w + gw * i / nx; L(P(x, d + sag, 0), P(x, d * .7 + sag, h)); if (!near) L(P(x, d * .7, h), P(x, 0, h)); }
    for (j = 0; j <= nz; j++) { var z = h * j / nz; L(P(-w, d + sag, z), P(w, d + sag, z)); if (!near) { L(P(-w, 0, z), P(-w, d, z)); L(P(w, 0, z), P(w, d, z)); } }
    g.lineCap = 'round';
    [[8, INK], [5, '#fff']].forEach(function (q) { g.lineWidth = q[0] + (near ? 2 : 0); g.strokeStyle = q[1]; g.beginPath(); [P(-w, 0, 0), P(-w, 0, h), P(w, 0, h), P(w, 0, 0)].forEach(function (p) { g.lineTo(p.x, p.y); }); g.stroke(); });
  }

  /* ---- Yandan gorunus (1'e 1) ---- */
  var SS = 1.28, GY = 612;
  function sideBack(g) {
    var i, k, rnd = seeded(41), sky = g.createLinearGradient(0, 0, 0, 200);
    sky.addColorStop(0, '#57b4e8'); sky.addColorStop(1, '#c4e8f5'); g.fillStyle = sky; g.fillRect(0, 0, VW, VH);
    g.fillStyle = '#76141a'; g.fillRect(0, 118, VW, 420);
    for (k = 0; k < 13; k++) { var y = 160 + k * 27; g.fillStyle = k % 2 ? '#8a1a20' : '#9c2229'; g.fillRect(0, y, VW, 28); for (i = 0; i < 48; i++) fan(g, i * 27 + (k % 2) * 13, y + 8, 11, rnd); }
    // cati
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 96); g.lineTo(VW, 96); g.lineTo(VW, 124); g.lineTo(0, 124); g.fill();
    for (i = 0; i < 32; i++) { g.fillStyle = i % 2 ? RED : '#fff'; g.beginPath(); g.moveTo(i * 40, 124); g.lineTo(i * 40 + 40, 124); g.lineTo(i * 40 + 20, 142); g.fill(); }
    g.fillStyle = 'rgba(60,0,6,.25)'; g.fillRect(0, 142, VW, 360);
    g.fillStyle = '#fff'; g.fillRect(0, 478, VW, 60); g.fillStyle = RED; g.fillRect(0, 478, VW, 5); g.fillRect(0, 533, VW, 5);
    g.font = '40px "Paytone One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (i = 0; i < 2; i++) g.fillText('btrehberilab.com.tr', 385 + i * 510, 508);
    for (i = -9; i < 9; i++) { g.fillStyle = i % 2 ? '#5fae38' : '#4a9a2f'; g.beginPath(); g.moveTo(640 + i * 100, 538); g.lineTo(740 + i * 100, 538); g.lineTo(640 + (i + 1) * 140, VH); g.lineTo(640 + i * 140, VH); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 556); g.lineTo(VW, 556); g.moveTo(640, 556); g.lineTo(640, VH); g.stroke();
    g.beginPath(); g.ellipse(640, 632, 190, 50, 0, 0, TAU); g.stroke();
    for (i = 0; i < 900; i++) { g.fillStyle = rnd() < .5 ? 'rgba(20,80,20,.2)' : 'rgba(230,255,150,.16)'; g.fillRect(rnd() * VW, 540 + rnd() * 180, 2, 4); }
  }
  // Kale: agzi sahaya bakan kafes. Uzak yan, arka ve taban oyuncularin arkasinda; yakin direk ve ust onde cizilir.
  function sideGoal(g, right, front, shake) {
    g.save(); if (right) { g.translate(VW, 0); g.scale(-1, 1); }
    var w = SIDE.GZ * SS, h = SIDE.GH * SS, sag = shake ? Math.sin(shake * 40) * shake * 10 : 0;
    var nB = [w + 12, GY + 32], fB = [w - 12, GY - 34], nR = [26 - sag, GY + 32], fR = [4 - sag, GY - 34];
    function up(p) { return [p[0], p[1] - h]; }
    function mix(p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
    function net(p, q, r, s, n, m, al) { // p-q alt, s-r ust kenar
      g.strokeStyle = 'rgba(255,255,255,' + al + ')'; g.lineWidth = 1.5; g.beginPath(); var i, a, b;
      for (i = 0; i <= n; i++) { a = mix(p, q, i / n); b = mix(s, r, i / n); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
      for (i = 0; i <= m; i++) { a = mix(p, s, i / m); b = mix(q, r, i / m); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
      g.stroke();
    }
    function bar(pts, t) { g.lineCap = g.lineJoin = 'round';[[t + 5, INK], [t, '#fff']].forEach(function (q) { g.lineWidth = q[0]; g.strokeStyle = q[1]; g.beginPath(); pts.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.stroke(); }); }
    if (!front) {
      poly(g, [fR, fB, nB, nR].map(function (p) { return { x: p[0], y: p[1] }; }), 'rgba(8,40,14,.35)');
      poly(g, [fR, fB, up(fB), up(fR)].map(function (p) { return { x: p[0], y: p[1] }; }), 'rgba(12,20,40,.38)');
      net(fR, fB, up(fB), up(fR), 8, 18, .6); net(fR, nR, up(nR), up(fR), 3, 18, .6);
      bar([fR, up(fR), up(fB)], 4); bar([fR, nR], 4); bar([fB, up(fB)], 8);
    } else {
      net(up(nR), up(nB), up(fB), up(fR), 8, 3, .7); net(nR, nB, up(nB), up(nR), 8, 18, .24);
      bar([nB, nR, up(nR), up(nB)], 4); bar([up(fB), up(nB), nB], 9);
    }
    g.restore();
  }

  /* ---- Sahne ---- */
  function Scene(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); this.anim = {}; this.parts = []; this.net = [0, 0]; this.shake = 0; this.banner = null; this.rot = 0; this.trail = []; this.t = 0; this.resize(); }
  var S = Scene.prototype;
  S.resize = function () {
    var r = this.cv.getBoundingClientRect(), small = matchMedia('(pointer:coarse)').matches, d = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5), w = Math.max(480, Math.round(Math.min(small ? 1280 : 1920, r.width * d) * (this.q || 1)));
    this.cv.width = w; this.cv.height = Math.round(w * VH / VW); this.k = w / VW; this.bg = null;
  };
  S.reset = function () { this.anim = {}; this.parts = []; this.trail = []; this.net = [0, 0]; this.banner = null; };
  S.back = function (st) {
    var key = st.size === 1 ? 's' : 't' + st.gw;
    if (this.bg && this.key === key) return this.bg;
    var c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; var g = c.getContext('2d'); g.scale(this.k, this.k);
    if (st.size === 1) sideBack(g); else teamBack(g, st.gw);
    this.key = key; return (this.bg = c);
  };
  S.confetti = function (x, y, n, cols) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, v = 120 + Math.random() * 420; this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, g: 620, l: 1.2 + Math.random(), s: 5 + Math.random() * 7, c: cols[i % cols.length], r: Math.random() * 6, q: 1 }); } };
  S.puff = function (x, y, n, c, v) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU; this.parts.push({ x: x, y: y, vx: Math.cos(a) * v * Math.random(), vy: Math.sin(a) * v * Math.random(), g: 0, l: .25 + Math.random() * .25, s: 4 + Math.random() * 6, c: c, r: 0 }); } };
  S.say = function (text, col, dur) { this.banner = { text: text, col: col || '#fff', t: 0, d: dur || 1.6 }; };
  S.at = function (st, x, y, z, flip) { if (st.size === 1) return { x: x * SS, y: GY - z * SS, s: SS }; return flip ? proj(-x, -y, z) : proj(x, y, z); };

  S.event = function (e, st, flip) {
    var b = st.ball, p = this.at(st, b.x, b.y, b.z, flip);
    if (e[0] === 'kick' || e[0] === 'head') this.puff(p.x, p.y, 6, 'rgba(255,255,255,.85)', 160);
    if (e[0] === 'super') { this.shake = .35; this.puff(p.x, p.y, 24, '#ffb327', 420); this.say('SÜPER ŞUT!', '#fff', .9); }
    if (e[0] === 'block') { this.shake = .3; this.puff(p.x, p.y, 18, '#fff', 360); }
    if (e[0] === 'gold') this.say('ALTIN GOL!', '#fff', 2);
    if (e[0] === 'goal') {
      var t = e[1].team; this.net[1 - t] = 1; this.shake = .4; this.goalTeam = t; this.say('GOOOL!', KIT[st.kits[t]].say, 2.2);
      this.confetti(p.x, p.y, 70, [KIT[st.kits[t]].a, KIT[st.kits[t]].b, '#fff']);
    }
  };

  // st: sim ya da agdan gelen durum. o: {flip, me:[id], dt}
  S.draw = function (st, o) {
    var g = this.g, dt = o.dt, me = o.me || [], self = this, i, side = st.size === 1, ps = K.playerScale(st.size); this.t += dt;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.back(st), 0, 0);
    this.shake = Math.max(0, this.shake - dt); var q = this.shake * 16;
    g.setTransform(this.k, 0, 0, this.k, (Math.random() - .5) * q * this.k, (Math.random() - .5) * q * this.k);
    if (q > 0) g.drawImage(this.back(st), 0, 0, VW, VH);
    this.net[0] = Math.max(0, this.net[0] - dt); this.net[1] = Math.max(0, this.net[1] - dt);

    var b = st.ball, bp = this.at(st, b.x, b.y, b.z, o.flip), br = (side ? SIDE.BR : TEAM.BR) * bp.s;
    this.rot += (side ? b.vx : (b.vx || 0) * (o.flip ? -1 : 1) + Math.abs(b.vy || 0) * .6) * dt * .03;
    if (side) { sideGoal(g, false, false, this.net[0]); sideGoal(g, true, false, this.net[1]); }
    else teamGoal(g, st.gw, TEAM.L / 2, this.net[o.flip ? 0 : 1]);

    // golgeler: topun nereye dustugunu derinlikte gormek icin onemli
    var hgt = side ? SIDE.CEIL : 300, sh = this.at(st, b.x, b.y, 0, o.flip), f = 1 - Math.min(.55, b.z / hgt * .6);
    g.fillStyle = 'rgba(8,30,10,.42)'; oval(g, sh.x, sh.y + (side ? 14 : 0), br * f, br * .38 * f); g.fill();
    if (!side && b.z > 26) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; oval(g, sh.x, sh.y, br * (1 + b.z / 110), br * .42 * (1 + b.z / 110)); g.stroke(); }

    var list = st.players.map(function (p) { return { p: p, q: self.at(st, p.x, p.y, p.z, o.flip), d: side ? 0 : (o.flip ? -p.y : p.y) }; });
    list.forEach(function (it) {
      var p = it.p, s0 = self.at(st, p.x, p.y, 0, o.flip), w = (side ? 46 : 30 * ps) * s0.s, mine = me.indexOf(p.id);
      g.fillStyle = 'rgba(8,30,10,.38)'; oval(g, s0.x, s0.y + (side ? 6 : 0), w * (1 - Math.min(.4, p.z / 300)), w * .3); g.fill();
      if (mine >= 0) { g.strokeStyle = '#fff'; g.lineWidth = 5; oval(g, s0.x, s0.y + (side ? 6 : 0), w * 1.12, w * .36); g.stroke(); }
    });
    list.push({ ball: true, d: side ? -1 : (o.flip ? -b.y : b.y) });
    list.sort(function (a, c) { return c.d - a.d; });

    if (b.sup) { this.trail.push([bp.x, bp.y]); if (this.trail.length > 14) this.trail.shift(); } else this.trail.shift();
    list.forEach(function (it) {
      if (it.ball) {
        self.trail.forEach(function (t, n) { g.globalAlpha = n / 14 * .55; g.fillStyle = n % 2 ? '#ff7a1a' : '#ffd21f'; oval(g, t[0], t[1], br * (.4 + n / 18), br * (.4 + n / 18)); g.fill(); }); g.globalAlpha = 1;
        ball(g, bp.x, bp.y, br, self.rot, b.sup); return;
      }
      var p = it.p, a = self.anim[p.id] || (self.anim[p.id] = { x: p.x, y: p.y, w: 0, m: 0, bl: Math.random() * 4 });
      var v = Math.sqrt((p.x - a.x) * (p.x - a.x) + (p.y - a.y) * (p.y - a.y)) / Math.max(dt, .001); a.x = p.x; a.y = p.y;
      a.m += (Math.min(1, v / 180) - a.m) * Math.min(1, dt * 12); a.w += dt * 16 * a.m; a.bl -= dt; if (a.bl < -.12) a.bl = 1.5 + Math.random() * 3;
      var mood = p.stun > 0 ? 'stun' : st.phase === 'goal' ? (self.goalTeam === p.team ? 'happy' : 'sad') : st.phase === 'end' ? (st.score[p.team] > st.score[1 - p.team] ? 'happy' : 'sad') : '';
      var sc = it.q.s * (side ? 1.1 : .8 * ps), hop = mood === 'happy' ? Math.abs(Math.sin(self.t * 9 + p.num)) * 14 : 0;
      g.save(); g.translate(it.q.x, it.q.y - hop * it.q.s);
      if (p.power >= 1 && st.phase === 'play') { var pu = .35 + Math.sin(self.t * 10) * .15; g.fillStyle = 'rgba(255,190,30,' + pu + ')'; oval(g, 0, -84 * sc, 52 * sc, 52 * sc); g.fill(); }
      g.save(); g.scale(side && p.team ? -sc : sc, sc);
      player(g, { kit: st.kits[p.team], char: p.char, num: side ? 0 : p.num, view: side ? 'side' : (p.team === (o.flip ? 1 : 0) ? 'back' : 'front'), walk: a.w, move: p.z > 2 ? 0 : a.m, kick: p.kickT * 10, mood: mood, blink: a.bl < 0, arms: p.z > 2 || hop ? 1.5 : 0, t: self.t });
      g.restore();
      if (side) { g.save(); g.scale(sc, sc); num(g, p.num, -28, 21); g.restore(); }
      if (me.indexOf(p.id) >= 0) { var y = -138 * sc - 6 - Math.sin(self.t * 6) * 3; g.beginPath(); g.moveTo(-11, y - 14); g.lineTo(11, y - 14); g.lineTo(0, y); g.closePath(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = RED; g.fill(); }
      g.restore();
    });
    if (side) { sideGoal(g, false, true); sideGoal(g, true, true); } else teamGoal(g, st.gw, -TEAM.L / 2, this.net[o.flip ? 1 : 0]);

    for (i = this.parts.length - 1; i >= 0; i--) {
      var c = this.parts[i]; c.l -= dt; if (c.l <= 0) { this.parts.splice(i, 1); continue; }
      c.vy += c.g * dt; c.x += c.vx * dt; c.y += c.vy * dt; g.globalAlpha = Math.min(1, c.l * 3); g.fillStyle = c.c;
      if (c.q) { c.r += dt * 8; g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillRect(-c.s / 2, -c.s / 3, c.s, c.s * .66); g.restore(); } else { oval(g, c.x, c.y, c.s * .6, c.s * .6); g.fill(); }
    }
    g.globalAlpha = 1;
    if (o.quiet) return;
    if (st.phase === 'count') { var n = Math.ceil(st.pt); big(g, String(n), '#fff', 1 + (st.pt - n + 1) * .5, 150); }
    else if (this.banner) { var B = this.banner; B.t += dt; if (B.t > B.d) this.banner = null; else { g.globalAlpha = Math.min(1, (B.d - B.t) * 4); big(g, B.text, B.col, 1 + Math.max(0, .25 - B.t) * 3, 130); g.globalAlpha = 1; } }
  };
  function big(g, t, col, sc, size) { g.save(); g.translate(640, 300); g.scale(sc, sc); g.rotate(-.04); g.font = size + 'px "Paytone One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = INK; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); }

  window.KafaDraw = { Scene: Scene, player: player, head: head, CHARS: CHARS, KIT: KIT };
})();
