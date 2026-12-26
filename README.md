# Rinascita 🌱

**Scan a product. See which bin each part of its packaging goes in, and what the packaging costs in carbon.**

[Open the app](https://nuriogulcanyuksel.github.io/Rinascita/) · works in the browser, nothing to install · [Türkçe](#türkçe)

![Two app screens: bins for each part of a water bottle in Milan, and a learning mode question](ekran.webp)

*Rinascita* is Italian for "rebirth". The idea comes from *Cradle to Cradle* (Braungart & McDonough, 2002): at the end of its life, a package should become the start of something new.

## The problem

Sorting rules change with the material, the country and even the city. In Milan a plastic bottle goes in a transparent yellow bag together with metal; in Çankaya, Ankara, it goes in a blue container. One package can also have parts that belong in different bins.

## What it does

- **Reads the barcode** with the phone or computer camera, from a photo, or typed in.
- **Splits the packaging into parts** (bottle, cap, label) and gives the bin for each one.
- **Follows local rules:** Italy, Türkiye, Germany and Spain, plus city rules for Milan and Çankaya.
- **Shows the carbon footprint** of making the packaging from new or recycled material.
- **Learning mode (optional):** you guess the bin first, then see the answer. Results can be exported as CSV.
- **Compares products** and looks for alternatives with lower-impact packaging.
- **Speaks five languages:** English, Italian, Turkish, German and Spanish.

## No source, no number

| Data | Source |
| --- | --- |
| Products and packaging | [Open Food Facts](https://world.openfoodfacts.org) |
| Emission factors | [UK government (DESNZ) conversion factors 2026](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026), "Material use" |
| Milan rules | [AMSA](https://www.amsa.it/it/milano/servizi/raccolta-differenziata) |
| Çankaya rules | [Çankaya Municipality](https://www.cankaya.bel.tr/sayfalar/sifir-atik) |
| Recycling points | OpenStreetMap |

If a packaging weight is missing, the app can estimate it for common water and soda bottles, using the median of bottles weighed in Open Food Facts. Estimates are always labelled. If there is no reliable value, the app says so and shows no total.

**Known limits:** emission factors are UK averages, not measurements of a specific product. Product data is entered by volunteers. City rules cover two cities so far.

## How it is built

Plain HTML, CSS and JavaScript with no framework and no server. It is a progressive web app: it can be added to the home screen, and the interface opens offline. User data stays on the device.

| File | Role |
| --- | --- |
| `app.js` | Scanning, results, learning mode, comparison, wallet |
| `data.js` | Rules, factors, sources, and TR/EN/IT texts |
| `diller.js` | German and Spanish |
| `sw.js` | Offline cache |

The checks in `testler/` open the app in a real browser. They read a barcode through a simulated camera, try hostile product data and damaged backups, and check all five languages, dark mode and offline use:

```
pip install playwright pillow && python3 testler/testler.py
```

To run it locally, serve the folder (for example `python3 -m http.server`) and open `index.html`.

## About

Made by Nuri Oğulcan Yüksel, a student of Computer Education and Instructional Technology.

## Türkçe

Ürününü okut; ambalajının her parçasının bulunduğun ülkede ve şehirde hangi kutuya gittiğini ve karbon etkisini öğren. Uygulama telefonun diline göre açılır, sağ üstten değiştirilebilir.

**Kodu güncellerken:** `sw.js` içindeki `SURUM` değerini ve `index.html` ile `sw.js` içindeki `?v=` sayılarını birlikte artır, yoksa eski sürüm görünmeye devam eder. Yeni kural eklerken `source` alanına resmî bağlantıyı yaz; kaynağı olmayan kural gösterilmez.

## Copyright / Telif

© 2026 Nuri Oğulcan Yüksel. All rights reserved. This repository is public but **not open source**: code, design, texts and icons may not be copied, modified or reused in another project or assignment without permission. See [LICENSE](LICENSE).

Tüm hakları saklıdır. Bu depo herkese açıktır ama **açık kaynak değildir**; izinsiz kopyalanamaz, değiştirilemez, başka bir projede veya ödevde kullanılamaz.
