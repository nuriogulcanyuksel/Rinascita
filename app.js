// =====================================================================
// Rinascita – UYGULAMA MANTIĞI
// Veriler data.js'te. Kullanıcı verisi (kayıtlar, rozetler, ayarlar)
// sadece bu cihazdaki tarayıcıda (localStorage) saklanır.
// =====================================================================
(() => {
"use strict";
const $ = (id) => document.getElementById(id);

// Barkod okuyucu: telefonda yerleşik okuyucu varsa (Android Chrome) o kullanılır,
// yoksa ZXing tabanlı bu kütüphane yüklenir.
const OKUYUCU_URL = "https://cdn.jsdelivr.net/npm/barcode-detector@2.2.5/dist/iife/pure.js";
const FORMATLAR = ["ean_13", "ean_8", "upc_a", "upc_e"];

// ---------------- Kalıcı depolama ----------------
const depo = {
  oku(anahtar, varsayilan) {
    try { const v = localStorage.getItem("eco." + anahtar); return v === null ? varsayilan : JSON.parse(v); }
    catch (e) { return varsayilan; }
  },
  yaz(anahtar, deger) { try { localStorage.setItem("eco." + anahtar, JSON.stringify(deger)); } catch (e) {} }
};

const tarayiciDili = (navigator.language || "tr").slice(0, 2);
const durum = {
  dil: depo.oku("dil", ["tr", "en", "it"].includes(tarayiciDili) ? tarayiciDili : "tr"),
  ulke: depo.oku("ulke", "TR"),
  kayitlar: depo.oku("kayitlar", []),       // {t, m, v, g, co2, iade, ad, b, k, p}
  bilgiler: depo.oku("bilgiler", []),
  gorulenUlkeler: depo.oku("ulkeler", []),
  rozetler: depo.oku("rozetler", []),
  puan: depo.oku("puan", 0)
};
let secilenMalzemeler = [];
let sonUrunAdi = "";
let sonBarkod = null, sonKaynak = null;     // kaynak: "kamera" | "foto" | "elle"
let aktifEkran = "tara";

// ---------------- Yardımcılar ----------------
function t(anahtar, ...args) {
  const v = (METINLER[durum.dil] && METINLER[durum.dil][anahtar]) ?? METINLER.tr[anahtar] ?? anahtar;
  return typeof v === "function" ? v(...args) : v;
}
function ml(obj) { return obj ? (obj[durum.dil] ?? obj.tr ?? "") : ""; }
function kacis(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const yerel = () => ({ tr: "tr-TR", en: "en-GB", it: "it-IT" }[durum.dil]);
const sayi = (x, b = 1) => x.toLocaleString(yerel(), { maximumFractionDigits: b });
const kgFormat = (kgTon) => (kgTon / 1000).toLocaleString(yerel(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const co2Format = (g) => g >= 1000 ? sayi(g / 1000, 2) + " kg" : sayi(g, 1) + " g";
function gunAnahtari(z) { const d = new Date(z); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
const goster = (id) => $(id).classList.remove("gizli");
const gizle = (id) => $(id).classList.add("gizli");
const rastgele = (dizi) => dizi[Math.floor(Math.random() * dizi.length)];

let toastZaman = null;
function toast(metin) {
  $("toast").textContent = metin; goster("toast");
  clearTimeout(toastZaman); toastZaman = setTimeout(() => gizle("toast"), 3000);
}
function okumaDurum(metin, tur = "") {
  const el = $("okumaDurum"); el.textContent = metin; el.className = "durum" + (tur ? " " + tur : "");
}

// Malzeme simgeleri (çizgi ikonlar)
const IKON = {
  plastik: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3z"/><path d="M8 12h8"/></svg>',
  cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4v6c2 1 3 3 3 5v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-7c0-2 1-4 3-5z"/></svg>',
  metal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10l1 2v12l-1 2H7l-1-2V6z"/><path d="M6 7h12M6 17h12"/></svg>',
  karton: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>'
};

// ---------------- Dil ----------------
function dilUygula() {
  document.documentElement.lang = durum.dil;
  $("dilSecim").value = durum.dil;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  if (akis) $("kameraBtn").textContent = t("kameraKapat");
  ulkeSecenekleriniDoldur();
  if (secilenMalzemeler.length) malzemeBilgisiGoster(secilenMalzemeler, false);
  if (!$("elleSecim").classList.contains("gizli")) elleSecimiGoster();
  if (aktifEkran !== "tara") ekranCiz(aktifEkran);
}
$("dilSecim").addEventListener("change", (e) => { durum.dil = e.target.value; depo.yaz("dil", durum.dil); dilUygula(); });

function ulkeSecenekleriniDoldur() {
  $("ulkeSecimTara").innerHTML = Object.entries(ULKELER)
    .map(([k, u]) => `<option value="${k}">${u.bayrak} ${kacis(ml(u.ad))}</option>`).join("");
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
  if (ad !== "tara" && akis) kamerayiKapat();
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
let dedektor = null;
function scriptYukle(src) {
  return new Promise((ok, hata) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => hata(new Error("yüklenemedi"));
    document.head.appendChild(s);
  });
}
async function dedektorHazirla() {
  if (dedektor) return dedektor;
  if ("BarcodeDetector" in window) {               // yerleşik okuyucu (çoğu Android telefon)
    try {
      const destek = await window.BarcodeDetector.getSupportedFormats();
      const uygun = FORMATLAR.filter(f => destek.includes(f));
      if (uygun.includes("ean_13")) { dedektor = new window.BarcodeDetector({ formats: uygun }); return dedektor; }
    } catch (e) { /* yedeğe geç */ }
  }
  okumaDurum(t("okuyucuYukleniyor"));
  if (!window.BarcodeDetectionAPI) await scriptYukle(OKUYUCU_URL);
  dedektor = new window.BarcodeDetectionAPI.BarcodeDetector({ formats: FORMATLAR });
  return dedektor;
}

// ---------- Kamera ----------
let akis = null, dongu = null, mesgul = false;
const tuval = document.createElement("canvas");
const tuvalCtx = tuval.getContext("2d", { willReadFrequently: true });

$("kameraBtn").addEventListener("click", () => akis ? kamerayiKapat() : kameraBaslat());

async function kameraBaslat() {
  try { await dedektorHazirla(); } catch (e) { okumaDurum(t("okuyucuHata"), "hata"); return; }
  if (!navigator.mediaDevices?.getUserMedia) { okumaDurum(t("kameraHata"), "hata"); return; }
  const secili = $("kameraSecim").value;
  const video = { width: { ideal: 1920 }, height: { ideal: 1080 },
    ...(secili ? { deviceId: { exact: secili } } : { facingMode: { ideal: "environment" } }) };
  try { akis = await navigator.mediaDevices.getUserMedia({ audio: false, video }); }
  catch (e) { akis = null; okumaDurum(t("kameraHata"), "hata"); return; }

  const v = $("video");
  v.srcObject = akis;
  try { await v.play(); } catch (e) {}
  gizle("vizorBos"); goster("cerceve");
  $("kameraBtn").textContent = t("kameraKapat");
  okumaDurum(t("hizala"));

  const iz = akis.getVideoTracks()[0];
  try { await iz.applyConstraints({ advanced: [{ focusMode: "continuous" }] }); } catch (e) {}
  const yetenek = iz.getCapabilities ? iz.getCapabilities() : {};
  if (yetenek.torch) goster("fenerBtn");
  kameralariListele(iz.getSettings?.().deviceId);
  dongu = setInterval(kareTara, 160);
}

async function kareTara() {
  const v = $("video");
  if (mesgul || !akis || !v.videoWidth) return;
  mesgul = true;
  try {
    // Görüntünün ortasındaki şeridi oku: daha hızlı ve daha az yanlış okuma
    const w = v.videoWidth, h = v.videoHeight;
    const cw = Math.round(w * 0.9), ch = Math.round(h * 0.6);
    tuval.width = cw; tuval.height = ch;
    tuvalCtx.drawImage(v, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, cw, ch);
    const sonuc = await dedektor.detect(tuval);
    if (sonuc.length && akis) {
      const kod = sonuc[0].rawValue;
      kamerayiKapat();
      barkodBulundu(kod, "kamera");
    }
  } catch (e) { /* bir sonraki karede tekrar dene */ }
  finally { mesgul = false; }
}

function kamerayiKapat() {
  clearInterval(dongu); dongu = null;
  if (akis) akis.getTracks().forEach(tr => tr.stop());
  akis = null;
  $("video").srcObject = null;
  goster("vizorBos"); gizle("cerceve"); gizle("fenerBtn");
  $("fenerBtn").setAttribute("aria-pressed", "false");
  $("kameraBtn").textContent = t("tarayiciBaslat");
}
document.addEventListener("visibilitychange", () => { if (document.hidden && akis) kamerayiKapat(); });

$("fenerBtn").addEventListener("click", async () => {
  if (!akis) return;
  const acik = $("fenerBtn").getAttribute("aria-pressed") !== "true";
  try {
    await akis.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: acik }] });
    $("fenerBtn").setAttribute("aria-pressed", String(acik));
  } catch (e) {}
});

async function kameralariListele(aktifId) {
  try {
    const kameralar = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput");
    if (kameralar.length > 1) {
      $("kameraSecim").innerHTML = kameralar
        .map((k, i) => `<option value="${kacis(k.deviceId)}">${kacis(k.label || t("kameraSec") + " " + (i + 1))}</option>`).join("");
      if (aktifId) $("kameraSecim").value = aktifId;
      goster("kameraSecim");
    }
  } catch (e) {}
}
$("kameraSecim").addEventListener("change", async () => { if (akis) { kamerayiKapat(); kameraBaslat(); } });

// ---------- Fotoğraftan okuma ----------
$("fotoBtn").addEventListener("click", () => $("fotoInput").click());
$("fotoInput").addEventListener("change", async (e) => {
  const dosya = e.target.files[0];
  e.target.value = "";
  if (!dosya) return;
  if (akis) kamerayiKapat();
  okumaDurum(t("fotoOkunuyor"));
  try {
    const d = await dedektorHazirla();
    const resim = await createImageBitmap(dosya);
    let sonuc = await d.detect(resim);
    if (!sonuc.length) {                       // büyük fotoğrafı küçültüp tekrar dene
      const olcek = Math.min(1, 1600 / Math.max(resim.width, resim.height));
      tuval.width = Math.round(resim.width * olcek); tuval.height = Math.round(resim.height * olcek);
      tuvalCtx.drawImage(resim, 0, 0, tuval.width, tuval.height);
      sonuc = await d.detect(tuval);
    }
    if (sonuc.length) barkodBulundu(sonuc[0].rawValue, "foto");
    else okumaDurum(t("fotoYok"), "hata");
  } catch (err) {
    okumaDurum(t("okuyucuHata"), "hata");
  }
});

// ---------- Elle giriş ----------
function barkodGecerli(kod) {
  if (!/^\d+$/.test(kod) || ![8, 12, 13].includes(kod.length)) return false;
  const d = kod.split("").map(Number), kontrol = d.pop();
  const toplam = d.reverse().reduce((a, x, i) => a + x * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (toplam % 10)) % 10 === kontrol;
}
$("araBtn").addEventListener("click", () => {
  const kod = $("barkodInput").value.replace(/\s/g, "");
  if (!kod) return;
  if (!barkodGecerli(kod)) { okumaDurum(t("gecersizBarkod"), "hata"); return; }
  barkodBulundu(kod, "elle");
});
$("barkodInput").addEventListener("keydown", (e) => { if (e.key === "Enter") $("araBtn").click(); });

function barkodBulundu(kod, kaynak) {
  sonBarkod = kod; sonKaynak = kaynak;
  $("barkodInput").value = kod;
  okumaDurum(`${t("okundu")} ${kod}`, "basarili");
  if (kaynak !== "elle" && navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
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
  $("sonuc").innerHTML = `<p class="durum">${kacis(t("aranıyor"))} ${kacis(kod)}</p>`;
  const alanlar = "product_name,product_name_tr,product_name_en,product_name_it,brands,packagings,packaging_tags,packaging,image_front_small_url,ecoscore_grade,environmental_score_grade";
  try {
    const yanit = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(kod)}.json?fields=${alanlar}`);
    const veri = await yanit.json();
    if (veri.status !== 1 || !veri.product) {
      sonUrunAdi = kod;
      $("sonuc").innerHTML = `<p class="urun-ad">${kacis(t("bulunamadi"))}</p><p class="not">${kacis(t("barkodLbl"))}: ${kacis(kod)}</p>`;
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
        <div><div class="urun-ad">${kacis(ad)}</div><div class="not">${kacis(p.brands || "")} · ${kacis(kod)}</div></div>
      </div>
      <p class="not" style="margin-top:12px">${kacis(t("ambalaj"))}</p>
      ${etiketler.length ? etiketler.map(e => `<span class="etiket">${kacis(e.replace(/\b[a-z]{2}:/g, ""))}</span>`).join("") : `<p class="not">${kacis(t("ambalajYok"))}</p>`}
      ${puanGecerli ? `<p>${kacis(t("cevrePuani"))} <b>${kacis(puan.toUpperCase())}</b></p>` : ""}
      <p class="not">${kacis(t("offKaynak"))}</p>`;
    if (malzemeler.length) malzemeBilgisiGoster(malzemeler, true); else elleSecimiGoster();
  } catch (e) {
    $("sonuc").innerHTML = `<p class="durum hata">${kacis(t("baglantiHata"))}</p>`;
  }
}

function elleSecimiGoster() {
  goster("elleSecim");
  $("malzemeButonlari").innerHTML = Object.entries(MALZEMELER)
    .map(([k, m]) => `<button class="ikincil" type="button" data-k="${k}">${IKON[k]}<span>${kacis(ml(m.ad))}</span></button>`).join("");
  $("malzemeButonlari").querySelectorAll("button").forEach(b =>
    b.addEventListener("click", () => malzemeBilgisiGoster([b.dataset.k], true)));
}

// =====================================================================
// MALZEME KARTI + KAYIT
// =====================================================================
function malzemeBilgisiGoster(liste, kaydir) {
  secilenMalzemeler = liste;
  const ulke = ULKELER[durum.ulke];
  const bolumler = liste.map(k => {
    const m = MALZEMELER[k];
    const renk = ulke.renkler ? ulke.renkler[k] : null;
    const satirlar = m.veri.map(v => {
      const azalma = Math.round((1 - v.geri / v.birincil) * 100);
      return `<tr><td>${kacis(ml(VERI_ADLARI[v.id]))}</td><td class="sayi">${kgFormat(v.birincil)}</td>
        <td class="sayi">${kgFormat(v.geri)}</td><td class="sayi azalma">−${azalma}%</td></tr>`;
    }).join("");
    return `
      <div class="malzeme-baslik"><span class="malzeme-ikon">${IKON[k]}</span><h3 style="margin:0">${kacis(ml(m.ad))}</h3></div>
      <div class="bilgi-satir">
        ${renk ? `<span class="renk-nokta" style="background:${renk}"></span>` : `<span class="renk-nokta" style="background:#fff"></span>`}
        <div><span class="baslik">${kacis(t("nereye"))} · ${ulke.bayrak} ${kacis(ml(ulke.ad))}</span>${kacis(ml(ulke.kutu[k]))}</div>
      </div>
      ${ulke.depozitoMalzeme.includes(k) ? `<div class="basari">${kacis(t("depozitoUygun"))}</div>` : ""}
      <p>${kacis(ml(m.bilgi))}</p>
      <p><b>${kacis(t("oneri").replace(/:$/, ""))}:</b> ${kacis(ml(m.oneri))}</p>
      <p class="not" style="margin-bottom:0"><b>${kacis(t("karbon"))}</b> · ${kacis(t("birimNot"))}</p>
      <table class="karbon-tablo"><thead><tr><th>${kacis(t("thMalzeme"))}</th><th class="sayi">${kacis(t("thSifir"))}</th>
        <th class="sayi">${kacis(t("thGeri"))}</th><th class="sayi">${kacis(t("thFark"))}</th></tr></thead><tbody>${satirlar}</tbody></table>`;
  }).join("<hr>");

  const secenekler = liste.flatMap(k => MALZEMELER[k].veri.map(v => ({ k, v })));
  const radyo = secenekler.length > 1
    ? `<div class="radyo">${secenekler.map((s, i) =>
        `<label><input type="radio" name="veriSec" value="${i}" ${i === 0 ? "checked" : ""}>${kacis(ml(VERI_ADLARI[s.v.id]))}</label>`).join("")}</div>`
    : "";
  const iadeGoster = liste.some(k => ulke.depozitoMalzeme.includes(k));

  $("malzemeBilgi").innerHTML = bolumler + `
    <hr>
    ${radyo}
    <label class="etiketli" style="margin-top:0">${kacis(t("agirlik"))}
      <input id="agirlikInput" type="number" min="0" step="0.1" inputmode="decimal" placeholder="${kacis(t("agirlikOrnek"))}">
    </label>
    <div id="hesapSonuc"></div>
    <button id="attimBtn" class="birincil" type="button">${kacis(t("attim"))}</button>
    ${iadeGoster ? `<button id="iadeBtn" class="ikincil" type="button">${kacis(t("iade"))}</button>` : ""}
    <p id="kayitHata" class="durum hata"></p>
    <div class="kurallar"><b>${kacis(t("kurallarBaslik"))}:</b> ${kacis(t("kurallar", KURALLAR.gunlukLimit))}</div>
    <p class="not">${kacis(t("veriKaynak"))} <a href="${KARBON_KAYNAK.url}" target="_blank" rel="noopener">${kacis(KARBON_KAYNAK.ad)}</a>. ${kacis(t("karbonNot"))}</p>
    <button id="haritaBtn" class="ikincil" type="button">${kacis(t("haritaBtn"))}</button>`;
  goster("malzemeBilgi");

  const seciliVeri = () => {
    const r = document.querySelector('input[name="veriSec"]:checked');
    return secenekler[r ? Number(r.value) : 0];
  };
  const gramOku = () => { const g = parseFloat(String($("agirlikInput").value).replace(",", ".")); return g > 0 ? g : 0; };
  const hesapGoster = () => {
    const g = gramOku(), s = seciliVeri();
    $("kayitHata").textContent = "";
    $("hesapSonuc").innerHTML = g
      ? `<div class="basari">${kacis(ml(VERI_ADLARI[s.v.id]))}, ${sayi(g)} g → <b>${co2Format(g * (s.v.birincil - s.v.geri) / 1000)} CO₂e</b> ${kacis(t("fark"))}</div>`
      : "";
  };
  $("agirlikInput").addEventListener("input", hesapGoster);
  document.querySelectorAll('input[name="veriSec"]').forEach(r => r.addEventListener("change", hesapGoster));
  $("attimBtn").addEventListener("click", () => { const s = seciliVeri(); kaydet(s.k, s.v, gramOku(), false); });
  if (iadeGoster) $("iadeBtn").addEventListener("click", () => { const s = seciliVeri(); kaydet(s.k, s.v, gramOku(), true); });
  $("haritaBtn").addEventListener("click", haritaAc);
  if (kaydir) $("malzemeBilgi").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- Adil kullanım kontrolü ----------
function kayitEngeli(malzeme, gram) {
  const simdi = Date.now();
  const [enAz, enCok] = KURALLAR.agirlik[malzeme];
  if (!gram) return t("agirlikZorunlu");
  if (gram < enAz || gram > enCok) return t("agirlikSinir", enAz, enCok);
  const son = durum.kayitlar[0];
  const gecen = son ? simdi - son.t : Infinity;
  if (gecen < KURALLAR.beklemeSn * 1000) return t("bekle", Math.ceil((KURALLAR.beklemeSn * 1000 - gecen) / 1000));
  const bugun = gunAnahtari(simdi);
  if (durum.kayitlar.filter(k => gunAnahtari(k.t) === bugun).length >= KURALLAR.gunlukLimit) return t("gunlukLimit", KURALLAR.gunlukLimit);
  if (sonBarkod && durum.kayitlar.some(k => k.b === sonBarkod && simdi - k.t < KURALLAR.ayniBarkodSaat * 3600e3)) return t("ayniBarkod");
  return null;
}

function kaydet(malzeme, veri, gram, iade) {
  const engel = kayitEngeli(malzeme, gram);
  if (engel) { $("kayitHata").textContent = engel; return; }
  const co2 = gram * (veri.birincil - veri.geri) / 1000;     // kg CO2e/ton × g ÷ 1000 = g CO2e
  const puan = sonKaynak === "elle" ? 0 : 10;                 // elle yazılan barkoda puan yok
  durum.kayitlar.unshift({ t: Date.now(), m: malzeme, v: veri.id, g: gram, co2, iade, ad: sonUrunAdi || "", b: sonBarkod, k: sonKaynak, p: puan });
  durum.kayitlar = durum.kayitlar.slice(0, 500);
  durum.puan += puan;
  depo.yaz("kayitlar", durum.kayitlar);
  depo.yaz("puan", durum.puan);
  $("kayitHata").textContent = "";
  canliGoster(malzeme, co2, puan);
}

// =====================================================================
// SERİ, ROZETLER (sadece taranan kayıtlar sayılır)
// =====================================================================
const taranan = () => durum.kayitlar.filter(k => k.k !== "elle");
function seriHesapla() {
  const gunler = new Set(taranan().map(k => gunAnahtari(k.t)));
  let seri = 0; const d = new Date();
  if (!gunler.has(gunAnahtari(d))) d.setDate(d.getDate() - 1);
  while (gunler.has(gunAnahtari(d))) { seri++; d.setDate(d.getDate() - 1); }
  return seri;
}
const toplamCo2 = (liste = durum.kayitlar) => liste.reduce((a, k) => a + (k.co2 || 0), 0);

function rozetleriKontrolEt() {
  const k = taranan(), seri = seriHesapla(), co2 = toplamCo2(k);
  const kosullar = {
    ilk: k.length >= 1, seri3: seri >= 3, seri7: seri >= 7,
    cam: k.some(x => x.m === "cam"),
    metal5: k.filter(x => x.m === "metal").length >= 5,
    g100: co2 >= 100, kg1: co2 >= 1000,
    depozito: k.some(x => x.iade),
    merakli: durum.bilgiler.length >= 5,
    gezgin: durum.gorulenUlkeler.length >= 3
  };
  const yeni = ROZETLER.filter(r => kosullar[r.id] && !durum.rozetler.includes(r.id));
  if (yeni.length) {
    durum.rozetler.push(...yeni.map(r => r.id));
    depo.yaz("rozetler", durum.rozetler);
    setTimeout(() => toast(`${t("rozetKazandin")} ${yeni.map(r => r.emoji + " " + ml(r.ad)).join(", ")}`), 400);
  }
}

// =====================================================================
// ORMAN CANLISI + BİLGİ KARTLARI
// =====================================================================
function bilgiSec(malzeme) {
  const yeni = DERSLER.filter(d => !durum.bilgiler.includes(d.id));
  const havuzlar = [yeni.filter(d => d.malzeme === malzeme), yeni.filter(d => d.malzeme === null), yeni,
                    DERSLER.filter(d => d.malzeme === malzeme), DERSLER];
  return rastgele(havuzlar.find(h => h.length));
}
function canliGoster(malzeme, co2, puan) {
  const canli = rastgele(CANLILAR);
  const bilgi = bilgiSec(malzeme);
  if (!durum.bilgiler.includes(bilgi.id)) { durum.bilgiler.push(bilgi.id); depo.yaz("bilgiler", durum.bilgiler); }
  $("canliKatman").innerHTML = `
    <div class="canli-kart" role="dialog" aria-modal="true" aria-labelledby="canliBaslik">
      <div class="canli-emoji" aria-hidden="true">${canli.emoji}</div>
      <div class="balon">
        <p id="canliBaslik" class="canli-ad">${kacis(t("canliDiyor", ml(canli.ad)))}</p>
        <p class="tesekkur">${kacis(rastgele(TESEKKURLER[durum.dil] || TESEKKURLER.tr))}</p>
        ${co2 ? `<p>${kacis(t("bufark", co2Format(co2)))}</p>` : ""}
        ${puan ? `<p class="puan-rozet">${kacis(t("puanKazandin"))}</p>` : `<p class="not">${kacis(t("elleNot"))}</p>`}
        <div class="bilgi-kutu"><b>${kacis(t("biliyorMuydun"))} ${kacis(ml(bilgi.baslik))}</b><p>${kacis(ml(bilgi.metin))}</p></div>
      </div>
      <button id="canliKapat" class="birincil" type="button">${kacis(t("rica"))}</button>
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
    <div class="kart"><h2>${kacis(t("ogrenBaslik"))} <span class="not">${bulunan}/${DERSLER.length}</span></h2><p class="not">${kacis(t("ogrenAlt"))}</p></div>
    ${DERSLER.map(d => durum.bilgiler.includes(d.id)
      ? `<div class="kart ders"><h3>${kacis(ml(d.baslik))}</h3><p>${kacis(ml(d.metin))}</p></div>`
      : `<div class="kart ders kilitli-kart"><p class="not">${kacis(t("kilitli"))}</p></div>`).join("")}`;
}

// =====================================================================
// CÜZDAN
// =====================================================================
function cuzdanCiz() {
  const seri = seriHesapla();
  const gunler = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const anahtar = gunAnahtari(d);
    const kayit = durum.kayitlar.filter(k => gunAnahtari(k.t) === anahtar);
    gunler.push({ ad: d.toLocaleDateString(yerel(), { weekday: "short" }), adet: kayit.length, co2: toplamCo2(kayit) });
  }
  const enCok = Math.max(1, ...gunler.map(g => g.co2));
  const haftaToplam = gunler.reduce((a, g) => a + g.co2, 0);
  const haftaAdet = gunler.reduce((a, g) => a + g.adet, 0);
  const gecmis = durum.kayitlar.slice(0, 30).map(k => {
    const tarih = new Date(k.t).toLocaleDateString(yerel(), { day: "numeric", month: "short" });
    return `<div class="gecmis-satir">
      <span>${kacis(k.ad || ml(VERI_ADLARI[k.v]))}${k.iade ? ` <span class="rozetcik">${kacis(t("depozitoBaslik"))}</span>` : ""}${k.k === "elle" ? ` <span class="rozetcik">${kacis(t("elleKayit"))}</span>` : ""}
        <br><small>${tarih} · ${kacis(ml(VERI_ADLARI[k.v]))}${k.g ? " · " + sayi(k.g) + " g" : ""}</small></span>
      <span>${k.co2 ? co2Format(k.co2) : "–"}</span></div>`;
  }).join("");

  $("cuzdan").innerHTML = `
    <div class="kart">
      <h2>${kacis(t("cuzdanBaslik"))}</h2>
      <div class="ozet">
        <div><b>${co2Format(toplamCo2())}</b><small>CO₂e · ${kacis(t("toplam"))}</small></div>
        <div><b>${durum.puan}</b><small>${kacis(t("puan"))}</small></div>
        <div><b>${seri}</b><small>${kacis(t("seri"))} (${kacis(t("gun"))})</small></div>
      </div>
    </div>
    <div class="kart">
      <h3>${kacis(t("buHafta"))}</h3>
      <p class="not">${co2Format(haftaToplam)} CO₂e · ${haftaAdet} ${kacis(t("islem"))}</p>
      ${gunler.map(g => `<div class="cubuk-satir"><span>${kacis(g.ad)}</span>
        <div class="cubuk"><i style="width:${Math.round(g.co2 / enCok * 100)}%"></i></div>
        <span>${g.co2 ? co2Format(g.co2) : "–"}</span></div>`).join("")}
    </div>
    <div class="kart">
      <div class="kart-ust"><h3 style="margin:0">${kacis(t("rozetler"))}</h3><span class="not">${durum.rozetler.length}/${ROZETLER.length}</span></div>
      <div class="rozet-izgara">${ROZETLER.map(r => `
        <div class="rozet ${durum.rozetler.includes(r.id) ? "" : "kilitli"}">
          <span class="emoji" aria-hidden="true">${r.emoji}</span><b>${kacis(ml(r.ad))}</b><br><small>${kacis(ml(r.aciklama))}</small></div>`).join("")}
      </div>
    </div>
    <div class="kart">
      <h3>${kacis(t("gecmis"))}</h3>
      ${gecmis || `<p class="not">${kacis(t("gecmisBos"))}</p>`}
      <div class="kurallar"><b>${kacis(t("kurallarBaslik"))}:</b> ${kacis(t("kurallar", KURALLAR.gunlukLimit))}</div>
      <button id="sifirlaBtn" class="ikincil" type="button">${kacis(t("sifirla"))}</button>
      <div id="sifirlaOnay" class="gizli uyari">${kacis(t("sifirlaOnay"))}
        <div class="satir"><button id="sifirlaEvet" type="button">${kacis(t("evet"))}</button><button id="sifirlaHayir" class="ikincil" type="button">${kacis(t("vazgec"))}</button></div>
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
// ÜLKE REHBERİ
// =====================================================================
function ulkeCiz() {
  const u = ULKELER[durum.ulke];
  if (!durum.gorulenUlkeler.includes(durum.ulke)) {
    durum.gorulenUlkeler.push(durum.ulke); depo.yaz("ulkeler", durum.gorulenUlkeler); rozetleriKontrolEt();
  }
  const secim = Object.entries(ULKELER).map(([k, x]) =>
    `<option value="${k}" ${k === durum.ulke ? "selected" : ""}>${x.bayrak} ${kacis(ml(x.ad))}</option>`).join("");
  const kutular = Object.keys(MALZEMELER).map(k => {
    const renk = u.renkler ? u.renkler[k] : null;
    return `<div class="bilgi-satir">
      <span class="renk-nokta" style="background:${renk || "#fff"}"></span>
      <div><span class="baslik">${kacis(ml(MALZEMELER[k].ad))}</span>${kacis(ml(u.kutu[k]))}</div></div>`;
  }).join("");
  const link = (url) => url ? ` <a href="${kacis(url)}" target="_blank" rel="noopener">${kacis(t("kaynak"))}</a>` : "";
  $("ulke").innerHTML = `
    <div class="kart">
      <label class="etiketli" style="margin-top:0">${kacis(t("ulkeBaslik"))}<select id="ulkeSecimRehber">${secim}</select></label>
    </div>
    <div class="kart">
      <h2>${u.bayrak} ${kacis(ml(u.ad))}</h2>
      <h3 class="not" style="margin-top:12px">${kacis(t("kutular"))}</h3>
      ${kutular}
      ${u.not ? `<p class="uyari">${kacis(ml(u.not))}${link(u.not.kaynak)}</p>` : ""}
    </div>
    <div class="kart"><h3>${kacis(t("depozitoBaslik"))}</h3><p>${kacis(ml(u.depozito))}</p></div>
    <div class="kart">
      <h3>${kacis(t("cevreBaslik"))}</h3>
      <ul class="cevre-liste">${u.cevre.map(c => `<li>${kacis(ml(c))}${link(c.kaynak)}</li>`).join("")}</ul>
      <p class="not">${kacis(t("bilgiTarihi"))}</p>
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
const haritaDurum = (m) => { $("haritaDurum").textContent = m; };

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
    { enableHighAccuracy: true, timeout: 10000 });
}

async function noktalariYukle(merkez, varsayilan) {
  if (!harita) {
    harita = window.L.map("harita");
    window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(harita);
    katman = window.L.layerGroup().addTo(harita);
  }
  harita.invalidateSize(); harita.setView(merkez, 15); katman.clearLayers();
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
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(sorgu) });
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
      const renk = eslesir ? "#1f6b3a" : "#9aa39b";
      const ad = tg.name || (iadeMakinasi ? t("iadeMakinasi") : t("geriDonusumNoktasi"));
      const detay = turler.length ? `${t("kabul")} ${turler.join(", ")}` : t("turYok");
      window.L.circleMarker([lat, lon], { radius: 7, color: renk, fillColor: renk, fillOpacity: .85 }).addTo(katman)
        .bindPopup(`<b>${kacis(ad)}</b><br>${kacis(detay)}<br><a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=19/${lat}/${lon}" target="_blank" rel="noopener">${kacis(t("haritadaAc"))}</a>`);
    });
    haritaDurum(not + (uygun + belirsiz === 0 ? t("noktaYok") : t("noktaBulundu", uygun, belirsiz)));
  } catch (e) {
    haritaDurum(not + t("haritaHata"));
  }
}

// =====================================================================
// PWA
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
okumaDurum("");
dilUygula();
})();
