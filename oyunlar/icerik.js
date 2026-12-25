// Oyunlar sayfasındaki liste buradan gelir.
//
// Yeni bir şey eklemek için:
//   1. Dosyalarını bu klasörün içine bir klasör olarak at. Örnek: ornek-klasor/index.html
//   2. Aşağıdaki köşeli parantezin içine bir kayıt ekle:
//
//   { ad: 'Görünecek ad', aciklama: 'Kısa açıklama', adres: 'ornek-klasor/', konu: '7. sınıf' },
//
// ad ve adres zorunlu. aciklama, konu ve tarih ('2027-01-15') isteğe bağlı.
// Konu yazarsan listenin üstünde filtre düğmeleri çıkar. Tarih yazarsan en yeni kayıt başa gelir.
//
// Kartta resim çıksın istersen klasörüne kapak.jpg koy (1280x800) ve satıra ekle: resim: 'ornek-klasor/kapak.jpg'

window.ICERIK = [
  { ad: 'İyilik Şehri', aciklama: 'İstanbul’da iyilik yap, soruları çöz, puan toplayıp yeni semtler aç.', adres: 'https://effulgent-muffin-6b72e0.netlify.app/', resim: 'resim/iyilik-sehri.jpg' },
  { ad: 'Ankara Bebesi', aciklama: 'Ankara’da dolmuş sür. Yolcuyu al, para üstünü hesapla, inecek olanı sağda bırak.', adres: 'https://cozy-mochi-88827a.netlify.app/', resim: 'resim/ankara-bebesi.jpg' },
];
