// İletişim formu
(() => {
  const f = document.getElementById('mesajform'), d = document.getElementById('durum'), r = document.getElementById('kodresim'), g = f.querySelector('[type=submit]'); let no = '';
  const YAZI = { ad: 'Adını yaz.', eposta: 'E-posta adresini kontrol et. Cevabı oraya yazacağız.', mesaj: 'Mesajını yaz.', kod: 'Kod tutmadı ya da süresi doldu. Yeni kodu yaz.', sinir: 'Kısa sürede çok fazla deneme yapıldı. Bir saat sonra yeniden dene.', gonderim: 'Mesaj şu an gönderilemedi. Instagram’dan yazabilirsin.', istek: 'Mesaj gönderilemedi. Sayfayı yenileyip yeniden dene.' };
  const de = (m, tur) => { d.textContent = m; d.className = tur || ''; };
  const yenile = async () => { f.kod.value = ''; no = ''; try { const c = await fetch('/api/kod'), k = await c.json(); if (!k.no) throw new Error(k.hata); no = k.no; r.src = 'data:image/svg+xml,' + encodeURIComponent(k.resim); return true; } catch (e) { de(YAZI[e.message] || 'Doğrulama kodu yüklenemedi. Yenile düğmesine bas.', 'hata'); return false; } };
  document.getElementById('kodyenile').onclick = async () => { if (await yenile()) { de(''); f.kod.focus(); } };
  f.onsubmit = async (e) => {
    e.preventDefault(); f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
    const v = Object.fromEntries(new FormData(f)), bos = (h) => { const x = f[h]; de(YAZI[h] || YAZI.istek, 'hata'); if (x?.focus) { x.setAttribute('aria-invalid', 'true'); x.focus(); } };
    if (!v.ad.trim()) return bos('ad'); if (!f.eposta.validity.valid || !v.eposta) return bos('eposta'); if (v.mesaj.trim().length < 5) return bos('mesaj'); if (!v.kod.trim()) { bos('kod'); return de('Resimdeki kodu yaz.', 'hata'); }
    g.disabled = true; de('Gönderiliyor…');
    try { const c = await fetch('/api/mesaj', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...v, no }) }), k = await c.json(); if (k.tamam) { f.reset(); await yenile(); de('Mesajın gönderildi. Cevabı e-posta adresine yazacağız.', 'tamam'); } else { await yenile(); bos(k.hata); } } catch { de('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.', 'hata'); }
    g.disabled = false;
  };
  yenile();
})();
