// YouTube kanalındaki yeni videoları Videolar sayfasına kendiliğinden ekler. Cloudflare bunu 10 dakikada bir çalıştırır (wrangler.jsonc > triggers).
// Eklenen video panelde görünür: adı ve konusu oradan değişir, silinen video geri gelmez.
const KANAL = 'UCGUITMLs2AzlftHCSB2G7uw', KONU = [[/satranç/, 'Satranç'], [/yapay ?zek[aâ]/, 'Yapay zekâ'], [/iyilik ?şehri/, 'İyilik Şehri'], [/c\+\+/, 'C++'], [/meb-?kit|robotik|arduino/, 'Robotik kodlama'], [/matematik|geometri|olasılık/, 'Matematik'], [/#bilim\b|fizik|kimya|biyoloji|fen ?bilim/, 'Bilim'], [/scratch|mblock|python|kodlama/, 'Kodlama'], [/bilişim|teknoloji/, 'Bilişim']];
const coz = (s) => s.replace(/&(lt|gt|quot|apos|amp|#\d+);/g, (_, k) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[k] ?? String.fromCodePoint(+k.slice(1)));
export function akis(xml) {
  return [...xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map(([e]) => {
    const al = (r) => coz(e.match(r)?.[1] || ''), ham = al(/<title>([\s\S]*?)<\/title>/), kucuk = (ham + ' ' + al(/<media:description>([\s\S]*?)<\/media:description>/)).toLocaleLowerCase('tr');
    let ad = ham.replace(/\s*#[\p{L}\d_]+/gu, '').trim(); const s = ad.match(/^(.+?)\s*\|\s*Satranç (dersi|bulmacası) (\d+)/); if (s) ad = `Satranç ${s[2]} ${s[3]}: ${s[1].replace(', en iyi hamle hangisi? ', ', ')}`;
    return { kimlik: al(/<yt:videoId>([\w-]{11})<\/yt:videoId>/), ad: ad.slice(0, 100), konu: KONU.find(([r]) => r.test(kucuk))?.[1] || '', yatay: !/<link rel="alternate" href="[^"]*\/shorts\//.test(e), zaman: Date.parse(al(/<published>(.*?)<\/published>/)) || 0, pano: /sınıf panosu|pardus/.test(kucuk) };
  }).filter((v) => v.kimlik && v.ad);
}
export async function kanalCek(env, depo) {
  try {
    const c = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + KANAL, { signal: AbortSignal.timeout(20000) }); if (!c.ok) throw new Error('YouTube ' + c.status);
    const hepsi = akis(await c.text()); if (!hepsi.length) throw new Error('akış boş');
    const sabit = await (await env.ASSETS.fetch(new Request('https://btrehberilab.com.tr/videolar/videolar.js'))).text(); let n = 0;
    // Sınıf panosu videoları kendi sayfasında durur, buraya eklenmez
    for (const v of (await depo.kanalYeni(hepsi.filter((v) => !v.pano && !sabit.includes(v.kimlik)))).reverse()) {
      if (n >= 12) break; let g = null; // dik kapak bazen geç hazır olur: ilk altı saat beklenir
      for (const a of v.yatay ? ['maxresdefault', 'hqdefault'] : Date.now() - v.zaman < 216e5 ? ['oardefault'] : ['oardefault', 'hqdefault']) { const r = await fetch(`https://i.ytimg.com/vi/${v.kimlik}/${a}.jpg`); if (r.ok) { g = await r.arrayBuffer(); break; } await r.body?.cancel(); }
      if (!g || g.byteLength > 1048576) continue;
      const resim = `v-${crypto.randomUUID()}/kapak.jpg`; if (!(await depo.yaz(resim, 0, g))) throw new Error('yer yok');
      if (await depo.kanalEkle({ ad: v.ad, konu: v.konu, kimlik: v.kimlik, resim, ...(v.yatay ? { yatay: true } : {}) })) n++;
    }
    await depo.kanalNot({ zaman: Date.now(), tamam: true, eklenen: n });
  } catch (e) { console.error('kanal okunamadı', e.message); await depo.kanalNot({ zaman: Date.now(), tamam: false }); }
}
