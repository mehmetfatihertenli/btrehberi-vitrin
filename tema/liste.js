// Panelden eklenenleri ve icerik.js içindeki kayıtları listeler. Bu dosyayı değiştirmene gerek yok.
(() => {
  const ul = document.getElementById('kayitlar'), arac = document.getElementById('arac'), bos = document.getElementById('bos'), git = document.getElementById('listeye'), sabit = (window.ICERIK || []).filter((k) => k && k.ad && k.adres); ul.classList.add('karolu');
  const yap = (ad, metin, sinif) => { const e = document.createElement(ad); if (metin) e.textContent = metin; if (sinif) e.className = sinif; return e; };
  const kucuk = (s) => String(s || '').toLocaleLowerCase('tr');
  const satir = (k) => {
    const li = yap('li'), a = yap('a'); a.href = k.adres; if (!/^(https?:)?\/\//.test(k.adres) && /^[a-z][a-z0-9+.-]*:/i.test(k.adres)) return null;
    if (/^https?:/.test(k.adres)) { a.target = '_blank'; a.rel = 'noopener'; }
    { const c = yap('span', '', 'karo'); c.setAttribute('aria-hidden', 'true'); if (k.resim) { const g = yap('img'); g.alt = ''; g.width = 1280; g.height = 800; g.loading = 'lazy'; g.onerror = () => c.replaceChildren(yap('b', k.ad[0])); g.src = k.resim; c.append(g); } else c.append(yap('b', k.ad[0])); a.append(c); }
    a.append(yap('strong', k.ad)); if (k.aciklama) a.append(yap('small', k.aciklama));
    const t = k.tarih && new Date(k.tarih + 'T12:00'), ek = [k.konu, t && !isNaN(t) && t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(', '); if (ek) a.append(yap('span', ek, 'ek'));
    const i = yap('i'); i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'; a.append(i); li.append(a); return li;
  };
  const kur = (kayitlar) => {
  arac.replaceChildren(); bos.hidden = kayitlar.length > 0; git.hidden = !kayitlar.length; if (!kayitlar.length) return ul.replaceChildren();
  if (kayitlar.some((k) => k.tarih)) kayitlar.sort((a, b) => String(b.tarih || '').localeCompare(String(a.tarih || '')));
  const konular = [...new Set(kayitlar.map((k) => k.konu).filter(Boolean))]; let konu = '', ara = '';
  const ciz = () => {
    const s = kayitlar.filter((k) => (!konu || k.konu === konu) && (!ara || kucuk(k.ad + ' ' + (k.aciklama || '')).includes(ara)));
    ul.replaceChildren(...s.map(satir).filter(Boolean)); if (!s.length) ul.append(yap('li', 'Aramana uyan bir şey yok. Başka bir kelime dene.', 'bos'));
  };
  if (kayitlar.length > 8) { const g = yap('input'); g.type = 'search'; g.placeholder = 'Listede ara'; g.setAttribute('aria-label', 'Listede ara'); g.oninput = () => { ara = kucuk(g.value.trim()); ciz(); }; arac.append(g); }
  if (konular.length > 1) ['', ...konular].forEach((k) => { const b = yap('button', k || 'Hepsi'); b.type = 'button'; b.setAttribute('aria-pressed', String(!k)); b.onclick = () => { konu = k; arac.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); ciz(); }; arac.append(b); });
  ciz();
  };
  // Panel cevap vermezse icerik.js listesi görünür
  bos.hidden = true; git.hidden = !sabit.length; let tamam = 0; const yedek = () => { if (!tamam++) kur(sabit); };
  if (location.protocol === 'file:') return yedek();
  const bekle = setTimeout(yedek, 1500), kok = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '' : 'https://btrehberilab.com.tr';
  fetch(kok + '/api/liste/' + document.body.dataset.site).then((c) => { if (!c.ok) throw 0; return c.json(); }).then((v) => { clearTimeout(bekle); tamam++; kur([...v.kayitlar, ...sabit.filter((k) => !v.gizli.includes(k.adres))]); }).catch(() => { clearTimeout(bekle); yedek(); });
})();
