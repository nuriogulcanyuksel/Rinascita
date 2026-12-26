// =====================================================================
// Copyright (c) 2026 Nuri Oğulcan Yüksel. Tüm hakları saklıdır / All rights reserved.
// İzinsiz kopyalanamaz, kullanılamaz, dağıtılamaz. Ayrıntılar: LICENSE
// =====================================================================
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
    veri: [
      { id: "pet",  birincil: 3861.58, geri: 2211.58 },
      { id: "hdpe", birincil: 3092.89, geri: 1768.47 },
      { id: "ldpe", birincil: 2963.59, geri: 1095.58 },
      { id: "pp",   birincil: 2575.25, geri: 1310.25 },
      { id: "ps",   birincil: 4374.39, geri: 2667.35 },
      { id: "pvc",  birincil: 2942.44, geri: 1845.50 },
      { id: "plastikOrt", birincil: 3170.51, geri: 1573.07 }   // "Average plastics": türü belirtilmemiş plastik
    ],
    ad: { tr: "Plastik", en: "Plastic", it: "Plastica" },
    bilgi: {
      tr: "Çoğu PET şişe geri dönüştürülebilir; diğer plastik türlerinde bu değişir.",
      en: "Most PET bottles are recyclable; for other plastics it varies.",
      it: "La maggior parte delle bottiglie in PET è riciclabile; per le altre plastiche dipende."
    },
    oneriSekil: ["bottle"],   // bu öneri yalnızca şişe için gösterilir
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
    oneriSekil: ["can"],      // bu öneri yalnızca içecek/konserve kutusu için gösterilir
    oneri: {
      tr: "Kutuyu boş ve temiz şekilde at.",
      en: "Throw the can away empty and clean.",
      it: "Getta la lattina vuota e pulita."
    }
  },
  karton: {
    emoji: "📦",
    osm: ["paper", "cardboard", "paper_packaging", "beverage_cartons"],
    veri: [
      { id: "karton", birincil: 1198.24, geri: 1096.63 },
      { id: "kagit",  birincil: 1343.59, geri: 1048.59 }
    ],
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

// ---------------------------------------------------------------------
// 1b) MALZEME TÜRLERİ (ambalaj bileşenleri için)
// kat  = atık kategorisi (hangi kutuya gideceği, MALZEMELER anahtarı)
// veri = karbon katsayısı satırı (MALZEMELER[kat].veri içindeki id).
//        null → bu tür için doğrulanmış katsayı yok, CO2e HESAPLANMAZ.
// Not: değerler DESNZ 2026 "full set" Excel dosyasının "Material use"
// sayfasından alındı ve Temmuz 2026 tarihli "flat file" (sürüm 1.2) ile
// karşılaştırıldı. İçecek kartonu için tabloda satır yok. Türü belirsiz
// metalde alüminyum ve çelik değerleri çok farklı olduğundan hesap yapılmaz.
// ---------------------------------------------------------------------
const MALZEME_TURLERI = {
  pet:    { kat: "plastik", veri: "pet",    ad: { tr: "PET plastik", en: "PET plastic", it: "Plastica PET" } },
  hdpe:   { kat: "plastik", veri: "hdpe",   ad: { tr: "HDPE plastik", en: "HDPE plastic", it: "Plastica HDPE" } },
  ldpe:   { kat: "plastik", veri: "ldpe",   ad: { tr: "LDPE plastik", en: "LDPE plastic", it: "Plastica LDPE" } },
  pp:     { kat: "plastik", veri: "pp",   ad: { tr: "PP plastik", en: "PP plastic", it: "Plastica PP" } },
  ps:     { kat: "plastik", veri: "ps",   ad: { tr: "PS plastik", en: "PS plastic", it: "Plastica PS" } },
  pvc:    { kat: "plastik", veri: "pvc",   ad: { tr: "PVC plastik", en: "PVC plastic", it: "Plastica PVC" } },
  plastik:{ kat: "plastik", veri: "plastikOrt",   ad: { tr: "Plastik (türü belirtilmemiş)", en: "Plastic (type not specified)", it: "Plastica (tipo non specificato)" } },
  cam:    { kat: "cam",     veri: "cam",    ad: { tr: "Cam", en: "Glass", it: "Vetro" } },
  alu:    { kat: "metal",   veri: "alu",    ad: { tr: "Alüminyum", en: "Aluminium", it: "Alluminio" } },
  celik:  { kat: "metal",   veri: "celik",  ad: { tr: "Çelik (teneke)", en: "Steel (tin)", it: "Acciaio (latta)" } },
  metal:  { kat: "metal",   veri: null,     ad: { tr: "Metal (türü belirtilmemiş)", en: "Metal (type not specified)", it: "Metallo (tipo non specificato)" } },
  karton: { kat: "karton",  veri: "karton", ad: { tr: "Karton", en: "Cardboard", it: "Cartone" } },
  kagit:  { kat: "karton",  veri: "kagit",   ad: { tr: "Kâğıt", en: "Paper", it: "Carta" } },
  icecekKarton: { kat: "karton", veri: null, ad: { tr: "İçecek kartonu (çok katmanlı)", en: "Beverage carton (multilayer)", it: "Cartone per bevande (multistrato)" } }
};

// Ambalaj bileşeni şekilleri (Open Food Facts "shape" değerleri)
const SEKILLER = {
  bottle: { tr: "Şişe", en: "Bottle", it: "Bottiglia" },
  jar:    { tr: "Kavanoz", en: "Jar", it: "Barattolo" },
  can:    { tr: "Teneke kutu", en: "Can", it: "Lattina" },
  cap:    { tr: "Kapak", en: "Cap", it: "Tappo" },
  lid:    { tr: "Kapak", en: "Lid", it: "Coperchio" },
  seal:   { tr: "Mühür", en: "Seal", it: "Sigillo" },
  label:  { tr: "Etiket", en: "Label", it: "Etichetta" },
  box:    { tr: "Kutu (karton)", en: "Box", it: "Scatola" },
  bag:    { tr: "Poşet", en: "Bag", it: "Sacchetto" },
  film:   { tr: "Film", en: "Film", it: "Pellicola" },
  tray:   { tr: "Tepsi", en: "Tray", it: "Vaschetta" },
  wrapper:{ tr: "Sargı", en: "Wrapper", it: "Involucro" },
  tub:    { tr: "Kap", en: "Tub", it: "Vasetto" },
  sleeve: { tr: "Kılıf", en: "Sleeve", it: "Fascetta" },
  packet: { tr: "Paket", en: "Packet", it: "Pacchetto" },
  brick:  { tr: "Karton kutu (içecek)", en: "Carton", it: "Brick" }
};
// Farklı adlarla gelen aynı şekiller
const SEKIL_ESANLAM = { "bottle-cap": "cap", "drink-can": "can", "pot": "jar", "jar-lid": "lid", "carton": "brick", "sachet": "packet", "pouch": "bag" };

// Haritadaki OpenStreetMap "recycling:*" türlerinin adları (açılır pencerede gösterilir)
const OSM_TURLERI = {
  plastic: { tr: "plastik", en: "plastic", it: "plastica" },
  plastic_bottles: { tr: "plastik şişe", en: "plastic bottles", it: "bottiglie di plastica" },
  plastic_packaging: { tr: "plastik ambalaj", en: "plastic packaging", it: "imballaggi in plastica" },
  PET: { tr: "PET", en: "PET", it: "PET" },
  glass: { tr: "cam", en: "glass", it: "vetro" },
  glass_bottles: { tr: "cam şişe", en: "glass bottles", it: "bottiglie di vetro" },
  cans: { tr: "kutu (içecek/konserve)", en: "cans", it: "lattine" },
  aluminium: { tr: "alüminyum", en: "aluminium", it: "alluminio" },
  scrap_metal: { tr: "hurda metal", en: "scrap metal", it: "rottami metallici" },
  tin: { tr: "teneke", en: "tin", it: "latta" },
  paper: { tr: "kâğıt", en: "paper", it: "carta" },
  cardboard: { tr: "karton", en: "cardboard", it: "cartone" },
  paper_packaging: { tr: "kâğıt ambalaj", en: "paper packaging", it: "imballaggi in carta" },
  beverage_cartons: { tr: "içecek kartonu", en: "beverage cartons", it: "cartoni per bevande" }
};

const VERI_ADLARI = {
  pet:    { tr: "PET (şişe plastiği)", en: "PET (bottle plastic)", it: "PET (plastica delle bottiglie)" },
  cam:    { tr: "Cam", en: "Glass", it: "Vetro" },
  // DESNZ satırı: "Aluminium cans and foil" → kutu ve folyo (ör. kavanoz mühürü) için geçerli
  alu:    { tr: "Alüminyum (kutu ve folyo)", en: "Aluminium (cans and foil)", it: "Alluminio (lattine e fogli)" },
  celik:  { tr: "Çelik (teneke) kutu", en: "Steel (tin) can", it: "Barattolo in acciaio" },
  karton: { tr: "Karton", en: "Cardboard", it: "Cartone" },
  hdpe:   { tr: "HDPE plastik", en: "HDPE plastic", it: "Plastica HDPE" },
  ldpe:   { tr: "LDPE plastik", en: "LDPE plastic", it: "Plastica LDPE" },
  pp:     { tr: "PP plastik", en: "PP plastic", it: "Plastica PP" },
  ps:     { tr: "PS plastik", en: "PS plastic", it: "Plastica PS" },
  pvc:    { tr: "PVC plastik", en: "PVC plastic", it: "Plastica PVC" },
  plastikOrt: { tr: "Plastik (ortalama)", en: "Plastic (average)", it: "Plastica (media)" },
  kagit:  { tr: "Kâğıt", en: "Paper", it: "Carta" }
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
    belirsiz: ["metal"],                    // ülke genelinde tek kural yok: tahmin sorusu sorulmaz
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
    turKutu: { icecekKarton: "plastik" },   // içecek kartonu sarı kutuya/konteynere gider (kâğıda değil)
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
    turKutu: { icecekKarton: "plastik" },   // içecek kartonu sarı kutuya/konteynere gider (kâğıda değil)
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
// 2b) ŞEHİR KURALLARI (ülke kuralının üstüne yazar)
// Her kural: { tr, en, it, source } — "source" (resmî kaynak linki) ZORUNLU.
// Kaynağı olmayan kural uygulamada KULLANILMAZ, ülke geneli bilgisi gösterilir.
// null = henüz doğrulanmadı.
// ---------------------------------------------------------------------
const SEHIRLER = {
  TR: {
    cankaya: {
      ad: { tr: "Ankara – Çankaya", en: "Ankara – Çankaya", it: "Ankara – Çankaya" },
      // Resmî kaynak: Çankaya Belediyesi, Sıfır Atık sayfası (26 Aralık 2026'da kontrol edildi)
      kurallar: {
        plastik: { tr: "Sokaktaki mavi ambalaj konteyneri ya da mobil atık getirme merkezi", en: "Blue packaging container on the street or a mobile collection centre", it: "Contenitore blu per imballaggi in strada o centro di raccolta mobile", source: "https://www.cankaya.bel.tr/sayfalar/sifir-atik" },
        metal:   { tr: "Sokaktaki mavi ambalaj konteyneri ya da mobil atık getirme merkezi", en: "Blue packaging container on the street or a mobile collection centre", it: "Contenitore blu per imballaggi in strada o centro di raccolta mobile", source: "https://www.cankaya.bel.tr/sayfalar/sifir-atik" },
        karton:  { tr: "Sokaktaki mavi ambalaj konteyneri ya da mobil atık getirme merkezi", en: "Blue packaging container on the street or a mobile collection centre", it: "Contenitore blu per imballaggi in strada o centro di raccolta mobile", source: "https://www.cankaya.bel.tr/sayfalar/sifir-atik" },
        cam:     { tr: "Yeşil cam kumbarası ya da mobil atık getirme merkezi", en: "Green glass bank or a mobile collection centre", it: "Campana verde del vetro o centro di raccolta mobile", source: "https://www.cankaya.bel.tr/sayfalar/sifir-atik" }
      },
      renkler: { plastik: "#1e88e5", cam: "#2e7d32", metal: "#1e88e5", karton: "#1e88e5" },
      diger: {
        pil:        { tr: "Atık pil kutusu, mobil atık getirme merkezi ya da 1. Sınıf Atık Getirme Merkezi", en: "Battery box, mobile collection centre or the 1st Class Waste Collection Centre", it: "Contenitore per pile, centro mobile o Centro di raccolta di 1ª classe", source: "https://www.cankaya.bel.tr/sayfalar/sifir-atik" },
        elektronik: { tr: "Mobil atık getirme merkezi ya da 1. Sınıf Atık Getirme Merkezi. Büyük eşya için 444 06 01", en: "Mobile collection centre or the 1st Class Waste Collection Centre. For large items call 444 06 01", it: "Centro mobile o Centro di raccolta di 1ª classe. Per oggetti grandi: 444 06 01", source: "https://www.cankaya.bel.tr/sayfalar/sifir-atik" },
        ilac:       { tr: "Atık ilaç toplama noktaları ya da 1. Sınıf Atık Getirme Merkezi (bilgi: 444 06 01)", en: "Medicine collection points or the 1st Class Waste Collection Centre (info: 444 06 01)", it: "Punti di raccolta farmaci o Centro di raccolta di 1ª classe (info: 444 06 01)", source: "https://www.cankaya.bel.tr/sayfalar/sifir-atik" },
        yag:        { tr: "Bitkisel atık yağ bidonu ya da 1. Sınıf Atık Getirme Merkezi", en: "Waste cooking oil drum or the 1st Class Waste Collection Centre", it: "Bidone per oli vegetali o Centro di raccolta di 1ª classe", source: "https://www.cankaya.bel.tr/sayfalar/sifir-atik" },
        tekstil:    { tr: "Tekstil kumbarası ya da 1. Sınıf Atık Getirme Merkezi", en: "Textile bank or the 1st Class Waste Collection Centre", it: "Contenitore per tessili o Centro di raccolta di 1ª classe", source: "https://www.cankaya.bel.tr/sayfalar/sifir-atik" }
      }
    }
  },
  IT: {
    milano: {
      ad: { tr: "Milano", en: "Milan", it: "Milano" },
      kurallar: {
        // Resmî kaynak: AMSA (Milano'nun atık şirketi), 22 Aralık 2026'da kontrol edildi
        plastik: { tr: "Sarı şeffaf torba (plastica e metallo)", en: "Transparent yellow bag (plastica e metallo)", it: "Sacco giallo trasparente (plastica e metallo)", source: "https://www.amsa.it/it/milano/servizi/raccolta-differenziata" },
        metal:   { tr: "Sarı şeffaf torba, plastikle birlikte (plastica e metallo)", en: "Transparent yellow bag, together with plastic (plastica e metallo)", it: "Sacco giallo trasparente, insieme alla plastica", source: "https://www.amsa.it/it/milano/servizi/raccolta-differenziata" },
        cam:     { tr: "Cam kutusu (vetro); yeni kutularda kapak yeşil", en: "Glass bin (vetro); new bins have a green lid", it: "Cassonetto del vetro (coperchio verde nei nuovi contenitori)", source: "https://www.amsa.it/it/milano/servizi/imprese/cassonetti" },
        karton:  { tr: "Kâğıt-karton kutusu; yeni kutularda kapak mavi, eskiler beyaz. İçecek kartonları da buraya", en: "Paper and cardboard bin; new bins have a blue lid, old ones are white. Beverage cartons go here too", it: "Cassonetto carta e cartone (coperchio blu nei nuovi, bianco nei vecchi); anche i cartoni per bevande", source: "https://www.amsa.it/it/milano/servizi/dove-lo-butto" }
      },
      renkler: { plastik: "#f9c80e", cam: "#2e7d32", metal: "#f9c80e", karton: "#1e88e5" },
      diger: {
        pil:        { tr: "Şehirdeki pil toplama kapları", en: "Battery containers around the city", it: "Contenitori per pile in città", source: "https://www.amsa.it/it/milano/servizi/cassonetti-stradali-contenitori" },
        elektronik: { tr: "Küçük cihazlar (en fazla 25×25 cm) ecoisola'ya; büyükler Ricicleria'ya", en: "Small devices (max 25×25 cm) go to an ecoisola; larger ones to a Ricicleria", it: "Piccoli apparecchi (max 25×25 cm) nelle ecoisole; i grandi in Ricicleria", source: "https://www.amsa.it/it/milano/servizi/ecoisole-raee" },
        ilac:       { tr: "Tarihi geçmiş ilaç toplama kapları", en: "Containers for expired medicines", it: "Contenitori per farmaci scaduti", source: "https://www.amsa.it/it/milano/servizi/cassonetti-stradali-contenitori" },
        yag:        { tr: "Katılan mağazalar, CAM (mobil merkez) ya da Ricicleria", en: "Participating shops, the CAM (mobile centre) or a Ricicleria", it: "Punti vendita aderenti, CAM o Riciclerie", source: "https://www.amsa.it/it/milano/servizi/dove-lo-butto" },
        tekstil:    { tr: "Sarı giysi konteyneri; temiz ve sağlam olanlar, kapalı torbada", en: "Yellow clothing container; clean items in good condition, in a closed bag", it: "Cassonetto giallo; solo capi puliti e in buono stato, in busta chiusa", source: "https://www.amsa.it/it/milano/servizi/raccolta-indumenti-usati" }
      }
    }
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
    bilesenler: "Ambalaj bileşenleri", hamBilgi: "Veritabanındaki ham bilgi",
    agirlikBilinmiyor: "ağırlık bilinmiyor", katsayiYok: "bu malzeme için karbon katsayısı yok",
    kayitliAgirlik: "kayıtlı ağırlık", tahmini: "tahmini", tahminiSec: "Ağırlığı bilmiyorsan tahmini bir tip seç (isteğe bağlı):",
    toplamUretim: (x) => `Ambalajın tamamını sıfırdan üretmek: ${x} CO₂e`,
    toplamFark: (x) => `Tamamı geri dönüştürülürse ${x} CO₂e daha az`,
    toplamYok: (l) => `Toplam hesaplanamadı: ${l}.`,
    eksikAgirlik: (b) => `${b} → ağırlık bilinmiyor`, eksikKatsayi: (b) => `${b} → karbon katsayısı yok`,
    bilesenYok: "Bu üründe ambalaj bileşeni bilgisi yok. Malzemeyi aşağıdan seç.",
    ambalajGenel: "Ambalaj", adetBirim: (n) => `${n} adet`, kayitDisi: "kayıtlı değil",
    sehirSec: "Şehir", sehirYok: "Şehir seçilmedi (ülke geneli)",
    sehirKuralYok: (s) => `${s} için bu kural henüz doğrulanmadı; ülke geneli bilgi gösteriliyor.`,
    sehirKurali: (s) => `${s} kuralı`,
    menu: "Menü", metaAciklama: "Rinascita: atıklarına yeni bir hayat ver. Ürününü tara, ambalajının karbon etkisini ve nereye atılacağını öğren.",
    plastikTur: "PET şişe", plastikDiger: "Diğer plastik", aluKutu: "Alüminyum kutu", celikKutu: "Çelik (teneke) kutu",
    elleNot: "Kamera barkodu okuyamazsa buraya yazabilirsin; puanda fark yok.",
    sekmeCanta: "Çanta", cantaBaslik: "Geri dönüşüm çantan",
    cantaAlt: "Evde biriktirdiklerini tara ve çantaya ekle. Geri dönüşüm kutusuna ya da iade makinesine attıktan sonra “Çantayı boşalttım”a bas; puanların yüklenir.",
    cantaBos: "Çantan boş. Bir ürün tara ve “Çantaya ekle”ye bas.",
    cantayaEkle: "Çantaya ekle", cantayaEklendi: (n) => `Çantaya eklendi (${n} adet)`, adet: "Adet", sil: "Çıkar",
    karsilastirmayaEkle: "Karşılaştırmaya ekle", karsilastirBaslik: "Karşılaştır",
    karsilastirAlt: "Alışverişte ürünlerin ambalajını yan yana gör. Tarama hiçbir şey kaydetmez.",
    karsilastirTemizle: "Temizle", karsilastirEklendi: "Karşılaştırmaya eklendi", karsilastirDolu: "En fazla 3 ürün karşılaştırılabilir.",
    thUrun: "Ürün", thAmbalaj: "Ambalaj", thAgirlik: "Ağırlık", thUretim: "Üretim CO₂e", enDusuk: "en düşük",
    karsilastirNot: "Sadece ambalajın sıfırdan üretimi; ürünün kendisi ve taşıma hariç. Ürün boyutları farklıysa bunu da hesaba kat.",
    ambalajTipi: "Ambalaj tipi", bilmiyorum: "Bilmiyorum", offAgirlik: "Bu ürünün kaydındaki ağırlık",
    agirlikVeriYok: "Bu ambalaj türü için güvenilir bir ortalama ağırlık bulamadık; CO₂e hesaplanmaz ama ambalajın yine sayılır.",
    karbonAyrinti: "Hesap nasıl yapıldı?", bekleyenKartlar: (n) => `Seni bekleyen ${n} kart`,
    bekleyenAlt: "Her geri dönüşümde bir orman canlısı bunlardan birini açar.",
    otoTahmin: "Ağırlık kaydı yok; hacme ve ürün türüne göre tahmin ettik. Değiştirebilirsin:",
    offOrtanca: (x) => `Open Food Facts kayıtlarında ölçülmüş ${x.n} parçanın ortancası; ölçümlerin yarısı ${x.a}–${x.b} g arasında. Senin ürünün farklı olabilir.`,
    agirlikKaynakNot: "Tipik ağırlıklar sektör kaynaklarından alındı; senin ürünün biraz farklı olabilir.",
    uretimCo2: (x) => `Ambalajı sıfırdan üretmek: ${x} CO₂e`, geriFark: (x) => `Geri dönüştürülürse ${x} CO₂e daha az`,
    taramaNot: "Tarama tek başına hiçbir şey kaydetmez.",
    depozitoVerdim: "Depozito iade makinesine verdim (uygun olanlar)", bosalttim: "Çantayı boşalttım",
    // Kamera
    kameraIzinYok: "Kamera izni verilmedi. Adres çubuğundaki kilit/kamera simgesinden izni aç ve tekrar dene.",
    kameraBulunamadi: "Bu cihazda kamera bulunamadı. “Fotoğraftan oku”yu ya da elle girişi kullan.",
    kameraMesgul: "Kamera başka bir uygulama tarafından kullanılıyor (ör. Zoom, Teams). Onu kapatıp tekrar dene.",
    kameraGuvenli: "Kamera yalnızca güvenli (https) bağlantıda çalışır.",
    kameraIpucu: "Okunmadı mı? Ürünü kameradan 15–25 cm uzakta tut, ışığı artır, barkodu düz tut. Bilgisayar kameraları yakını net göremez.",
    // Sembol
    sembolBaslik: "Barkod yok mu? Ambalajdaki geri dönüşüm sembolünden seç",
    sembolNot: "Üçgen ok içindeki sayıyı ya da altındaki kısaltmayı bul (ör. 1 PET, 41 ALU).",
    sembolDiger: "3 (PVC) ve 7 (Diğer) kodlu plastikler çoğu yerde geri dönüştürülemiyor; belediyene danış.",
    sembolKaynak: "Kodlar: AB Komisyonu Kararı 97/129/EC",
    sembolVeya: "Ya da ambalajdaki sembolden seç:",
    // DOA
    doaBaslik: "DOA depozito (Türkiye)",
    doaMetin: "Bu ambalaj DOA kapsamına girebilir: 0,10–3,01 litrelik tek kullanımlık PET, cam ya da alüminyum içecek ambalajı. Üzerinde DOA logosu varsa ezmeden ve barkodunu bozmadan DOA iade makinesine götür; ambalaj başına 1 TL DOA uygulamasındaki cüzdanına yüklenir.",
    doaLogoYok: (k) => `DOA logosu yoksa: ${k}.`,
    doaHacimDisi: "Ürün hacmi 0,10–3,01 L aralığı dışında görünüyor; DOA kapsamına girmeyebilir.",
    doaNereye: "En yakın DOA iade noktası", doaYardim: "DOA kapsamı (resmî)",
    // Alternatifler
    altBtn: "Daha az ambalaj etkili alternatif bul", altAraniyor: "Aynı kategorideki ürünler inceleniyor…",
    tema: "Tema", temaBaslik: "Tema seç", temaNot: "Logo, sekme simgesi ve renkler değişir. Telefonun ana ekranındaki uygulama simgesi aynı kalır.", kapat: "Kapat",
    altBirimG: (u) => `100 ${u} ürün başına ambalaj ağırlığı`,
    altAgirlikNot: "Bazı parçaların karbon katsayısı olmadığı için CO₂e yerine kayıtlı ambalaj ağırlığı karşılaştırıldı; yalnızca ana malzemesi aynı olan ürünler listelenir.",
    altListeBaslik: "Alternatifler", altHata: "Alternatifler alınamadı (Open Food Facts yoğun olabilir). Biraz sonra tekrar dene.",
    altKategoriYok: "Bu ürünün kategorisi veritabanında yok; alternatif aranamıyor.",
    altYok: (n) => `${n} ürün incelendi; verisi tam olup bu üründen daha düşük olan bulunamadı.`,
    altOzet: (n, m) => `${n} ürün incelendi, ${m} tanesinin ambalaj verisi karşılaştırmaya yetecek kadar tam.`,
    altBirim: (u) => `100 ${u} ürün başına ambalaj üretim CO₂e`,
    altBuUrun: "Bu ürün", altKarsilastirilamaz: "Bu ürünün ambalaj verisi ya da miktarı eksik olduğu için doğrudan kıyaslanamıyor; aşağıda verisi tam olanlar en düşükten sıralandı.",
    altNot: "Yalnızca ambalaj; ürünün kendisi dahil değil. Veri: Open Food Facts kayıtlı ağırlıkları (tahmin kullanılmadı).",
    altAc: "Aç",
    // Doğrulama
    dogrulaBaslik: "Doğrulama",
    dogrulaMetin: (ad) => `Geri dönüşüm kutusunun ya da iade makinesinin yanındayken çantandaki şu ürünün barkodunu okut: ${ad}`,
    dogrulaOkut: "Barkodu okut", dogrulaKontrol: "Kontrol et", dogrulaBaska: "Başka ürün göster",
    dogrulaPuansiz: "Puansız kaydet", dogrulaEslesmedi: (ad) => `Bu barkod beklenen ürünle (${ad}) eşleşmedi. Tekrar dene.`,
    dogrulaBasarili: "Doğrulandı!", dogrulaBarkodsuz: "Çantanda barkodlu ürün yok, bu yüzden doğrulama yapılamıyor. Puansız kaydedebilirsin.",
    dogrulaBant: (ad) => `Doğrulama: “${ad}” ürününün barkodunu okut`, iptal: "İptal",
    dogrulaBarkodYaz: "ya da barkodu yaz",
    konumKontrol: "Konumun alınıyor…", yakinKontrol: "Yakındaki geri dönüşüm noktaları kontrol ediliyor…",
    dogrulandi: (ad, m) => `Doğrulandı: ${ad}, yaklaşık ${m} m uzakta.`,
    dogrulanamadi: (r) => `${r} m içinde haritaya işlenmiş bir geri dönüşüm noktası veya iade makinesi bulunamadı.`,
    hassasDegil: (m) => `Konum yeterince hassas değil (±${m} m). GPS açıkken, açık alanda tekrar dene.`,
    konumIzinYok: "Konum alınamadı. Konum iznini açıp tekrar dene.", yakinHata: "Harita verisine ulaşılamadı. Biraz sonra tekrar dene.",
    tekrarDene: "Tekrar dene", puansizKaydet: "Puansız kaydet", osmEkle: "Bu noktayı haritaya ekle",
    osmNot: "Makine ya da kutu haritada yoksa OpenStreetMap'e ekleyebilirsin; eklenince uygulama onu da tanır.",
    cantaKural: (r, k) => k ? `Puan, çantayı bir geri dönüşüm noktasının ~${r} m yakınında boşaltınca verilir · ambalaj başına 10 puan.` : `Puan, çantayı boşaltırken kutunun yanında çantadaki bir ürünün barkodunu tekrar okuttuğunda verilir (doğrulama) · ambalaj başına 10 puan.`,
    dogrulandiKayit: "puanlı", dogrulanmadiKayit: "puansız",
    dogrulanmadiNot: "Konum doğrulanmadığı için puan yok, ama kaydın tutuldu.",
    kurallarBaslik: "Puan nasıl kazanılır?",
    thMalzeme: "Malzeme", thSifir: "Sıfırdan", thGeri: "Dönüşümden", thFark: "Fark", birimNot: "Değerler kg CO₂e / kg malzeme.", barkodLbl: "Barkod",
    tarayiciBaslat: "Taramayı başlat", hizala: "Barkodu çerçevenin içine yatay hizala",
    okuyucuYukleniyor: "Barkod okuyucu hazırlanıyor…", okuyucuHata: "Barkod okuyucu yüklenemedi. İnternet bağlantını kontrol et.",
    fener: "Fener", kameraSec: "Kamera",
    elleGir: "Barkodu elle gir", gecersizBarkod: "Bu geçerli bir barkod değil. Rakamları kontrol et.",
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
    fark: "fark",
    karbonNot: "Değerler İngiltere için hesaplanmış ortalamalardır; ham maddeden satış noktasına kadar olan salımı kapsar (kullanım ve atık aşaması hariç).",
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
    puanKazandin: (n) => `+${n} puan`, rica: "Rica ederim!",
    cuzdanBaslik: "Karbon cüzdanın", toplam: "Toplam fark", puan: "Puan", seri: "Seri", gun: "gün",
    buHafta: "Son 7 gün", islem: "ambalaj",
    rozetler: "Rozetler", gecmis: "Geçmiş", gecmisBos: "Henüz kayıt yok. Ürünleri çantaya ekle, geri dönüşüm noktasında “Çantayı boşalttım” de.",
    sifirla: "Verileri sıfırla", sifirlaOnay: "Emin misin? Tüm kayıtlar silinecek.", evet: "Evet, sil", vazgec: "Vazgeç",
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
    bilesenler: "Packaging components", hamBilgi: "Raw database information",
    agirlikBilinmiyor: "weight unknown", katsayiYok: "no carbon factor for this material",
    kayitliAgirlik: "recorded weight", tahmini: "estimated", tahminiSec: "If you don't know the weight, pick an estimated type (optional):",
    toplamUretim: (x) => `Making the whole packaging from scratch: ${x} CO₂e`,
    toplamFark: (x) => `If all of it is recycled: ${x} CO₂e less`,
    toplamYok: (l) => `Total could not be calculated: ${l}.`,
    eksikAgirlik: (b) => `${b} → weight unknown`, eksikKatsayi: (b) => `${b} → no carbon factor`,
    bilesenYok: "This product has no packaging component data. Pick the material below.",
    ambalajGenel: "Packaging", adetBirim: (n) => `${n} pcs`, kayitDisi: "not recorded",
    sehirSec: "City", sehirYok: "No city selected (national rules)",
    sehirKuralYok: (s) => `This rule for ${s} is not verified yet; national information is shown.`,
    sehirKurali: (s) => `${s} rule`,
    menu: "Menu", metaAciklama: "Rinascita: give your waste a new life. Scan a product to see its packaging's carbon impact and which bin it goes in.",
    plastikTur: "PET bottle", plastikDiger: "Other plastic", aluKutu: "Aluminium can", celikKutu: "Steel (tin) can",
    elleNot: "If the camera can't read the barcode, type it here; it earns the same points.",
    sekmeCanta: "Bag", cantaBaslik: "Your recycling bag",
    cantaAlt: "Scan what you collect at home and add it to the bag. After putting it in a recycling bin or return machine, tap “I emptied my bag” to get your points.",
    cantaBos: "Your bag is empty. Scan a product and tap “Add to bag”.",
    cantayaEkle: "Add to bag", cantayaEklendi: (n) => `Added to bag (${n})`, adet: "Qty", sil: "Remove",
    karsilastirmayaEkle: "Add to compare", karsilastirBaslik: "Compare",
    karsilastirAlt: "See packaging side by side while shopping. Scanning doesn't log anything.",
    karsilastirTemizle: "Clear", karsilastirEklendi: "Added to compare", karsilastirDolu: "You can compare up to 3 products.",
    thUrun: "Product", thAmbalaj: "Packaging", thAgirlik: "Weight", thUretim: "Production CO₂e", enDusuk: "lowest",
    karsilastirNot: "Only producing the packaging from virgin material; the product itself and transport are excluded. Mind different product sizes.",
    ambalajTipi: "Packaging type", bilmiyorum: "Don't know", offAgirlik: "Weight in this product's record",
    agirlikVeriYok: "We found no reliable average weight for this packaging type, so CO₂e isn't calculated, but the item still counts.",
    karbonAyrinti: "How was this calculated?", bekleyenKartlar: (n) => `${n} cards waiting for you`,
    bekleyenAlt: "Each time you recycle, a forest animal unlocks one of these.",
    otoTahmin: "No recorded weight; we estimated it from the volume and product type. You can change it:",
    offOrtanca: (x) => `Median of ${x.n} items weighed in Open Food Facts records; half of them are ${x.a}–${x.b} g. Your product may differ.`,
    agirlikKaynakNot: "Typical weights come from industry sources; your product may differ slightly.",
    uretimCo2: (x) => `Making this packaging from scratch: ${x} CO₂e`, geriFark: (x) => `If recycled: ${x} CO₂e less`,
    taramaNot: "Scanning alone doesn't log anything.",
    depozitoVerdim: "I used a deposit return machine (eligible items)", bosalttim: "I emptied my bag",
    kameraIzinYok: "Camera permission was denied. Allow it from the lock/camera icon in the address bar and try again.",
    kameraBulunamadi: "No camera found on this device. Use “Scan a photo” or type the code.",
    kameraMesgul: "The camera is being used by another app (e.g. Zoom, Teams). Close it and try again.",
    kameraGuvenli: "The camera only works over a secure (https) connection.",
    kameraIpucu: "Not reading? Hold the product 15–25 cm from the camera, add light, keep the barcode flat. Laptop cameras can't focus up close.",
    sembolBaslik: "No barcode? Pick the recycling symbol on the packaging",
    sembolNot: "Find the number inside the arrow triangle or the abbreviation under it (e.g. 1 PET, 41 ALU).",
    sembolDiger: "Plastics coded 3 (PVC) and 7 (Other) can't be recycled in most places; check with your council.",
    sembolKaynak: "Codes: European Commission Decision 97/129/EC",
    sembolVeya: "Or pick the symbol on the packaging:",
    doaBaslik: "DOA deposit (Türkiye)",
    doaMetin: "This packaging may be covered by DOA: single-use PET, glass or aluminium drink containers of 0.10–3.01 litres. If it carries the DOA logo, take it uncrushed with a readable barcode to a DOA return machine; 1 TRY per item goes to your DOA app wallet.",
    doaLogoYok: (k) => `No DOA logo: ${k}.`,
    doaHacimDisi: "The product size looks outside 0.10–3.01 L, so it may not be covered by DOA.",
    doaNereye: "Nearest DOA return point", doaYardim: "DOA scope (official)",
    altBtn: "Find alternatives with lower packaging impact", altAraniyor: "Checking products in the same category…",
    tema: "Theme", temaBaslik: "Choose a theme", temaNot: "Changes the logo, tab icon and colours. The app icon on your phone's home screen stays the same.", kapat: "Close",
    altBirimG: (u) => `Packaging weight per 100 ${u} of product`,
    altAgirlikNot: "Some parts have no carbon factor, so recorded packaging weight is compared instead of CO₂e; only products with the same main material are listed.",
    altListeBaslik: "Alternatives", altHata: "Couldn't load alternatives (Open Food Facts may be busy). Try again shortly.",
    altKategoriYok: "This product has no category in the database, so alternatives can't be searched.",
    altYok: (n) => `${n} products checked; none with complete packaging data was lower than this one.`,
    altOzet: (n, m) => `${n} products checked, ${m} with packaging data complete enough to compare.`,
    altBirim: (u) => `Packaging production CO₂e per 100 ${u} of product`,
    altBuUrun: "This product", altKarsilastirilamaz: "This product's packaging data or size is incomplete, so it can't be compared directly; products with complete data are listed lowest first.",
    altNot: "Packaging only; the product itself is not included. Data: weights recorded in Open Food Facts (no estimates).",
    altAc: "Open",
    dogrulaBaslik: "Verification",
    dogrulaMetin: (ad) => `When you're at the recycling bin or return machine, scan the barcode of this item from your bag: ${ad}`,
    dogrulaOkut: "Scan barcode", dogrulaKontrol: "Check", dogrulaBaska: "Show another item",
    dogrulaPuansiz: "Save without points", dogrulaEslesmedi: (ad) => `This barcode doesn't match the expected item (${ad}). Try again.`,
    dogrulaBasarili: "Verified!", dogrulaBarkodsuz: "Your bag has no items with a barcode, so it can't be verified. You can save without points.",
    dogrulaBant: (ad) => `Verification: scan the barcode of “${ad}”`, iptal: "Cancel",
    dogrulaBarkodYaz: "or type the barcode",
    konumKontrol: "Getting your location…", yakinKontrol: "Checking nearby recycling points…",
    dogrulandi: (ad, m) => `Verified: ${ad}, about ${m} m away.`,
    dogrulanamadi: (r) => `No mapped recycling point or return machine found within ${r} m.`,
    hassasDegil: (m) => `Location isn't precise enough (±${m} m). Try again outdoors with GPS on.`,
    konumIzinYok: "Couldn't get your location. Allow location access and try again.", yakinHata: "Couldn't reach map data. Try again shortly.",
    tekrarDene: "Try again", puansizKaydet: "Log without points", osmEkle: "Add this point to the map",
    osmNot: "If the machine or bin isn't on the map, you can add it to OpenStreetMap; the app will then recognise it.",
    cantaKural: (r, k) => k ? `Points are given when you empty the bag within ~${r} m of a recycling point · 10 points per item.` : `Points are given when, while emptying the bag at the bin, you re-scan the barcode of one item from it (verification) · 10 points per item.`,
    dogrulandiKayit: "points", dogrulanmadiKayit: "no points",
    dogrulanmadiNot: "No points because the location wasn't verified, but your entry was saved.",
    kurallarBaslik: "How to earn points",
    thMalzeme: "Material", thSifir: "From scratch", thGeri: "Recycled", thFark: "Saving", birimNot: "Values in kg CO₂e per kg of material.", barkodLbl: "Barcode",
    tarayiciBaslat: "Start scanning", hizala: "Line the barcode up horizontally inside the frame",
    okuyucuYukleniyor: "Preparing the barcode reader…", okuyucuHata: "Couldn't load the barcode reader. Check your connection.",
    fener: "Torch", kameraSec: "Camera",
    elleGir: "Enter barcode manually", gecersizBarkod: "That isn't a valid barcode. Check the digits.",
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
    fark: "difference",
    karbonNot: "Values are UK averages and cover emissions from raw material to the point of sale (use and waste stages excluded).",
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
    puanKazandin: (n) => `+${n} points`, rica: "You're welcome!",
    cuzdanBaslik: "Your carbon wallet", toplam: "Total difference", puan: "Points", seri: "Streak", gun: "days",
    buHafta: "Last 7 days", islem: "items",
    rozetler: "Badges", gecmis: "History", gecmisBos: "No entries yet. Add items to your bag and tap “I emptied my bag” at a recycling point.",
    sifirla: "Reset data", sifirlaOnay: "Are you sure? All entries will be deleted.", evet: "Yes, delete", vazgec: "Cancel",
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
    bilesenler: "Componenti dell'imballaggio", hamBilgi: "Dati grezzi del database",
    agirlikBilinmiyor: "peso sconosciuto", katsayiYok: "nessun fattore di carbonio per questo materiale",
    kayitliAgirlik: "peso registrato", tahmini: "stimato", tahminiSec: "Se non conosci il peso, scegli un tipo stimato (facoltativo):",
    toplamUretim: (x) => `Produrre l'intero imballaggio da zero: ${x} CO₂e`,
    toplamFark: (x) => `Se viene riciclato tutto: ${x} CO₂e in meno`,
    toplamYok: (l) => `Totale non calcolabile: ${l}.`,
    eksikAgirlik: (b) => `${b} → peso sconosciuto`, eksikKatsayi: (b) => `${b} → nessun fattore di carbonio`,
    bilesenYok: "Questo prodotto non ha dati sui componenti dell'imballaggio. Scegli il materiale qui sotto.",
    ambalajGenel: "Imballaggio", adetBirim: (n) => `${n} pz`, kayitDisi: "non registrato",
    sehirSec: "Città", sehirYok: "Nessuna città (regole nazionali)",
    sehirKuralYok: (s) => `Questa regola per ${s} non è ancora verificata; sono mostrate le informazioni nazionali.`,
    sehirKurali: (s) => `Regola di ${s}`,
    menu: "Menu", metaAciklama: "Rinascita: dai nuova vita ai tuoi rifiuti. Scansiona un prodotto per vedere l'impatto di carbonio dell'imballaggio e dove buttarlo.",
    plastikTur: "Bottiglia PET", plastikDiger: "Altra plastica", aluKutu: "Lattina in alluminio", celikKutu: "Barattolo in acciaio",
    elleNot: "Se la fotocamera non legge il codice, scrivilo qui; i punti sono gli stessi.",
    sekmeCanta: "Borsa", cantaBaslik: "La tua borsa del riciclo",
    cantaAlt: "Scansiona ciò che raccogli a casa e aggiungilo alla borsa. Dopo averlo messo nel contenitore o nella macchina, tocca “Ho svuotato la borsa” per ricevere i punti.",
    cantaBos: "La borsa è vuota. Scansiona un prodotto e tocca “Aggiungi alla borsa”.",
    cantayaEkle: "Aggiungi alla borsa", cantayaEklendi: (n) => `Aggiunto alla borsa (${n})`, adet: "Quantità", sil: "Rimuovi",
    karsilastirmayaEkle: "Aggiungi al confronto", karsilastirBaslik: "Confronta",
    karsilastirAlt: "Confronta gli imballaggi mentre fai la spesa. La scansione non registra nulla.",
    karsilastirTemizle: "Svuota", karsilastirEklendi: "Aggiunto al confronto", karsilastirDolu: "Puoi confrontare al massimo 3 prodotti.",
    thUrun: "Prodotto", thAmbalaj: "Imballaggio", thAgirlik: "Peso", thUretim: "CO₂e produzione", enDusuk: "il più basso",
    karsilastirNot: "Solo la produzione dell'imballaggio da materia vergine; prodotto e trasporto esclusi. Considera anche le diverse dimensioni.",
    ambalajTipi: "Tipo di imballaggio", bilmiyorum: "Non lo so", offAgirlik: "Peso nella scheda del prodotto",
    agirlikVeriYok: "Non abbiamo trovato un peso medio affidabile per questo imballaggio: la CO₂e non viene calcolata, ma l'imballaggio conta comunque.",
    karbonAyrinti: "Come è stato calcolato?", bekleyenKartlar: (n) => `${n} schede ti aspettano`,
    bekleyenAlt: "A ogni riciclo un animale del bosco ne sblocca una.",
    otoTahmin: "Peso non registrato; stimato in base al volume e al tipo di prodotto. Puoi cambiarlo:",
    offOrtanca: (x) => `Mediana di ${x.n} pezzi pesati nelle schede Open Food Facts; la metà è tra ${x.a} e ${x.b} g. Il tuo prodotto può essere diverso.`,
    agirlikKaynakNot: "I pesi tipici provengono da fonti di settore; il tuo prodotto può essere un po' diverso.",
    uretimCo2: (x) => `Produrre questo imballaggio da zero: ${x} CO₂e`, geriFark: (x) => `Se riciclato: ${x} CO₂e in meno`,
    taramaNot: "La scansione da sola non registra nulla.",
    depozitoVerdim: "Ho usato una macchina per il deposito (imballaggi idonei)", bosalttim: "Ho svuotato la borsa",
    kameraIzinYok: "Permesso della fotocamera negato. Consentilo dall'icona lucchetto/fotocamera nella barra degli indirizzi e riprova.",
    kameraBulunamadi: "Nessuna fotocamera trovata. Usa “Da una foto” o scrivi il codice.",
    kameraMesgul: "La fotocamera è usata da un'altra app (es. Zoom, Teams). Chiudila e riprova.",
    kameraGuvenli: "La fotocamera funziona solo con una connessione sicura (https).",
    kameraIpucu: "Non legge? Tieni il prodotto a 15–25 cm, aumenta la luce, tieni il codice dritto. Le webcam dei portatili non mettono a fuoco da vicino.",
    sembolBaslik: "Niente codice a barre? Scegli il simbolo di riciclo sulla confezione",
    sembolNot: "Cerca il numero nel triangolo di frecce o la sigla sotto (es. 1 PET, 41 ALU).",
    sembolDiger: "Le plastiche con codice 3 (PVC) e 7 (Altro) non si riciclano quasi ovunque; chiedi al tuo comune.",
    sembolKaynak: "Codici: Decisione della Commissione europea 97/129/CE",
    sembolVeya: "Oppure scegli il simbolo sulla confezione:",
    doaBaslik: "Deposito DOA (Turchia)",
    doaMetin: "Questo imballaggio può rientrare nel DOA: contenitori per bevande monouso in PET, vetro o alluminio da 0,10 a 3,01 litri. Se ha il logo DOA, portalo non schiacciato e con il codice leggibile a una macchina DOA; 1 lira per pezzo va nel portafoglio dell'app DOA.",
    doaLogoYok: (k) => `Senza logo DOA: ${k}.`,
    doaHacimDisi: "Il formato sembra fuori da 0,10–3,01 L, quindi potrebbe non rientrare nel DOA.",
    doaNereye: "Punto di restituzione DOA più vicino", doaYardim: "Ambito DOA (ufficiale)",
    altBtn: "Trova alternative con imballaggio a minore impatto", altAraniyor: "Controllo i prodotti della stessa categoria…",
    tema: "Tema", temaBaslik: "Scegli un tema", temaNot: "Cambia logo, icona della scheda e colori. L'icona dell'app sulla schermata Home resta la stessa.", kapat: "Chiudi",
    altBirimG: (u) => `Peso dell'imballaggio per 100 ${u} di prodotto`,
    altAgirlikNot: "Per alcune parti manca il fattore di carbonio: si confronta il peso registrato dell'imballaggio invece della CO₂e, solo tra prodotti con lo stesso materiale principale.",
    altListeBaslik: "Alternative", altHata: "Impossibile caricare le alternative (Open Food Facts potrebbe essere occupato). Riprova tra poco.",
    altKategoriYok: "Questo prodotto non ha una categoria nel database: impossibile cercare alternative.",
    altYok: (n) => `${n} prodotti controllati; nessuno con dati completi ha un valore più basso di questo.`,
    altOzet: (n, m) => `${n} prodotti controllati, ${m} con dati di imballaggio sufficienti per il confronto.`,
    altBirim: (u) => `CO₂e di produzione dell'imballaggio per 100 ${u} di prodotto`,
    altBuUrun: "Questo prodotto", altKarsilastirilamaz: "I dati di imballaggio o il formato di questo prodotto sono incompleti, quindi non è confrontabile direttamente; i prodotti con dati completi sono in ordine dal più basso.",
    altNot: "Solo l'imballaggio, prodotto escluso. Dati: pesi registrati in Open Food Facts (nessuna stima).",
    altAc: "Apri",
    dogrulaBaslik: "Verifica",
    dogrulaMetin: (ad) => `Quando sei al contenitore o alla macchina, scansiona il codice di questo prodotto della borsa: ${ad}`,
    dogrulaOkut: "Scansiona il codice", dogrulaKontrol: "Controlla", dogrulaBaska: "Mostra un altro prodotto",
    dogrulaPuansiz: "Salva senza punti", dogrulaEslesmedi: (ad) => `Questo codice non corrisponde al prodotto atteso (${ad}). Riprova.`,
    dogrulaBasarili: "Verificato!", dogrulaBarkodsuz: "Nella borsa non ci sono prodotti con codice a barre, quindi non si può verificare. Puoi salvare senza punti.",
    dogrulaBant: (ad) => `Verifica: scansiona il codice di “${ad}”`, iptal: "Annulla",
    dogrulaBarkodYaz: "o scrivi il codice",
    konumKontrol: "Rilevo la posizione…", yakinKontrol: "Controllo i punti di riciclo vicini…",
    dogrulandi: (ad, m) => `Verificato: ${ad}, a circa ${m} m.`,
    dogrulanamadi: (r) => `Nessun punto di riciclo o macchina mappato entro ${r} m.`,
    hassasDegil: (m) => `Posizione non abbastanza precisa (±${m} m). Riprova all'aperto con il GPS attivo.`,
    konumIzinYok: "Posizione non disponibile. Consenti l'accesso alla posizione e riprova.", yakinHata: "Dati della mappa non raggiungibili. Riprova tra poco.",
    tekrarDene: "Riprova", puansizKaydet: "Registra senza punti", osmEkle: "Aggiungi questo punto alla mappa",
    osmNot: "Se la macchina o il contenitore non è sulla mappa, puoi aggiungerlo a OpenStreetMap; poi l'app lo riconoscerà.",
    cantaKural: (r, k) => k ? `I punti arrivano quando svuoti la borsa entro ~${r} m da un punto di riciclo · 10 punti per imballaggio.` : `I punti arrivano quando, svuotando la borsa al contenitore, scansioni di nuovo il codice di un prodotto della borsa (verifica) · 10 punti per imballaggio.`,
    dogrulandiKayit: "con punti", dogrulanmadiKayit: "senza punti",
    dogrulanmadiNot: "Nessun punto perché la posizione non è stata verificata, ma la registrazione è salvata.",
    kurallarBaslik: "Come si guadagnano i punti",
    thMalzeme: "Materiale", thSifir: "Da zero", thGeri: "Riciclato", thFark: "Risparmio", birimNot: "Valori in kg CO₂e per kg di materiale.", barkodLbl: "Codice a barre",
    tarayiciBaslat: "Avvia la scansione", hizala: "Allinea il codice in orizzontale dentro la cornice",
    okuyucuYukleniyor: "Preparazione del lettore…", okuyucuHata: "Impossibile caricare il lettore. Controlla la connessione.",
    fener: "Torcia", kameraSec: "Fotocamera",
    elleGir: "Inserisci il codice a mano", gecersizBarkod: "Non è un codice a barre valido. Controlla le cifre.",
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
    fark: "di differenza",
    karbonNot: "Valori medi calcolati per il Regno Unito; coprono le emissioni dalla materia prima al punto vendita (esclusi uso e rifiuto).",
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
    puanKazandin: (n) => `+${n} punti`, rica: "Prego!",
    cuzdanBaslik: "Il tuo portafoglio di carbonio", toplam: "Differenza totale", puan: "Punti", seri: "Serie", gun: "giorni",
    buHafta: "Ultimi 7 giorni", islem: "imballaggi",
    rozetler: "Badge", gecmis: "Cronologia", gecmisBos: "Ancora nessuna registrazione. Aggiungi imballaggi alla borsa e tocca “Ho svuotato la borsa” al punto di riciclo.",
    sifirla: "Azzera i dati", sifirlaOnay: "Sei sicuro? Tutte le registrazioni saranno eliminate.", evet: "Sì, elimina", vazgec: "Annulla",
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
// 6) TİPİK AMBALAJ AĞIRLIKLARI (gram, tek ambalaj)
// Kullanıcıdan ağırlık istenmez. Önce ürünün Open Food Facts kaydındaki
// ambalaj ağırlığı kullanılır; yoksa kullanıcı aşağıdaki tiplerden birini seçer.
// PET şişe, kapak ve etiket: Open Food Facts'te ÖLÇÜLMÜŞ ağırlıkların ortancası
// (26 Aralık 2026; n = ölçüm sayısı, q = ölçümlerin ortadaki yarısı). Şişede
// litre başına 10 g'dan az ya da 60 g'dan çok (en az 20 g) kayıtlar hatalı sayıldı.
// Güvenilir bir ortalama bulamadığımız türler (karton, çelik kutu)
// için sayı uydurulmaz: CO2e hesaplanmaz, sadece adet sayılır.
// ---------------------------------------------------------------------
const AGIRLIK_KAYNAK = {
  mpe:   { ad: "Metal Packaging Europe – LCA Executive Summary 2022", url: "https://www.metalpackagingeurope.org/sites/default/files/2022-07/Metal%20Packaging%20Europe_LCA_Executive%20Summary_2022.pdf" },
  abi:   { ad: "Packaging Europe – AB InBev lightest beer bottle", url: "https://www.packagingeurope.com/ab-inbev-develops-lightest-beer-bottle-in-the-world/" },
  oi:    { ad: "British Glass – Half-litre beer bottle weighs one third less (O-I)", url: "https://britglass.org.uk/knowledge-base/digital-library-and-information-services/half-litre-beer-bottle-weighs-one-third" },
  feve:  { ad: "Glass Online (2026) – FEVE 2023 European average", url: "https://www.glassonline.com/wp-content/uploads/2026/04/065_067_LIGHTWEIGHTING-GM-3_2026.pdf" }
};
const TIPIK_AGIRLIK = {
  pet: [
    { id: "petSu500", g: 13, ml: 500, grup: "su", n: 33, q: [11, 17], ad: { tr: "Su şişesi 0,5 L", en: "Water bottle 0.5 L", it: "Bottiglia d'acqua 0,5 L", de: "Wasserflasche 0,5 L", es: "Botella de agua 0,5 L" } },
    { id: "petSu1000", g: 25, ml: 1000, grup: "su", n: 7, q: [23, 30], ad: { tr: "Su şişesi 1 L", en: "Water bottle 1 L", it: "Bottiglia d'acqua 1 L", de: "Wasserflasche 1 L", es: "Botella de agua 1 L" } },
    { id: "petSu1500", g: 27, ml: 1500, grup: "su", n: 27, q: [24, 31], ad: { tr: "Su şişesi 1,5 L", en: "Water bottle 1.5 L", it: "Bottiglia d'acqua 1,5 L", de: "Wasserflasche 1,5 L", es: "Botella de agua 1,5 L" } },
    { id: "petGaz500", g: 22, ml: 500, grup: "gazli", n: 8, q: [21, 23], ad: { tr: "Gazlı içecek şişesi 0,5 L", en: "Soda bottle 0.5 L", it: "Bottiglia di bibita gassata 0,5 L", de: "Limonadenflasche 0,5 L", es: "Botella de refresco 0,5 L" } },
    { id: "petGaz1000", g: 33, ml: 1000, grup: "gazli", n: 5, q: [30, 34], ad: { tr: "Gazlı içecek şişesi 1 L", en: "Soda bottle 1 L", it: "Bottiglia di bibita gassata 1 L", de: "Limonadenflasche 1 L", es: "Botella de refresco 1 L" } },
    { id: "petGaz1500", g: 40, ml: 1500, grup: "gazli", n: 11, q: [38, 41], ad: { tr: "Gazlı içecek şişesi 1,5 L", en: "Soda bottle 1.5 L", it: "Bottiglia di bibita gassata 1,5 L", de: "Limonadenflasche 1,5 L", es: "Botella de refresco 1,5 L" } }
  ],
  alu: [
    { id: "alu250", ml: 250, g: 10, k: "mpe", ad: { tr: "Kutu 250 ml", en: "Can 250 ml", it: "Lattina 250 ml" } },
    { id: "alu330", ml: 330, g: 12, k: "mpe", ad: { tr: "Kutu 330 ml", en: "Can 330 ml", it: "Lattina 330 ml" } },
    { id: "alu500", ml: 500, g: 15, k: "mpe", ad: { tr: "Kutu 500 ml", en: "Can 500 ml", it: "Lattina 500 ml" } }
  ],
  cam: [
    { id: "camLong", g: 180, k: "abi",  ad: { tr: "Standart longneck bira şişesi (330–355 ml)", en: "Standard longneck beer bottle (330–355 ml)", it: "Bottiglia longneck standard (330–355 ml)" } },
    { id: "cam500",  g: 300, k: "oi",   ad: { tr: "Hafif bira şişesi 500 ml", en: "Lightweight beer bottle 500 ml", it: "Bottiglia di birra leggera 500 ml" } },
    { id: "cam750",  g: 450, k: "feve", ad: { tr: "Şarap şişesi 750 ml (Avrupa ort.)", en: "Wine bottle 750 ml (EU average)", it: "Bottiglia di vino 750 ml (media UE)" } }
  ]
};
// Su ve gazlı içecek şişelerinin küçük parçaları (yalnızca bu iki ürün grubunda kullanılır)
const KAPAK_AD = { tr: "Şişe kapağı", en: "Bottle cap", it: "Tappo", de: "Flaschenverschluss", es: "Tapón" };
const ETIKET_AD = { tr: "Şişe etiketi", en: "Bottle label", it: "Etichetta", de: "Flaschenetikett", es: "Etiqueta" };
const TIPIK_PARCA = {
  su: {
    cap:   { hdpe: { g: 1.4, n: 71, q: [1.3, 2] }, plastik: { g: 2, n: 19, q: [1.8, 2] } },
    label: { pp: { g: 0.4, n: 25, q: [0.1, 0.5] }, plastik: { g: 0.4, n: 32, q: [0.3, 0.6] }, kagit: { g: 0.8, n: 18, q: [0.7, 1.2] } }
  },
  gazli: {
    cap:   { hdpe: { g: 2, n: 39, q: [1.7, 2.2] }, plastik: { g: 2, n: 21, q: [1.8, 2.8] } },
    label: { plastik: { g: 0.6, n: 29, q: [0.4, 1] }, kagit: { g: 1, n: 8, q: [0.4, 1] } }
  }
};

// ---------------------------------------------------------------------
// 7) ÇANTA VE PUAN KURALLARI
// Puan sadece çanta bir geri dönüşüm noktasının / iade makinesinin
// yakınında boşaltılınca verilir (konum + OpenStreetMap ile kontrol).
// ---------------------------------------------------------------------
const CANTA_AYAR = {
  yaricapM: 150,        // noktaya en fazla bu kadar metre uzakta olmalısın
  hassasiyetM: 150,     // konum bundan daha belirsizse doğrulama yapılmaz
  adetPuan: 10,         // ambalaj başına puan
  // Konum doğrulaması: Türkiye'deki iade makineleri henüz haritada (OpenStreetMap)
  // olmadığı için şimdilik kapalı. Açmak için true yap.
  konumDogrulama: false,
  // Tarama doğrulaması (Bower yöntemi): boşaltırken çantadaki rastgele bir
  // ürünün barkodu kutunun yanında tekrar okutulur; eşleşirse puan verilir.
  taramaDogrulama: true
};

// ---------------------------------------------------------------------
// Ambalajdaki geri dönüşüm kodları (barkodu olmayan ürünler için)
// Kaynak: Avrupa Komisyonu Kararı 97/129/EC (ambalaj malzemeleri tanımlama sistemi)
// 3 (PVC) ve 7 (Diğer) bilerek listede yok: çoğu yerde ayrı toplanmıyor.
// ---------------------------------------------------------------------
const SEMBOL_KAYNAK = { ad: "EUR-Lex: 97/129/EC", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:31997D0129" };
const SEMBOLLER = [
  { kod: 1,  kisa: "PET",  tur: "pet" },
  { kod: 2,  kisa: "HDPE", tur: "hdpe" },
  { kod: 4,  kisa: "LDPE", tur: "ldpe" },
  { kod: 5,  kisa: "PP",   tur: "pp" },
  { kod: 6,  kisa: "PS",   tur: "ps" },
  { kod: 20, kisa: "PAP",  tur: "karton" },   // oluklu mukavva
  { kod: 21, kisa: "PAP",  tur: "karton" },   // diğer karton
  { kod: 22, kisa: "PAP",  tur: "kagit" },    // kâğıt
  { kod: 40, kisa: "FE",   tur: "celik" },
  { kod: 41, kisa: "ALU",  tur: "alu" },
  { kod: 70, kisa: "GL",   tur: "cam" },      // renksiz cam
  { kod: 71, kisa: "GL",   tur: "cam" },      // yeşil cam
  { kod: 72, kisa: "GL",   tur: "cam" }       // kahverengi cam
];

// ---------------------------------------------------------------------
// Türkiye DOA (Depozitosu Olan Ambalajlar) kapsamı
// Resmî: "0,10 L ile 3,01 L arasındaki, DYS işaretli, tek kullanımlık boş
// PET, cam ve alüminyum içecek ambalajları iade edilebilir." (doa.gov.tr yardım merkezi)
// Ezilmemiş olmalı, barkodu okunmalı (CNN Türk, Temmuz 2026). İade bedeli 1 TL.
// ---------------------------------------------------------------------
const DOA = {
  turler: ["pet", "cam", "alu"], sekiller: [null, "bottle", "can"],
  enAzMl: 100, enFazlaMl: 3010,
  yardim: "https://doa.gov.tr/en/help-center",
  nereye: "https://doa.gov.tr/ambalaj-iadesi-nereye-yapilir"
};

// ---------------------------------------------------------------------
// Temalar: logo + sekme simgesi + renkler. Renk değişkenleri style.css'te
// (:root[data-tema="..."]). Yeni tema eklerken ikisini birlikte güncelle.
// "z": logo zemini, "a": açık renk, "b": orta renk
// ---------------------------------------------------------------------
const TEMALAR = [
  { id: "yaprak", ad: { tr: "Yaprak", en: "Leaf", it: "Foglia" }, z: "#1f6b3a",
    svg: '<path d="M376 136C224 136 136 216 136 376c152 0 240-80 240-240z" fill="#fff"/><path d="M144 368l144-144" stroke="#1f6b3a" stroke-width="26" stroke-linecap="round"/>' },
  { id: "sonsuz", ad: { tr: "Sonsuz döngü", en: "Endless loop", it: "Ciclo infinito" }, z: "#0f6070",
    svg: '<path d="M256 268c-40-56-80-84-120-84-48 0-84 38-84 84s36 84 84 84c40 0 80-28 120-84zm0 0c40 56 80 84 120 84 48 0 84-38 84-84s-36-84-84-84c-40 0-80 28-120 84z" fill="none" stroke="#fff" stroke-width="40" stroke-linejoin="round"/><path d="M362 160c26-44 70-56 100-48-6 38-36 72-88 76" fill="#8fd6de"/>' },
  { id: "kelebek", ad: { tr: "Kelebek", en: "Butterfly", it: "Farfalla" }, z: "#5b3a8c",
    svg: '<g fill="#d3bdf0"><path d="M248 250C200 150 110 120 80 160c-30 40 10 120 168 100z"/><path d="M264 250c48-100 138-130 168-90 30 40-10 120-168 100z"/></g><g fill="#a583d6"><path d="M248 270c-90 0-140 40-120 80 20 36 90 20 120-60z"/><path d="M264 270c90 0 140 40 120 80-20 36-90 20-120-60z"/></g><rect x="246" y="190" width="20" height="170" rx="10" fill="#fff"/><g stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"><path d="M252 192c-10-30-24-44-40-50"/><path d="M260 192c10-30 24-44 40-50"/></g>' },
  { id: "filiz", ad: { tr: "Toprak ve filiz", en: "Soil and sprout", it: "Terra e germoglio" }, z: "#80461f",
    svg: '<path d="M92 366c50-44 278-44 328 0-26 40-88 58-164 58S118 406 92 366z" fill="#e3bd94"/><path d="M256 346V206" stroke="#fff" stroke-width="26" stroke-linecap="round"/><path d="M256 250c-8-68-62-100-124-96 8 62 58 98 124 96z" fill="#c4e3b0"/><path d="M256 214c6-72 60-110 128-104-8 66-62 104-128 104z" fill="#fff"/>' }
];

// ---------------------------------------------------------------------
// 9) AMBALAJ DIŞI ATIKLAR (pil, elektronik, ilaç, yağ, giysi)
// Şehir kuralı (SEHIRLER[..][..].diger) varsa o gösterilir, yoksa ülke kuralı.
// null = doğrulanmış kaynak yok → uygulama "belediyene sor" der, tahmin etmez.
// Kontrol tarihi: 26 Aralık 2026
// ---------------------------------------------------------------------
const DIGER_ATIKLAR = [
  { id: "pil", emoji: "🔋", ad: { tr: "Pil ve batarya", en: "Batteries", it: "Pile e batterie" },
    uyari: { tr: "Çöpe atma. Cihazdan kolayca çıkıyorsa pili ayır.", en: "Not in the bin. Remove it from the device if that is easy.", it: "Mai nella spazzatura. Toglila dall'apparecchio se è facile." } },
  { id: "elektronik", emoji: "🔌", ad: { tr: "Elektronik eşya, kablo", en: "Electronics, cables", it: "Apparecchi elettronici, cavi" },
    uyari: { tr: "Vermeden önce kişisel verilerini sil.", en: "Delete your personal data first.", it: "Prima cancella i tuoi dati personali." } },
  { id: "ilac", emoji: "💊", ad: { tr: "İlaç", en: "Medicines", it: "Farmaci" },
    uyari: { tr: "Lavaboya ya da tuvalete dökme; çocukların ulaşamayacağı yerde beklet.", en: "Never pour down the sink or toilet; keep out of children's reach.", it: "Mai nel lavandino o nel WC; tieni lontano dai bambini." } },
  { id: "yag", emoji: "🍳", ad: { tr: "Kızartma yağı", en: "Used cooking oil", it: "Olio da cucina usato" },
    uyari: { tr: "Lavaboya dökme. Soğuyunca kapaklı bir şişede biriktir.", en: "Never down the sink. Let it cool and collect it in a closed bottle.", it: "Mai nel lavandino. Fallo raffreddare e raccoglilo in una bottiglia chiusa." } },
  { id: "tekstil", emoji: "👕", ad: { tr: "Giysi ve ayakkabı", en: "Clothes and shoes", it: "Vestiti e scarpe" },
    uyari: { tr: "Temiz ve kuru olsun; kullanılabilir durumdaysa önce bağışlamayı düşün.", en: "Clean and dry; if still wearable, consider donating first.", it: "Puliti e asciutti; se ancora usabili, pensa prima a donarli." } }
];
const DIGER_KURALLAR = {
  TR: { pil: { tr: "Belediyenin toplama noktası ya da atık getirme merkezi", en: "Municipal collection point or waste collection centre", it: "Punto di raccolta comunale o centro di raccolta", source: "https://halksagligi.hacettepe.edu.tr/duyurular/halkayonelik/sifiratik2019.pdf" }, elektronik: { tr: "Belediyenin toplama noktası ya da atık getirme merkezi", en: "Municipal collection point or waste collection centre", it: "Punto di raccolta comunale o centro di raccolta", source: "https://halksagligi.hacettepe.edu.tr/duyurular/halkayonelik/sifiratik2019.pdf" }, ilac: { tr: "Belediyenin toplama noktası ya da atık getirme merkezi", en: "Municipal collection point or waste collection centre", it: "Punto di raccolta comunale o centro di raccolta", source: "https://halksagligi.hacettepe.edu.tr/duyurular/halkayonelik/sifiratik2019.pdf" }, yag: { tr: "Belediyenin toplama noktası ya da atık getirme merkezi", en: "Municipal collection point or waste collection centre", it: "Punto di raccolta comunale o centro di raccolta", source: "https://halksagligi.hacettepe.edu.tr/duyurular/halkayonelik/sifiratik2019.pdf" }, tekstil: null },
  IT: {
    pil:        { tr: "Süpermarket ve mağazalardaki pil kutuları", en: "Battery containers in supermarkets and shops", it: "Contenitori nei supermercati e in altri negozi", source: "https://www.cosedicasa.com/news/notizie/raccolta-differenziata-senza-errori-guida-dividere-rifiuti-casa-46741" },
    elektronik: { tr: "25 cm'den küçükse büyük elektronik mağazalarına (400 m² üstü), satın alma şartı olmadan; ya da belediyenin isola ecologica'sına", en: "Under 25 cm: large electronics shops (over 400 m²), no purchase needed; or the municipal isola ecologica", it: "Sotto i 25 cm nei negozi oltre 400 m², senza obbligo d'acquisto; oppure all'isola ecologica", source: "https://www.cosedicasa.com/news/notizie/raccolta-differenziata-senza-errori-guida-dividere-rifiuti-casa-46741" },
    ilac:       { tr: "Eczanelerdeki beyaz ilaç kutusu; karton kutusu ve prospektüsü kâğıda", en: "White medicine bin at pharmacies; box and leaflet go with paper", it: "Contenitore bianco in farmacia; scatola e foglietto nella carta", source: "https://www.altroconsumo.it/salute/farmaci/consigli/farmaci-smaltimento" },
    yag:        { tr: "Belediyenin yağ toplama kapları ya da isola ecologica", en: "Municipal oil containers or the isola ecologica", it: "Contenitori comunali per l'olio o isola ecologica", source: "https://altroconsumo.it/vita-privata-famiglia/vivere-sostenibile/consigli/smaltimento-olio-esausto" },
    tekstil:    { tr: "Sokaktaki giysi konteynerleri (genelde sarı)", en: "Street clothing containers (usually yellow)", it: "Contenitori stradali per abiti (di solito gialli)", source: "https://www.cosedicasa.com/news/notizie/raccolta-differenziata-senza-errori-guida-dividere-rifiuti-casa-46741" }
  },
  DE: {
    pil:        { tr: "Mağazalardaki pil kutuları ya da belediyenin geri dönüşüm merkezi (Wertstoffhof)", en: "Battery boxes in shops or the recycling centre (Wertstoffhof)", it: "Contenitori nei negozi o centro di riciclaggio (Wertstoffhof)", source: "https://www.umweltbundesamt.de/en/umwelttipps-fuer-den-alltag/proper-waste-separation-to-save-resources-protect" },
    elektronik: { tr: "Mağazaya iade, toplama noktası ya da Wertstoffhof", en: "Retailer, collection point or Wertstoffhof", it: "Negozio, punto di raccolta o Wertstoffhof", source: "https://www.umweltbundesamt.de/en/umwelttipps-fuer-den-alltag/proper-waste-separation-to-save-resources-protect" },
    ilac:       { tr: "Çoğu yerde normal çöp (Restmüll); bazı eczaneler de alır. Bölgen için: arzneimittelentsorgung.de", en: "Usually the general waste bin (Restmüll); some pharmacies take them. For your area: arzneimittelentsorgung.de", it: "Di solito nell'indifferenziato (Restmüll); alcune farmacie li ritirano. Per la tua zona: arzneimittelentsorgung.de", source: "https://www.umweltbundesamt.de/en/umwelttipps-fuer-den-alltag/proper-waste-separation-to-save-resources-protect" },
    yag:        { tr: "Az miktar organik çöpe; fazlası ayrı toplanır, belediyeye sor", en: "Small amounts in organic waste; larger amounts separately, ask your municipality", it: "Piccole quantità nell'organico; quantità maggiori a parte, chiedi al comune", source: "https://www.umweltbundesamt.de/en/umwelttipps-fuer-den-alltag/proper-waste-separation-to-save-resources-protect" },
    tekstil:    { tr: "Giyilebilirse giysi konteyneri; giyilemeyecek durumdaysa belediyeye sor", en: "Clothing container if wearable; otherwise ask your municipality", it: "Contenitore per abiti se indossabili; altrimenti chiedi al comune", source: "https://www.umweltbundesamt.de/en/umwelttipps-fuer-den-alltag/proper-waste-separation-to-save-resources-protect" }
  },
  ES: {
    pil:        { tr: "Mağazalardaki pil kapları ya da punto limpio", en: "Battery containers in shops or the punto limpio", it: "Contenitori nei negozi o punto limpio", source: "https://www.comunidad.madrid/servicios/consumo/reciclaje-donde-tirar-cada-producto" },
    elektronik: { tr: "Punto limpio ya da elektronik satan mağazalar", en: "Punto limpio or shops selling electronics", it: "Punto limpio o negozi di elettronica", source: "https://www.comunidad.madrid/servicios/consumo/reciclaje-donde-tirar-cada-producto" },
    ilac:       { tr: "Eczanelerdeki SIGRE kutusu", en: "SIGRE box at pharmacies", it: "Contenitore SIGRE in farmacia", source: "https://www.comunidad.madrid/servicios/consumo/reciclaje-donde-tirar-cada-producto" },
    yag:        { tr: "Sokaktaki yağ konteyneri ya da punto limpio", en: "Street oil container or the punto limpio", it: "Contenitore stradale per l'olio o punto limpio", source: "https://www.comunidad.madrid/servicios/consumo/reciclaje-donde-tirar-cada-producto" },
    tekstil:    { tr: "İzinli giysi konteynerleri", en: "Authorised clothing containers", it: "Contenitori autorizzati per abiti", source: "https://www.comunidad.madrid/servicios/consumo/reciclaje-donde-tirar-cada-producto" }
  }
};

// ---------------------------------------------------------------------
// 10) AYARLAR, TANITIM, HAKKINDA, ÖĞRENME MODU metinleri
// ---------------------------------------------------------------------
const PROJE = { yapan: "Nuri Oğulcan Yüksel", depo: "https://github.com/nuriogulcanyuksel/Rinascita", site: "https://nuriogulcanyuksel.github.io/Rinascita/" };
Object.assign(METINLER.tr, {
  ayarlar: "Ayarlar",
  digerBaslik: "Ambalaj değil mi? Pil, ilaç, elektronik, yağ, giysi", digerKart: "Ambalaj dışındaki atıklar",
  digerYok: "Bu ülke için doğrulanmış bir kaynak yok; belediyene sor.",
  ogrModu: "Öğrenme modu", ogrModuAlt: "Ürün taranınca önce hangi kutuya gideceğini tahmin edersin, sonra doğrusu gösterilir. Kapalıyken cevap doğrudan çıkar.",
  ogrSoru: (p) => `Sence bu parça nereye gider? ${p}`, ogrGec: "Geç, cevabı göster",
  ogrDogru: "Doğru bildin!", ogrYanlis: (k) => `Doğrusu: ${k}`,
  raporBaslik: "Öğrenme raporun", raporBos: "Henüz tahmin yok. Bir ürün tara ve ilk tahminini yap.",
  raporOzet: (d, n) => `${n} tahminde ${d} doğru`, raporGelisim: (a, b) => `İlk 10 tahminin: %${a} doğru · son 10 tahminin: %${b} doğru`,
  raporIndir: "Raporu indir (CSV)", ac: "Aç", kapatMod: "Kapat",
  yedekBaslik: "Verilerim", yedekAlt: "Kayıtların yalnızca bu cihazda durur. Telefon değiştirmeden önce yedeğini indir.",
  yedekIndir: "Yedeği indir", yedekYukle: "Yedekten geri yükle", yedekOnay: "Bu cihazdaki kayıtların yerine yedektekiler gelecek. Devam edilsin mi?",
  yedekTamam: "Yedek yüklendi", yedekHata: "Bu dosya geçerli bir Rinascita yedeği değil.",
  tanitimTekrar: "Tanıtımı göster", hataBildir: "Hata bildir", hakkinda: "Hakkında ve gizlilik",
  tanitim: [["📷", "Tara", "Ürünün barkodunu okut. Ambalajın hangi parçası hangi kutuya gidiyor, hemen gör."],
            ["🎒", "Çantana ekle", "Biriktirdiklerini çantaya ekle. Kutunun yanında “Çantayı boşalttım” de ve bir ürünü yeniden okut; puanın gelsin."],
            ["🌱", "Farkını gör", "Karbon farkını, rozetlerini ve ülkenin kurallarını takip et. Hesap açman gerekmez."]],
  ileri: "İleri", basla: "Başla", atla: "Atla",
  hakkindaMetin: (y) => [["Rinascita nedir?", `İtalyanca “yeniden doğuş”. Ambalajın nereye atılacağını ve karbon etkisini öğreten bir öğrenci projesi. Yapan: ${y}.`],
    ["Verilerin nerede?", "Kayıtların, puanın ve ayarların yalnızca bu cihazda, tarayıcında durur. Hesap, reklam ya da izleme kodu yoktur."],
    ["Dışarıya ne gider?", "Okuttuğun barkod ve ürün kategorisi, bilgisini almak için Open Food Facts'e gider. Haritayı açarsan konumun, yakındaki noktaları bulmak için OpenStreetMap (Overpass) sunucusuna gider. Uygulama GitHub Pages'ten, kütüphaneler jsDelivr ve unpkg'den yüklenir; bu hizmetler IP adresini görebilir. Kamera görüntüsü cihazından çıkmaz."],
    ["Bilgiler nereden?", "Karbon: UK DESNZ/Defra 2026. Ürünler: Open Food Facts. Harita: OpenStreetMap. Kutu kuralları: yanlarındaki bağlantılar. Kaynağı bulunamayan bilgi gösterilmez."],
    ["Uyarı", "Kurallar değişebilir; emin değilsen belediyene sor."]],
  paylas: "Paylaş", kopyalandi: "Panoya kopyalandı",
  paylasCuzdan: (c, p, a) => `Rinascita ile ${a} ambalajı geri dönüştürdüm: ${c} CO₂e fark, ${p} puan. Sen de dene:`,
  paylasUrun: (ad, l) => `${ad} ambalajı nereye atılır?\n${l}\nRinascita ile baktım:`
});
Object.assign(METINLER.en, {
  ayarlar: "Settings",
  digerBaslik: "Not packaging? Batteries, medicines, electronics, oil, clothes", digerKart: "Waste other than packaging",
  digerYok: "No verified source for this country; ask your municipality.",
  ogrModu: "Learning mode", ogrModuAlt: "After a scan you first guess the bin, then see the answer. When off, the answer appears straight away.",
  ogrSoru: (p) => `Where do you think this part goes? ${p}`, ogrGec: "Skip, show the answer",
  ogrDogru: "You got it!", ogrYanlis: (k) => `Correct answer: ${k}`,
  raporBaslik: "Your learning report", raporBos: "No guesses yet. Scan a product and make your first guess.",
  raporOzet: (d, n) => `${d} correct out of ${n} guesses`, raporGelisim: (a, b) => `First 10 guesses: ${a}% correct · last 10 guesses: ${b}% correct`,
  raporIndir: "Download report (CSV)", ac: "Turn on", kapatMod: "Turn off",
  yedekBaslik: "My data", yedekAlt: "Your entries live only on this device. Download a backup before changing phones.",
  yedekIndir: "Download backup", yedekYukle: "Restore from backup", yedekOnay: "The entries on this device will be replaced by the backup. Continue?",
  yedekTamam: "Backup restored", yedekHata: "This file isn't a valid Rinascita backup.",
  tanitimTekrar: "Show the intro", hataBildir: "Report a problem", hakkinda: "About and privacy",
  tanitim: [["📷", "Scan", "Scan a product's barcode and see which part of the packaging goes in which bin."],
            ["🎒", "Add to your bag", "Collect items in the bag. At the bin tap “I emptied my bag” and re-scan one item to earn points."],
            ["🌱", "See your impact", "Follow your carbon difference, badges and your country's rules. No account needed."]],
  ileri: "Next", basla: "Start", atla: "Skip",
  hakkindaMetin: (y) => [["What is Rinascita?", `Italian for “rebirth”. A student project that teaches where packaging goes and what its carbon impact is. Made by ${y}.`],
    ["Where is your data?", "Your entries, points and settings stay in the browser on this device. No account, ads or tracking code."],
    ["What leaves the device?", "The barcode you scan and the product category go to Open Food Facts to look up the product. If you open the map, your location goes to an OpenStreetMap (Overpass) server to find nearby points. The app is served by GitHub Pages and libraries by jsDelivr and unpkg; these services can see your IP address. Camera images never leave your device."],
    ["Where does the information come from?", "Carbon: UK DESNZ/Defra 2026. Products: Open Food Facts. Map: OpenStreetMap. Bin rules: the links next to them. Information without a source isn't shown."],
    ["Note", "Rules can change; if unsure, ask your municipality."]],
  paylas: "Share", kopyalandi: "Copied to clipboard",
  paylasCuzdan: (c, p, a) => `I recycled ${a} items with Rinascita: a ${c} CO₂e difference, ${p} points. Try it:`,
  paylasUrun: (ad, l) => `Where does the packaging of ${ad} go?\n${l}\nChecked with Rinascita:`
});
Object.assign(METINLER.it, {
  ayarlar: "Impostazioni",
  digerBaslik: "Non è un imballaggio? Pile, farmaci, elettronica, olio, vestiti", digerKart: "Rifiuti diversi dagli imballaggi",
  digerYok: "Nessuna fonte verificata per questo paese; chiedi al tuo comune.",
  ogrModu: "Modalità apprendimento", ogrModuAlt: "Dopo la scansione provi a indovinare il contenitore, poi vedi la risposta. Se è spenta, la risposta appare subito.",
  ogrSoru: (p) => `Secondo te dove va questa parte? ${p}`, ogrGec: "Salta, mostra la risposta",
  ogrDogru: "Esatto!", ogrYanlis: (k) => `Risposta corretta: ${k}`,
  raporBaslik: "Il tuo rapporto di apprendimento", raporBos: "Ancora nessuna risposta. Scansiona un prodotto e prova.",
  raporOzet: (d, n) => `${d} risposte corrette su ${n}`, raporGelisim: (a, b) => `Prime 10: ${a}% corrette · ultime 10: ${b}% corrette`,
  raporIndir: "Scarica il rapporto (CSV)", ac: "Attiva", kapatMod: "Disattiva",
  yedekBaslik: "I miei dati", yedekAlt: "I tuoi dati sono solo su questo dispositivo. Scarica una copia prima di cambiare telefono.",
  yedekIndir: "Scarica la copia", yedekYukle: "Ripristina da una copia", yedekOnay: "I dati su questo dispositivo saranno sostituiti da quelli della copia. Continuare?",
  yedekTamam: "Copia ripristinata", yedekHata: "Questo file non è una copia valida di Rinascita.",
  tanitimTekrar: "Mostra l'introduzione", hataBildir: "Segnala un problema", hakkinda: "Informazioni e privacy",
  tanitim: [["📷", "Scansiona", "Scansiona il codice a barre e scopri quale parte dell'imballaggio va in quale contenitore."],
            ["🎒", "Aggiungi alla borsa", "Raccogli gli imballaggi nella borsa. Al contenitore tocca “Ho svuotato la borsa” e scansiona di nuovo un prodotto per avere i punti."],
            ["🌱", "Vedi la differenza", "Segui la tua differenza di carbonio, i badge e le regole del paese. Non serve un account."]],
  ileri: "Avanti", basla: "Inizia", atla: "Salta",
  hakkindaMetin: (y) => [["Che cos'è Rinascita?", `Un progetto studentesco che insegna dove va ogni imballaggio e qual è il suo impatto di carbonio. Autore: ${y}.`],
    ["Dove sono i tuoi dati?", "Registrazioni, punti e impostazioni restano nel browser di questo dispositivo. Nessun account, pubblicità o tracciamento."],
    ["Che cosa esce dal dispositivo?", "Il codice scansionato e la categoria vanno a Open Food Facts per cercare il prodotto. Se apri la mappa, la tua posizione va a un server OpenStreetMap (Overpass) per trovare i punti vicini. L'app è servita da GitHub Pages e le librerie da jsDelivr e unpkg; questi servizi possono vedere il tuo indirizzo IP. Le immagini della fotocamera non escono dal dispositivo."],
    ["Da dove vengono le informazioni?", "Carbonio: UK DESNZ/Defra 2026. Prodotti: Open Food Facts. Mappa: OpenStreetMap. Regole: i link accanto. Le informazioni senza fonte non vengono mostrate."],
    ["Nota", "Le regole possono cambiare; in caso di dubbio chiedi al tuo comune."]],
  paylas: "Condividi", kopyalandi: "Copiato negli appunti",
  paylasCuzdan: (c, p, a) => `Ho riciclato ${a} imballaggi con Rinascita: ${c} CO₂e di differenza, ${p} punti. Prova anche tu:`,
  paylasUrun: (ad, l) => `Dove va l'imballaggio di ${ad}?\n${l}\nControllato con Rinascita:`
});
