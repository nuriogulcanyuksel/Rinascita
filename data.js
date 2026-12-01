// =====================================================================
// Rinascita – VERİ DOSYASI
// Bu dosyadaki her sayı ve bilgi bir kaynağa dayanır. Kaynak linkleri
// ilgili kaydın yanında yer alır. Yeni bilgi eklerken kaynağını da ekle.
// =====================================================================

// ---------------------------------------------------------------------
// 1) MALZEME KARBON DEĞERLERİ
// kg CO2e / ton malzeme (= g CO2e / kg)
//   birincil = sıfırdan üretim ("Primary material production")
//   geri     = geri dönüştürülmüş malzemeden ("Closed-loop source")
// Kaynak: UK DESNZ & Defra, GHG conversion factors 2026 – Material use
// ---------------------------------------------------------------------
const KARBON_KAYNAK = {
  ad: "UK DESNZ & Defra – Greenhouse gas reporting: conversion factors 2026 (Material use)",
  url: "https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting"
};

const MALZEMELER = {
  plastik: {
    emoji: "🧴",
    osm: ["plastic", "plastic_bottles", "plastic_packaging", "PET"],
    veri: [{ id: "pet", birincil: 3861.58, geri: 2211.58 }],
    ad: { tr: "Plastik (PET vb.)", en: "Plastic (PET etc.)", it: "Plastica (PET ecc.)" },
    bilgi: {
      tr: "Çoğu PET şişe geri dönüştürülebilir; diğer plastik türlerinde bu değişir.",
      en: "Most PET bottles are recyclable; for other plastics it varies.",
      it: "La maggior parte delle bottiglie in PET è riciclabile; per le altre plastiche dipende."
    },
    oneri: {
      tr: "Tekrar doldurulabilir şişe veya depozitolu ambalaj tercih et.",
      en: "Prefer a refillable bottle or deposit packaging.",
      it: "Preferisci una borraccia o imballaggi con deposito cauzionale."
    }
  },
  cam: {
    emoji: "🍾",
    osm: ["glass", "glass_bottles"],
    veri: [{ id: "cam", birincil: 1402.77, geri: 823.19 }],
    ad: { tr: "Cam", en: "Glass", it: "Vetro" },
    bilgi: {
      tr: "Geri dönüştürülebilir; doğru toplanırsa tekrar tekrar cama dönüşebilir.",
      en: "Recyclable; collected properly it can become glass again and again.",
      it: "Riciclabile; se raccolto correttamente torna vetro più e più volte."
    },
    oneri: {
      tr: "Cam ağırdır; asıl avantajı tekrar kullanıldığında ortaya çıkar.",
      en: "Glass is heavy; its real advantage comes when it is reused.",
      it: "Il vetro è pesante; il vero vantaggio arriva quando viene riutilizzato."
    }
  },
  metal: {
    emoji: "🥫",
    osm: ["cans", "aluminium", "scrap_metal", "tin"],
    veri: [
      { id: "alu", birincil: 9113.58, geri: 993.59 },
      { id: "celik", birincil: 2861.58, geri: 1821.58 }
    ],
    ad: { tr: "Metal (alüminyum, teneke)", en: "Metal (aluminium, tin)", it: "Metallo (alluminio, latta)" },
    bilgi: {
      tr: "Geri dönüştürülebilir; alüminyumu geri dönüştürülmüş malzemeden üretmek çok daha az salım yapar.",
      en: "Recyclable; making aluminium from recycled material emits far less.",
      it: "Riciclabile; produrre alluminio da materiale riciclato emette molto meno."
    },
    oneri: {
      tr: "Kutuyu boş ve temiz şekilde at.",
      en: "Throw the can away empty and clean.",
      it: "Getta la lattina vuota e pulita."
    }
  },
  karton: {
    emoji: "📦",
    osm: ["paper", "cardboard", "paper_packaging", "beverage_cartons"],
    veri: [{ id: "karton", birincil: 1198.24, geri: 1096.63 }],
    ad: { tr: "Karton / Kâğıt", en: "Cardboard / Paper", it: "Cartone / Carta" },
    bilgi: {
      tr: "Temiz ve kuru ise geri dönüştürülebilir; yağlı/kirli kâğıt genelde kabul edilmez.",
      en: "Recyclable if clean and dry; greasy/dirty paper is usually not accepted.",
      it: "Riciclabile se pulito e asciutto; la carta unta/sporca di solito non è accettata."
    },
    oneri: {
      tr: "Katlayarak at; yer kaplamasın.",
      en: "Flatten it before throwing away.",
      it: "Appiattiscilo prima di gettarlo."
    }
  }
};

const VERI_ADLARI = {
  pet:    { tr: "PET (şişe plastiği)", en: "PET (bottle plastic)", it: "PET (plastica delle bottiglie)" },
  cam:    { tr: "Cam", en: "Glass", it: "Vetro" },
  alu:    { tr: "Alüminyum kutu", en: "Aluminium can", it: "Lattina in alluminio" },
  celik:  { tr: "Çelik (teneke) kutu", en: "Steel (tin) can", it: "Barattolo in acciaio" },
  karton: { tr: "Karton", en: "Cardboard", it: "Cartone" }
};

