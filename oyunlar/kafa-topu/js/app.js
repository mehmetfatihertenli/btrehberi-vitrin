/* Menu, oda, klavye ve ag. Yerel maclar tarayicida, oda maclari sunucuda hesaplanir. */
(function () {
  'use strict';
  var K = window.KafaSim, D = window.KafaDraw, Snd = window.KafaSound, KEY = K.KEY, DT = K.DT;
  var $ = function (id) { return document.getElementById(id); };
  var scene = new D.Scene($('cv')), game = null, demo = null, paused = false, screen = 'home';

  var mq = function (q) { return window.matchMedia && matchMedia(q).matches; }, onlyTouch = mq('(pointer:coarse)') && !mq('(any-pointer:fine)');

  /* ---- Ayarlar ---- */
  var S = { kind: 'pc', size: 1, level: 2, dur: 90, fill: true, play: true, me: { num: '', char: 0, kit: 0 }, p2: { num: '', char: 1, kit: 1 } };
  try { var old = JSON.parse(localStorage.getItem('kt-ayar')); if (old) for (var key in S) if (key in old) S[key] = old[key]; } catch (e) {}
  S.me.kit = S.me.kit || 0; if (S.p2.kit === undefined) S.p2.kit = 1;
  function save() { try { localStorage.setItem('kt-ayar', JSON.stringify(S)); } catch (e) {} }

  function show(name) {
    screen = name; document.body.dataset.screen = name || 'mac';
    document.querySelectorAll('.screen').forEach(function (s) { s.hidden = s.id !== name; });
    document.body.classList.toggle('menu', !!name);
    if (name) document.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; });
  }
  function err(t) { var e = document.querySelector('#' + screen + ' .err'); if (e) { e.textContent = t || ''; if (t) e.scrollIntoView({ block: 'nearest' }); } }

  function seg(id, items, prop) {
    var box = $(id).querySelector('.seg');
    items.forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = it[1]; b.dataset.v = it[0];
      b.onclick = function () { S[prop] = it[0]; save(); syncSetup(); }; box.appendChild(b);
    });
    return function () { box.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(S[prop]))); }); };
  }
  var segs = [
    seg('fKind', [['pc', 'Bilgisayara karşı'], ['duo', 'Aynı klavyede 2 kişi'], ['room', 'Oda aç'], ['cup', 'Turnuva']], 'kind'),
    seg('fSize', [[1, "1'e 1"], [2, "2'ye 2"], [3, "3'e 3"], [4, "4'e 4"], [5, "5'e 5"]], 'size'),
    seg('fLevel', K.LEVELS.map(function (n, i) { return [i + 1, n]; }), 'level'),
    seg('fDur', [[60, '1 dk'], [90, '1,5 dk'], [120, '2 dk'], [180, '3 dk']], 'dur')
  ];
  function syncSetup() {
    segs.forEach(function (f) { f(); });
    var cup = S.kind === 'cup', room = S.kind === 'room' || cup, duo = S.kind === 'duo';
    // Yalniz dokunmatik olan cihazda ayni klavye secenegi anlamsiz
    if (onlyTouch) { $('fKind').querySelector('[data-v=duo]').hidden = true; if (duo) { S.kind = 'pc'; return syncSetup(); } }
    $('fSize').hidden = duo || cup; $('fPlay').hidden = !cup; $('play').checked = S.play; kit1.el.hidden = cup && !S.play; $('fFill').hidden = !room; $('fill').checked = S.fill;
    $('fLevel').hidden = duo || (room && !S.fill);
    kit2.el.hidden = !duo; kit1.who(duo ? 'Sol oyuncu (WASD)' : 'Forman');
    $('doSetup').textContent = cup ? 'Turnuvayı Aç' : room ? 'Odayı Aç' : 'Maçı Başlat';
    err('');
  }
  $('play').onchange = function () { S.play = this.checked; save(); syncSetup(); };
  $('fill').onchange = function () { S.fill = this.checked; save(); syncSetup(); };

  /* ---- Forma secici ---- */
  var kits = [];
  function swatches(box, get, set) {
    D.KIT.forEach(function (k, i) {
      var b = document.createElement('button'); b.type = 'button'; b.title = k.name; b.setAttribute('aria-label', k.name + ' forma');
      b.style.background = 'linear-gradient(90deg,' + k.a + ' 50%,' + k.b + ' 50%)'; b.onclick = function () { set(i); up(); }; box.appendChild(b);
    });
    function up() { [].forEach.call(box.children, function (b, i) { b.setAttribute('aria-pressed', String(i === get())); }); } up(); return up;
  }
  function Kit(parent, data, team, who) {
    var el = document.createElement('div'); el.className = 'kit';
    el.innerHTML = '<span class="who"></span><div class="show"><canvas width="258" height="264"></canvas><button type="button" class="pv" aria-label="Önceki oyuncu">‹</button><button type="button" class="nx" aria-label="Sonraki oyuncu">›</button></div><div class="sw"></div><span class="kn"></span><label><span>Forma numarası <i>(1-99)</i></span><input inputmode="numeric" autocomplete="off" maxlength="2" placeholder="10"></label>';
    $(parent).appendChild(el);
    var inp = el.querySelector('input'), cv = el.querySelector('canvas'), me = { el: el, inp: inp, back: true, until: 0 };
    me.who = function (t) { el.querySelector('.who').textContent = t; }; me.who(who);
    var sw = swatches(el.querySelector('.sw'), function () { return data.kit; }, function (k) { data.kit = k; save(); err(''); name(); });
    function name() { el.querySelector('.kn').textContent = D.KIT[data.kit].name; }
    me.sync = function () { inp.value = data.num; sw(); name(); };
    inp.oninput = function () { inp.value = inp.value.replace(/\D/g, ''); data.num = inp.value ? Number(inp.value) : ''; me.until = 0; save(); err(''); if (inp.value.length > 1) keysOff(); };
    function turn(d) { data.char = (data.char + d + 8) % 8; me.until = performance.now() + 1800; save(); }
    el.querySelector('.pv').onclick = function () { turn(-1); }; el.querySelector('.nx').onclick = function () { turn(1); };
    me.draw = function (now) {
      if (!el.offsetParent) return;
      // Sirt ve yuz sirayla gorunur
      var g = cv.getContext('2d'), front = now < me.until || Math.floor(now / 2200) % 2 === 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 258, 264);
      g.fillStyle = 'rgba(8,30,10,.35)'; g.beginPath(); g.ellipse(129, 238, 58, 13, 0, 0, 7); g.fill();
      g.translate(129, 238); g.scale(1.62, 1.62); D.player(g, { kit: data.kit, char: data.char, num: data.num, view: front ? 'front' : 'back', t: now / 1000, walk: 0, move: 0 });
    };
    me.sync(); kits.push(me); return me;
  }
  var kit1 = Kit('kits', S.me, 0, 'Forman'), kit2 = Kit('kits', S.p2, 1, 'Sağ oyuncu (oklar)'), kit3 = Kit('kitJoin', S.me, 0, 'Forman');
  // Telefon klavyesini kapatir: numara tamamlaninca ve kutunun disina dokununca
  function keysOff() { var a = document.activeElement; if (isTouch && a && a.tagName === 'INPUT' && a.type !== 'checkbox') a.blur(); }
  document.addEventListener('touchstart', function (e) { if (!e.target.closest('input,label')) keysOff(); }, { passive: true });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.closest && e.target.closest('.kit')) keysOff(); });
  function okNum(d, kit) { if (d.num >= 1 && d.num <= 99) return true; err('Forma numarası yaz: 1 ile 99 arasında.'); kit.inp.focus(); return false; }

  /* ---- Yerel mac ---- */
  function bot(id, team, level, used) { var n; do n = 1 + Math.floor(Math.random() * 99); while (used.indexOf(n) >= 0); used.push(n); return { id: id, team: team, num: n, char: (used.length * 3 + S.me.char) % 8, level: level }; }
  function startLocal() {
    var ps = [{ id: 'me', team: 0, num: S.me.num, char: S.me.char, kit: S.me.kit }], duo = S.kind === 'duo', size = duo ? 1 : S.size, used = [S.me.num], i;
    if (duo) ps.push({ id: 'p2', team: 1, num: S.p2.num, char: S.p2.char });
    else { for (i = 1; i < size; i++) ps.push(bot('a' + i, 0, S.level, used)); for (i = 0; i < size; i++) ps.push(bot('r' + i, 1, S.level, used)); }
    var rk; do rk = Math.floor(Math.random() * K.KITS); while (rk === S.me.kit);
    begin({ net: false, duo: duo, st: new K.Sim({ size: size, kits: [S.me.kit, duo ? S.p2.kit : rk], dur: S.dur, players: ps }), me: duo ? ['me', 'p2'] : ['me'], flip: false, acc: 0 });
  }
  function begin(gm) {
    var see = gm.net && !gm.me.length; // yalniz izliyor
    game = gm; paused = false; keys = [0, 0]; touchMask = 0; scene.reset(); show(null); document.body.classList.add('oyunda'); $('hud').hidden = false; scene.resize(); names(gm.st.kits);
    var side = gm.st.size === 1, one = !gm.duo;
    var kick = side ? 'Vur: ↓' : 'Yumuşak pas: ↓ basılı tut';
    $('help').textContent = gm.duo ? 'Sol: A D koş, W zıpla, S vur     Sağ: ← → koş, ↑ veya Boşluk zıpla, ↓ vur' : side ? 'Koş: ← →   Zıpla: Boşluk   ' + kick : 'Koş: oklar   Zıpla: Boşluk   ' + kick;
    if (isTouch && !gm.duo) $('help').textContent = side ? 'Solda koş, sağda zıpla ve vur' : 'Solda koş, sağda zıpla. Topa değince vurursun';
    if (see) $('help').textContent = 'İzliyorsun. Tabloya dönmek için Menü';
    $('help').style.opacity = 1; clearTimeout(begin.h); begin.h = setTimeout(function () { $('help').style.opacity = 0; }, 9000);
    $('pow0').hidden = see; $('pow1').hidden = one; $('touch').className = side ? 'side' : 'team'; $('touch').hidden = !isTouch || gm.duo || see;
    if (document.activeElement) document.activeElement.blur();
    Snd.init(); Snd.crowd(true);
  }
  function chip(el, k) { el.style.background = 'linear-gradient(90deg,' + D.KIT[k].a + ' 50%,' + D.KIT[k].b + ' 50%)'; }
  function names(ks) { [0, 1].forEach(function (t) { $('n' + t).textContent = D.KIT[ks[t]].name; chip($('c' + t), ks[t]); }); }
  function quit() { game = null; document.body.classList.remove('oyunda'); scene.resize(); paused = false; $('hud').hidden = true; $('touch').hidden = true; Snd.crowd(false); scene.reset(); newDemo(); }
  function newDemo() {
    var used = [], ps = []; for (var t = 0; t < 2; t++) for (var i = 0; i < 3; i++) ps.push(bot(t + '-' + i, t, 4, used));
    demo = { st: new K.Sim({ size: 3, dur: 9999, kits: [0, 1], players: ps }), acc: 0 }; demo.st.pt = 0;
  }
  /* Gol listesi: ilk siradaki en cok gol atandir (sirayi sim.js belirler) */
  function stats(el, list, end) {
    el.textContent = ''; var top = list[0], ks = game.st.kits, cols;
    if (!list.length) { el.appendChild(mk('p', 'none', end ? 'Bu maçta gol olmadı.' : 'Henüz gol yok.')); return; }
    function nm(p) { return p.num + ' numara' + (game.me.indexOf(p.id) >= 0 && !game.duo ? ' (sen)' : ''); }
    if (top.g) {
      var m = mk('div', 'mvp'), x = mk('div'); m.appendChild(face(top, 96)); x.appendChild(mk('small', '', end ? 'Maçın Adamı (MVP)' : 'Şu an en golcü'));
      x.appendChild(mk('b', '', nm(top))); x.appendChild(mk('span', '', top.g + ' gol, ' + D.KIT[ks[top.team]].name)); m.appendChild(x); el.appendChild(m);
    }
    cols = mk('div', 'gols'); el.appendChild(cols);
    [0, 1].forEach(function (t) {
      var ul = mk('ul'), h = mk('li', 'hd'), i = mk('i', 'chip'), mine = list.filter(function (p) { return p.team === t; }); chip(i, ks[t]); h.appendChild(i); h.appendChild(mk('span', '', D.KIT[ks[t]].name)); ul.appendChild(h);
      if (!mine.length) ul.appendChild(mk('li', 'no', 'Gol atan yok'));
      mine.forEach(function (p) {
        if (p.g) { var li = mk('li'); li.appendChild(mk('span', '', nm(p))); li.appendChild(mk('b', '', p.g + ' gol')); ul.appendChild(li); }
        if (p.own) { li = mk('li', 'no'); li.appendChild(mk('span', '', nm(p) + ', kendi kalesine')); li.appendChild(mk('b', '', p.own)); ul.appendChild(li); }
      });
      cols.appendChild(ul);
    });
  }
  function over(score, wins, winner) {
    var gm = game, a = score[0], b = score[1], my = gm.net ? net.team : 0, t;
    if (a === b) t = 'Berabere!'; else if (gm.duo) t = D.KIT[gm.st.kits[a > b ? 0 : 1]].name + ' kazandı!'; else t = (a > b) === (my === 0) ? 'Kazandın!' : 'Kaybettin';
    var W = net.cup && gm.net && who(winner), fin = W && net.cup.rounds[net.cup.rounds.length - 1].length === 1;
    if (W) t = winner === net.id ? (fin ? 'Şampiyon oldun!' : 'Turu geçtin!') : gm.me.length ? (fin ? 'İkinci oldun' : 'Elendin') : W.num + ' numara ' + (fin ? 'şampiyon!' : 'turu geçti');
    $('ovTitle').textContent = t; $('ovScore').textContent = a + ' - ' + b;
    $('ovWins').textContent = W ? (a === b ? 'Altın golde de gol olmadı, topa daha çok dokunan kazandı.' : '') : wins ? 'Odadaki galibiyetler: ' + D.KIT[gm.st.kits[0]].name + ' ' + wins[0] + ', ' + D.KIT[gm.st.kits[1]].name + ' ' + wins[1] : '';
    stats($('ovStats'), gm.goals || [], true);
    $('ovAgain').textContent = W ? 'Turnuva Tablosu' : gm.net ? 'Odaya Dön' : 'Tekrar Oyna'; $('ovMenu').textContent = W ? 'Turnuvadan Çık' : gm.net ? 'Odadan Çık' : 'Ana Menü';
    if (a !== b) scene.confetti(640, 200, 120, [D.KIT[gm.st.kits[a > b ? 0 : 1]].a, D.KIT[gm.st.kits[a > b ? 0 : 1]].b, '#fff']);
    setTimeout(function () { if (game === gm) { show('over'); $('touch').hidden = true; $('ovAgain').focus(); } }, 900);
  }

  /* ---- Klavye ve dokunmatik ---- */
  var keys = [0, 0], touchMask = 0, down = {}, isTouch = onlyTouch; document.body.classList.toggle('touching', isTouch);
  var ARW = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 4, ArrowDown: 8, Space: 16 }, WASD = { KeyA: 1, KeyD: 2, KeyW: 4, KeyS: 8 };
  function calc() {
    var a = 0, w = 0, c; for (c in down) { a |= ARW[c] || 0; w |= WASD[c] || 0; }
    keys = [w, a]; if (game && game.net) sendInput();
  }
  // Yandan gorunuste yukari tusu da ziplatir
  function mask(m) { return game.st.size === 1 && m & 4 ? m | 16 : m; }
  function myMask() { return mask(keys[0] | keys[1] | touchMask); }
  addEventListener('keydown', function (e) {
    if (e.code === 'Escape' && game && !$('hud').hidden && screen !== 'over') { togglePause(); return; }
    if (!game || paused || screen) return;
    if (ARW[e.code] || WASD[e.code]) { e.preventDefault(); if (!down[e.code]) { down[e.code] = 1; calc(); } }
  });
  addEventListener('keyup', function (e) { if (down[e.code]) { delete down[e.code]; calc(); } });
  function release() { down = {}; padMask = btnMask = touchMask = 0; knob(0, 0); if (game) calc(); }
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { release(); if (game && !game.net && !paused && !screen) togglePause(); } });
  addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch' && !isTouch) { isTouch = true; document.body.classList.add('touching'); if (game && !game.duo && game.me.length) $('touch').hidden = false; } }, true);
  // Yon pedi: parmak kaldirilmadan yon degistirilebilir, capraz da gider
  var padMask = 0, btnMask = 0, padId = null;
  function setTouch() { touchMask = padMask | btnMask; if (game && game.net) sendInput(); }
  function knob(x, y) { $('knob').style.transform = 'translate(' + x + 'px,' + y + 'px)'; }
  function padMove(e) {
    var r = $('pad').getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, side = $('touch').className === 'side', m = 0, R = r.width * .32;
    if (side) { y = 0; if (Math.abs(x) > 8) m = x < 0 ? 1 : 2; }
    else if (x * x + y * y > 14 * 14) { var a = Math.round(Math.atan2(y, x) / (Math.PI / 4)); m = [2, 10, 8, 9, 1, 5, 4, 6][(a + 8) % 8]; }
    var l = Math.sqrt(x * x + y * y) || 1, k = Math.min(1, R / l); knob(x * k, y * k);
    if (m !== padMask) { padMask = m; setTouch(); }
  }
  function padEnd(e) { if (e.pointerId !== padId) return; padId = null; padMask = 0; knob(0, 0); setTouch(); }
  $('pad').addEventListener('pointerdown', function (e) { e.preventDefault(); padId = e.pointerId; try { this.setPointerCapture(padId); } catch (x) {} padMove(e); });
  $('pad').addEventListener('pointermove', function (e) { if (e.pointerId === padId) padMove(e); });
  $('pad').addEventListener('pointerup', padEnd); $('pad').addEventListener('pointercancel', padEnd);
  document.querySelectorAll('#touch button').forEach(function (b) {
    var k = Number(b.dataset.k);
    function set(on) { return function (e) { e.preventDefault(); if (on) btnMask |= k; else btnMask &= ~k; b.classList.toggle('on', on); setTouch(); }; }
    b.addEventListener('pointerdown', set(true)); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { b.addEventListener(n, set(false)); });
  });
  $('touch').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // iOS cift dokunusla buyutmesin
  ['touchstart', 'touchmove'].forEach(function (n) { ['touch', 'stage'].forEach(function (i) { $(i).addEventListener(n, function (e) { if (e.cancelable && !e.target.closest('.hudbtns,#site')) e.preventDefault(); }, { passive: false }); }); });
  function togglePause() {
    if (screen === 'pause') { show(null); paused = false; return; }
    if (screen) return;
    release(); paused = !game.net; muteText(); stats($('paStats'), game.goals || [], false); $('paQuit').textContent = !game.net || !net.cup ? 'Maçtan Çık' : game.me.length ? 'Turnuvadan Çık' : 'Tabloya Dön'; $('paTitle').textContent = game.net ? 'Maç devam ediyor' : 'Mola'; show('pause'); $('paGo').focus();
  }

  /* ---- Ag ---- */
  var net = { sock: null, code: null, token: null, id: 0, team: 0, lobby: null, cup: null }, sentMask = -1, sentAt = 0;
  function sess(v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem('kt-oda')); if (v) sessionStorage.setItem('kt-oda', JSON.stringify(v)); else sessionStorage.removeItem('kt-oda'); } catch (e) {} return null; }
  /* Sitede once kendi adresimiz uzerinden baglanilir (okul filtresi yalniz btrehberilab.com.tr gorur),
     olmazsa dogrudan oyun sunucusu denenir. Baska yerde sunucu sayfanin geldigi adrestir. */
  var SRV = 'https://kafa-topu-turnuva.onrender.com', onSite = location.pathname.indexOf('/oyunlar/kafa-topu') === 0;
  var WAYS = onSite ? [[location.origin, { path: '/oyunlar/kafa-topu/baglan/', transports: ['websocket'] }], [SRV, {}]] : [[location.origin, {}]], way = 0;
  if (onSite && window.fetch) fetch('baglan/saglik').catch(function () {}); // uyuyan sunucuyu simdiden uyandir
  setInterval(function () { var s = net.sock; if (s && s.connected && net.token) { var t = performance.now(); s.emit('p', function () { net.rtt = (performance.now() - t) / 1000; }); } }, 2000);
  function connect(cb) {
    if (net.sock && net.sock.connected) return cb();
    if (!window.io) { err('Oyun sunucusuna ulaşılamadı. Bilgisayara karşı oynayabilirsin.'); busy(false); return; }
    net.wait = cb; net.since = performance.now(); open();
  }
  function open() {
    if (net.sock) { net.sock.off(); net.sock.disconnect(); }
    var o = { forceNew: true, timeout: 20000, reconnectionDelay: 500, reconnectionDelayMax: 3000 }, w = WAYS[way], fails = 0; for (var k in w[1]) o[k] = w[1][k];
    var s = net.sock = window.io(w[0], o);
    s.on('connect', function () {
      var cb = net.wait; net.wait = null; fails = 0; $('lag').hidden = true;
      if (cb) return cb();
      if (net.token) s.emit('resume', { code: net.code, token: net.token }, function (r) { if (r.err) closed(r.err); });
    });
    s.on('connect_error', function () {
      if (net.wait) {
        if (performance.now() - net.since > 90000) { net.wait = null; s.off(); s.disconnect(); err('Sunucuya bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.'); busy(false); return; }
        err('Oyun sunucusu uyanıyor, bu bir dakikayı bulabilir…');
      } else if (!net.token) return;
      if (++fails >= 2 && WAYS.length > 1) { way = (way + 1) % WAYS.length; setTimeout(open, 300); }
    });
    s.on('disconnect', function () { if (net.token) { $('lag').hidden = false; if (screen === 'lobby' || screen === 'cup') err('Bağlantı koptu, yeniden bağlanılıyor…'); } });
    s.on('lobby', onLobby); s.on('cup', onCup); s.on('match', onMatch); s.on('s', onSnap);
    s.on('ev', function (l) { if (game && game.net) game.evs.push([performance.now() / 1000 + game.delay, l]); });
    s.on('over', function (o) { var G = game; if (G && G.net) setTimeout(function () { if (game === G) { G.goals = o.goals || G.goals; over(o.score, o.wins, o.winner); } }, G.delay * 1000); });
    s.on('stop', function (t) { if (net.cup) { closed(t); return; } if (game) quit(); if (net.lobby) { show('lobby'); err(t); } });
    s.on('kicked', function () { closed('Kuran kişi seni çıkardı.'); });
  }
  function busy(b) { ['doSetup'].forEach(function (i) { $(i).disabled = b; }); document.querySelector('#joinForm .go').disabled = b; }
  function closed(msg) { net.cup = null; net.token = net.code = net.lobby = null; sess(null); if (game) quit(); $('lag').hidden = true; show('join'); err(msg); }
  function entered(r) {
    busy(false);
    if (r.err) { err(r.err); return; }
    net.code = r.code; net.token = r.token; net.id = r.id; sess({ code: r.code, token: r.token });
  }
  function leaveRoom() { if (net.sock) net.sock.emit('leave'); net.cup = null; net.token = net.code = net.lobby = null; sess(null); if (game) quit(); show('home'); }
  /* ---- Turnuva tablosu ---- */
  function who(id) { return net.cup.players.find(function (p) { return p.id === id; }); }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function face(p, px) { var c = mk('canvas'); c.width = c.height = px; var g = c.getContext('2d'), k = px / 104; g.translate(px / 2, px * .55); g.scale(k, k); D.head(g, p.char, 'front'); return c; }
  function roundName(n) { return n === 1 ? 'Final' : n === 2 ? 'Yarı final' : n === 4 ? 'Çeyrek final' : 'Son ' + n * 2; }
  function onCup(c) {
    if (!net.token && !sess()) return;
    net.cup = c; net.lobby = null; if (!game && screen !== 'cup') show('cup');
    var host = c.host === net.id, body = $('cupBody'), msg, R = c.rounds, last = R[R.length - 1], me = who(net.id), left = body.scrollLeft, top = body.scrollTop;
    $('cupCode').textContent = c.code; body.textContent = '';
    if (c.state === 'lobby') {
      var grid = mk('div', 'entrants');
      c.players.forEach(function (p) {
        var e = mk('div', 'ent' + (p.on ? '' : ' off')); var cc = mk('span', 'chip'); chip(cc, p.kit); e.appendChild(cc); e.appendChild(face(p, 76)); e.appendChild(mk('b', '', p.num)); if (p.id === net.id) e.appendChild(mk('span', '', 'Sen'));
        if (host && p.id !== net.id) { var x = mk('button', '', 'Çıkar'); x.type = 'button'; x.onclick = function () { net.sock.emit('kick', p.id); }; e.appendChild(x); } grid.appendChild(e);
      });
      body.appendChild(grid);
      msg = (c.players.length ? c.players.length + ' oyuncu katıldı.' : 'Henüz oyuncu yok.') + (host ? ' Öğrenciler Oyuna Gir deyip bu numarayı yazsın (en fazla 32 kişi).' : ' Turnuvayı kuran başlatacak.');
    } else {
      if (c.champion) { var w = who(c.champion), ch = mk('div', 'champ'); if (w) { ch.appendChild(face(w, 140)); ch.appendChild(mk('span', '', 'Şampiyon: ' + w.num + ' numara')); body.appendChild(ch); } }
      var tree = mk('div', 'tree'), n = R[0].length; body.appendChild(tree);
      for (var r = 0; n >= 1; r++, n /= 2) {
        var col = mk('div', 'rnd'), box = mk('div'); col.appendChild(mk('h3', '', roundName(n))); col.appendChild(box); tree.appendChild(col);
        for (var i = 0; i < n; i++) box.appendChild(matchBox(R[r] && R[r][i], r, i, n));
      }
      var liveN = last.filter(function (m) { return m.live; }).length, mine = last.find(function (m) { return m.a === net.id || m.b === net.id; });
      if (c.state === 'done') msg = c.champion === net.id ? 'Tebrikler, şampiyon sensin!' : 'Turnuva bitti.';
      else if (liveN) msg = roundName(last.length) + ': ' + liveN + ' maç sürüyor.' + (mine && mine.w === net.id ? ' Sen turu geçtin.' : '') + ' Bir maçı izleyebilirsin.';
      else msg = roundName(last.length) + ' bitti. ' + (mine && mine.w === net.id ? 'Sen üst turdasın. ' : '') + (host ? 'Hazır olunca sıradaki turu başlat.' : 'Sıradaki turu turnuvayı kuran başlatacak.');
    }
    $('cupMsg').textContent = msg; var b = $('cupGo'); b.hidden = !host; b.disabled = c.state === 'play' && !!liveN;
    b.textContent = c.state === 'lobby' ? 'Turnuvayı Başlat' : c.state === 'done' ? 'Yeni Turnuva' : liveN ? 'Maçların bitmesi bekleniyor' : roundName(last.length / 2) + ' maçlarını başlat';
    body.scrollLeft = left; body.scrollTop = top;
  }
  function matchBox(m, r, i, n) {
    var e = mk('div', 'mt' + (m && m.live ? ' live' : '') + (m && (m.a === net.id || m.b === net.id) ? ' mine' : ''));
    [0, 1].forEach(function (k) {
      var p = mk('p'), id = m && (k ? m.b : m.a), q = id && who(id); e.appendChild(p);
      if (q) { var cc = mk('span', 'chip'); chip(cc, q.kit); p.appendChild(cc); p.appendChild(face(q, 48)); p.appendChild(mk('b', '', q.num)); if (id === net.id) p.appendChild(mk('small', '', 'Sen')); else if (q.bot) p.appendChild(mk('small', '', 'Bilgisayar')); }
      else p.appendChild(mk('small', '', m ? 'Rakipsiz geçiş' : ''));
      if (m && m.s) p.appendChild(mk('i', '', m.s[k])); if (m && m.w && m.w !== id) p.classList.add('lose');
    });
    if (m && m.live && m.a !== net.id && m.b !== net.id) { var b = mk('button', '', 'İzle'); b.type = 'button'; b.onclick = function () { net.sock.emit('watch', { r: r, i: i }); }; e.appendChild(b); }
    return e;
  }
  function toCup() { net.sock.emit('watch', null); quit(); show('cup'); onCup(net.cup); }
  $('cupGo').onclick = function () { err(''); if (net.cup.state === 'done') net.sock.emit('again'); else net.sock.emit('start', function (r) { if (r && r.err) err(r.err); }); };

  function onLobby(l) {
    if (!net.token && !sess()) return;
    net.lobby = l; var me = l.players.find(function (p) { return p.id === net.id; }); if (me) net.team = me.team;
    if (!game && screen !== 'lobby') show('lobby');
    var host = l.host === net.id;
    $('lobCode').textContent = l.code; $('lobInfo').textContent = [0, "1'e 1", "2'ye 2", "3'e 3", "4'e 4", "5'e 5"][l.size] + ' maç';
    [0, 1].forEach(function (t) {
      var ul = $('t' + t), ps = l.players.filter(function (p) { return p.team === t; }); ul.textContent = '';
      $('tn' + t).textContent = D.KIT[l.kits[t]].name; chip($('tc' + t), l.kits[t]);
      var box = $('ts' + t); box.textContent = ''; box.hidden = net.team !== t;
      if (net.team === t) swatches(box, function () { return l.kits[t]; }, function (k) { err(''); net.sock.emit('kit', k, function (r) { if (r && r.err) err(r.err); }); });
      $('w' + t).textContent = l.wins[0] + l.wins[1] ? l.wins[t] + ' galibiyet' : '';
      for (var i = 0; i < l.size; i++) {
        var li = document.createElement('li'), p = ps[i]; ul.appendChild(li);
        if (!p) { li.className = 'empty'; li.textContent = l.fill ? 'Boş (bilgisayar oynar: ' + K.LEVELS[l.level - 1] + ')' : 'Oyuncu bekleniyor'; continue; }
        if (!p.on) li.className = 'off';
        var c = document.createElement('canvas'); c.width = c.height = 84; var g = c.getContext('2d'); g.translate(42, 46); g.scale(.8, .8); D.head(g, p.char, 'front'); li.appendChild(c);
        var b = document.createElement('b'); b.textContent = p.num; li.appendChild(b);
        var s = document.createElement('span'); s.textContent = [p.id === net.id ? 'Sen' : '', p.id === l.host ? 'Odayı kuran' : '', p.on ? '' : 'Bağlantısı koptu'].filter(Boolean).join(', '); li.appendChild(s);
        if (host && p.id !== net.id) (function (id, n) { var x = document.createElement('button'); x.type = 'button'; x.textContent = 'Çıkar'; x.setAttribute('aria-label', n + ' numarayı çıkar'); x.onclick = function () { net.sock.emit('kick', id); }; li.appendChild(x); })(p.id, p.num);
      }
    });
    $('bStart').hidden = !host; $('waitHost').hidden = host;
  }
  function onMatch(m) {
    var st, fresh = !game || !game.net || screen === 'over' || m.snap[0] < game.lastTick;
    if (fresh) {
      st = { size: m.size, kits: m.kits, gw: K.goalWidth(m.size), players: [], ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0 }, score: [0, 0], phase: 'count', pt: 3, time: m.dur, golden: false };
      begin({ net: true, st: st, me: m.roster.some(function (p) { return p.id === net.id; }) ? [net.id] : [], flip: false, snaps: [], evs: [], off: null, jit: 0, delay: .06, hist: [], self: null, acc: 0, lastTick: 0 }); sentMask = -1;
    }
    var mine = m.roster.find(function (p) { return p.id === net.id; }); if (mine) net.team = mine.team;
    game.me = mine ? [net.id] : []; game.flip = m.size > 1 && net.team === 1; game.self = null;
    game.st.players = m.roster.map(function (p) { return { id: p.id, team: p.team, num: p.num, char: p.char, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, kickT: 0, stun: 0, power: 0 }; });
    game.goals = m.goals || game.goals;
    onSnap(m.snap);
  }
  function onSnap(a) {
    if (!game || !game.net) return;
    var now = performance.now() / 1000, t = a[0] * DT, G = game, o = now - t, P = {}; if (a[0] < G.lastTick) return; G.lastTick = a[0];
    a[7].forEach(function (p) { P[p[0]] = p; });
    if (G.off === null || o < G.off) G.off = o; else G.off += (o - G.off) * .01;
    // Baglanti dalgaliysa biraz daha gecikmeli ama akici goster
    G.jit = Math.max(G.jit * .985, o - G.off); G.delay = Math.min(.6, .045 + G.jit);
    G.snaps.push({ t: t, a: a, P: P }); while (G.snaps.length > 40) G.snaps.shift();
    // Kendi oyuncumun tahminini sunucuya gore duzelt
    var s = P[net.id], me = G.self;
    if (s && me && G.hist.length) {
      var want = now - (net.rtt || .05), h = G.hist[0]; for (var i = 0; i < G.hist.length && G.hist[i].t <= want; i++) h = G.hist[i];
      var ex = s[1] - h.x, ey = s[2] - h.y, k = Math.abs(ex) + Math.abs(ey) > 110 ? 1 : .15;
      me.x += ex * k; me.y += ey * k; G.hist.forEach(function (q) { q.x += ex * k; q.y += ey * k; });
    }
  }
  function sendInput() {
    var m = screen ? 0 : myMask(), now = performance.now(); if (m === sentMask && now - sentAt < 400) return;
    sentMask = m; sentAt = now; if (net.sock && net.sock.connected) net.sock.emit('i', m);
  }
  function lerp(a, b, f) { return a + (b - a) * f; }
  function netFrame(G, dt) {
    var now = performance.now() / 1000, st = G.st, sn = G.snaps, i; if (!sn.length) return; sendInput();
    var rt = now - G.off - G.delay, A = sn[0], B = sn[0];
    for (i = 0; i < sn.length; i++) { if (sn[i].t <= rt) A = B = sn[i]; else { B = sn[i]; break; } }
    var f = B.t > A.t ? Math.min(1, Math.max(0, (rt - A.t) / (B.t - A.t))) : 0, a = A.a, b = B.a;
    st.phase = a[1]; st.pt = a[2]; st.time = lerp(a[3], b[3], a[1] === 'play' ? f : 0); st.golden = !!a[4]; st.score = a[5];
    var ba = a[6], bb = b[6]; if (Math.abs(ba[0] - bb[0]) + Math.abs(ba[1] - bb[1]) > 220) bb = ba;
    var bx = lerp(ba[0], bb[0], f), by = lerp(ba[1], bb[1], f), B0 = st.ball;
    if (dt > 0) { B0.vx = (bx - B0.x) / dt; B0.vy = (by - B0.y) / dt; if (Math.abs(B0.vx) > 1500) B0.vx = 0; } B0.x = bx; B0.y = by; B0.z = lerp(ba[2], bb[2], f); B0.sup = ba[3];
    st.players.forEach(function (p) {
      var u = A.P[p.id], w = B.P[p.id] || u; if (!u) u = w; if (!u) return; if (Math.abs(u[1] - w[1]) + Math.abs(u[2] - w[2]) > 160) w = u;
      p.x = lerp(u[1], w[1], f); p.y = lerp(u[2], w[2], f); p.z = lerp(u[3], w[3], f); p.kickT = u[4] / 10; p.stun = u[5]; p.power = u[6] / 100;
      if (p.id !== net.id) return;
      var L = sn[sn.length - 1], l = L.P[p.id];
      if (!l || l[5] > 0 || (L.a[1] !== 'play' && L.a[1] !== 'goal') || !net.sock.connected) { G.self = null; G.hist = []; return; }
      var me = G.self; if (!me) { me = G.self = { x: l[1], y: l[2], z: l[3], vx: 0, vy: 0, vz: 0, team: p.team, spd: 1, stun: 0, input: 0 }; G.acc = 0; }
      G.acc += dt; me.input = screen ? 0 : myMask(); while (G.acc >= DT) { G.acc -= DT; K.movePlayer(me, st.size, DT); }
      G.hist.push({ t: now, x: me.x, y: me.y }); while (G.hist.length > 90) G.hist.shift();
      p.x = me.x; p.y = me.y; p.z = me.z;
    });
    while (G.evs.length && G.evs[0][0] <= now) G.evs.shift()[1].forEach(function (e) { fire(e, G); });
  }
  function fire(e, G) { if (e[0] === 'goal' && e[1].goals) { G.goals = e[1].goals; if (screen === 'pause') stats($('paStats'), G.goals, false); } scene.event(e, G.st, G.flip); Snd.play(e[0]); }

  /* ---- Ana dongu ---- */
  var last = performance.now(), hudKey = '';
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(.1, (now - last) / 1000); last = now;
    tune(dt);
    var G = game || demo, st = G.st, e;
    if (G.net) netFrame(G, dt);
    else if (!paused) {
      G.acc += dt;
      while (G.acc >= DT) {
        G.acc -= DT;
        if (game) { var a = st.get('me'), b = st.get('p2'); if (G.duo) { a.input = mask(keys[0]); b.input = mask(keys[1]); } else a.input = screen ? 0 : myMask(); }
        st.step();
        while ((e = st.events.shift())) if (game) { fire(e, G); if (e[0] === 'end') over(st.score); }
      }
    }
    scene.draw(st, { dt: paused ? 0 : dt, flip: G.flip, me: game ? G.me : [], quiet: !game });
    if (game) hud(st); else kits.forEach(function (k) { k.draw(now); });
  }
  // Yavas bilgisayarda cozunurlugu kademeli dusur
  var slow = 0, seen = 0;
  function tune(dt) {
    if (document.hidden || dt >= .1) return; seen++; if (dt > .025) slow++;
    if (seen < 120) return;
    if (slow > 70 && (scene.q || 1) > .5) { scene.q = (scene.q || 1) - .2; scene.resize(); }
    seen = slow = 0;
  }
  function hud(st) {
    var t = Math.max(0, Math.ceil(st.time)), clock = (st.golden ? 'Altın ' : '') + Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2), k = st.score + clock;
    if (k !== hudKey) { hudKey = k; $('s0').textContent = st.score[0]; $('s1').textContent = st.score[1]; $('clock').textContent = clock; }
    game.me.forEach(function (id, i) {
      var p = st.players.find(function (q) { return q.id === id; }); if (!p) return; var el = $('pow' + i), full = p.power >= 1;
      el.querySelector('em').style.transform = 'scaleX(' + p.power + ')';
      if (el.classList.contains('full') !== full) { el.classList.toggle('full', full); el.querySelector('span').textContent = full ? (st.size === 1 ? 'Süper şut hazır: vur!' : 'Süper şut hazır: zıpla!') : 'Güç'; }
    });
  }

  /* ---- Dugmeler ---- */
  $('goSetup').onclick = function () { show('setup'); kit1.sync(); kit2.sync(); syncSetup(); Snd.init(); };
  $('goJoin').onclick = function () { show('join'); kit3.sync(); $('code').focus(); Snd.init(); };
  document.querySelectorAll('header>.back').forEach(function (b) { b.onclick = function () { if (screen === 'lobby' || screen === 'cup') leaveRoom(); else show('home'); }; });
  $('doSetup').onclick = function () {
    err(''); if (!(S.kind === 'cup' && !S.play) && !okNum(S.me, kit1)) return;
    if (S.kind === 'duo' && !okNum(S.p2, kit2)) return;
    if (S.kind === 'duo' && S.me.kit === S.p2.kit) { err('İki oyuncu aynı formayı seçti. Biri başka takım seçsin.'); return; }
    if (S.kind === 'cup') { busy(true); fullscreen(); connect(function () { net.sock.emit('cupCreate', { dur: S.dur, level: S.level, fill: S.fill, play: S.play, num: S.me.num, char: S.me.char, kit: S.me.kit }, entered); }); return; }
    if (S.kind !== 'room') { fullscreen(); return startLocal(); }
    busy(true); fullscreen(); connect(function () { net.sock.emit('create', { size: S.size, dur: S.dur, level: S.level, fill: S.fill, num: S.me.num, char: S.me.char, kit: S.me.kit }, entered); });
  };
  $('code').oninput = function () { this.value = this.value.replace(/\D/g, ''); err(''); if (this.value.length === 6) keysOff(); };
  $('joinForm').onsubmit = function (e) {
    e.preventDefault(); err(''); keysOff(); var c = $('code').value;
    if (!/^\d{6}$/.test(c)) { err('Oda numarası 6 haneli olmalı.'); $('code').focus(); return; }
    if (!okNum(S.me, kit3)) return;
    busy(true); fullscreen(); connect(function () { net.sock.emit('join', { code: c, num: S.me.num, char: S.me.char, kit: S.me.kit }, entered); });
  };
  $('bTeam').onclick = function () { err(''); net.sock.emit('team', function (r) { if (r && r.err) err(r.err); }); };
  $('bStart').onclick = function () { err(''); net.sock.emit('start', function (r) { if (r && r.err) err(r.err); }); };
  $('ovAgain').onclick = function () { if (game && game.net && net.cup) return toCup(); if (game && game.net) { quit(); show('lobby'); onLobby(net.lobby); } else startLocal(); };
  $('ovMenu').onclick = $('paQuit').onclick = function () { if (game && game.net && net.cup && !game.me.length && screen === 'pause') return toCup(); if (game && game.net) leaveRoom(); else { quit(); show('home'); } };
  $('paGo').onclick = $('bPause').onclick = togglePause;
  function muteText() { $('bMute').textContent = $('paMute').textContent = Snd.muted() ? 'Ses aç' : 'Ses kapat'; }
  $('paMute').onclick = function () { Snd.init(); Snd.toggle(); muteText(); };
  $('bMute').onclick = function () { Snd.init(); Snd.toggle(); muteText(); this.blur(); }; muteText();
  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { scene.resize(); }, 120); });

  document.querySelectorAll('.share').forEach(function (b) {
    b.onclick = function () {
      var u = location.origin + location.pathname + '?oda=' + net.code, done = function () { b.textContent = 'Kopyalandı'; setTimeout(function () { b.textContent = 'Davet et'; }, 1800); };
      if (navigator.share && onlyTouch) navigator.share({ title: 'Kafa Topu Turnuva', text: 'Oda numarası: ' + net.code, url: u }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(u).then(done, function () { prompt('Bağlantıyı kopyala:', u); }); else prompt('Bağlantıyı kopyala:', u);
    };
  });
  // iPhone klavye kapaninca sayfayi kaymis birakabiliyor
  document.addEventListener('focusout', function () { if (onlyTouch) setTimeout(function () { if (!/INPUT/.test(document.activeElement.tagName)) window.scrollTo(0, 0); }, 120); });
  if (onlyTouch) document.querySelector('#goSetup span').textContent = 'Bilgisayara karşı, 10 kişiye kadar oda ya da turnuva';
  // Telefonda tam ekran ve yatay; desteklemeyen cihazda (iPhone) sessizce atlanir
  function fullscreen() {
    var d = document.documentElement; if (!onlyTouch || document.fullscreenElement || !d.requestFullscreen) return;
    d.requestFullscreen({ navigationUI: 'hide' }).then(function () { return screen_lock(); }).catch(function () {});
  }
  // Dik tutulunca yerel mac durur; Android'de dugme ekrani kendisi yatay yapar
  var dik = window.matchMedia('(orientation:portrait) and (hover:none) and (pointer:coarse)');
  function dikMi() { if (dik.matches && game && !game.net && !paused && !screen) togglePause(); if (dik.matches) release(); }
  if (dik.addEventListener) dik.addEventListener('change', dikMi); else if (dik.addListener) dik.addListener(dikMi);
  $('yatay').hidden = !(document.documentElement.requestFullscreen && window.screen.orientation && window.screen.orientation.lock);
  $('yatay').onclick = function () { if (document.fullscreenElement) screen_lock(); else fullscreen(); };
  function screen_lock() { var o = window.screen.orientation; if (o && o.lock) return o.lock('landscape').catch(function () {}); }

  /* ---- Acilis ---- */
  if (onSite) $('site').removeAttribute('target');
  newDemo(); show('home');
  var q = /[?&]oda=(\d{6})\b/.exec(location.search); if (q) { $('goJoin').click(); $('code').value = q[1]; keysOff(); }
  var ses = sess(); if (ses) { net.code = ses.code; connect(function () { net.sock.emit('resume', ses, function (r) { if (r.err) sess(null); else { entered(r); if (net.lobby) onLobby(net.lobby); } }); }); }
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('20px "Paytone One"'), document.fonts.load('20px "Paytone One"', 'İğş')]).then(function () { scene.bg = null; });
  window.__kafa = { get game() { return game; }, scene: scene };
  requestAnimationFrame(frame);
})();
