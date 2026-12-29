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
  { ad: 'Kafa Topu Turnuva', aciklama: 'Bilgisayara karşı oyna, oda aç ya da sınıfça turnuva yap. 5’e 5’e kadar, telefonda da çalışır.', adres: 'kafa-topu/', resim: 'kafa-topu/kapak.jpg', konu: 'Tarayıcı oyunu' },
  { ad: 'Anadolu Çiftliği', aciklama: 'Masaüstünün arka planında yaşayan 3B çiftlik. Ek, biç, hayvanlarına bak. Bilgisayara kurulur.', adres: 'anadolu-ciftligi/', resim: 'anadolu-ciftligi/kapak.jpg', konu: 'Windows oyunu (.exe)' },
  { ad: 'İyilik Şehri', aciklama: 'İstanbul’da iyilik yap, soruları çöz, puan toplayıp yeni semtler aç.', adres: 'https://effulgent-muffin-6b72e0.netlify.app/', resim: 'resim/iyilik-sehri.jpg', konu: 'Tarayıcı oyunu' },
  { ad: 'Ankara Bebesi', aciklama: 'Ankara’da dolmuş sür. Yolcuyu al, para üstünü hesapla, inecek olanı sağda bırak.', adres: 'https://cozy-mochi-88827a.netlify.app/', resim: 'resim/ankara-bebesi.jpg', konu: 'Tarayıcı oyunu' },
];