// ---------------------------------------------------------------------
// 2) ÜLKE REHBERİ
// "kutu": malzemenin atılacağı yer. "cevre": ülkenin çevre için yaptıkları.
// Bilgi tarihi: Aralık 2026. Kurallar değişebilir; kaynaklara bak.
// ---------------------------------------------------------------------
const ULKELER = {
  TR: {
    bayrak: "🇹🇷",
    ad: { tr: "Türkiye", en: "Türkiye", it: "Turchia" },
    renkler: { plastik: "#f9c80e", cam: "#2e7d32", metal: "#9e9e9e", karton: "#1e88e5" },
    kutu: {
      plastik: { tr: "Sarı kutu", en: "Yellow bin", it: "Contenitore giallo" },
      cam:     { tr: "Yeşil kutu (cam kumbarası)", en: "Green bin (glass bank)", it: "Contenitore verde (campana del vetro)" },
      metal:   { tr: "Gri kutu", en: "Grey bin", it: "Contenitore grigio" },
      karton:  { tr: "Mavi kutu", en: "Blue bin", it: "Contenitore blu" }
    },
    not: {
      tr: "Malzemeler ayrı toplanmıyorsa kâğıt, plastik, metal ve cam birlikte mavi kutuya atılır.",
      en: "Where materials are not collected separately, paper, plastic, metal and glass go together in the blue bin.",
      it: "Dove i materiali non sono raccolti separatamente, carta, plastica, metallo e vetro vanno insieme nel contenitore blu."
    },
    depozito: {
      tr: "Depozito sistemi (DOA) 1 Temmuz 2026'da tüm Türkiye'de başladı. Depozito işaretli PET, cam ve alüminyum içecek ambalajlarını iade makinesine verince ambalaj başına 1 TL alırsın.",
      en: "The deposit return system (DOA) started nationwide on 1 July 2026. Return deposit-marked PET, glass and aluminium drink containers to a machine and get 1 TRY each.",
      it: "Il sistema di deposito (DOA) è partito in tutta la Turchia il 1° luglio 2026. Restituendo gli imballaggi per bevande in PET, vetro e alluminio con il marchio del deposito ricevi 1 lira turca ciascuno."
    },
    depozitoMalzeme: ["plastik", "cam", "metal"],
    cevre: [
      {
        tr: "Sıfır Atık Yönetmeliği (2019) ile atıkların kaynağında ayrı toplanması ve renk kodlu kutu sistemi getirildi.",
        en: "The Zero Waste Regulation (2019) introduced source separation and a colour-coded bin system.",
        it: "Il Regolamento Rifiuti Zero (2019) ha introdotto la raccolta differenziata alla fonte e un sistema di contenitori a colori.",
        kaynak: "https://halksagligi.hacettepe.edu.tr/duyurular/halkayonelik/sifiratik2019.pdf"
      },
      {
        tr: "Depozito Yönetim Sistemi Türkiye Çevre Ajansı (TÜÇA) tarafından yürütülüyor; Temmuz 2026'dan itibaren iade bedeli ambalaj başına 1 TL.",
        en: "The Deposit Management System is run by the Turkish Environment Agency (TÜÇA); since July 2026 the refund is 1 TRY per container.",
        it: "Il sistema di deposito è gestito dall'Agenzia turca per l'ambiente (TÜÇA); da luglio 2026 il rimborso è di 1 lira per imballaggio.",
        kaynak: "https://www.ntv.com.tr/ntvpara/1-sise-1-tl-bugun-devreye-girdi-1730890"
      },
      {
        tr: "\"Mobil DOA\" cihazlarıyla iade makinesi olmayan market ve bakkallar da sisteme katılabiliyor.",
        en: "With \"Mobile DOA\" devices, shops without a return machine can also join the system.",
        it: "Con i dispositivi \"DOA mobile\" anche i negozi senza macchina possono partecipare.",
        kaynak: "https://www.gzt.com/ekonomi/marketlerdeki-yeni-depozito-iade-uygulamasi-mobil-doa-nedir-ve-nasil-kullanilir-depozito-iadesi-artik-bakkal-ve-marketlerden-de-yapilacak-4245629"
      }
    ]
  },

  IT: {
    bayrak: "🇮🇹",
    ad: { tr: "İtalya", en: "Italy", it: "Italia" },
    renkler: null, // renkler belediyeye göre değişiyor
    kutu: {
      plastik: { tr: "Plastik kutusu (plastica)", en: "Plastic bin (plastica)", it: "Plastica" },
      cam:     { tr: "Cam kutusu (vetro)", en: "Glass bin (vetro)", it: "Vetro" },
      metal:   { tr: "Belediyeye göre değişir; belediyenin kurallarına bak", en: "Depends on the town; check local rules", it: "Dipende dal comune; controlla le regole locali" },
      karton:  { tr: "Kâğıt kutusu (carta)", en: "Paper bin (carta)", it: "Carta e cartone" }
    },
    not: {
      tr: "İtalya'da kutu renkleri ve kurallar belediyeye (comune) göre değişir. Belediyenin sitesine veya Junker uygulamasına bak.",
      en: "In Italy bin colours and rules vary by town (comune). Check the town's website or the Junker app.",
      it: "In Italia colori e regole cambiano da comune a comune. Controlla il sito del comune o l'app Junker."
    },
    depozito: {
      tr: "Ulusal bir depozito sistemi henüz yok; mecliste kanun teklifleri görüşülüyor. Bazı belediyelerde PET şişe toplayan \"Mangiaplastica\" makineleri var.",
      en: "There is no national deposit system yet; bills are being discussed in parliament. Some towns have \"Mangiaplastica\" machines that collect PET bottles.",
      it: "Non esiste ancora un sistema nazionale di deposito; in Parlamento si discutono proposte di legge. Alcuni comuni hanno gli ecocompattatori \"Mangiaplastica\" per le bottiglie in PET."
    },
    depozitoMalzeme: [],
    cevre: [
      {
        tr: "2025'te ambalajların %77,3'ü geri dönüştürüldü (CONAI).",
        en: "In 2025, 77.3% of packaging was recycled (CONAI).",
        it: "Nel 2025 è stato riciclato il 77,3% degli imballaggi (CONAI).",
        kaynak: "https://en.ilsole24ore.com/art/packaging-growth-in-italia-recycling-2025-773-per-cent-AJK7NWF"
      },
      {
        tr: "Plastik ambalajda oran daha düşük: 2025'te %49,6 (COREPLA).",
        en: "Plastic packaging lags behind: 49.6% in 2025 (COREPLA).",
        it: "La plastica è più indietro: 49,6% nel 2025 (COREPLA).",
        kaynak: "https://lentepubblica.it/?p=438555"
      },
      {
        tr: "\"Mangiaplastica\" programıyla devlet, belediyelerin PET şişe sıkıştırma makinesi almasını finanse ediyor (2021'de 700'den fazla belediye).",
        en: "Through the \"Mangiaplastica\" programme the state funds PET bottle compactors for towns (over 700 towns in 2021).",
        it: "Con il programma \"Mangiaplastica\" lo Stato finanzia gli ecocompattatori per i comuni (oltre 700 comuni nel 2021).",
        kaynak: "https://www.renewablematter.eu/articoli/article/mase-ai-comuni-altri-5-milioni-per-gli-ecocompattatori-mangiaplastica"
      },
      {
        tr: "Barkoddan hangi kutuya atılacağını söyleyen Junker uygulaması yaklaşık 800 belediyede kullanılıyor.",
        en: "The Junker app, which tells you the right bin from a barcode, is used by about 800 towns.",
        it: "L'app Junker, che indica il contenitore giusto dal codice a barre, è usata da circa 800 comuni.",
        kaynak: "https://en.ilsole24ore.com/art/junker-il-riciclo-e-l-app-preferita-sindaci-d-italia-ADlXy0r"
      }
    ]
  },

  DE: {
    bayrak: "🇩🇪",
    ad: { tr: "Almanya", en: "Germany", it: "Germania" },
    renkler: { plastik: "#f9c80e", cam: "#2e7d32", metal: "#f9c80e", karton: "#1e88e5" },
    kutu: {
      plastik: { tr: "Sarı kutu / sarı torba (Gelbe Tonne / Gelber Sack)", en: "Yellow bin / yellow bag (Gelbe Tonne / Gelber Sack)", it: "Bidone / sacco giallo (Gelbe Tonne / Gelber Sack)" },
      cam:     { tr: "Cam konteyneri (Altglas) – beyaz, yeşil, kahverengi diye renge göre ayır", en: "Glass container (Altglas) – sort by colour: white, green, brown", it: "Campana del vetro (Altglas) – separa per colore: bianco, verde, marrone" },
      metal:   { tr: "Sarı kutu / sarı torba", en: "Yellow bin / yellow bag", it: "Bidone / sacco giallo" },
      karton:  { tr: "Mavi kutu (Blaue Tonne)", en: "Blue bin (Blaue Tonne)", it: "Bidone blu (Blaue Tonne)" }
    },
    not: {
      tr: "Mavi gibi diğer renkteki cam şişeler yeşil cam konteynerine atılır.",
      en: "Glass of other colours, such as blue, goes into the green glass container.",
      it: "Il vetro di altri colori, come il blu, va nella campana del vetro verde.",
      kaynak: "https://www.muelltrennung-wirkt.de/en"
    },
    depozito: {
      tr: "Tek kullanımlık plastik şişe ve içecek kutularında 25 cent depozito (Pfand) var. DPG logolu ambalajı herhangi bir markete götür, parayı geri al.",
      en: "Single-use plastic bottles and cans carry a 25-cent deposit (Pfand). Take DPG-marked containers to any shop and get the money back.",
      it: "Bottiglie di plastica monouso e lattine hanno un deposito (Pfand) di 25 centesimi. Riporta gli imballaggi con il logo DPG in qualsiasi negozio e riavrai i soldi."
    },
    depozitoMalzeme: ["plastik", "metal"],
    cevre: [
      {
        tr: "Tek kullanımlık ambalajlar için yüksek depozito 2003'te getirildi; bugün 25 cent.",
        en: "A higher deposit for single-use containers was introduced in 2003; it is now 25 cents.",
        it: "Un deposito più alto per gli imballaggi monouso è stato introdotto nel 2003; oggi è di 25 centesimi.",
        kaynak: "https://www.goethe.de/ins/id/en/nad/tip/27021598.html"
      },
      {
        tr: "Depozitolu ambalaj, nereden alınmış olursa olsun herhangi bir satış noktasına iade edilebilir.",
        en: "Deposit containers can be returned to any point of sale, wherever they were bought.",
        it: "Gli imballaggi con deposito si possono restituire in qualsiasi punto vendita, ovunque siano stati acquistati.",
        kaynak: "https://dpg-pfandsystem.de/en/the-one-way-deposit-system/about-dpg.html"
      },
      {
        tr: "Plastik ambalajlarda mekanik geri dönüşüm oranı 2018'de %42 iken %70'e çıktı (UBA ve ZSVR, Ocak 2026).",
        en: "The mechanical recycling rate for plastic packaging rose from 42% in 2018 to 70% (UBA & ZSVR, January 2026).",
        it: "Il tasso di riciclo meccanico degli imballaggi in plastica è salito dal 42% del 2018 al 70% (UBA e ZSVR, gennaio 2026).",
        kaynak: "https://www.umweltbundesamt.de/en/press/pressinformation/facts-against-myths-packaging-waste-recycling-in"
      },
      {
        tr: "Evlerden gelen ambalajların geri dönüşümü yılda yaklaşık 2 milyon ton CO₂ tasarruf sağlıyor.",
        en: "Recycling packaging from households saves around 2 million tonnes of CO₂ a year.",
        it: "Il riciclo degli imballaggi domestici fa risparmiare circa 2 milioni di tonnellate di CO₂ all'anno.",
        kaynak: "https://www.umweltbundesamt.de/en/node/114505"
      }
    ]
  },

  ES: {
    bayrak: "🇪🇸",
    ad: { tr: "İspanya", en: "Spain", it: "Spagna" },
    renkler: { plastik: "#f9c80e", cam: "#2e7d32", metal: "#f9c80e", karton: "#1e88e5" },
    kutu: {
      plastik: { tr: "Sarı konteyner (amarillo)", en: "Yellow container (amarillo)", it: "Contenitore giallo (amarillo)" },
      cam:     { tr: "Yeşil konteyner (verde)", en: "Green container (verde)", it: "Contenitore verde (verde)" },
      metal:   { tr: "Sarı konteyner (amarillo)", en: "Yellow container (amarillo)", it: "Contenitore giallo (amarillo)" },
      karton:  { tr: "Mavi konteyner (azul)", en: "Blue container (azul)", it: "Contenitore blu (azul)" }
    },
    not: {
      tr: "Brik (süt/meyve suyu kutusu) mavi değil sarı konteynere atılır. Organik atık kahverengi, geri kalanı gri konteynere gider.",
      en: "Drink cartons (briks) go in the yellow container, not the blue one. Organic waste goes in brown, the rest in grey.",
      it: "I cartoni per bevande (brik) vanno nel giallo, non nel blu. L'organico va nel marrone, il resto nel grigio.",
      kaynak: "https://erp-recycling.org/es-es/tipos-contenedores-reciclaje/"
    },
    depozito: {
      tr: "Depozito sistemi (SDDR) yasaya göre Kasım 2026'da başlamalıydı ve en az 10 cent olacak, ancak yeni bir resmî tarih olmadan ertelendi.",
      en: "By law the deposit system (SDDR) should have started in November 2026 at a minimum of 10 cents, but it has been delayed with no new official date.",
      it: "Per legge il sistema di deposito (SDDR) doveva partire a novembre 2026, con almeno 10 centesimi, ma è stato rinviato senza una nuova data ufficiale."
    },
    depozitoMalzeme: [],
    cevre: [
      {
        tr: "2023'te piyasaya sürülen plastik şişelerin sadece %41,3'ü ayrı toplandı; bu yüzden depozito sistemi yasal olarak zorunlu hale geldi.",
        en: "Only 41.3% of plastic bottles placed on the market in 2023 were collected separately, which legally triggered the deposit system.",
        it: "Solo il 41,3% delle bottiglie di plastica immesse sul mercato nel 2023 è stato raccolto separatamente, il che ha reso obbligatorio il sistema di deposito.",
        kaynak: "https://www.elsaltodiario.com/sddr/portugal-sistema-retorno-envases-madrid-bloquea-espana"
      },
      {
        tr: "Depozito en az 10 cent olacak ve ambalaj iade edilince geri ödenecek.",
        en: "The deposit will be at least 10 cents and refunded when the container is returned.",
        it: "Il deposito sarà di almeno 10 centesimi e verrà restituito alla riconsegna.",
        kaynak: "https://www.elespanol.com/ciencia/20261003/entrara-vigor-bares-restaurantes-obligados-cobrar-importe-extra-botellas-vendidas-espana/1003744394767_0.html"
      },
      {
        tr: "Sistem Kasım 2026 için planlanmıştı ancak resmî yeni tarih verilmeden ertelendi.",
        en: "The system was planned for November 2026 but has been postponed without a new official date.",
        it: "Il sistema era previsto per novembre 2026 ma è stato rinviato senza una nuova data ufficiale.",
        kaynak: "https://www.democrata.es/actualidad/devolver-botellas-latas-en-supermercado-cuanto-pagaras-por-cada-envase-por-se-retrasa-su-entrada-en-vigor/"
      }
    ]
  }
};

