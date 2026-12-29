// Sitenin sunucu tarafı: iletişim formu, yönetim paneli ve panelden yüklenen dosyalar.
// İletişim mesajı e-posta olarak gider, burada saklanmaz.
// Alıcı adresi burada yazmaz: Cloudflare'de btrehberi-vitrin > Settings > Variables içindeki ALICI değeridir.
import { DurableObject } from 'cloudflare:workers';
import { EmailMessage } from 'cloudflare:email';
import { Depo, BOLUM } from './depo.js';
import { kanalCek } from './kanal.js';
export { Depo };

const HARF = { 2: 'e1118fv', 3: 'e11611e', 4: '26af222', 6: 'e88e99e', 9: 'e99711e', A: '699f999', C: '788888f7', E: 'f88e88f', F: 'f88e888', H: '999f999', K: '9acca99', L: '888888f', P: 'e99e888', T: 'f444444', U: '9999996', X: '9966699', Y: '9996222' };
HARF[2] = 'e11688f'; HARF.C = '7888887';
const SEC = Object.keys(HARF), RENK = ['#2f594e', '#b4461f', '#29343a', '#8a6414', '#2f6680'], KONU = ['Genel', 'Uygulamalar', 'Videolar', 'Hata bildirimi', 'Öneri'];
const rast = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const cevap = (veri, status = 200) => Response.json(veri, { status, headers: { 'cache-control': 'no-store' } });

function resim(kod) {
  let s = ''; [...kod].forEach((h, i) => { const x0 = 16 + i * 38 + rast(6), y0 = 10 + rast(12), a = rast(24) - 12; let k = ''; [...HARF[h]].forEach((d, y) => { for (let x = 0; x < 4; x++) if (parseInt(d, 16) & (8 >> x)) k += `M${x * 6} ${y * 6}h6v6h-6z`; }); s += `<path fill="${RENK[rast(RENK.length)]}" transform="translate(${x0} ${y0}) rotate(${a} 12 21)" d="${k}"/>`; });
  for (let i = 0; i < 5; i++) s += `<path stroke="${RENK[rast(5)]}" stroke-width="1.5" opacity=".55" d="M${rast(60)} ${rast(66)}L${150 + rast(60)} ${rast(66)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 212 66">${s}</svg>`;
}

// Doğrulama kodları ve gönderim sınırı. Kayıtlar bir saat sonra silinir.
export class Koruma extends DurableObject {
  async say(anahtar, sinir, sure) {
    const n = Date.now(), k = (await this.ctx.storage.get(anahtar)) || { n: 0, s: n + sure }; if (k.s < n) { k.n = 0; k.s = n + sure; }
    k.n++; await this.ctx.storage.put(anahtar, k); if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(n + 36e5); return k.n <= sinir;
  }
  async yeni(ip) {
    if (!(await this.say('k:' + ip, 200, 36e5))) return null;
    const kod = Array.from({ length: 5 }, () => SEC[rast(SEC.length)]).join(''), no = crypto.randomUUID(); await this.ctx.storage.put('d:' + no, { kod, s: Date.now() + 18e5 }); return { no, kod };
  }
  async dogrula(no, kod) { const a = 'd:' + no, k = await this.ctx.storage.get(a); if (k) await this.ctx.storage.delete(a); return !!k && k.s > Date.now() && k.kod === kod; }
  async gonderebilir(ip) { return (await this.say('m:' + ip, 20, 36e5)) && (await this.say('hepsi', 100, 36e5)); }
  async alarm() { const n = Date.now(), sil = []; let kalan = 0; for (const [a, k] of await this.ctx.storage.list()) k.s < n ? sil.push(a) : kalan++; for (let i = 0; i < sil.length; i += 128) await this.ctx.storage.delete(sil.slice(i, i + 128)); if (kalan) await this.ctx.storage.setAlarm(n + 36e5); }
}

