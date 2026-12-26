# Rinascita 🌱

*Atıklarına yeni bir hayat ver · Dai nuova vita ai tuoi rifiuti · Give your waste a new life*

"Rinascita" İtalyancada "yeniden doğuş" demek (okunuşu: ri-na-şi-ta). Uygulama, Braungart ve McDonough'un *Cradle to Cradle* (Beşikten Beşiğe, 2002) kitabındaki fikirden ilham alır: bir ürünün ömrü bittiğinde çöpe değil, yeni bir şeyin "beşiğine" gitmesi.

Ürününü okut; ambalajın karbon etkisini, bulunduğun ülkede hangi kutuya atılacağını ve yakındaki geri dönüşüm noktalarını öğren. Bir şeyi geri dönüştürdüğünde bir orman canlısı çıkıp teşekkür eder ve sana yeni bir bilgi kartı getirir.

## Dosyalar
- `index.html` – uygulamanın iskeleti
- `style.css` – görünüm
- `app.js` – uygulama mantığı (tarama, cüzdan, rozetler, orman canlıları, bilgi kartları, ülke rehberi, harita)
- `data.js` – tüm veriler ve metinler (karbon değerleri, ülkeler, bilgi kartları, canlılar, rozetler, TR/EN/IT çeviriler). Her bilginin kaynağı yanında yazılı.
- `manifest.webmanifest`, `sw.js`, ikon dosyaları – telefona yüklenebilir uygulama (PWA) dosyaları

## Çalıştırma
- Bilgisayarda: klasörü VS Code'da aç, `index.html` → sağ tık → Open with Live Server.
- Telefonda: tüm dosyaları GitHub deposuna yükle, GitHub Pages'i aç, linki telefonda aç. Chrome menüsünden "Uygulamayı yükle" ya da Safari'de "Ana Ekrana Ekle" de.

## Güncelleme
Kodu değiştirince `sw.js` içindeki `SURUM` değerini ve `index.html` ile `sw.js` içindeki `?v=` sayılarını birlikte artır, yoksa eski sürüm görünmeye devam eder.

## Veri kaynakları
- Karbon: UK DESNZ & Defra, GHG conversion factors 2026 (Material use)
- Ürünler: Open Food Facts
- Tahmini PET şişe, kapak ve etiket ağırlıkları: Open Food Facts'te ölçülmüş ağırlıkların ortancası (26 Aralık 2026)
- Harita: OpenStreetMap / Overpass API
- Ülke bilgileri: `data.js` içinde her maddenin yanındaki linkler (Aralık 2026 itibarıyla)

## Dosyalar
- `data.js`: veriler ve TR/EN/IT metinler · `diller.js`: Almanca ve İspanyolca · `app.js`: uygulama mantığı
- Yeni kural eklerken `source` alanına resmî bağlantıyı yaz; kaynağı olmayan kural gösterilmez.

## Telif / Copyright
© 2026 Nuri Oğulcan Yüksel. Tüm hakları saklıdır. Bu depo herkese açıktır ama **açık kaynak değildir**: kod, tasarım, metinler ve ikonlar izinsiz kopyalanamaz, değiştirilemez, başka bir projede veya ödevde kullanılamaz. Ayrıntılar için [LICENSE](LICENSE) dosyasına bak.

© 2026 Nuri Oğulcan Yüksel. All rights reserved. This repository is public but **not open source**. See [LICENSE](LICENSE).