// ---------------------------------------------------------------------
// 3) BİLGİ KARTLARI
// Orman canlısı teşekkür ederken bunlardan birini getirir.
// "malzeme" = hangi malzemeyi attığında gelebileceği (null = her zaman)
// ---------------------------------------------------------------------
const DERSLER = [
  {
    id: "co2e", malzeme: null,
    baslik: { tr: "CO₂e ne demek?", en: "What does CO₂e mean?", it: "Cosa significa CO₂e?" },
    metin: {
      tr: "CO₂e (karbondioksit eşdeğeri), farklı sera gazlarının ısınma etkisini tek bir birimde toplar. Böylece farklı ürünlerin iklim etkisini karşılaştırabiliriz.",
      en: "CO₂e (carbon dioxide equivalent) expresses the warming effect of different greenhouse gases in one unit, so we can compare the climate impact of different products.",
      it: "La CO₂e (anidride carbonica equivalente) esprime l'effetto riscaldante di diversi gas serra in un'unica unità, così possiamo confrontare l'impatto di prodotti diversi."
    },
  },
  {
    id: "pet", malzeme: "plastik",
    baslik: { tr: "Geri dönüştürülmüş PET", en: "Recycled PET", it: "PET riciclato" },
    metin: {
      tr: "Resmî İngiltere verilerine göre PET'i geri dönüştürülmüş malzemeden üretmek, sıfırdan üretmeye göre yaklaşık %43 daha az CO₂e salar.",
      en: "According to official UK data, making PET from recycled material emits about 43% less CO₂e than making it from scratch.",
      it: "Secondo i dati ufficiali del Regno Unito, produrre PET da materiale riciclato emette circa il 43% di CO₂e in meno rispetto alla produzione da zero."
    },
  },
  {
    id: "alu", malzeme: "metal",
    baslik: { tr: "Alüminyumun gücü", en: "The power of aluminium", it: "La forza dell'alluminio" },
    metin: {
      tr: "Alüminyum kutuyu geri dönüştürülmüş malzemeden üretmek, sıfırdan üretmeye göre yaklaşık %89 daha az CO₂e salar. Bu yüzden boş kutuyu atmak yerine geri dönüşüme vermek çok fark yaratır.",
      en: "Making an aluminium can from recycled material emits about 89% less CO₂e than making it from scratch. Recycling an empty can really makes a difference.",
      it: "Produrre una lattina di alluminio da materiale riciclato emette circa l'89% di CO₂e in meno rispetto alla produzione da zero. Riciclare una lattina vuota fa davvero la differenza."
    },
  },
  {
    id: "cam", malzeme: "cam",
    baslik: { tr: "Cam her zaman en iyisi mi?", en: "Is glass always best?", it: "Il vetro è sempre il migliore?" },
    metin: {
      tr: "Cam, kilogram başına plastikten daha az CO₂e salar; ama cam şişe çok daha ağır olduğu için şişe başına sonuç farklı çıkabilir. Camın asıl avantajı tekrar doldurulup kullanıldığında ortaya çıkar.",
      en: "Per kilogram, glass emits less CO₂e than plastic; but a glass bottle is much heavier, so per bottle the result can differ. Glass really pays off when it is refilled and reused.",
      it: "Al chilo il vetro emette meno CO₂e della plastica; ma una bottiglia di vetro è molto più pesante, quindi per bottiglia il risultato può cambiare. Il vetro conviene davvero quando viene riempito e riutilizzato."
    },
  },
  {
    id: "kagit", malzeme: "karton",
    baslik: { tr: "Kirli kâğıt", en: "Dirty paper", it: "Carta sporca" },
    metin: {
      tr: "Yağlı veya kirli kâğıtlar (örneğin kullanılmış peçete) kâğıt kutusuna atılmaz; geri dönüşümü bozar. Temiz kartonu katlayarak kâğıt kutusuna at.",
      en: "Greasy or dirty paper (e.g. used napkins) does not go in the paper bin; it spoils recycling. Flatten clean cardboard and put it in the paper bin.",
      it: "La carta unta o sporca (ad esempio i tovaglioli usati) non va nella carta: rovina il riciclo. Appiattisci il cartone pulito e mettilo nella carta."
    },
  },
  {
    id: "depozito", malzeme: "plastik",
    baslik: { tr: "Depozito nasıl çalışır?", en: "How does a deposit work?", it: "Come funziona il deposito?" },
    metin: {
      tr: "İçeceği alırken küçük bir ücret (depozito) ödersin; boş ambalajı iade edince geri alırsın. Almanya'da 25 cent, Türkiye'de 1 TL.",
      en: "You pay a small fee (deposit) when buying the drink and get it back when you return the empty container. It's 25 cents in Germany and 1 TRY in Türkiye.",
      it: "Paghi una piccola somma (deposito) quando compri la bevanda e la riavrai restituendo il contenitore vuoto. In Germania sono 25 centesimi, in Turchia 1 lira."
    },
  },
  {
    id: "de_cam", malzeme: "cam",
    baslik: { tr: "Almanya'da cam renkleri", en: "Glass colours in Germany", it: "I colori del vetro in Germania" },
    metin: {
      tr: "Almanya'da cam şişeler beyaz, yeşil ve kahverengi diye ayrı konteynerlere atılır. Mavi gibi diğer renkler yeşile gider.",
      en: "In Germany glass is sorted into white, green and brown containers. Other colours such as blue go into green.",
      it: "In Germania il vetro si separa in bianco, verde e marrone. Gli altri colori, come il blu, vanno nel verde."
    },
  },
  {
    id: "es_brik", malzeme: "karton",
    baslik: { tr: "İspanya'da brik", en: "Briks in Spain", it: "I brik in Spagna" },
    metin: {
      tr: "İspanya'da süt ve meyve suyu kutuları (brik) kâğıt olsa da mavi değil sarı konteynere atılır, çünkü içinde plastik ve alüminyum katman vardır.",
      en: "In Spain drink cartons (briks) go into the yellow container, not the blue one, because they contain plastic and aluminium layers.",
      it: "In Spagna i cartoni per bevande (brik) vanno nel giallo e non nel blu, perché contengono strati di plastica e alluminio."
    },
  },
  {
    id: "tr_renk", malzeme: "metal",
    baslik: { tr: "Türkiye'de kutu renkleri", en: "Bin colours in Türkiye", it: "I colori dei contenitori in Turchia" },
    metin: {
      tr: "Sıfır Atık sisteminde kâğıt mavi, plastik sarı, cam yeşil, metal gri kutuya atılır.",
      en: "In Türkiye's Zero Waste system paper goes in blue, plastic in yellow, glass in green and metal in grey.",
      it: "Nel sistema Rifiuti Zero turco la carta va nel blu, la plastica nel giallo, il vetro nel verde e il metallo nel grigio."
    },
  },
  {
    id: "karton_fark", malzeme: "karton",
    baslik: { tr: "Karton ve karbon", en: "Cardboard and carbon", it: "Cartone e carbonio" },
    metin: {
      tr: "Kartonda geri dönüştürülmüş malzemeden üretimin karbon farkı küçüktür (yaklaşık %8). Ama geri dönüşüm ağaç ve su gibi kaynakları korumaya yine de yardımcı olur.",
      en: "For cardboard the carbon difference of recycled production is small (about 8%). Recycling still helps conserve resources such as wood and water.",
      it: "Per il cartone la differenza di carbonio della produzione da riciclato è piccola (circa 8%). Il riciclo aiuta comunque a risparmiare risorse come legno e acqua."
    },
  }
];

