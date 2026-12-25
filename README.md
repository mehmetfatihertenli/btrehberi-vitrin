# BT Rehberi Lab ana sayfa

Yayın adresi: https://btrehberilab.com.tr/

Bu depo Cloudflare Workers ile yayınlanır. `main` dalına atılan her değişiklik siteye kendiliğinden yansır.
Cloudflare ayarı: derleme komutu boş, yayınlama komutu `npx wrangler deploy`, kök klasör `/`.

Alan adları `wrangler.jsonc` içinde yazılı: `btrehberilab.com.tr` ve `www.btrehberilab.com.tr`.

## Yönetim paneli

En kolay yol: https://btrehberilab.com.tr/panel/ adresine gir, bölümü seç, ekle. GitHub gerekmez.

## Video eklemek

`videolar/videolar.js` dosyasını aç, listenin başına bir satır ekle. Nasıl yazılacağı dosyanın üstünde anlatılıyor.

## Oyun eklemek

Oyunun klasörünü `oyunlar` içine at, `oyunlar/icerik.js` dosyasına bir satır ekle.

`tema` klasörü tasarımı taşır, silme.