const b64 = (s) => { let r = ''; for (const b of new TextEncoder().encode(s)) r += String.fromCharCode(b); return btoa(r); };
const baslik = (s) => { const p = []; let c = ''; for (const h of s) { if (new TextEncoder().encode(c + h).length > 42) { p.push(c); c = ''; } c += h; } p.push(c); return p.map((x) => `=?UTF-8?B?${b64(x)}?=`).join('\r\n '); };
const KIMDEN = 'iletisim@btrehberilab.com.tr';
const mail = (kime, konu, govde, ek = []) => [`From: ${baslik('BT Rehberi Lab')} <${KIMDEN}>`, `To: <${kime}>`, ...ek, `Subject: ${baslik(konu)}`, `Date: ${new Date().toUTCString()}`, `Message-ID: <${crypto.randomUUID()}@btrehberilab.com.tr>`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(govde).replace(/.{76}/g, '$&\r\n'), ''].join('\r\n');
const yolla = (env, m) => env.POSTA.send(new EmailMessage(KIMDEN, env.ALICI, m));
const posta = ({ kime, ad, eposta, konu, mesaj }) => {
  const govde = `Ad soyad: ${ad}\nE-posta: ${eposta}\nKonu: ${konu}\n\n${mesaj}\n\n--\nbtrehberilab.com.tr iletişim formundan geldi. Yanıtla dersen cevabın ${eposta} adresine gider.\n`;
  return mail(kime, `[${konu}] ${ad}`, govde, [`Reply-To: <${eposta}>`]);
};