// ---------------------------------------------------------------------
// 3b) ORMAN CANLILARI – bir şeyi geri dönüştürünce çıkıp teşekkür ederler
// ---------------------------------------------------------------------
const CANLILAR = [
  { emoji: "🦔", ad: { tr: "Kirpi", en: "Hedgehog", it: "Riccio" } },
  { emoji: "🐿️", ad: { tr: "Sincap", en: "Squirrel", it: "Scoiattolo" } },
  { emoji: "🦉", ad: { tr: "Baykuş", en: "Owl", it: "Gufo" } },
  { emoji: "🦊", ad: { tr: "Tilki", en: "Fox", it: "Volpe" } },
  { emoji: "🦌", ad: { tr: "Geyik", en: "Deer", it: "Cervo" } },
  { emoji: "🐻", ad: { tr: "Ayı", en: "Bear", it: "Orso" } },
  { emoji: "🐞", ad: { tr: "Uğur böceği", en: "Ladybird", it: "Coccinella" } }
];
const TESEKKURLER = {
  tr: ["Teşekkürler! Orman sana minnettar.", "Harikasın! Bu ambalaj yeniden doğacak.",
       "Sayende bu ambalaj çöpe değil, yeni bir hayata gidiyor.", "Ellerine sağlık! Doğa bunu fark etti."],
  en: ["Thank you! The forest is grateful.", "You're amazing! This packaging will be reborn.",
       "Thanks to you, this packaging goes to a new life, not the landfill.", "Well done! Nature noticed."],
  it: ["Grazie! Il bosco ti è grato.", "Sei fantastico! Questo imballaggio rinascerà.",
       "Grazie a te, questo imballaggio va verso una nuova vita, non in discarica.", "Ben fatto! La natura se n'è accorta."]
};

