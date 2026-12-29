/* Kafa Topu Turnuva - oyun fizigi.
   Ayni dosya hem sunucuda (online) hem tarayicida (yerel oyun) calisir.
   size 1  : yandan gorunus (klasik kafa topu)   x = yatay, z = yukseklik
   size 2+ : arkadan gorunus (takim maci)        x = en, y = boy, z = yukseklik */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KafaSim = factory();
})(this, function () {
  'use strict';
  var DT = 1 / 60;
  var L = 1, R = 2, U = 4, D = 8, J = 16;
  var SIDE = { W: 1000, GZ: 96, GH: 205, CEIL: 465, R: 44, HC: 92, BR: 21, G: 1150, SPD: 350, JV: 820, PG: 2300 };
  var TEAM = { W: 680, L: 1000, GH: 140, R: 32, HC: 67, BR: 16, G: 900, SPD: 330, JV: 430, PG: 1150 };
  var LEVELS = ['Çok Kolay', 'Kolay', 'Orta', 'Zor', 'Efsane'];
  // hiz, dusunme araligi (sn), hata payi, vurus/ziplama istegi
  var AI = [
    { spd: .55, think: .42, err: 85, will: .30 },
    { spd: .72, think: .28, err: 52, will: .50 },
    { spd: .86, think: .17, err: 28, will: .72 },
    { spd: .98, think: .09, err: 12, will: .90 },
    { spd: 1.08, think: .04, err: 3, will: 1 }
  ];
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function goalWidth(size) { return 220 + size * 32; }

  // Kalabalik macta oyuncular (ve topa degme alanlari) kuculur ki kale kapanmasin
  function playerScale(size) { return [1, 1, 1, .88, .77, .67][size]; }
  var KITS = 5;
  function otherKit(k, avoid) { return k === avoid ? (k + 1) % KITS : k; }

  /* Tek oyuncunun hareketi. Istemci kendi oyuncusunu tahmin ederken de bunu kullanir. */
  function movePlayer(p, size, dt) {
    var c = size === 1 ? SIDE : TEAM, i = p.stun > 0 ? 0 : p.input;
    var f = size > 1 && p.team === 1 ? -1 : 1;
    var dx = ((i & R ? 1 : 0) - (i & L ? 1 : 0)) * f, dy = 0;
    if (size > 1) {
      dy = ((i & U ? 1 : 0) - (i & D ? 1 : 0)) * f;
      if (dx && dy) { dx *= .7071; dy *= .7071; }
    }
    var sp = c.SPD * (p.spd || 1), k = Math.min(1, dt * (p.z > 0 ? 7 : 14));
    p.vx += (dx * sp - p.vx) * k;
    p.vy += (dy * sp - p.vy) * k;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if ((i & J) && p.z <= 0) { p.vz = c.JV; p.z = .01; }
    if (p.z > 0) { p.vz -= c.PG * dt; p.z += p.vz * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; } }
    limit(p, size);
  }
  function limit(p, size) {
    if (size === 1) p.x = clamp(p.x, 48, SIDE.W - 48);
    else {
      p.x = clamp(p.x, -TEAM.W / 2 + 22, TEAM.W / 2 - 22);
      // Rakip yariya gecis yok
      if (p.team === 0) p.y = clamp(p.y, -TEAM.L / 2 + 20, -30);
      else p.y = clamp(p.y, 30, TEAM.L / 2 - 20);
    }
  }

  function Sim(o) {
    this.size = o.size || 1; this.ps = playerScale(this.size);
    this.kits = o.kits || [0, 1];
    this.dur = o.dur || 90;
    this.time = this.dur;
    this.tick = 0;
    this.score = [0, 0];
    this.golden = false; this.mustWin = !!o.mustWin; this.golds = 0; this.touches = [0, 0]; this.tally = {};
    this.phase = 'count'; this.pt = 3;
    this.gw = goalWidth(this.size);
    this.players = [];
    this.events = [];
    this.ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sup: 0 };
    this.last = null; this.lastBy = [null, null];
    this.still = 0; this.sx = 0; this.sy = 0;
    this.rnd = o.random || Math.random;
    this.side = this.rnd() < .5 ? 0 : 1;
    for (var i = 0; i < (o.players || []).length; i++) this.add(o.players[i]);
    this.kickoff();
  }
  var P = Sim.prototype;

  P.add = function (o) {
    var p = {
      id: o.id, team: o.team, num: o.num, char: o.char || 0, level: o.level || 0, // level>0 : bilgisayar
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, input: 0, kickT: 0, kickCd: 0, kicked: true, held: 0,
      hitCd: 0, stun: 0, power: 0, think: 0, err: 0, spd: 1
    };
    this.players.push(p); this.setLevel(p, p.level); this.place(p);
    return p;
  };
  P.setLevel = function (p, lv) { p.level = lv; p.spd = lv ? AI[lv - 1].spd : 1; p.input = 0; };
  P.remove = function (id) { this.players = this.players.filter(function (p) { return p.id !== id; }); };
  P.get = function (id) { for (var i = 0; i < this.players.length; i++) if (this.players[i].id === id) return this.players[i]; return null; };
  P.mates = function (t) { return this.players.filter(function (p) { return p.team === t; }); };

  // Dizilis: i. oyuncunun takim ici yeri (kendi kalesine gore)
  function slot(i, n) {
    if (n === 1) return { x: 0, y: -260 };
    if (i === n - 1) return { x: 0, y: -430 };
    var m = n - 1, x = m === 1 ? 0 : (i / (m - 1) - .5) * 440;
    return { x: x, y: i % 2 ? -290 : -180 };
  }
  P.place = function (p) {
    p.vx = p.vy = p.vz = p.z = 0; p.stun = 0; p.kickT = 0;
    if (this.size === 1) { p.x = p.team ? 760 : 240; return; }
    var m = this.mates(p.team), s = slot(m.indexOf(p), m.length), f = p.team ? -1 : 1;
    p.x = s.x * f; p.y = s.y * f;
  };
  P.kickoff = function () {
    var b = this.ball;
    b.vx = b.vy = b.vz = 0; b.sup = 0; this.last = null; this.lastBy = [null, null]; this.still = 0;
    if (this.size === 1) { b.x = 500 + (this.side ? 25 : -25); b.y = 0; b.z = 380; }
    else { b.x = 0; b.y = this.side ? 150 : -150; b.z = 240; }
    for (var i = 0; i < this.players.length; i++) this.place(this.players[i]);
  };
  P.ev = function (k, a) { this.events.push(a === undefined ? [k] : [k, a]); };

  P.step = function () {
    this.tick++;
    var ph = this.phase, i, p;
    if (ph === 'end') return;
    if (ph === 'count') {
      this.pt -= DT;
      if (this.pt <= 0) { this.phase = 'play'; this.ev('whistle'); }
      return;
    }
    if (ph === 'goal') {
      this.pt -= DT;
      if (this.pt <= 0) {
        if (this.golden || this.time <= 0) return this.finish();
        this.kickoff(); this.phase = 'count'; this.pt = 1; return;
      }
    } else {
      this.time -= DT;
      if (this.time <= 0) {
        if (!this.golden && this.score[0] === this.score[1]) { this.golden = true; this.time = 60; this.ev('gold'); }
        else if (this.golden && this.mustWin && ++this.golds < 3) this.time = 60;
        else return this.finish();
      }
    }
    this.pred = null;
    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      p.hitCd -= DT; p.kickCd -= DT; p.kickT -= DT; p.stun = Math.max(0, p.stun - DT);
      if (ph === 'play') p.power = Math.min(1, p.power + DT / 16);
      if (p.level) {
        p.think -= DT;
        if (p.think <= 0) {
          var a = AI[p.level - 1];
          p.think = a.think * (.7 + this.rnd() * .6);
          p.err = (this.rnd() * 2 - 1) * a.err;
          if (this.size === 1) this.aiSide(p, a); else this.aiTeam(p, a);
        }
      }
      movePlayer(p, this.size, DT);
    }
    if (this.size === 1) this.stepSide(); else this.stepTeam();
  };
  P.finish = function () { this.phase = 'end'; this.time = Math.max(0, this.time); this.ev('end'); };
  // Turnuvada beraberlik olmaz: 3 dakikalik altin golde de gol yoksa topa cok dokunan kazanir
  P.winner = function () { var s = this.score, t = this.touches; return s[0] === s[1] ? (t[1] > t[0] ? 1 : 0) : (s[1] > s[0] ? 1 : 0); };
  P.goal = function (team) {
    this.score[team]++;
    this.phase = 'goal'; this.pt = 2.4; this.side = 1 - team;
    this.scorer = this.last !== null && this.get(this.last) && this.get(this.last).team === team ? this.last : this.lastBy[team];
    // Rakip hic dokunmadan giren top kendi kalesine goldur
    if (this.scorer !== null && this.scorer !== undefined) this.line(this.scorer).g++;
    else if (this.last !== null) this.line(this.last).own++;
    this.ev('goal', { team: team, id: this.scorer, goals: this.stats() });
  };
  // Oyuncu mactan ciksa da golu silinmesin diye forma bilgisi burada saklanir
  P.line = function (id) {
    var p = this.get(id), l = this.tally[id] || (this.tally[id] = { id: id, team: 0, num: 0, char: 0, g: 0, own: 0, t: 0 });
    if (p) { l.team = p.team; l.num = p.num; l.char = p.char; } return l;
  };
  // Gol atanlar, en iyiden baslayarak: gol, sonra kazanan takim, sonra topa dokunma. Ilk siradaki macin adamidir
  P.stats = function () {
    var T = this.tally, s = this.score, lead = s[0] === s[1] ? -1 : s[1] > s[0] ? 1 : 0;
    return Object.keys(T).map(function (k) { return T[k]; }).filter(function (l) { return l.g || l.own; }).sort(function (a, b) {
      return b.g - a.g || (b.team === lead) - (a.team === lead) || b.t - a.t;
    }).map(function (l) { return { id: l.id, team: l.team, num: l.num, char: l.char, g: l.g, own: l.own }; });
  };
  P.touch = function (p) {
    this.line(p.id).t++;
    this.last = p.id; this.lastBy[p.team] = p.id; this.touches[p.team]++;
    if (this.phase === 'play') p.power = Math.min(1, p.power + .05);
  };

  /* ---------- 1'e 1: yandan ---------- */
  P.stepSide = function () {
    var c = SIDE, b = this.ball, ps = this.players, i, p, n;
    if (ps.length > 1) { // oyuncular birbirini iter
      var q = ps[0], w = ps[1], dx = w.x - q.x, dz = Math.abs(w.z - q.z);
      if (Math.abs(dx) < 80 && dz < 96) {
        n = (80 - Math.abs(dx)) / 2 * (dx < 0 ? -1 : 1);
        q.x -= n; w.x += n; limit(q, 1); limit(w, 1);
      }
    }
    b.vz -= c.G * (b.sup > 0 ? .15 : 1) * DT;
    b.sup = Math.max(0, b.sup - DT);
    // Hizli top oyuncu veya direkten gecmesin diye iki alt adim
    for (var s = 0; s < 2; s++) {
      b.x += b.vx * DT / 2; b.z += b.vz * DT / 2;
      for (i = 0; i < ps.length; i++) this.sideHit(ps[i], b, c);
      this.sideWorld(b, c);
    }
    // Sikisan topu kurtar
    if (Math.abs(b.x - this.sx) < 45) this.still += DT; else { this.still = 0; this.sx = b.x; }
    if (this.still > 2.6 && this.phase === 'play' && b.z < 330) { b.vz = 760; b.vx = (500 - b.x) * .5 + (this.rnd() - .5) * 200; this.still = 0; }
  };
  P.sideHit = function (p, b, c) {
    var dir = p.team ? -1 : 1;
    var press = p.stun <= 0 && (p.input & D);
    if (press && !p.held && p.kickCd <= 0) { p.kickT = .2; p.kickCd = .34; p.kicked = false; }
    p.held = press;
    if (p.kickT > 0 && !p.kicked) {
      var fx = b.x - (p.x + dir * 46), fz = b.z - (p.z + 30);
      if (fx * fx + fz * fz < 62 * 62) {
        p.kicked = true; this.touch(p);
        if (p.power >= 1) {
          p.power = 0; b.sup = 1; b.vx = dir * 1250; b.vz = clamp((110 - b.z) * .6 + 90, -40, 200); this.ev('super', p.id);
        } else {
          var hi = clamp((b.z - p.z) / 80, 0, 1); // alcak top havalanir, yuksek top duz gider
          b.vx = dir * (680 + hi * 180) + p.vx * .25; b.vz = 520 - hi * 330; b.sup = 0; this.ev('kick');
        }
        return;
      }
    }
    this.circle(p, b, p.z + c.HC, c.R, .78, true);
    this.circle(p, b, p.z + 28, 28, .45, false);
  };
  P.circle = function (p, b, cz, r, e, head) {
    var dx = b.x - p.x, dz = b.z - cz, d = Math.sqrt(dx * dx + dz * dz) || .01, m = r + SIDE.BR;
    if (d >= m) return;
    var nx = dx / d, nz = dz / d;
    b.x = p.x + nx * m; b.z = cz + nz * m;
    var vn = (b.vx - p.vx) * nx + (b.vz - p.vz) * nz;
    if (vn < 0) {
      if (b.sup > 0 && this.last !== p.id) { // super sut rakibi sersemletir
        p.stun = .9; p.vx = b.vx > 0 ? 500 : -500; b.sup = 0; e = .25; this.ev('block', p.id);
      }
      b.vx -= (1 + e) * vn * nx; b.vz -= (1 + e) * vn * nz;
      if (head) {
        var out = b.vx * nx + b.vz * nz, min = 300;
        if (out < min) { b.vx += (min - out) * nx; b.vz += (min - out) * nz; }
        if (p.hitCd <= 0) this.ev('head');
      }
      p.hitCd = .15; this.touch(p);
      var sp = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
      if (sp > 1050) { b.vx *= 1050 / sp; b.vz *= 1050 / sp; }
    }
  };
  P.sideWorld = function (b, c) {
    var r = c.BR, i;
    if (b.z < r) {
      b.z = r;
      if (b.vz < 0) { if (b.vz < -160) this.ev('bounce'); b.vz = b.vz < -60 ? -b.vz * .7 : 0; b.vx *= .985; }
      b.vx *= 1 - .35 * DT;
    }
    if (b.z > c.CEIL) { b.z = c.CEIL; if (b.vz > 0) b.vz *= -.6; }
    // Ust direkler
    for (i = 0; i < 2; i++) {
      var x0 = i ? c.W - c.GZ : 0, x1 = i ? c.W : c.GZ;
      var qx = clamp(b.x, x0, x1), dx = b.x - qx, dz = b.z - c.GH, d = Math.sqrt(dx * dx + dz * dz) || .01, m = r + 5;
      if (d < m) {
        var nx = dx / d, nz = dz / d; if (d < .1) { nx = 0; nz = 1; }
        b.x = qx + nx * m; b.z = c.GH + nz * m;
        var vn = b.vx * nx + b.vz * nz;
        if (vn < 0) { if (vn < -120) this.ev('post'); b.vx -= 1.7 * vn * nx; b.vz -= 1.7 * vn * nz; }
        if (nz > .5) b.vx += (i ? -1 : 1) * 25; // direk ustunde kalmasin
      }
    }
    if (b.x < r) { b.x = r; if (b.vx < 0) b.vx *= -.7; }
    if (b.x > c.W - r) { b.x = c.W - r; if (b.vx > 0) b.vx *= -.7; }
    if (this.phase === 'goal' && b.z < c.GH && (b.x < c.GZ + 10 || b.x > c.W - c.GZ - 10)) b.vx *= .9;
    if (this.phase === 'play' && b.z < c.GH) {
      if (b.x < c.GZ - 12) this.goal(1); else if (b.x > c.W - c.GZ + 12) this.goal(0);
    }
  };
  P.aiSide = function (p, a) {
    var c = SIDE, b = this.ball, m = p.team ? 1 : 0, dir = m ? -1 : 1, lv = p.level;
    var X = m ? c.W - p.x : p.x, bx = (m ? c.W - b.x : b.x) + p.err, bv = b.vx * dir, i = 0, will = this.rnd() < a.will;
    // Topun inecegi yer
    var h = Math.max(0, b.z - 90), t = (b.vz + Math.sqrt(b.vz * b.vz + 2 * c.G * h)) / c.G;
    var lx = lv < 2 ? bx : bx + bv * t; if (lx < 60) lx = 120 - lx; if (lx > 940) lx = 1880 - lx;
    var want = lx - 52;
    if (bx < X - 8) { want = bx - 85; if (b.z < 130 && X - bx < 105 && will) i |= J; }
    else if (lv > 2 && bx > 720) want = Math.min(want, 430);
    if (lv > 1 && bv < -330 && bx > 420) want = Math.min(want, 190);
    want = clamp(want, 70, 900);
    if (want > X + 9) i |= dir > 0 ? R : L; else if (want < X - 9) i |= dir > 0 ? L : R;
    var dx = bx - X, bz = b.z - p.z;
    if (will && dx > -5 && dx < 100 && bz < 88) i |= D;
    if (will && dx > -45 && dx < 105 && b.z > 165 && b.z < 330 && (b.vz < 120 || bv < -200)) i |= J;
    p.input = i;
  };

  /* ---------- 2'ye 2 ve ustu: arkadan ---------- */
  P.stepTeam = function () {
    var c = TEAM, b = this.ball, ps = this.players, i, j, p, q;
    for (i = 0; i < ps.length; i++) for (j = i + 1; j < ps.length; j++) {
      p = ps[i]; q = ps[j];
      if (p.team !== q.team) continue;
      var dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || .01;
      var md = 52 * this.ps;
      if (d < md) {
        if (d < .1) { dx = .1; d = .1; }
        var k = (md - d) / 2 / d; p.x -= dx * k; p.y -= dy * k; q.x += dx * k; q.y += dy * k;
        limit(p, 2); limit(q, 2);
      }
    }
    b.sup = Math.max(0, b.sup - DT);
    b.vz -= c.G * (b.sup > 0 ? .2 : 1) * DT;
    for (var s = 0; s < 2; s++) {
      b.x += b.vx * DT / 2; b.y += b.vy * DT / 2; b.z += b.vz * DT / 2;
      if (this.phase === 'play') for (i = 0; i < ps.length; i++) this.teamHit(ps[i], b, c);
      this.teamWorld(b, c);
    }
    // Uzun sure ayni yerde kalan top
    if (Math.abs(b.x - this.sx) + Math.abs(b.y - this.sy) < 60) this.still += DT; else { this.still = 0; this.sx = b.x; this.sy = b.y; }
    if (this.still > 5 && this.phase === 'play') { b.vz = 420; b.vx = -b.x * .6; b.vy = -b.y * .6 + (this.rnd() - .5) * 160; this.still = 0; }
  };
  P.teamHit = function (p, b, c) {
    if (p.hitCd > 0 || p.stun > 0) return;
    var dx = b.x - p.x, dy = b.y - p.y, d2 = dx * dx + dy * dy, m = c.R * this.ps + c.BR + 4;
    if (d2 > m * m || b.z < p.z - c.BR || b.z > p.z + (c.HC + c.R) * this.ps + c.BR) return;
    p.hitCd = .3;
    if (b.sup > 0 && this.last !== null && this.get(this.last) && this.get(this.last).team !== p.team) {
      p.stun = .9; p.vx = b.vx * .3; p.vy = b.vy * .3; b.vx *= -.25; b.vy *= -.25; b.vz = 340; b.sup = 0;
      this.touch(p); this.ev('block', p.id); return;
    }
    var f = p.team ? -1 : 1, i = p.input, ax = ((i & R ? 1 : 0) - (i & L ? 1 : 0)) * f, air = p.z > 6;
    var gx = clamp(-b.x / Math.max(120, f * c.L / 2 * f - b.y * f), -.8, .8), off = clamp(dx / m, -1, 1);
    // Yon tusu nisan alir; basili degilse kaleye dogru, topun kafaya geldigi yere gore sapar
    var a = ax ? gx * .35 + ax * .42 + off * .12 : gx * .7 + off * .3;
    var sp = air ? 900 : i & D ? 330 : i & U ? 700 : 620, vz = air ? 170 : i & D ? 400 : i & U ? 250 : 340;
    this.touch(p);
    if (air && p.power >= 1) { p.power = 0; sp = 1300; vz = 60; b.sup = .9; this.ev('super', p.id); }
    else { b.sup = 0; this.ev(air ? 'head' : 'kick'); }
    var n = Math.sqrt(1 + a * a);
    b.vx = a / n * sp; b.vy = f / n * sp; b.vz = vz;
    b.z = Math.max(b.z, c.BR + 1);
  };
  P.teamWorld = function (b, c) {
    var r = c.BR, hw = c.W / 2 - r, hl = c.L / 2;
    if (b.z < r) {
      b.z = r;
      if (b.vz < 0) { if (b.vz < -130) this.ev('bounce'); b.vz = b.vz < -50 ? -b.vz * .68 : 0; b.vx *= .94; b.vy *= .94; }
      if (b.vz === 0) { b.vx *= 1 - .45 * DT; b.vy *= 1 - .45 * DT; }
    }
    if (Math.abs(b.x) > hw) { b.x = b.x > 0 ? hw : -hw; b.vx *= -.8; this.ev('bounce'); }
    if (this.phase === 'goal') { // ag topu tutar
      if (Math.abs(b.y) > hl + 26) { b.y = (hl + 26) * (b.y > 0 ? 1 : -1); b.vx *= .3; b.vy *= -.05; }
      return;
    }
    if (Math.abs(b.y) > hl) {
      var s = b.y > 0 ? 1 : -1, g = this.gw / 2;
      if (Math.abs(b.x) < g - r * .4 && b.z < c.GH - r * .4) return this.goal(s > 0 ? 0 : 1);
      this.ev(Math.abs(b.x) < g + r && b.z < c.GH + r ? 'post' : 'bounce');
      b.y = hl * s; b.vy *= -.62; b.sup = 0;
    }
  };
  // Topun 1.8 sn sonrasina kadar tahmini yolu (tik basina bir kez)
  P.predict = function () {
    if (this.pred) return this.pred;
    var c = TEAM, b = this.ball, x = b.x, y = b.y, z = b.z, vx = b.vx, vy = b.vy, vz = b.vz, h = .06, o = [], hw = c.W / 2 - c.BR;
    for (var i = 0; i < 30; i++) {
      o.push([x, y, z]);
      vz -= c.G * h; x += vx * h; y += vy * h; z += vz * h;
      if (z < c.BR) { z = c.BR; vz = Math.abs(vz) > 50 ? Math.abs(vz) * .68 : 0; }
      if (Math.abs(x) > hw) { x = x > 0 ? hw : -hw; vx *= -.8; }
      if (Math.abs(y) > c.L / 2) { y = y > 0 ? c.L / 2 : -c.L / 2; vy *= -.6; }
    }
    return (this.pred = o);
  };
  P.aiTeam = function (p, a) {
    var c = TEAM, f = p.team ? -1 : 1, b = this.ball, path = this.predict(), ms = this.mates(p.team), i, k, q, best = null, bt = 1e9, bp = null;
    // Topa en erken yetisecek takim arkadasi gider
    for (i = 0; i < ms.length; i++) {
      q = ms[i]; if (q.stun > 0) continue;
      for (k = 0; k < path.length; k++) {
        var h = path[k]; if (h[1] * f > -12 || h[2] > 12 + 100 * this.ps) continue;
        var dd = Math.sqrt((h[0] - q.x) * (h[0] - q.x) + (h[1] - q.y) * (h[1] - q.y));
        if (dd <= c.SPD * q.spd * k * .06 + 34 * this.ps) break;
      }
      if (k >= path.length) continue;
      var tt = k + (q.level ? 0 : 2); // insan oyuncu yakinsa da yardima git
      if (q.level && tt < bt) { bt = tt; best = q; bp = path[k]; }
    }
    var own = b.y * f < 0, tx, ty, inp = 0;
    if (!best && own) { // kimse yetisemiyor: en yakin kovalasin
      var bd = 1e9;
      for (i = 0; i < ms.length; i++) { q = ms[i]; var e = Math.abs(q.x - b.x) + Math.abs(q.y - b.y); if (q.level && q.stun <= 0 && e < bd) { bd = e; best = q; } }
      bp = path[Math.min(8, path.length - 1)];
    }
    if (best === p) { tx = bp[0] + p.err; ty = Math.min(bp[1] * f - 14, -30); }
    else {
      var s = slot(ms.indexOf(p), ms.length);
      if (ms.indexOf(p) === ms.length - 1) { tx = clamp(b.x * .6, -this.gw / 2, this.gw / 2) + p.err * .4; ty = -440; }
      else { tx = s.x * f * .8 + b.x * .25; ty = s.y; }
    }
    var ex = (tx - p.x) * f, ey = ty - p.y * f;
    if (ex > 10) inp |= R; else if (ex < -10) inp |= L;
    if (ey > 10) inp |= U; else if (ey < -10) inp |= D;
    var dx = b.x - p.x, dy = b.y - p.y, near = dx * dx + dy * dy < 105 * 105;
    if (near) {
      inp &= ~D;
      if (this.rnd() < a.will) {
        if (p.aim === undefined || this.rnd() < .2) p.aim = Math.floor(this.rnd() * 3);
        inp &= ~(L | R); inp |= [0, L, R][p.aim];
        if (b.z > 50 && b.z < 75 + 100 * this.ps && (p.power >= 1 || this.rnd() < .5)) inp |= J;
      }
    }
    p.input = inp;
  };

  /* ---------- Ag paketi ---------- */
  function n(v) { return Math.round(v * 10) / 10; }
  P.pack = function () {
    var b = this.ball;
    return [this.tick, this.phase, n(this.pt), n(this.time), this.golden ? 1 : 0, this.score.slice(),
      [n(b.x), n(b.y), n(b.z), b.sup > 0 ? 1 : 0],
      this.players.map(function (p) {
        return [p.id, n(p.x), n(p.y), n(p.z), p.kickT > 0 ? n(p.kickT * 10) : 0, n(p.stun), Math.round(p.power * 100)];
      })];
  };

  return { Sim: Sim, movePlayer: movePlayer, goalWidth: goalWidth, playerScale: playerScale, KITS: KITS, otherKit: otherKit, SIDE: SIDE, TEAM: TEAM, LEVELS: LEVELS, DT: DT, KEY: { L: L, R: R, U: U, D: D, J: J } };
});