// ── Panel ──
const TUR = { html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', txt: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8', xml: 'text/xml', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', wasm: 'application/wasm', pdf: 'application/pdf', glb: 'model/gltf-binary', gltf: 'model/gltf+json' };
const YOL = /^[a-z0-9-]{8,60}\/[^\\\0]{1,300}$/, PARCA = 1048576;
const dosyaAdres = (u, yol = '') => (u.hostname === 'localhost' || u.hostname === '127.0.0.1' ? u.origin : 'https://dosya.btrehberilab.com.tr') + '/d/' + yol.split('/').map(encodeURIComponent).join('/');
async function dosyaVer(istek, u, depo) {
  if (istek.method !== 'GET' && istek.method !== 'HEAD') return new Response('', { status: 405 });
  let yol; try { yol = decodeURIComponent(u.pathname.slice(3)).normalize('NFC'); } catch { return new Response('', { status: 400 }); } if (/^[a-z0-9-]+$/.test(yol)) return Response.redirect(u.origin + u.pathname + '/' + u.search, 301); if (yol.endsWith('/')) yol += 'index.html';
  const b = await depo.boy(yol); if (!b) return new Response('Dosya bulunamadı', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const sik = yol.match(/\.(gz|br)$/)?.[1], uz = (sik ? yol.slice(0, -3) : yol).split('.').pop().toLowerCase(), h = { 'content-type': TUR[uz] || 'application/octet-stream', 'cache-control': uz === 'html' ? 'public, max-age=60' : 'public, max-age=86400', 'x-content-type-options': 'nosniff', 'accept-ranges': 'bytes', 'access-control-allow-origin': '*', 'x-robots-tag': 'noindex' }; if (sik) h['content-encoding'] = sik === 'gz' ? 'gzip' : 'br';
  let bas = 0, son = b.b - 1, durum = 200; const a = !sik && (istek.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/); if (a && (a[1] || a[2])) { if (a[1]) { bas = +a[1]; if (a[2]) son = Math.min(son, +a[2]); } else bas = Math.max(0, b.b - +a[2]); if (bas > son) return new Response('', { status: 416, headers: { 'content-range': `bytes */${b.b}` } }); durum = 206; h['content-range'] = `bytes ${bas}-${son}/${b.b}`; }
  h['content-length'] = String(son - bas + 1); if (istek.method === 'HEAD') return new Response(null, { status: durum, headers: h });
  let i = Math.floor(bas / PARCA); const akis = new ReadableStream({ async pull(k) { if (i * PARCA > son) return k.close(); const v = await depo.oku(yol, i); if (!v) return k.error(new Error('eksik parça')); const o = i++ * PARCA; k.enqueue(new Uint8Array(v).subarray(Math.max(0, bas - o), Math.min(v.byteLength, son - o + 1))); } });
  return new Response(akis, { status: durum, headers: h, ...(sik ? { encodeBody: 'manual' } : {}) });
}
const metin = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : ''), web = (v) => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href.slice(0, 600) : ''; } catch { return ''; } };
function suz(bolum, v) {
  const k = { ad: metin(v?.ad, 100), konu: metin(v?.konu, 40) }; if (!k.ad) return null; if (YOL.test(v.resim || '')) k.resim = v.resim; else if (web(v.resim)) k.resim = web(v.resim); if (metin(v.yerine, 600)) k.yerine = metin(v.yerine, 600);
  if (bolum === 'videolar') { if (!/^[\w-]{11}$/.test(v.kimlik || '')) return null; k.kimlik = v.kimlik; if (v.yatay) k.yatay = true; return k; }
  k.aciklama = metin(v.aciklama, 300); if (YOL.test(v.dosya || '')) k.dosya = v.dosya; else if (!(k.adres = web(v.adres))) return null; return k;
}
const ACIK = { 'access-control-allow-origin': '*', 'cache-control': 'no-cache' };
async function panel(istek, env, u, ip, koruma, depo) {
  const p = u.pathname.slice(11), cerez = (istek.headers.get('cookie') || '').match(/(?:^|; )__Host-panel=([\w-]+)/)?.[1], cerezYaz = (d, s) => ({ 'cache-control': 'no-store', 'set-cookie': `__Host-panel=${d}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${s}` });
  if (istek.method !== 'GET' && istek.headers.get('origin') !== u.origin) return cevap({ hata: 'istek' }, 403);
  const oku = async () => { const t = await istek.text(); if (t.length > 50000) throw new Error('uzun'); return JSON.parse(t); };
  if (p === 'giris' && istek.method === 'POST') {
    if (!(await koruma.say('g:' + ip, 6, 36e5)) || !(await koruma.say('g', 15, 36e5))) return cevap({ hata: 'sinir' }, 429); if (!env.ALICI) return cevap({ hata: 'gonderim' }, 503);
    const kod = String(rast(1e6)).padStart(6, '0'), no = await depo.girisBaslat(kod);
    try { await yolla(env, mail(env.ALICI, `Giriş kodun: ${kod}`, `BT Rehberi Lab yönetim paneli için giriş kodun: ${kod}\n\nKod 10 dakika geçerli. Bu isteği sen yapmadıysan bir şey yapmana gerek yok, kodu kimseyle paylaşma.\n`)); } catch (e) { console.error('kod gitmedi', e.message); await depo.girisIptal(no); return cevap({ hata: 'gonderim' }, 502); } return cevap({ no });
  }
  if (p === 'kod' && istek.method === 'POST') { if (!(await koruma.say('o:' + ip, 30, 36e5))) return cevap({ hata: 'sinir' }, 429); const g = await oku(), a = await depo.girisBitir(metin(g.no, 40), metin(g.kod, 6)); return a ? Response.json({ tamam: true }, { headers: cerezYaz(a, 2592000) }) : cevap({ hata: 'kod' }, 400); }
  if (!(await depo.oturumVar(cerez))) return cevap({ hata: 'giris' }, 401);
  if (p === 'ben') return cevap({ tamam: true });
  if (p === 'cikis' && istek.method === 'POST') { await depo.oturumlariKapat(); return Response.json({ tamam: true }, { headers: cerezYaz('', 0) }); }
  if (p.startsWith('liste/') && BOLUM.includes(p.slice(6))) return cevap({ ...(await depo.liste(p.slice(6))), dosyalar: dosyaAdres(u) });
  if (p === 'dosya' && istek.method === 'PUT') { const yol = (u.searchParams.get('yol') || '').normalize('NFC'), n = Number(u.searchParams.get('parca')); if (!YOL.test(yol) || yol.split('/').some((x) => x === '..' || x === '.' || !x) || !Number.isInteger(n) || n < 0 || n > 300 || Number(istek.headers.get('content-length') || 0) > PARCA) return cevap({ hata: 'dosya' }, 400); return (await depo.yaz(yol, n, await istek.arrayBuffer())) ? cevap({ tamam: true }) : cevap({ hata: 'yer' }, 507); }
  if (istek.method !== 'POST') return cevap({ hata: 'yok' }, 404); const g = await oku();
  if (p === 'video') {
    const kimlik = metin(g.kimlik, 11); if (!/^[\w-]{11}$/.test(kimlik)) return cevap({ hata: 'video' }, 400); const c = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent((g.kisa ? 'https://www.youtube.com/shorts/' : 'https://www.youtube.com/watch?v=') + kimlik)}`); if (!c.ok) return cevap({ hata: 'video' }, 404); const b = await c.json();
    const dik = g.kisa || b.height > b.width; let resim = ''; for (const ad of dik ? ['oardefault', 'hqdefault'] : ['maxresdefault', 'hqdefault']) { const r = await fetch(`https://i.ytimg.com/vi/${kimlik}/${ad}.jpg`); if (r.ok) { const v = await r.arrayBuffer(), yol = `v-${crypto.randomUUID()}/kapak.jpg`; if (v.byteLength <= PARCA && (await depo.yaz(yol, 0, v))) { resim = yol; break; } } }
    return cevap({ ad: metin(b.title, 100), yatay: !dik, resim });
  }
  if (!BOLUM.includes(g.bolum)) return cevap({ hata: 'bolum' }, 400);
  if (p === 'kayit') { const v = suz(g.bolum, g.veri); if (!v) return cevap({ hata: 'eksik' }, 400); const id = await depo.kaydet(g.bolum, metin(g.id, 40), v); if (!id) return cevap({ hata: 'yok' }, 404); if (v.yerine) await depo.gizle(g.bolum, v.yerine, true); return cevap({ id }); }
  if (p === 'sil') { await depo.sil(g.bolum, metin(g.id, 40)); return cevap({ tamam: true }); }
  if (p === 'gizle') { await depo.gizle(g.bolum, metin(g.anahtar, 600), !!g.gizli); return cevap({ tamam: true }); }
  if (p === 'sirala' && Array.isArray(g.idler)) { await depo.sirala(g.bolum, g.idler.filter((x) => typeof x === 'string').slice(0, 500)); return cevap({ tamam: true }); }
  return cevap({ hata: 'yok' }, 404);
}