// ---------------------------------------------------------------------
// 4) ROZETLER
// ---------------------------------------------------------------------
const ROZETLER = [
  { id: "ilk",      emoji: "🌱", ad: { tr: "İlk adım", en: "First step", it: "Primo passo" },
    aciklama: { tr: "İlk geri dönüşümünü kaydet", en: "Log your first recycling", it: "Registra il tuo primo riciclo" } },
  { id: "seri3",    emoji: "🔥", ad: { tr: "3 günlük seri", en: "3-day streak", it: "Serie di 3 giorni" },
    aciklama: { tr: "3 gün üst üste kayıt yap", en: "Log on 3 days in a row", it: "Registra per 3 giorni di fila" } },
  { id: "seri7",    emoji: "🏆", ad: { tr: "7 günlük seri", en: "7-day streak", it: "Serie di 7 giorni" },
    aciklama: { tr: "7 gün üst üste kayıt yap", en: "Log on 7 days in a row", it: "Registra per 7 giorni di fila" } },
  { id: "cam",      emoji: "🍾", ad: { tr: "Cam dostu", en: "Glass friend", it: "Amico del vetro" },
    aciklama: { tr: "İlk camını geri dönüştür", en: "Recycle your first glass", it: "Ricicla il tuo primo vetro" } },
  { id: "metal5",   emoji: "🥫", ad: { tr: "Kutu avcısı", en: "Can hunter", it: "Cacciatore di lattine" },
    aciklama: { tr: "5 metal ambalaj geri dönüştür", en: "Recycle 5 metal items", it: "Ricicla 5 imballaggi in metallo" } },
  { id: "g100",     emoji: "💨", ad: { tr: "100 g CO₂e", en: "100 g CO₂e", it: "100 g CO₂e" },
    aciklama: { tr: "Toplam 100 g CO₂e fark yarat", en: "Make a 100 g CO₂e difference in total", it: "Fai una differenza di 100 g CO₂e in totale" } },
  { id: "kg1",      emoji: "🌍", ad: { tr: "1 kg CO₂e", en: "1 kg CO₂e", it: "1 kg CO₂e" },
    aciklama: { tr: "Toplam 1 kg CO₂e fark yarat", en: "Make a 1 kg CO₂e difference in total", it: "Fai una differenza di 1 kg CO₂e in totale" } },
  { id: "depozito", emoji: "💰", ad: { tr: "Depozito ustası", en: "Deposit pro", it: "Esperto del deposito" },
    aciklama: { tr: "Bir ambalajı depozitoya iade et", en: "Return a container for deposit", it: "Restituisci un imballaggio al deposito" } },
  { id: "merakli",  emoji: "🎓", ad: { tr: "Meraklı", en: "Curious mind", it: "Mente curiosa" },
    aciklama: { tr: "5 bilgi kartı topla", en: "Collect 5 fact cards", it: "Raccogli 5 schede" } },
  { id: "gezgin",   emoji: "🧳", ad: { tr: "Gezgin", en: "Traveller", it: "Viaggiatore" },
    aciklama: { tr: "3 ülkenin rehberine bak", en: "Open 3 country guides", it: "Apri 3 guide nazionali" } }
];

