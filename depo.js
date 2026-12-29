// Panelden eklenen kayıtlar ve dosyalar burada durur (Cloudflare Durable Object, SQLite).
import { DurableObject } from 'cloudflare:workers';
export const BOLUM = ['uygulamalar', 'sinifpanosu', 'yapayzeka', 'araclar', 'kodlama', 'oyunlar', 'videolar'];
const PARCA = 1048576, SINIR = 3e9;
const ozet = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, '0')).join('');

export class Depo extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.q = (s, ...a) => ctx.storage.sql.exec(s, ...a).toArray();
    this.q('CREATE TABLE IF NOT EXISTS kayit(id TEXT PRIMARY KEY, bolum TEXT, sira REAL, veri TEXT)');
    this.q('CREATE TABLE IF NOT EXISTS gizli(bolum TEXT, anahtar TEXT, PRIMARY KEY(bolum, anahtar))');
    this.q('CREATE TABLE IF NOT EXISTS dosya(yol TEXT, parca INTEGER, veri BLOB, zaman INTEGER, PRIMARY KEY(yol, parca))');
    this.q('CREATE TABLE IF NOT EXISTS kanal(kimlik TEXT PRIMARY KEY)');
    this.q('CREATE TABLE IF NOT EXISTS notlar(ad TEXT PRIMARY KEY, veri TEXT)');
    this.q('CREATE TABLE IF NOT EXISTS sayac(ad TEXT PRIMARY KEY, n INTEGER)');
    this.q('CREATE TABLE IF NOT EXISTS oturum(ozet TEXT PRIMARY KEY, son INTEGER)');
    this.q('CREATE TABLE IF NOT EXISTS giris(no TEXT PRIMARY KEY, ozet TEXT, son INTEGER, deneme INTEGER)');
  }
  // Giriş: tek kullanımlık kod e-postayla gider, burada yalnız özeti durur
  async girisBaslat(kod) { const n = Date.now(), no = crypto.randomUUID(); this.q('DELETE FROM giris WHERE son < ?', n); this.q('DELETE FROM oturum WHERE son < ?', n); this.q('INSERT INTO giris VALUES(?,?,?,0)', no, await ozet(no + kod), n + 6e5); return no; }
  girisIptal(no) { this.q('DELETE FROM giris WHERE no = ?', no); }
  async girisBitir(no, kod) {
    const o = await ozet(no + kod), g = this.q('SELECT * FROM giris WHERE no = ? AND son > ?', no, Date.now())[0]; if (!g || g.deneme >= 5) return null;
    if (g.ozet !== o) { this.q('UPDATE giris SET deneme = deneme + 1 WHERE no = ?', no); return null; }
    this.q('DELETE FROM giris'); const a = crypto.randomUUID() + crypto.randomUUID(); this.q('INSERT INTO oturum VALUES(?,?)', await ozet(a), Date.now() + 2592e6); return a;
  }
  async oturumVar(a) { return !!a && this.q('SELECT 1 FROM oturum WHERE ozet = ? AND son > ?', await ozet(a), Date.now()).length > 0; }
  oturumlariKapat() { this.q('DELETE FROM oturum'); }

  // Ziyaretçi sayacı: yalnız sayılar durur. ad = 'toplam' ya da gün ('2026-12-27')
  ziyaret(gun, yeniKisi, yeniGun) {
    for (const ad of [yeniKisi && 'toplam', yeniGun && gun]) if (ad) this.q('INSERT INTO sayac VALUES(?,1) ON CONFLICT(ad) DO UPDATE SET n = n + 1', ad);
    const n = (ad) => this.q('SELECT n FROM sayac WHERE ad = ?', ad)[0]?.n ?? 0; return { toplam: n('toplam'), bugun: n(gun) };
  }

  // YouTube'dan kendiliğinden gelen videolar. kanal tablosu, silinen video geri gelmesin diye eklenenleri hatırlar
  kanalYeni(l) { const var_ = new Set([...this.q('SELECT kimlik FROM kanal').map((k) => k.kimlik), ...this.liste('videolar').kayitlar.map((k) => k.kimlik)]); return l.filter((v) => !var_.has(v.kimlik)); }
  kanalEkle(v) { if (!this.kanalYeni([v]).length) return false; this.q('INSERT INTO kanal VALUES(?)', v.kimlik); this.kaydet('videolar', null, v); return true; }
  kanalNot(v) { this.q("INSERT OR REPLACE INTO notlar VALUES('kanal', ?)", JSON.stringify(v)); }
  kanalDurum() { const n = this.q("SELECT veri FROM notlar WHERE ad = 'kanal'")[0]; return n ? JSON.parse(n.veri) : null; }

  liste(bolum) { return { kayitlar: this.q('SELECT id, veri FROM kayit WHERE bolum = ? ORDER BY sira', bolum).map((k) => ({ id: k.id, ...JSON.parse(k.veri) })), gizli: this.q('SELECT anahtar FROM gizli WHERE bolum = ?', bolum).map((g) => g.anahtar) }; }
  kaydet(bolum, id, veri) {
    const eski = id && this.q('SELECT veri FROM kayit WHERE id = ? AND bolum = ?', id, bolum)[0];
    if (eski) { this.q('UPDATE kayit SET veri = ? WHERE id = ?', JSON.stringify(veri), id); this.temizle(JSON.parse(eski.veri), veri); return id; }
    if (id) return null; id = crypto.randomUUID(); const e = this.q('SELECT MIN(sira) AS s FROM kayit WHERE bolum = ?', bolum)[0].s; this.q('INSERT INTO kayit VALUES(?,?,?,?)', id, bolum, (e ?? 0) - 1, JSON.stringify(veri)); return id;
  }
  sil(bolum, id) { const k = this.q('SELECT veri FROM kayit WHERE id = ? AND bolum = ?', id, bolum)[0]; if (!k) return; this.q('DELETE FROM kayit WHERE id = ?', id); this.temizle(JSON.parse(k.veri), {}); }
  gizle(bolum, anahtar, gizli) { this.q(gizli ? 'INSERT OR IGNORE INTO gizli VALUES(?,?)' : 'DELETE FROM gizli WHERE bolum = ? AND anahtar = ?', bolum, anahtar); }
  sirala(bolum, idler) { idler.forEach((id, i) => this.q('UPDATE kayit SET sira = ? WHERE id = ? AND bolum = ?', i, id, bolum)); }

  // Dosyalar: her yükleme kendi klasöründe. Kayıttan çıkan klasör silinir
  klasor(v) { return [v.dosya, v.resim].filter((x) => /^[a-z0-9-]{8,}\//.test(x || '')).map((x) => x.split('/')[0]); }
  temizle(eski, yeni) { const kal = this.klasor(yeni); for (const k of this.klasor(eski)) if (!kal.includes(k)) this.q('DELETE FROM dosya WHERE yol >= ? AND yol < ?', k + '/', k + '0'); }
  supur() { const kul = new Set(this.q('SELECT veri FROM kayit').flatMap((k) => this.klasor(JSON.parse(k.veri)))); for (const { k } of this.q("SELECT substr(yol, 1, instr(yol, '/') - 1) AS k, MAX(zaman) AS z FROM dosya GROUP BY k HAVING z < ?", Date.now() - 864e5)) if (!kul.has(k)) this.q('DELETE FROM dosya WHERE yol >= ? AND yol < ?', k + '/', k + '0'); }
  yaz(yol, parca, veri) { if (!parca && !this.q('SELECT 1 FROM dosya WHERE yol >= ? AND yol < ? LIMIT 1', yol.split('/')[0] + '/', yol.split('/')[0] + '0').length) this.supur(); if (veri.byteLength > PARCA || this.ctx.storage.sql.databaseSize > SINIR) return false; this.q('INSERT OR REPLACE INTO dosya VALUES(?,?,?,?)', yol, parca, veri, Date.now()); return true; }
  boy(yol) { const r = this.q('SELECT COUNT(*) AS n, SUM(length(veri)) AS b FROM dosya WHERE yol = ?', yol)[0]; return r.n ? r : null; }
  oku(yol, parca) { return this.q('SELECT veri FROM dosya WHERE yol = ? AND parca = ?', yol, parca)[0]?.veri ?? null; }
}