// Cloudflare tek dosyada 25 MB'a izin veriyor. Büyük kurulum dosyaları parçalı durur, burada birleşip iner.
const INDIR = { 'AnadoluCiftligi-Kurulum-v1.15.exe': { yol: '/oyunlar/anadolu-ciftligi/v1.15.parca', parca: 11, boy: 86806729 } };
const indir = (istek, u, env, ctx) => {
  const ad = u.pathname.split('/').pop(), d = Object.hasOwn(INDIR, ad) && INDIR[ad]; if (!d) return new Response('Dosya yok', { status: 404 }); if (istek.method !== 'GET' && istek.method !== 'HEAD') return new Response(null, { status: 405 });
  const h = { 'Content-Type': 'application/octet-stream', 'Content-Length': String(d.boy), 'Content-Disposition': `attachment; filename="${ad}"`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400' }; if (istek.method === 'HEAD') return new Response(null, { headers: h });
  const { readable, writable } = new FixedLengthStream(d.boy);
  ctx.waitUntil((async () => { try { for (let i = 0; i < d.parca; i++) { const r = await env.ASSETS.fetch(new Request(new URL(d.yol + i, u.origin))); if (!r.ok) throw new Error('parça ' + i); await r.body.pipeTo(writable, { preventClose: true }); } await writable.close(); } catch (e) { await writable.abort(e).catch(() => {}); } })());
  return new Response(readable, { headers: h });
};

// Ziyaretçi sayacı. Çerezde kimlik yok, yalnız son ziyaret günü yazar. İlk istek çerezi koyar, ikinci istek sayar: çerezi kapalı tarayıcı her sayfada yeniden sayılmaz.
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python/i, YEREL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
async function ziyaret(istek, u, ip, koruma, depo) {
  if (istek.method !== 'POST') return cevap({ hata: 'yok' }, 404);
  const o = istek.headers.get('origin') || '', yerel = YEREL.test(u.origin); if (!(yerel ? YEREL : /^https:\/\/((www|uygulamalar|sinifpanosu|yapayzeka|araclar|kodlama)\.)?btrehberilab\.com\.tr$/).test(o)) return cevap({ hata: 'istek' }, 403);
  const gun = new Date(Date.now() + 108e5).toISOString().slice(0, 10), son = (istek.headers.get('cookie') || '').match(/(?:^|; )ziyaret=([\w-]+)/)?.[1], h = { 'cache-control': 'no-store', 'access-control-allow-origin': o, 'access-control-allow-credentials': 'true', vary: 'Origin' };
  const yaz = (d) => { h['set-cookie'] = `ziyaret=${d}; Path=/;${yerel ? '' : ' Domain=btrehberilab.com.tr; Secure;'} HttpOnly; SameSite=Lax; Max-Age=34560000`; };
  let kisi = false, yeniGun = false;
  if (!BOT.test(istek.headers.get('user-agent') || 'bot')) {
    if (!son) { yaz('yeni'); return Response.json({ tekrar: true }, { headers: h }); }
    if (son !== gun && (await koruma.say('z:' + ip, 1000, 36e5))) { kisi = son === 'yeni'; yeniGun = true; yaz(gun); }
  }
  return Response.json(await depo.ziyaret(gun, kisi, yeniGun), { headers: h });
}

// Kafa Topu Turnuva odaları Render'daki oyun sunucusunda çalışır. Bağlantı buradan geçer ki okul ağı yalnız bu siteyi görsün.
// Yalnız WebSocket geçirilir (bağlantı başına tek istek); çerezler oyun sunucusuna gönderilmez.
const KAFA = 'https://kafa-topu-turnuva.onrender.com', KAFAYOL = '/oyunlar/kafa-topu/baglan/';
const kafaTopu = (istek, u) => {
  if (u.pathname === KAFAYOL + 'saglik' && istek.method === 'GET') return fetch(KAFA + '/saglik').then((r) => new Response(null, { status: r.ok ? 204 : 502, headers: { 'cache-control': 'no-store' } })).catch(() => new Response(null, { status: 502 }));
  if (u.pathname !== KAFAYOL) return new Response(null, { status: 404 });
  if ((istek.headers.get('upgrade') || '').toLowerCase() !== 'websocket') return new Response(null, { status: 426 });
  if (istek.headers.get('origin') !== u.origin) return new Response(null, { status: 403 });
  return fetch(KAFA + '/socket.io/' + u.search, { headers: { Upgrade: 'websocket', Origin: u.origin } });
};

export default {
  async scheduled(olay, env, ctx) { ctx.waitUntil(kanalCek(env, env.DEPO.get(env.DEPO.idFromName('tek')))); },
  async fetch(istek, env, ctx) {
    const u = new URL(istek.url); if (u.pathname.startsWith('/oyunlar/indir/')) return indir(istek, u, env, ctx); if (u.pathname.startsWith(KAFAYOL)) return kafaTopu(istek, u);
    const depo = env.DEPO.get(env.DEPO.idFromName('tek')), dosyaMi = u.hostname.startsWith('dosya.');
    if (u.pathname.startsWith('/d/')) return dosyaMi || u.hostname === 'localhost' || u.hostname === '127.0.0.1' ? dosyaVer(istek, u, depo) : Response.redirect('https://dosya.btrehberilab.com.tr' + u.pathname + u.search, 302);
    if (dosyaMi && u.pathname.startsWith('/api/')) return cevap({ hata: 'yok' }, 404); if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(istek);
    const ip = istek.headers.get('cf-connecting-ip') || '-', koruma = env.KORUMA.get(env.KORUMA.idFromName('tek'));
    if (u.pathname === '/api/ziyaret') return ziyaret(istek, u, ip, koruma, depo);
    const lb = u.pathname.match(/^\/api\/liste\/(\w+)$/)?.[1]; if (lb && BOLUM.includes(lb)) { const l = await depo.liste(lb), a = (y) => dosyaAdres(u, y); return Response.json({ ...(lb === 'videolar' ? { kanal: await depo.kanalDurum() } : {}), gizli: l.gizli, kayitlar: l.kayitlar.map(({ id, dosya, resim, yerine, ...k }) => ({ ...k, ...(dosya ? { adres: a(dosya.replace(/index\.html$/, '')) } : {}), ...(resim ? { resim: resim.startsWith('http') ? resim : a(resim) } : {}) })) }, { headers: ACIK }); }
    if (u.pathname.startsWith('/api/panel/')) { try { return await panel(istek, env, u, ip, koruma, depo); } catch (e) { console.error(e.message); return cevap({ hata: 'istek' }, 400); } }
    if (u.pathname === '/api/kod' && istek.method === 'GET') { const k = await koruma.yeni(ip); return k ? cevap({ no: k.no, resim: resim(k.kod) }) : cevap({ hata: 'sinir' }, 429); }
    if (u.pathname !== '/api/mesaj' || istek.method !== 'POST') return cevap({ hata: 'yok' }, 404);
    if (istek.headers.get('origin') !== u.origin || Number(istek.headers.get('content-length') || 0) > 20000) return cevap({ hata: 'istek' }, 400);
    let g; try { const t = await istek.text(); if (t.length > 20000) throw 0; g = JSON.parse(t); } catch { return cevap({ hata: 'istek' }, 400); }
    const al = (k, n) => (typeof g?.[k] === 'string' ? g[k].trim().slice(0, n) : ''), ad = al('ad', 80).replace(/[\r\n\t]+/g, ' '), eposta = al('eposta', 160), mesaj = al('mesaj', 4000), konu = KONU.includes(g?.konu) ? g.konu : 'Genel';
    if (!ad) return cevap({ hata: 'ad' }, 400); if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(eposta)) return cevap({ hata: 'eposta' }, 400); if (mesaj.length < 5) return cevap({ hata: 'mesaj' }, 400);
    if (!(await koruma.dogrula(al('no', 40), al('kod', 10).toUpperCase().replace(/İ/g, 'I')))) return cevap({ hata: 'kod' }, 400);
    if (!(await koruma.gonderebilir(ip))) return cevap({ hata: 'sinir' }, 429);
    if (!env.ALICI) return cevap({ hata: 'gonderim' }, 503);
    try { await yolla(env, posta({ kime: env.ALICI, ad, eposta, konu, mesaj })); } catch (e) { console.error('posta gitmedi', e.message); return cevap({ hata: 'gonderim' }, 502); }
    return cevap({ tamam: true });
  },
};
