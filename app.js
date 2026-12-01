// =====================================================================
// Rinascita – UYGULAMA MANTIĞI
// Veriler data.js'te. Kullanıcı verisi (kayıtlar, rozetler, ayarlar)
// sadece bu cihazdaki tarayıcıda (localStorage) saklanır.
// =====================================================================
(() => {
"use strict";
const $ = (id) => document.getElementById(id);

// ---------------- Kalıcı depolama (hata verirse sessizce geç) ----------------
const depo = {
  oku(anahtar, varsayilan) {
    try { const v = localStorage.getItem("eco." + anahtar); return v === null ? varsayilan : JSON.parse(v); }
    catch (e) { return varsayilan; }
  },
  yaz(anahtar, deger) {
    try { localStorage.setItem("eco." + anahtar, JSON.stringify(deger)); } catch (e) {}
  }
};

const tarayiciDili = (navigator.language || "tr").slice(0, 2);
const durum = {
  dil: depo.oku("dil", ["tr", "en", "it"].includes(tarayiciDili) ? tarayiciDili : "tr"),
  ulke: depo.oku("ulke", "TR"),
  kayitlar: depo.oku("kayitlar", []),       // {t, m, v, g, co2, iade, ad}
  bilgiler: depo.oku("bilgiler", []),      // canlıların getirdiği bilgi kartı id'leri
  gorulenUlkeler: depo.oku("ulkeler", []),
  rozetler: depo.oku("rozetler", []),
  puan: depo.oku("puan", 0)
};
let secilenMalzemeler = [];
let sonUrunAdi = "";
let aktifEkran = "tara";

// ---------------- Yardımcılar ----------------
function t(anahtar, ...args) {
  const v = (METINLER[durum.dil] && METINLER[durum.dil][anahtar]) ?? METINLER.tr[anahtar] ?? anahtar;
  return typeof v === "function" ? v(...args) : v;
}
function ml(obj) { return obj ? (obj[durum.dil] ?? obj.tr ?? "") : ""; } // çok dilli nesneden metin seç
function kacis(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const yerel = () => ({ tr: "tr-TR", en: "en-GB", it: "it-IT" }[durum.dil]);
function sayi(x, basamak = 1) { return x.toLocaleString(yerel(), { maximumFractionDigits: basamak }); }
function kgFormat(kgPerTon) { return (kgPerTon / 1000).toLocaleString(yerel(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function co2Format(gram) { return gram >= 1000 ? sayi(gram / 1000, 2) + " kg" : sayi(gram, 1) + " g"; }
function gunAnahtari(zaman) { const d = new Date(zaman); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function goster(id) { $(id).classList.remove("gizli"); }
function gizle(id) { $(id).classList.add("gizli"); }

let toastZaman = null;
function toast(metin) {
  $("toast").textContent = metin;
  goster("toast");
  clearTimeout(toastZaman);
  toastZaman = setTimeout(() => gizle("toast"), 2600);
}

// ---------------- Dil ----------------
function dilUygula() {
  document.documentElement.lang = durum.dil;
  $("dilSecim").value = durum.dil;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  if (tarayici) $("kameraBtn").textContent = t("kameraKapat");
  ulkeSecenekleriniDoldur();
  // Açık ekranları yeni dille yeniden çiz
  if (secilenMalzemeler.length) malzemeBilgisiGoster(secilenMalzemeler, false);
  if (!$("elleSecim").classList.contains("gizli")) elleSecimiGoster();
  if (aktifEkran !== "tara") ekranCiz(aktifEkran);
}
$("dilSecim").addEventListener("change", (e) => { durum.dil = e.target.value; depo.yaz("dil", durum.dil); dilUygula(); });

function ulkeSecenekleriniDoldur() {
  const html = Object.entries(ULKELER).map(([k, u]) => `<option value="${k}">${u.bayrak} ${kacis(ml(u.ad))}</option>`).join("");
  $("ulkeSecimTara").innerHTML = html;
  $("ulkeSecimTara").value = durum.ulke;
}
$("ulkeSecimTara").addEventListener("change", (e) => {
  durum.ulke = e.target.value; depo.yaz("ulke", durum.ulke);
  if (secilenMalzemeler.length) malzemeBilgisiGoster(secilenMalzemeler, false);
});

// ---------------- Sekmeler ----------------
document.querySelectorAll(".alt-menu button").forEach(b => b.addEventListener("click", () => ekranAc(b.dataset.ekran)));
function ekranAc(ad) {
  aktifEkran = ad;
  document.querySelectorAll(".ekran").forEach(s => s.classList.toggle("aktif", s.id === ad));
  document.querySelectorAll(".alt-menu button").forEach(b => b.classList.toggle("aktif", b.dataset.ekran === ad));
  if (ad !== "tara" && tarayici) kamerayiKapat();
  ekranCiz(ad);
  window.scrollTo(0, 0);
}
function ekranCiz(ad) {
  if (ad === "cuzdan") cuzdanCiz();
  if (ad === "ogren") ogrenCiz();
  if (ad === "ulke") ulkeCiz();
}

// =====================================================================
// BARKOD OKUMA
// =====================================================================
let tarayici = null, kameralarYuklendi = false;
const okuyucuAyar = () => ({
  formatsToSupport: [
    Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.EAN_8,
    Html5QrcodeSupportedFormats.UPC_A, Html5QrcodeSupportedFormats.UPC_E
  ],
  experimentalFeatures: { useBarCodeDetectorIfSupported: true },
  verbose: false
});
const kutuphaneVar = () => typeof Html5Qrcode !== "undefined";
function okumaDurum(metin) { $("okumaDurum").innerHTML = `<small>${metin}</small>`; }

async function kameralariListele() {
  try {
    const kameralar = await Html5Qrcode.getCameras();
    kameralarYuklendi = true;
    if (kameralar.length > 1) {
      $("kameraSecim").innerHTML = kameralar
        .map((k, i) => `<option value="${kacis(k.id)}">${kacis(k.label || "Kamera " + (i + 1))}</option>`).join("");
      const arka = kameralar.find(k => /back|rear|arka|environment|posteriore/i.test(k.label));
      if (arka) $("kameraSecim").value = arka.id;
      goster("kameraSecim");
    }
  } catch (e) { /* izin yoksa başlatırken hata gösterilir */ }
}
$("kameraSecim").addEventListener("change", async () => { if (tarayici) { await kamerayiKapat(); $("kameraBtn").click(); } });

$("kameraBtn").addEventListener("click", async () => {
  if (tarayici) { await kamerayiKapat(); return; }
  if (!kutuphaneVar()) { okumaDurum(t("kutuphaneYok")); return; }
  if (!kameralarYuklendi) await kameralariListele();
  const secili = $("kameraSecim").value;
  const video = { width: { ideal: 1920 }, height: { ideal: 1080 },
    ...(secili ? { deviceId: { exact: secili } } : { facingMode: "environment" }) };
  tarayici = new Html5Qrcode("reader", okuyucuAyar());
  try {
    await tarayici.start(
      secili || { facingMode: "environment" },
      { fps: 15, videoConstraints: video,
        qrbox: (w, h) => ({ width: Math.floor(w * 0.9), height: Math.floor(Math.min(h * 0.5, w * 0.45)) }) },
      async (kod) => { await kamerayiKapat(); barkodBulundu(kod); }
    );
    $("kameraBtn").textContent = t("kameraKapat");
  } catch (e) {
    tarayici = null;
    okumaDurum(t("kameraHata"));
  }
});
async function kamerayiKapat() {
  if (tarayici) { try { await tarayici.stop(); } catch (e) {} tarayici = null; }
  $("kameraBtn").textContent = t("kamera");
}

$("fotoBtn").addEventListener("click", () => {
  if (!kutuphaneVar()) { okumaDurum(t("kutuphaneYok")); return; }
  $("fotoInput").click();
});
$("fotoInput").addEventListener("change", async (e) => {
  const dosya = e.target.files[0];
  if (!dosya) return;
  if (tarayici) await kamerayiKapat();
  okumaDurum(t("fotoOkunuyor"));
  const okuyucu = new Html5Qrcode("dosyaOkuyucu", okuyucuAyar());
  try { barkodBulundu(await okuyucu.scanFile(dosya, false)); }
  catch (err) { okumaDurum(t("fotoYok")); }
  finally { try { okuyucu.clear(); } catch (x) {} e.target.value = ""; }
});

$("araBtn").addEventListener("click", () => { const k = $("barkodInput").value.trim(); if (k) urunAra(k); });
$("barkodInput").addEventListener("keydown", (e) => { if (e.key === "Enter") $("araBtn").click(); });

function barkodBulundu(kod) {
  $("barkodInput").value = kod;
  okumaDurum(`${t("okundu")} ${kacis(kod)}`);
  if (navigator.vibrate) { try { navigator.vibrate(80); } catch (e) {} }
  urunAra(kod);
}

// =====================================================================
// ÜRÜN ARAMA (Open Food Facts)
// =====================================================================
function malzemeBul(etiketler) {
  const metin = etiketler.join(" ").toLowerCase();
  const bulunan = [];
  if (/plastic|\bpet\b|pet-1|hdpe|ldpe|polypropylene|pp-5|polystyrene|plastik/.test(metin)) bulunan.push("plastik");
  if (/glass|\bcam\b|vetro/.test(metin)) bulunan.push("cam");
  if (/alumin|metal|steel|\btin\b|\bcan\b|lattina/.test(metin)) bulunan.push("metal");
  if (/cardboard|paper|carton|tetra|karton|kağıt|carta/.test(metin)) bulunan.push("karton");
  return bulunan;
}

async function urunAra(kod) {
  gizle("elleSecim"); gizle("malzemeBilgi"); gizle("haritaKart");
  secilenMalzemeler = [];
  goster("sonuc");
  $("sonuc").innerHTML = `${t("aranıyor")} ${kacis(kod)}`;
  const alanlar = "product_name,product_name_tr,product_name_en,product_name_it,brands,packagings,packaging_tags,packaging,image_front_small_url,ecoscore_grade,environmental_score_grade";
  try {
    const yanit = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(kod)}.json?fields=${alanlar}`);
    const veri = await yanit.json();
    if (veri.status !== 1 || !veri.product) {
      sonUrunAdi = kod;
      $("sonuc").innerHTML = `<b>${t("bulunamadi")}</b><br><small>${kacis(kod)}</small>`;
      elleSecimiGoster();
      return;
    }
    const p = veri.product;
    const ad = p["product_name_" + durum.dil] || p.product_name_tr || p.product_name || kod;
    sonUrunAdi = ad;
    const etiketler = [
      ...(p.packagings || []).map(x => [x.material, x.shape].filter(Boolean).join(" ")),
      ...(p.packaging_tags || []), p.packaging || ""
    ].filter(Boolean);
    const malzemeler = malzemeBul(etiketler);
    const puan = p.environmental_score_grade || p.ecoscore_grade;
    const puanGecerli = puan && !["unknown", "not-applicable"].includes(puan);
    $("sonuc").innerHTML = `
      <div class="urun-baslik">
        ${p.image_front_small_url ? `<img src="${kacis(p.image_front_small_url)}" alt="">` : ""}
        <div><b>${kacis(ad)}</b><br><small>${kacis(p.brands || "")}</small></div>
      </div>
      <p style="margin-bottom:4px"><b>${t("ambalaj")}</b></p>
      ${etiketler.length ? etiketler.map(e => `<span class="etiket">${kacis(e.replace(/\b[a-z]{2}:/g, ""))}</span>`).join("") : `<small>${t("ambalajYok")}</small>`}
      ${puanGecerli ? `<p><b>${t("cevrePuani")}</b> ${kacis(puan.toUpperCase())}</p>` : ""}
      <p><small>${t("offKaynak")}</small></p>`;
    if (malzemeler.length) malzemeBilgisiGoster(malzemeler, true); else elleSecimiGoster();
  } catch (e) {
    $("sonuc").innerHTML = t("baglantiHata");
  }
}

function elleSecimiGoster() {
  goster("elleSecim");
  $("malzemeButonlari").innerHTML = Object.entries(MALZEMELER)
    .map(([k, m]) => `<button class="ikincil" data-k="${k}">${m.emoji} ${kacis(ml(m.ad))}</button>`).join("");
  $("malzemeButonlari").querySelectorAll("button").forEach(b =>
    b.addEventListener("click", () => malzemeBilgisiGoster([b.dataset.k], true)));
}

// =====================================================================
// MALZEME KARTI + KAYIT (karbon cüzdanı)
// =====================================================================
function malzemeBilgisiGoster(liste, kaydir) {
  secilenMalzemeler = liste;
  const ulke = ULKELER[durum.ulke];
  const satirlar = liste.map(k => {
    const m = MALZEMELER[k];
    const renk = ulke.renkler ? ulke.renkler[k] : null;
    const depozitoVar = ulke.depozitoMalzeme.includes(k);
    const karbon = m.veri.map(v => {
      const azalma = Math.round((1 - v.geri / v.birincil) * 100);
      return `<p class="veri-satir"><b>${kacis(ml(VERI_ADLARI[v.id]))}</b><br>
        ${t("sifirdan")} <b>${kgFormat(v.birincil)}</b> ${t("birim")}<br>
        ${t("geriden")} <b>${kgFormat(v.geri)}</b> ${t("birim")} (%${azalma} ${t("dahaAz")})</p>`;
    }).join("");
    return `<h3>${m.emoji} ${kacis(ml(m.ad))}</h3>
      <div class="kutu-satiri">
        ${renk ? `<span class="renk-nokta" style="background:${renk}"></span>` : "🗑️"}
        <div><b>${t("nereye")}</b> ${ulke.bayrak}<br>${kacis(ml(ulke.kutu[k]))}</div>
      </div>
      ${depozitoVar ? `<div class="basari">${t("depozitoUygun")}</div>` : ""}
      <p>♻️ ${kacis(ml(m.bilgi))}</p>
      <p>💡 <b>${t("oneri")}</b> ${kacis(ml(m.oneri))}</p>
      <p style="margin-bottom:0"><b>${t("karbon")}</b></p>${karbon}`;
  }).join("<hr>");

  // Kayıt bölümü: hangi malzeme (birden fazlaysa), ağırlık, butonlar
  const secenekler = liste.flatMap(k => MALZEMELER[k].veri.map(v => ({ k, v })));
  const radyo = secenekler.length > 1
    ? `<div class="radyo">${secenekler.map((s, i) =>
        `<label><input type="radio" name="veriSec" value="${i}" ${i === 0 ? "checked" : ""}>${kacis(ml(VERI_ADLARI[s.v.id]))}</label>`).join("")}</div>`
    : "";
  const iadeGoster = liste.some(k => ulke.depozitoMalzeme.includes(k));

  $("malzemeBilgi").innerHTML = satirlar + `
    <hr>
    ${radyo}
    <label class="etiketli">${t("agirlik")}
      <input id="agirlikInput" type="number" min="0" step="0.1" inputmode="decimal" placeholder="${t("agirlikOrnek")}">
    </label>
    <div id="hesapSonuc"></div>
    <button id="attimBtn">${t("attim")}</button>
    ${iadeGoster ? `<button id="iadeBtn" class="ikincil">${t("iade")}</button>` : ""}
    <p><small>${t("veriKaynak")} <a href="${KARBON_KAYNAK.url}" target="_blank" rel="noopener">${kacis(KARBON_KAYNAK.ad)}</a>. ${t("karbonNot")}</small></p>
    <button id="haritaBtn" class="ikincil">${t("haritaBtn")}</button>`;
  goster("malzemeBilgi");

  const seciliVeri = () => {
    const r = document.querySelector('input[name="veriSec"]:checked');
    return secenekler[r ? Number(r.value) : 0];
  };
  const gramOku = () => { const g = parseFloat(String($("agirlikInput").value).replace(",", ".")); return g > 0 ? g : 0; };
  const hesapGoster = () => {
    const g = gramOku(), s = seciliVeri();
    $("hesapSonuc").innerHTML = g
      ? `<p class="basari">${kacis(ml(VERI_ADLARI[s.v.id]))}, ${sayi(g)} g → <b>${co2Format(g * (s.v.birincil - s.v.geri) / 1000)} CO₂e</b> ${t("fark")}</p>`
      : `<p><small>${t("agirlikUyari")}</small></p>`;
  };
  $("agirlikInput").addEventListener("input", hesapGoster);
  document.querySelectorAll('input[name="veriSec"]').forEach(r => r.addEventListener("change", hesapGoster));
  $("attimBtn").addEventListener("click", () => { const s = seciliVeri(); kaydet(s.k, s.v, gramOku(), false); });
  if (iadeGoster) $("iadeBtn").addEventListener("click", () => { const s = seciliVeri(); kaydet(s.k, s.v, gramOku(), true); });
  $("haritaBtn").addEventListener("click", haritaAc);

  if (kaydir) $("malzemeBilgi").scrollIntoView({ behavior: "smooth", block: "start" });
}

function kaydet(malzeme, veri, gram, iade) {
  // kg CO2e/ton × gram ÷ 1000 = gram CO2e
  const co2 = gram ? gram * (veri.birincil - veri.geri) / 1000 : 0;
  durum.kayitlar.unshift({ t: Date.now(), m: malzeme, v: veri.id, g: gram, co2, iade, ad: sonUrunAdi || "" });
  durum.kayitlar = durum.kayitlar.slice(0, 500);
  durum.puan += 10;
  depo.yaz("kayitlar", durum.kayitlar);
  depo.yaz("puan", durum.puan);
  canliGoster(malzeme, co2); // rozetler, canlı kapatılınca kontrol edilir
}

// =====================================================================
// SERİ, ROZETLER
// =====================================================================
function seriHesapla() {
  const gunler = new Set(durum.kayitlar.map(k => gunAnahtari(k.t)));
  let seri = 0;
  const d = new Date();
  if (!gunler.has(gunAnahtari(d))) d.setDate(d.getDate() - 1); // bugün kayıt yoksa dünden say
  while (gunler.has(gunAnahtari(d))) { seri++; d.setDate(d.getDate() - 1); }
  return seri;
}
function toplamCo2() { return durum.kayitlar.reduce((a, k) => a + (k.co2 || 0), 0); }

function rozetleriKontrolEt() {
  const k = durum.kayitlar, seri = seriHesapla(), co2 = toplamCo2();
  const kosullar = {
    ilk: k.length >= 1,
    seri3: seri >= 3,
    seri7: seri >= 7,
    cam: k.some(x => x.m === "cam"),
    metal5: k.filter(x => x.m === "metal").length >= 5,
    g100: co2 >= 100,
    kg1: co2 >= 1000,
    depozito: k.some(x => x.iade),
    merakli: durum.bilgiler.length >= 5,
    gezgin: durum.gorulenUlkeler.length >= 3
  };
  const yeni = ROZETLER.filter(r => kosullar[r.id] && !durum.rozetler.includes(r.id));
  if (yeni.length) {
    durum.rozetler.push(...yeni.map(r => r.id));
    depo.yaz("rozetler", durum.rozetler);
    setTimeout(() => toast(`${t("rozetKazandin")} ${yeni.map(r => r.emoji + " " + ml(r.ad)).join(", ")}`), 1200);
  }
}

// =====================================================================
// CÜZDAN EKRANI
// =====================================================================
function cuzdanCiz() {
  const seri = seriHesapla();
  // Son 7 gün
  const gunler = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const anahtar = gunAnahtari(d);
    const kayit = durum.kayitlar.filter(k => gunAnahtari(k.t) === anahtar);
    gunler.push({ ad: d.toLocaleDateString(yerel(), { weekday: "short" }), adet: kayit.length, co2: kayit.reduce((a, k) => a + (k.co2 || 0), 0) });
  }
  const enCok = Math.max(1, ...gunler.map(g => g.co2));
  const haftaToplam = gunler.reduce((a, g) => a + g.co2, 0);
  const haftaAdet = gunler.reduce((a, g) => a + g.adet, 0);

  const gecmis = durum.kayitlar.slice(0, 30).map(k => {
    const m = MALZEMELER[k.m];
    const tarih = new Date(k.t).toLocaleDateString(yerel(), { day: "numeric", month: "short" });
    return `<div class="gecmis-satir">
      <span>${m ? m.emoji : "♻️"} ${kacis(k.ad || ml(VERI_ADLARI[k.v]))} ${k.iade ? "💰" : ""}<br><small>${tarih} · ${kacis(ml(VERI_ADLARI[k.v]))}</small></span>
      <span>${k.co2 ? co2Format(k.co2) : `<small>${t("agirlikYok")}</small>`}</span></div>`;
  }).join("");

  $("cuzdan").innerHTML = `
    <div class="kart">
      <h2>${t("cuzdanBaslik")}</h2>
      <div class="ozet">
        <div><b>${co2Format(toplamCo2())}</b><small>CO₂e · ${t("toplam")}</small></div>
        <div><b>${durum.puan}</b><small>${t("puan")}</small></div>
        <div><b>${seri}</b><small>${t("seri")} (${t("gun")})</small></div>
      </div>
    </div>
    <div class="kart">
      <h3>${t("buHafta")}: ${co2Format(haftaToplam)} CO₂e · ${haftaAdet} ${t("islem")}</h3>
      ${gunler.map(g => `<div class="cubuk-satir"><span>${kacis(g.ad)}</span>
        <div class="cubuk"><i style="width:${Math.round(g.co2 / enCok * 100)}%"></i></div>
        <span>${g.co2 ? co2Format(g.co2) : (g.adet ? g.adet + "×" : "–")}</span></div>`).join("")}
    </div>
    <div class="kart">
      <h3>${t("rozetler")} (${durum.rozetler.length}/${ROZETLER.length})</h3>
      <div class="rozet-izgara">${ROZETLER.map(r => `
        <div class="rozet ${durum.rozetler.includes(r.id) ? "" : "kilitli"}" title="${kacis(ml(r.aciklama))}">
          <span class="emoji">${r.emoji}</span><b>${kacis(ml(r.ad))}</b><br><small>${kacis(ml(r.aciklama))}</small></div>`).join("")}
      </div>
    </div>
    <div class="kart">
      <h3>${t("gecmis")}</h3>
      ${gecmis || `<p><small>${t("gecmisBos")}</small></p>`}
      <button id="sifirlaBtn" class="ikincil">${t("sifirla")}</button>
      <div id="sifirlaOnay" class="gizli uyari">${t("sifirlaOnay")}
        <div class="satir"><button id="sifirlaEvet">${t("evet")}</button><button id="sifirlaHayir" class="ikincil">${t("vazgec")}</button></div>
      </div>
    </div>`;
  $("sifirlaBtn").addEventListener("click", () => goster("sifirlaOnay"));
  $("sifirlaHayir").addEventListener("click", () => gizle("sifirlaOnay"));
  $("sifirlaEvet").addEventListener("click", () => {
    Object.assign(durum, { kayitlar: [], bilgiler: [], gorulenUlkeler: [], rozetler: [], puan: 0 });
    ["kayitlar", "bilgiler", "ulkeler", "rozetler"].forEach(a => depo.yaz(a, []));
    depo.yaz("puan", 0);
    cuzdanCiz();
  });
}

// =====================================================================
// ORMAN CANLISI TEŞEKKÜRÜ + BİLGİ KARTLARI
// =====================================================================
const rastgele = (dizi) => dizi[Math.floor(Math.random() * dizi.length)];

function bilgiSec(malzeme) {
  const gorulmemis = DERSLER.filter(d => !durum.bilgiler.includes(d.id));
  const havuzlar = [
    gorulmemis.filter(d => d.malzeme === malzeme),   // önce bu malzemeyle ilgili yeni bilgi
    gorulmemis.filter(d => d.malzeme === null),      // sonra genel yeni bilgi
    gorulmemis,                                      // sonra herhangi bir yeni bilgi
    DERSLER.filter(d => d.malzeme === malzeme),      // hepsi toplandıysa: tekrar
    DERSLER
  ];
  return rastgele(havuzlar.find(h => h.length));
}

function canliGoster(malzeme, co2) {
  const canli = rastgele(CANLILAR);
  const bilgi = bilgiSec(malzeme);
  const yeniMi = !durum.bilgiler.includes(bilgi.id);
  if (yeniMi) { durum.bilgiler.push(bilgi.id); depo.yaz("bilgiler", durum.bilgiler); }

  $("canliKatman").innerHTML = `
    <div class="canli-kart" role="dialog" aria-modal="true" aria-labelledby="canliBaslik">
      <div class="canli-emoji" aria-hidden="true">${canli.emoji}</div>
      <div class="balon">
        <p id="canliBaslik" class="canli-ad">${kacis(t("canliDiyor", ml(canli.ad)))}</p>
        <p class="tesekkur">${kacis(rastgele(TESEKKURLER[durum.dil] || TESEKKURLER.tr))}</p>
        ${co2 ? `<p>${kacis(t("bufark", co2Format(co2)))}</p>` : ""}
        <p class="puan-rozet">${t("puanKazandin")}</p>
        <div class="bilgi-kutu">
          <b>${t("biliyorMuydun")} ${kacis(ml(bilgi.baslik))}</b>
          <p>${kacis(ml(bilgi.metin))}</p>
        </div>
      </div>
      <button id="canliKapat">${t("rica")}</button>
    </div>`;
  goster("canliKatman");
  $("canliKapat").focus();
  const kapat = () => { gizle("canliKatman"); rozetleriKontrolEt(); };
  $("canliKapat").addEventListener("click", kapat);
  $("canliKatman").onclick = (e) => { if (e.target.id === "canliKatman") kapat(); };
}

function ogrenCiz() {
  const bulunan = DERSLER.filter(d => durum.bilgiler.includes(d.id)).length;
  $("ogren").innerHTML = `
    <div class="kart"><h2>${t("ogrenBaslik")} (${bulunan}/${DERSLER.length})</h2><p><small>${t("ogrenAlt")}</small></p></div>
    ${DERSLER.map(d => durum.bilgiler.includes(d.id)
      ? `<div class="kart ders"><h3>💡 ${kacis(ml(d.baslik))}</h3><p>${kacis(ml(d.metin))}</p></div>`
      : `<div class="kart ders kilitli-kart"><p>${t("kilitli")}</p></div>`).join("")}`;
}

// =====================================================================
// ÜLKE REHBERİ
// =====================================================================
function ulkeCiz() {
  const u = ULKELER[durum.ulke];
  if (!durum.gorulenUlkeler.includes(durum.ulke)) {
    durum.gorulenUlkeler.push(durum.ulke);
    depo.yaz("ulkeler", durum.gorulenUlkeler);
    rozetleriKontrolEt();
  }
  const secim = Object.entries(ULKELER).map(([k, x]) =>
    `<option value="${k}" ${k === durum.ulke ? "selected" : ""}>${x.bayrak} ${kacis(ml(x.ad))}</option>`).join("");
  const kutular = Object.keys(MALZEMELER).map(k => {
    const renk = u.renkler ? u.renkler[k] : null;
    return `<div class="kutu-satiri">
      ${renk ? `<span class="renk-nokta" style="background:${renk}"></span>` : "🗑️"}
      <div><b>${MALZEMELER[k].emoji} ${kacis(ml(MALZEMELER[k].ad))}</b><br>${kacis(ml(u.kutu[k]))}</div></div>`;
  }).join("");
  const link = (url) => url ? ` <a href="${kacis(url)}" target="_blank" rel="noopener">[${t("kaynak")}]</a>` : "";

  $("ulke").innerHTML = `
    <div class="kart">
      <label class="etiketli">${t("ulkeBaslik")}<select id="ulkeSecimRehber">${secim}</select></label>
    </div>
    <div class="kart">
      <h2>${u.bayrak} ${kacis(ml(u.ad))}</h2>
      <h3>${t("kutular")}</h3>
      ${kutular}
      ${u.not ? `<p class="uyari">${kacis(ml(u.not))}${link(u.not.kaynak)}</p>` : ""}
    </div>
    <div class="kart">
      <h3>💰 ${t("depozitoBaslik")}</h3>
      <p>${kacis(ml(u.depozito))}</p>
    </div>
    <div class="kart">
      <h3>🌱 ${t("cevreBaslik")}</h3>
      <ul class="cevre-liste">${u.cevre.map(c => `<li>${kacis(ml(c))}${link(c.kaynak)}</li>`).join("")}</ul>
      <p><small>${t("bilgiTarihi")}</small></p>
    </div>`;
  $("ulkeSecimRehber").addEventListener("change", (e) => {
    durum.ulke = e.target.value; depo.yaz("ulke", durum.ulke);
    $("ulkeSecimTara").value = durum.ulke;
    if (secilenMalzemeler.length) malzemeBilgisiGoster(secilenMalzemeler, false);
    ulkeCiz();
  });
}

// =====================================================================
// HARİTA (OpenStreetMap / Overpass)
// =====================================================================
const VARSAYILAN_KONUM = { TR: [39.9208, 32.8541], IT: [41.9028, 12.4964], DE: [52.52, 13.405], ES: [40.4168, -3.7038] };
let harita = null, katman = null;
function haritaDurum(m) { $("haritaDurum").innerHTML = `<small>${m}</small>`; }

function haritaAc() {
  goster("haritaKart");
  $("haritaKart").scrollIntoView({ behavior: "smooth" });
  if (typeof window.L === "undefined") { haritaDurum(t("haritaKutuphaneYok")); return; }
  haritaDurum(t("konumAliniyor"));
  const varsayilan = VARSAYILAN_KONUM[durum.ulke] || VARSAYILAN_KONUM.TR;
  if (!navigator.geolocation) { noktalariYukle(varsayilan, true); return; }
  navigator.geolocation.getCurrentPosition(
    (p) => noktalariYukle([p.coords.latitude, p.coords.longitude], false),
    () => noktalariYukle(varsayilan, true),
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

async function noktalariYukle(merkez, varsayilan) {
  if (!harita) {
    harita = window.L.map("harita");
    window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(harita);
    katman = window.L.layerGroup().addTo(harita);
  }
  harita.invalidateSize();
  harita.setView(merkez, 15);
  katman.clearLayers();
  window.L.circleMarker(merkez, { radius: 9, color: "#1565c0", fillColor: "#1565c0", fillOpacity: .9 }).addTo(katman).bindPopup(t("sen"));
  const not = varsayilan ? t("konumYok") : "";
  haritaDurum(not + t("noktaAraniyor"));

  const m = `(around:3000,${merkez[0]},${merkez[1]})`;
  const sorgu = `[out:json][timeout:25];(
    nwr["amenity"="recycling"]${m};
    nwr["amenity"="vending_machine"]["vending"~"bottle_return|reverse_vending|recycling"]${m};
    nwr["amenity"="reverse_vending_machine"]${m};
  );out center 300;`;
  try {
    const yanit = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "data=" + encodeURIComponent(sorgu)
    });
    if (!yanit.ok) throw new Error("HTTP " + yanit.status);
    const veri = await yanit.json();
    const istenen = secilenMalzemeler.flatMap(k => MALZEMELER[k].osm);
    let uygun = 0, belirsiz = 0;
    veri.elements.forEach(el => {
      const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
      if (lat == null || lon == null) return;
      const tg = el.tags || {};
      const iadeMakinasi = tg.amenity !== "recycling";
      const etiketli = Object.keys(tg).filter(x => x.startsWith("recycling:") && tg[x] === "yes").map(x => x.slice(10));
      const turler = etiketli.length ? etiketli : (iadeMakinasi ? ["plastic_bottles", "cans"] : []);
      const eslesir = turler.some(x => istenen.includes(x));
      if (turler.length && !eslesir) return;
      eslesir ? uygun++ : belirsiz++;
      const renk = eslesir ? "#2e7d32" : "#9e9e9e";
      const ad = tg.name || (iadeMakinasi ? t("iadeMakinasi") : t("geriDonusumNoktasi"));
      const detay = turler.length ? `${t("kabul")} ${turler.join(", ")}` : t("turYok");
      window.L.circleMarker([lat, lon], { radius: 7, color: renk, fillColor: renk, fillOpacity: .85 }).addTo(katman)
        .bindPopup(`<b>${kacis(ad)}</b><br>${kacis(detay)}<br><a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=19/${lat}/${lon}" target="_blank" rel="noopener">${t("haritadaAc")}</a>`);
    });
    haritaDurum(not + (uygun + belirsiz === 0 ? t("noktaYok") : t("noktaBulundu", uygun, belirsiz)));
  } catch (e) {
    haritaDurum(not + t("haritaHata"));
  }
}

// =====================================================================
// PWA: service worker + yükle butonu
// =====================================================================
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); });
}
let yuklemeOlayi = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); yuklemeOlayi = e; goster("yukleBtn"); });
$("yukleBtn").addEventListener("click", async () => {
  if (!yuklemeOlayi) return;
  yuklemeOlayi.prompt();
  try { await yuklemeOlayi.userChoice; } catch (e) {}
  yuklemeOlayi = null; gizle("yukleBtn");
});
window.addEventListener("appinstalled", () => gizle("yukleBtn"));

// ---------------- Başlat ----------------
dilUygula();
})();