// ---------------------------------------------------------------------
// 5) ARAYÜZ METİNLERİ (TR / EN / IT)
// ---------------------------------------------------------------------
const METINLER = {
  tr: {
    thMalzeme: "Malzeme", thSifir: "Sıfırdan", thGeri: "Dönüşümden", thFark: "Fark", birimNot: "Değerler kg CO₂e / kg malzeme.", barkodLbl: "Barkod",
    tarayiciBaslat: "Taramayı başlat", hizala: "Barkodu çerçevenin içine yatay hizala",
    okuyucuYukleniyor: "Barkod okuyucu hazırlanıyor…", okuyucuHata: "Barkod okuyucu yüklenemedi. İnternet bağlantını kontrol et.",
    fener: "Fener", kameraSec: "Kamera",
    elleGir: "Barkodu elle gir", gecersizBarkod: "Bu geçerli bir barkod değil. Rakamları kontrol et.",
    elleNot: "Elle yazılan barkodlar puan kazandırmaz. Puan için kamerayla ya da fotoğraftan tara.",
    ayniBarkod: "Bu ürünü son 24 saat içinde zaten kaydettin.",
    gunlukLimit: (n) => `Bugünlük kayıt sınırına ulaştın (${n}). Yarın devam!`,
    bekle: (s) => `Yeni kayıt için ${s} saniye bekle.`,
    agirlikSinir: (a, b) => `Bu malzeme için ağırlık ${a}–${b} g arasında olmalı.`,
    agirlikZorunlu: "Kayıt için ambalajın ağırlığını gram olarak yaz.",
    kurallarBaslik: "Adil kullanım", kurallar: (n) => `Her ürün 24 saatte bir kez kaydedilir · günde en fazla ${n} kayıt · puan sadece taranan barkodlara verilir`,
    elleKayit: "elle",
    altBaslik: "Atıklarına yeni bir hayat ver",
    sekmeTara: "Tara", sekmeCuzdan: "Cüzdan", sekmeOgren: "Öğren", sekmeUlke: "Ülke",
    ulkeSec: "Bulunduğun ülke",
    kamera: "Kamerayla okut", kameraKapat: "Taramayı durdur",
    foto: "Fotoğraftan oku",
    elle: "veya barkodu elle yaz:", ara: "Ara",
    ipucu: "İpucu: Barkodu iyi ışıkta, 15–20 cm uzaktan, yatay tut.",
    kameraHata: "Kamera açılamadı. İzni kontrol et ya da “Fotoğraftan oku”yu kullan.",
    kutuphaneYok: "Barkod okuyucu yüklenemedi (internet gerekli). Barkodu elle yazabilirsin.",
    fotoOkunuyor: "Fotoğraf okunuyor…", fotoYok: "Fotoğrafta barkod bulunamadı. Daha yakından ve net çek.",
    okundu: "Okundu:", aranıyor: "Aranıyor:",
    bulunamadi: "Ürün veritabanında bulunamadı.",
    baglantiHata: "Bağlantı hatası. İnternetini kontrol et.",
    ambalaj: "Ambalaj (veritabanına göre):", ambalajYok: "Ambalaj bilgisi girilmemiş.",
    cevrePuani: "Çevre puanı (Open Food Facts):",
    offKaynak: "Veri kaynağı: Open Food Facts (gönüllülerce girilir, hata içerebilir)",
    malzemeSec: "Ambalaj malzemesini seç:",
    oneri: "Öneri:", karbon: "Karbon etkisi",
    sifirdan: "Sıfırdan üretim:", geriden: "Geri dönüştürülmüş malzemeden:",
    birim: "kg CO₂e / kg", dahaAz: "daha az",
    nereye: "Nereye atılır?",
    agirlik: "Ambalajın ağırlığı (gram)", agirlikOrnek: "ör. 12",
    attim: "Geri dönüşüme attım", iade: "Depozitoya iade ettim",
    agirlikUyari: "CO₂e hesaplamak için ağırlığı gram olarak yaz.",
    kaydedildi: "Kaydedildi! +10 puan", fark: "fark",
    karbonNot: "Değerler İngiltere için hesaplanmış ortalamalardır; sadece malzemenin üretimini kapsar (taşıma hariç).",
    haritaBtn: "Yakındaki geri dönüşüm noktaları",
    haritaBaslik: "Yakındaki geri dönüşüm noktaları",
    konumAliniyor: "Konumun alınıyor…", noktaAraniyor: "3 km içindeki noktalar aranıyor…",
    konumYok: "Konum alınamadı, varsayılan konum gösteriliyor. ",
    noktaYok: "Bu çevrede haritaya işlenmiş nokta bulunamadı.",
    noktaBulundu: (u, b) => `${u} uygun nokta, ${b} türü belirtilmemiş nokta bulundu.`,
    haritaHata: "Harita verisi alınamadı. Biraz sonra tekrar dene.",
    haritaKutuphaneYok: "Harita yüklenemedi (internet gerekli).",
    sen: "Sen", uygun: "Bu malzemeyi kabul ediyor", belirsiz: "Türü belirtilmemiş",
    kabul: "Kabul edilen:", turYok: "Kabul ettiği tür haritada belirtilmemiş",
    geriDonusumNoktasi: "Geri dönüşüm noktası", iadeMakinasi: "Şişe/kutu iade makinası", haritadaAc: "Haritada aç",
    biliyorMuydun: "Biliyor muydun?",
    canliDiyor: (ad) => `${ad} diyor ki:`, bufark: (x) => `Bu sefer ${x} CO₂e fark yarattın.`,
    puanKazandin: "+10 puan", rica: "Rica ederim!",
    cuzdanBaslik: "Karbon cüzdanın", toplam: "Toplam fark", puan: "Puan", seri: "Seri", gun: "gün",
    buHafta: "Son 7 gün", islem: "kayıt",
    rozetler: "Rozetler", gecmis: "Geçmiş", gecmisBos: "Henüz kayıt yok. Bir ürün tara ve “Geri dönüşüme attım” de.",
    sifirla: "Verileri sıfırla", sifirlaOnay: "Emin misin? Tüm kayıtlar silinecek.", evet: "Evet, sil", vazgec: "Vazgeç",
    agirlikYok: "ağırlık girilmedi",
    ogrenBaslik: "Bilgi kartları", ogrenAlt: "Her geri dönüşümde bir orman canlısı sana yeni bir bilgi getirir. Hepsini topla!",
    kilitli: "Henüz bulunmadı. Bir şey geri dönüştür, belki bir canlı bunu getirir.",
    ulkeBaslik: "Ülke rehberi", kutular: "Hangi kutuya?", depozitoBaslik: "Depozito",
    cevreBaslik: "Bu ülke çevre için neler yapıyor?", kaynak: "Kaynak",
    bilgiTarihi: "Bilgiler Aralık 2026 itibarıyla derlendi; kurallar değişebilir.",
    depozitoUygun: "Bu ülkede bu ambalaj için depozito sistemi var.",
    yukle: "Uygulamayı yükle", rozetKazandin: "Yeni rozet:",
    kaynaklar: "Kaynaklar", veriKaynak: "Karbon verisi:"
  },
  en: {
    thMalzeme: "Material", thSifir: "From scratch", thGeri: "Recycled", thFark: "Saving", birimNot: "Values in kg CO₂e per kg of material.", barkodLbl: "Barcode",
    tarayiciBaslat: "Start scanning", hizala: "Line the barcode up horizontally inside the frame",
    okuyucuYukleniyor: "Preparing the barcode reader…", okuyucuHata: "Couldn't load the barcode reader. Check your connection.",
    fener: "Torch", kameraSec: "Camera",
    elleGir: "Enter barcode manually", gecersizBarkod: "That isn't a valid barcode. Check the digits.",
    elleNot: "Typed barcodes don't earn points. Scan with the camera or a photo to earn points.",
    ayniBarkod: "You already logged this product in the last 24 hours.",
    gunlukLimit: (n) => `You've reached today's limit (${n}). See you tomorrow!`,
    bekle: (s) => `Wait ${s} seconds before the next entry.`,
    agirlikSinir: (a, b) => `For this material the weight must be between ${a} and ${b} g.`,
    agirlikZorunlu: "Enter the packaging weight in grams to log it.",
    kurallarBaslik: "Fair use", kurallar: (n) => `Each product once per 24 h · up to ${n} entries a day · points only for scanned barcodes`,
    elleKayit: "typed",
    altBaslik: "Give your waste a new life",
    sekmeTara: "Scan", sekmeCuzdan: "Wallet", sekmeOgren: "Learn", sekmeUlke: "Country",
    ulkeSec: "Your country",
    kamera: "Scan with camera", kameraKapat: "Stop scanning",
    foto: "Scan a photo",
    elle: "or type the barcode:", ara: "Search",
    ipucu: "Tip: hold the barcode horizontally, in good light, 15–20 cm away.",
    kameraHata: "Couldn't open the camera. Check permissions or use “Scan a photo”.",
    kutuphaneYok: "Barcode reader couldn't load (internet needed). You can type the barcode.",
    fotoOkunuyor: "Reading photo…", fotoYok: "No barcode found. Take a closer, sharper photo.",
    okundu: "Scanned:", aranıyor: "Searching:",
    bulunamadi: "Product not found in the database.",
    baglantiHata: "Connection error. Check your internet.",
    ambalaj: "Packaging (per database):", ambalajYok: "No packaging info entered.",
    cevrePuani: "Environmental score (Open Food Facts):",
    offKaynak: "Data: Open Food Facts (entered by volunteers, may contain errors)",
    malzemeSec: "Choose the packaging material:",
    oneri: "Tip:", karbon: "Carbon impact",
    sifirdan: "Made from scratch:", geriden: "Made from recycled material:",
    birim: "kg CO₂e / kg", dahaAz: "less",
    nereye: "Where does it go?",
    agirlik: "Packaging weight (grams)", agirlikOrnek: "e.g. 12",
    attim: "I recycled it", iade: "I returned it for deposit",
    agirlikUyari: "Enter the weight in grams to calculate CO₂e.",
    kaydedildi: "Saved! +10 points", fark: "difference",
    karbonNot: "Values are UK averages and cover material production only (transport excluded).",
    haritaBtn: "Nearby recycling points",
    haritaBaslik: "Nearby recycling points",
    konumAliniyor: "Getting your location…", noktaAraniyor: "Searching within 3 km…",
    konumYok: "Location unavailable, showing default location. ",
    noktaYok: "No mapped recycling points found nearby.",
    noktaBulundu: (u, b) => `Found ${u} matching and ${b} unspecified points.`,
    haritaHata: "Couldn't load map data. Try again later.",
    haritaKutuphaneYok: "Map couldn't load (internet needed).",
    sen: "You", uygun: "Accepts this material", belirsiz: "Type not specified",
    kabul: "Accepts:", turYok: "Accepted types not specified on the map",
    geriDonusumNoktasi: "Recycling point", iadeMakinasi: "Bottle/can return machine", haritadaAc: "Open in map",
    biliyorMuydun: "Did you know?",
    canliDiyor: (ad) => `${ad} says:`, bufark: (x) => `This time you made a ${x} CO₂e difference.`,
    puanKazandin: "+10 points", rica: "You're welcome!",
    cuzdanBaslik: "Your carbon wallet", toplam: "Total difference", puan: "Points", seri: "Streak", gun: "days",
    buHafta: "Last 7 days", islem: "entries",
    rozetler: "Badges", gecmis: "History", gecmisBos: "No entries yet. Scan a product and tap “I recycled it”.",
    sifirla: "Reset data", sifirlaOnay: "Are you sure? All entries will be deleted.", evet: "Yes, delete", vazgec: "Cancel",
    agirlikYok: "no weight entered",
    ogrenBaslik: "Fact cards", ogrenAlt: "Every time you recycle, a forest creature brings you a new fact. Collect them all!",
    kilitli: "Not found yet. Recycle something and a creature might bring it.",
    ulkeBaslik: "Country guide", kutular: "Which bin?", depozitoBaslik: "Deposit",
    cevreBaslik: "What is this country doing for the environment?", kaynak: "Source",
    bilgiTarihi: "Information compiled as of December 2026; rules may change.",
    depozitoUygun: "This country has a deposit system for this packaging.",
    yukle: "Install app", rozetKazandin: "New badge:",
    kaynaklar: "Sources", veriKaynak: "Carbon data:"
  },
  it: {
    thMalzeme: "Materiale", thSifir: "Da zero", thGeri: "Riciclato", thFark: "Risparmio", birimNot: "Valori in kg CO₂e per kg di materiale.", barkodLbl: "Codice",
    tarayiciBaslat: "Avvia la scansione", hizala: "Allinea il codice in orizzontale dentro la cornice",
    okuyucuYukleniyor: "Preparazione del lettore…", okuyucuHata: "Impossibile caricare il lettore. Controlla la connessione.",
    fener: "Torcia", kameraSec: "Fotocamera",
    elleGir: "Inserisci il codice a mano", gecersizBarkod: "Non è un codice a barre valido. Controlla le cifre.",
    elleNot: "I codici scritti a mano non danno punti. Scansiona con la fotocamera o da una foto.",
    ayniBarkod: "Hai già registrato questo prodotto nelle ultime 24 ore.",
    gunlukLimit: (n) => `Hai raggiunto il limite di oggi (${n}). A domani!`,
    bekle: (s) => `Aspetta ${s} secondi prima della prossima registrazione.`,
    agirlikSinir: (a, b) => `Per questo materiale il peso deve essere tra ${a} e ${b} g.`,
    agirlikZorunlu: "Inserisci il peso dell'imballaggio in grammi per registrarlo.",
    kurallarBaslik: "Uso corretto", kurallar: (n) => `Ogni prodotto una volta ogni 24 h · massimo ${n} registrazioni al giorno · punti solo per i codici scansionati`,
    elleKayit: "a mano",
    altBaslik: "Dai nuova vita ai tuoi rifiuti",
    sekmeTara: "Scansiona", sekmeCuzdan: "Portafoglio", sekmeOgren: "Impara", sekmeUlke: "Paese",
    ulkeSec: "Il tuo paese",
    kamera: "Scansiona con la fotocamera", kameraKapat: "Ferma la scansione",
    foto: "Da una foto",
    elle: "oppure scrivi il codice a barre:", ara: "Cerca",
    ipucu: "Consiglio: tieni il codice orizzontale, con buona luce, a 15–20 cm.",
    kameraHata: "Impossibile aprire la fotocamera. Controlla i permessi o usa “Da una foto”.",
    kutuphaneYok: "Lettore non caricato (serve internet). Puoi scrivere il codice a mano.",
    fotoOkunuyor: "Lettura della foto…", fotoYok: "Nessun codice trovato. Scatta una foto più vicina e nitida.",
    okundu: "Letto:", aranıyor: "Ricerca:",
    bulunamadi: "Prodotto non trovato nel database.",
    baglantiHata: "Errore di connessione. Controlla internet.",
    ambalaj: "Imballaggio (secondo il database):", ambalajYok: "Nessuna informazione sull'imballaggio.",
    cevrePuani: "Punteggio ambientale (Open Food Facts):",
    offKaynak: "Dati: Open Food Facts (inseriti da volontari, possono contenere errori)",
    malzemeSec: "Scegli il materiale dell'imballaggio:",
    oneri: "Consiglio:", karbon: "Impatto di carbonio",
    sifirdan: "Prodotto da zero:", geriden: "Da materiale riciclato:",
    birim: "kg CO₂e / kg", dahaAz: "in meno",
    nereye: "Dove si butta?",
    agirlik: "Peso dell'imballaggio (grammi)", agirlikOrnek: "es. 12",
    attim: "L'ho riciclato", iade: "L'ho reso al deposito",
    agirlikUyari: "Inserisci il peso in grammi per calcolare la CO₂e.",
    kaydedildi: "Salvato! +10 punti", fark: "di differenza",
    karbonNot: "Valori medi calcolati per il Regno Unito; solo produzione del materiale (trasporto escluso).",
    haritaBtn: "Punti di riciclo vicini",
    haritaBaslik: "Punti di riciclo vicini",
    konumAliniyor: "Rilevamento posizione…", noktaAraniyor: "Ricerca entro 3 km…",
    konumYok: "Posizione non disponibile, mostro la posizione predefinita. ",
    noktaYok: "Nessun punto di riciclo mappato nelle vicinanze.",
    noktaBulundu: (u, b) => `Trovati ${u} punti adatti e ${b} non specificati.`,
    haritaHata: "Impossibile caricare i dati della mappa. Riprova più tardi.",
    haritaKutuphaneYok: "Mappa non caricata (serve internet).",
    sen: "Tu", uygun: "Accetta questo materiale", belirsiz: "Tipo non specificato",
    kabul: "Accetta:", turYok: "Tipi accettati non indicati sulla mappa",
    geriDonusumNoktasi: "Punto di riciclo", iadeMakinasi: "Macchina per bottiglie/lattine", haritadaAc: "Apri nella mappa",
    biliyorMuydun: "Lo sapevi?",
    canliDiyor: (ad) => `${ad} dice:`, bufark: (x) => `Questa volta hai fatto ${x} CO₂e di differenza.`,
    puanKazandin: "+10 punti", rica: "Prego!",
    cuzdanBaslik: "Il tuo portafoglio di carbonio", toplam: "Differenza totale", puan: "Punti", seri: "Serie", gun: "giorni",
    buHafta: "Ultimi 7 giorni", islem: "registrazioni",
    rozetler: "Badge", gecmis: "Cronologia", gecmisBos: "Ancora nessuna registrazione. Scansiona un prodotto e tocca “L'ho riciclato”.",
    sifirla: "Azzera i dati", sifirlaOnay: "Sei sicuro? Tutte le registrazioni saranno eliminate.", evet: "Sì, elimina", vazgec: "Annulla",
    agirlikYok: "peso non inserito",
    ogrenBaslik: "Schede", ogrenAlt: "Ogni volta che ricicli, una creatura del bosco ti porta una nuova curiosità. Collezionale tutte!",
    kilitli: "Non ancora trovata. Ricicla qualcosa e una creatura potrebbe portartela.",
    ulkeBaslik: "Guida del paese", kutular: "Quale contenitore?", depozitoBaslik: "Deposito",
    cevreBaslik: "Cosa fa questo paese per l'ambiente?", kaynak: "Fonte",
    bilgiTarihi: "Informazioni raccolte a dicembre 2026; le regole possono cambiare.",
    depozitoUygun: "In questo paese c'è un sistema di deposito per questo imballaggio.",
    yukle: "Installa l'app", rozetKazandin: "Nuovo badge:",
    kaynaklar: "Fonti", veriKaynak: "Dati di carbonio:"
  }
};

// ---------------------------------------------------------------------
// 6) ADİL KULLANIM KURALLARI (puan istismarını engellemek için)
// Ağırlık sınırları bilimsel veri değil, uygulamanın makul kabul ettiği
// aralıklardır: tek bir ambalaj için bunun dışındaki değerler reddedilir.
// ---------------------------------------------------------------------
const KURALLAR = {
  ayniBarkodSaat: 24,   // aynı barkod bu kadar saatte bir kaydedilebilir
  gunlukLimit: 15,      // günde en fazla kayıt
  beklemeSn: 20,        // iki kayıt arası en az bekleme
  agirlik: {            // gram: [en az, en çok]
    plastik: [1, 200],
    cam: [20, 1500],
    metal: [3, 150],
    karton: [2, 600]
  }
};
