// videolar.js içindeki kayıtları gösterir. Video ancak tıklanınca YouTube'dan yüklenir.
(() => {
  const uygun = (l) => l.filter((v) => v && v.ad && /^[\w-]{11}$/.test(v.kimlik)), sabit = uygun(window.VIDEOLAR || []); let hepsi = sabit; const ul = document.getElementById('videolar'), arac = document.getElementById('arac'), d = document.getElementById('oynatici'), yer = document.getElementById('ekran'), ad = document.getElementById('oad'), dis = document.getElementById('odis');
  const yap = (t, metin, sinif) => { const e = document.createElement(t); if (metin) e.textContent = metin; if (sinif) e.className = sinif; return e; };
  const oynat = (v) => {
    const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v.kimlik}?autoplay=1&rel=0&playsinline=1&hl=tr`; f.title = v.ad;
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    yer.replaceChildren(f); d.classList.toggle('yatay', !!v.yatay); ad.textContent = v.ad; dis.href = 'https://www.youtube.com/watch?v=' + v.kimlik; d.showModal();
  };
  d.addEventListener('close', () => yer.replaceChildren()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); document.getElementById('kapat').onclick = () => d.close();
  // Satranç dersleri, ardından bulmacalar: numara sırasıyla ve başta
  const sirala = (l) => { const no = (v) => { const m = v.ad.match(/^Satranç (dersi|bulmacası) (\d+)/); return m ? (m[1] === 'dersi' ? 0 : 1e6) + +m[2] : 0; }; return [...l.filter(no).sort((a, b) => no(a) - no(b)), ...l.filter((v) => !no(v))]; };
  const kart = (v) => {
    const li = yap('li'), b = yap('button'), k = yap('span', '', 'kapak'), r = new Image(); b.type = 'button'; r.alt = ''; r.loading = 'lazy'; r.width = v.yatay ? 640 : 405; r.height = v.yatay ? 360 : 720;
    r.onerror = () => { r.onerror = null; r.src = `https://i.ytimg.com/vi/${v.kimlik}/hqdefault.jpg`; }; r.src = v.resim || `kapak/${v.kimlik}.jpg`; k.append(r);
    const i = yap('i'); i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'; k.append(i);
    b.append(k, yap('strong', v.ad)); b.setAttribute('aria-label', v.ad + ', videoyu oynat'); b.onclick = () => oynat(v); li.append(b); return li;
  };
  const ciz = (konu) => { const s = hepsi.filter((v) => !konu || v.konu === konu); ul.replaceChildren(...[['Uzun videolar', s.filter((v) => v.yatay), 'yatay'], ['Kısa videolar', s.filter((v) => !v.yatay), '']].filter((x) => x[1].length).flatMap(([b, l, c]) => { const g = yap('ul', '', c); g.append(...l.map(kart)); return [yap('h2', b), g]; })); };
  const kur = () => {
  const konular = [...new Set(hepsi.map((v) => v.konu).filter(Boolean))];
  if (konular.length > 1) ['', ...konular].forEach((k) => { const b = yap('button', k || 'Hepsi'); b.type = 'button'; b.setAttribute('aria-pressed', String(!k)); b.onclick = () => { arac.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); ciz(k); }; arac.append(b); });
  ciz('');
  };
  let tamam = 0; const yedek = () => { if (!tamam++) kur(); }; if (location.protocol === 'file:') return yedek();
  const bekle = setTimeout(yedek, 1500);
  fetch('/api/liste/videolar').then((c) => { if (!c.ok) throw 0; return c.json(); }).then((v) => { clearTimeout(bekle); tamam++; const yeni = uygun(v.kayitlar), var_ = new Set([...v.gizli, ...yeni.map((k) => k.kimlik)]); hepsi = sirala([...yeni, ...sabit.filter((k) => !var_.has(k.kimlik))]); arac.replaceChildren(); kur(); }).catch(() => { clearTimeout(bekle); yedek(); });
})();
