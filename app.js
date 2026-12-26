// =====================================================================
// Copyright (c) 2026 Nuri Oğulcan Yüksel. Tüm hakları saklıdır / All rights reserved.
// İzinsiz kopyalanamaz, kullanılamaz, dağıtılamaz. Ayrıntılar: LICENSE
// =====================================================================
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
const CDNLER = ["https://cdn.jsdelivr.net/npm/", "https://unpkg.com/"];       // ilki açılmazsa ikincisi
const OKUYUCU_YOL = "barcode-detector@2.2.5/dist/iife/pure.js";
const MOTOR_YOL = "zxing-wasm@1.2.7/dist/reader/zxing_reader.wasm";         // kütüphanenin okuma motoru
// Dosya parmak izleri (SRI): npm paketlerinden hesaplandı. Dosya değişmişse tarayıcı çalıştırmaz.
// Sürüm değişirse bunlar da değişmeli: openssl dgst -sha384 -binary DOSYA | base64
const OKUYUCU_IZI = "sha384-MQBOHxVmGnlCQ1OUn7hRqHf2GM5kW8Kj0yV5QbjhseiwLcmAWsepZOwQ6i4K9O/s";
const MOTOR_IZI = "sha384-Pz6YdRRTQTW0rvpunssACQvjpRhk0aYOQ2lUhAawdpq+WXB72NvByDedKsT3Fu13";
const FORMATLAR = ["ean_13", "ean_8", "upc_a", "upc_e"];

// ---------------- Kalıcı depolama ----------------
const depo = {
  oku(anahtar, varsayilan) {
    try { const v = localStorage.getItem("eco." + anahtar); return v === null ? varsayilan : JSON.parse(v); }
    catch (e) { return varsayilan; }
  },
  yaz(anahtar, deger) { try { localStorage.setItem("eco." + anahtar, JSON.stringify(deger)); } catch (e) {} }
};

// Tablolardan miras alınan adları ("constructor" gibi) kaldır: dışarıdan gelen bir metin
// tabloda olmayan bir şeyi varmış gibi göstermesin.
[METINLER, MALZEMELER, MALZEME_TURLERI, SEKILLER, SEKIL_ESANLAM, OSM_TURLERI, VERI_ADLARI, ULKELER, SEHIRLER, ...Object.values(SEHIRLER)]
  .forEach(o => Object.setPrototypeOf(o, null));

// İlk açılış: dil tarayıcının dilinden (desteklenmiyorsa İngilizce), ülke cihazın saat diliminden
// ya da dilinden seçilir. Konum sorulmaz, hiçbir yere bilgi gönderilmez. İkisi de elle değiştirilebilir.
const TARAYICI_DILLERI = [...(navigator.languages || []), navigator.language || ""].map(x => String(x).toLowerCase().split("-")[0]);
const ILK_DIL = TARAYICI_DILLERI.find(d => METINLER[d]) || "en";
const ILK_ULKE = (() => {
  let dilim = "";
  try { dilim = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  return { "Europe/Istanbul": "TR", "Asia/Istanbul": "TR", "Turkey": "TR", "Europe/Rome": "IT", "Europe/Berlin": "DE", "Europe/Busingen": "DE",
    "Europe/Madrid": "ES", "Africa/Ceuta": "ES", "Atlantic/Canary": "ES" }[dilim] || { it: "IT", de: "DE", es: "ES" }[ILK_DIL] || "TR";
})();

const durum = {
  dil: depo.oku("dil", ILK_DIL),              // sağ üstten değiştirilebilir
  ulke: depo.oku("ulke", ILK_ULKE),
  tema: depo.oku("tema", "yaprak"),
  sehir: depo.oku("sehir", ""),             // seçili şehir (şehir kuralları için)
  kayitlar: depo.oku("kayitlar", []),       // {t, m, v, g, co2, iade, ad, b, k, p}
  bilgiler: depo.oku("bilgiler", []),
  gorulenUlkeler: depo.oku("ulkeler", []),
  rozetler: depo.oku("rozetler", []),
  puan: depo.oku("puan", 0),
  canta: depo.oku("canta", []),             // {id, ad, b, m, v, g, gt, adet}
  karsilastir: depo.oku("karsilastir", []),
  ogrModu: depo.oku("ogrModu", false),      // Öğrenme modu: isteğe bağlı, varsayılan kapalı
  tahminler: depo.oku("tahminler", [])      // {t, u: ülke, k: malzeme, d: doğru mu}
};
// Cihazdaki kayıt bozulmuşsa uygulama yine de açılsın
["kayitlar", "bilgiler", "gorulenUlkeler", "rozetler", "canta", "karsilastir", "tahminler"].forEach(a => { if (!Array.isArray(durum[a])) durum[a] = []; });
if (typeof durum.puan !== "number" || !isFinite(durum.puan)) durum.puan = 0;
if (!METINLER[durum.dil]) durum.dil = ILK_DIL;
if (!ULKELER[durum.ulke]) durum.ulke = ILK_ULKE;
if (!(SEHIRLER[durum.ulke] || {})[durum.sehir]) durum.sehir = "";
let secilenMalzemeler = [];
let sonUrunAdi = "";
let sonBarkod = null;
let sonBilesenler = [];                     // ürünün ambalaj bileşenleri
let karbonAcik = null;                      // karbon ayrıntısı: null = kendiliğinden, true/false = kullanıcı açtı/kapattı
let tahminSecim = {};                       // bileşen sırası → seçilen tahmini tip
let sonUrun = null;
let aktifEkran = "tara";
let dogrulama = null;                       // {hedef: çantadaki kalem, iade} — Bower tarzı doğrulama
let altVeri = null;                         // alternatif arama sonucu

// ---------------- Yardımcılar ----------------
function t(anahtar, ...args) {
  const v = (METINLER[durum.dil] && METINLER[durum.dil][anahtar]) ?? METINLER.en[anahtar] ?? METINLER.tr[anahtar] ?? anahtar;
  return typeof v === "function" ? v(...args) : v;
}
function ml(obj) { return obj ? (obj[durum.dil] ?? obj.en ?? obj.tr ?? "") : ""; }
function kacis(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const yerel = () => ({ tr: "tr-TR", en: "en-GB", it: "it-IT", de: "de-DE", es: "es-ES" }[durum.dil]);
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
  document.querySelectorAll("[data-i18n-aria]").forEach(el => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  document.querySelector('meta[name="description"]').setAttribute("content", t("metaAciklama"));
  if (akis) $("kameraBtn").textContent = t("kameraKapat");
  ulkeSecenekleriniDoldur();
  urunBasligiCiz();
  if (sonBilesenler.length) urunKartiGoster(false);
  if (!$("elleSecim").classList.contains("gizli")) elleSecimiGoster();
  karsilastirCiz();
  sembolleriCiz();
  digerCiz();
  tahminGizle();
  bantGuncelle();
  if (aktifEkran !== "tara") ekranCiz(aktifEkran);
}
$("dilSecim").addEventListener("change", (e) => { durum.dil = e.target.value; depo.yaz("dil", durum.dil); dilUygula(); });

function ulkeSecenekleriniDoldur() {
  $("ulkeSecimTara").innerHTML = Object.entries(ULKELER)
    .map(([k, u]) => `<option value="${k}">${u.bayrak} ${kacis(ml(u.ad))}</option>`).join("");
  $("ulkeSecimTara").value = durum.ulke;
  sehirSecenekleriniDoldur();
}
// Ülkenin şehir kuralı varsa şehir seçimini göster
function sehirSecenekleri(secili) {
  const sehirler = SEHIRLER[durum.ulke] || {};
  return `<option value="">${kacis(t("sehirYok"))}</option>` + Object.entries(sehirler)
    .map(([k, x]) => `<option value="${k}" ${k === secili ? "selected" : ""}>${kacis(ml(x.ad))}</option>`).join("");
}
function sehirSecenekleriniDoldur() {
  const var_ = Object.keys(SEHIRLER[durum.ulke] || {}).length > 0;
  if (!var_ || !(SEHIRLER[durum.ulke] || {})[durum.sehir]) durum.sehir = "";
  $("sehirEtiket").classList.toggle("gizli", !var_);
  $("sehirSecimTara").innerHTML = sehirSecenekleri(durum.sehir);
}
function sehirDegisti(deger) {
  durum.sehir = deger; depo.yaz("sehir", deger);
  $("sehirSecimTara").value = deger;
  tahminGizle(); digerCiz(); urunBasligiCiz(); if (sonBilesenler.length) urunKartiGoster(false);
  if (aktifEkran === "ulke") ulkeCiz();
}
$("sehirSecimTara").addEventListener("change", (e) => sehirDegisti(e.target.value));
$("ulkeSecimTara").addEventListener("change", (e) => {
  durum.ulke = e.target.value; durum.sehir = ""; depo.yaz("ulke", durum.ulke); depo.yaz("sehir", "");
  sehirSecenekleriniDoldur();
  tahminGizle(); digerCiz(); urunBasligiCiz(); if (sonBilesenler.length) urunKartiGoster(false);
  karsilastirCiz();
});

// ---------------- Tema ----------------
const temaSvg = (x) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="144" fill="${x.z}"/>${x.svg}</svg>`;
function temaUygula() {
  const x = TEMALAR.find(a => a.id === durum.tema) || TEMALAR[0];
  document.documentElement.dataset.tema = x.id;
  $("logo").innerHTML = temaSvg(x);
  document.querySelector('link[rel="icon"]').href = "data:image/svg+xml," + encodeURIComponent(temaSvg(x));
}
function temaListeCiz() {
  $("temaListe").innerHTML = TEMALAR.map(x => `<button class="ikincil" type="button" data-tema-id="${x.id}" aria-pressed="${x.id === durum.tema}">${temaSvg(x)}<span>${kacis(ml(x.ad))}</span></button>`).join("");
  $("temaListe").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    durum.tema = b.dataset.temaId; depo.yaz("tema", durum.tema); temaUygula();
    $("temaListe").querySelectorAll("button").forEach(d => d.setAttribute("aria-pressed", String(d === b)));
  }));
}

// ---------------- Ayarlar, yedek, hakkında, tanıtım ----------------
const disaTiklaKapat = (id) => $(id).addEventListener("click", (e) => { if (e.target === $(id)) $(id).close(); });
["ayarKutu", "hakkindaKutu", "tanitimKutu"].forEach(disaTiklaKapat);
$("ayarBtn").addEventListener("click", () => {
  temaListeCiz(); $("ogrModuKutu").checked = durum.ogrModu;
  $("hataBildir").href = PROJE.depo + "/issues/new?title=" + encodeURIComponent("Hata / Problem: ");
  $("ayarKutu").showModal();
});
$("ayarKapat").addEventListener("click", () => $("ayarKutu").close());
function ogrModuAyarla(acik) {
  durum.ogrModu = acik; depo.yaz("ogrModu", acik);
  if (!acik) tahminGizle();
  if (aktifEkran === "ogren") ogrenCiz();
}
$("ogrModuKutu").addEventListener("change", (e) => ogrModuAyarla(e.target.checked));

function dosyaIndir(ad, icerik, tur) {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([icerik], { type: tur }));
  a.href = url; a.download = ad; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const bugun = () => { const d = new Date(), i = (x) => String(x).padStart(2, "0"); return `${d.getFullYear()}-${i(d.getMonth() + 1)}-${i(d.getDate())}`; };
// Yedekteki anahtarlar: depodaki ad → durum'daki ad
const YEDEK_ALANLARI = { kayitlar: "kayitlar", bilgiler: "bilgiler", ulkeler: "gorulenUlkeler", rozetler: "rozetler", puan: "puan", canta: "canta",
  karsilastir: "karsilastir", tahminler: "tahminler", ogrModu: "ogrModu", tema: "tema", dil: "dil", ulke: "ulke", sehir: "sehir" };
$("yedekIndir").addEventListener("click", () => {
  const veri = Object.fromEntries(Object.entries(YEDEK_ALANLARI).map(([a, d]) => [a, durum[d]]));
  dosyaIndir(`rinascita-yedek-${bugun()}.json`, JSON.stringify({ uygulama: "rinascita", bicim: 1, tarih: new Date().toISOString(), veri }, null, 1), "application/json");
});
// Yedek dosyası dışarıdan gelir: yalnızca beklenen biçimdeki alanlar alınır
function yedekTemizle(v) {
  const dizi = (x) => Array.isArray(x) ? x : [], sayiMi = (x) => typeof x === "number" && isFinite(x) && x >= 0;
  const metin = (x) => typeof x === "string" ? x.slice(0, 300) : null, kimlik = (l, liste) => dizi(l).filter(x => liste.includes(x));
  const bilesen = (l) => dizi(l).filter(b => b && MALZEME_TURLERI[b.tur]).slice(0, 30)
    .map(b => ({ sekil: SEKILLER[b.sekil] ? b.sekil : null, tur: b.tur, g: sayiMi(b.g) && b.g > 0 ? b.g : null, adet: sayiMi(b.adet) && b.adet > 0 ? b.adet : 1, tahmini: !!b.tahmini }));
  const kalem = (x) => ({ ad: metin(x.ad) || "", b: metin(x.b), bl: x.bl ? bilesen(x.bl) : undefined, v: metin(x.v) || undefined, g: sayiMi(x.g) ? x.g : undefined });
  const adet = (x) => sayiMi(x) && x >= 1 ? Math.floor(x) : 1;
  return {
    kayitlar: dizi(v.kayitlar).filter(k => k && sayiMi(k.t)).slice(0, 1000).map(k => ({ ...kalem(k), t: k.t, m: MALZEMELER[k.m] ? k.m : null,
      ms: k.ms ? kimlik(k.ms, Object.keys(MALZEMELER)) : undefined, adet: adet(k.adet), co2: sayiMi(k.co2) ? k.co2 : 0, p: sayiMi(k.p) ? k.p : 0, iade: !!k.iade, dg: !!k.dg })),
    bilgiler: kimlik(v.bilgiler, DERSLER.map(d => d.id)), ulkeler: kimlik(v.ulkeler, Object.keys(ULKELER)), rozetler: kimlik(v.rozetler, ROZETLER.map(r => r.id)),
    puan: sayiMi(v.puan) ? Math.floor(v.puan) : 0,
    canta: dizi(v.canta).filter(Boolean).map((x, i) => ({ ...kalem(x), adet: adet(x.adet), id: Date.now() + i })),
    karsilastir: dizi(v.karsilastir).filter(Boolean).slice(0, 3).map(kalem),
    tahminler: dizi(v.tahminler).filter(x => x && sayiMi(x.t) && MALZEMELER[x.k] && ULKELER[x.u]).map(x => ({ t: x.t, u: x.u, k: x.k, d: !!x.d })),
    ogrModu: v.ogrModu === true, tema: TEMALAR.some(x => x.id === v.tema) ? v.tema : "yaprak", dil: METINLER[v.dil] ? v.dil : durum.dil,
    ulke: ULKELER[v.ulke] ? v.ulke : durum.ulke, sehir: (SEHIRLER[v.ulke] || {})[v.sehir] ? v.sehir : ""
  };
}
$("yedekYukle").addEventListener("click", () => $("yedekDosya").click());
$("yedekDosya").addEventListener("change", async (e) => {
  const dosya = e.target.files[0]; e.target.value = "";
  if (!dosya) return;
  let temiz;
  try {
    if (dosya.size > 5e6) throw new Error("çok büyük");
    const j = JSON.parse(await dosya.text());
    if (j.uygulama !== "rinascita" || !j.veri) throw new Error("biçim");
    temiz = yedekTemizle(j.veri);
  } catch (x) { toast(t("yedekHata")); return; }
  if (!window.confirm(t("yedekOnay"))) return;
  Object.entries(YEDEK_ALANLARI).forEach(([a, d]) => { durum[d] = temiz[a]; depo.yaz(a, temiz[a]); });
  $("ayarKutu").close(); dogrulama = null;
  cantaSayacGuncelle(); temaUygula(); dilUygula(); ekranAc("cuzdan"); toast(t("yedekTamam"));
});

$("hakkindaBtn").addEventListener("click", () => {
  $("hakkindaIc").innerHTML = `<h2>${kacis(t("hakkinda"))}</h2>${t("hakkindaMetin", PROJE.yapan).map(([b, m]) => `<h3>${kacis(b)}</h3><p>${kacis(m)}</p>`).join("")}
    <p class="not">© 2026 ${kacis(PROJE.yapan)} · <a href="${PROJE.depo}" target="_blank" rel="noopener">GitHub</a></p>`;
  $("ayarKutu").close(); $("hakkindaKutu").showModal(); $("hakkindaKutu").scrollTop = 0;
});
$("hakkindaKapat").addEventListener("click", () => $("hakkindaKutu").close());

function tanitimGoster(i = 0) {
  const l = t("tanitim"), [emoji, baslik, metin] = l[i], son = i === l.length - 1;
  $("tanitimIc").innerHTML = `<div class="emoji" aria-hidden="true">${emoji}</div><h2>${kacis(baslik)}</h2><p>${kacis(metin)}</p>
    <div class="noktalar" aria-hidden="true">${l.map((_, n) => `<i class="${n === i ? "dolu" : ""}"></i>`).join("")}</div>
    <button id="tanIleri" class="birincil" type="button">${kacis(t(son ? "basla" : "ileri"))}</button>
    ${son ? "" : `<button id="tanAtla" class="ikincil" type="button">${kacis(t("atla"))}</button>`}`;
  $("tanIleri").addEventListener("click", () => son ? $("tanitimKutu").close() : tanitimGoster(i + 1));
  if (!son) $("tanAtla").addEventListener("click", () => $("tanitimKutu").close());
  if (!$("tanitimKutu").open) $("tanitimKutu").showModal();
  $("tanIleri").focus();
}
$("tanitimKutu").addEventListener("close", () => depo.yaz("tanitim", true));
$("tanitimBtn").addEventListener("click", () => { $("ayarKutu").close(); tanitimGoster(); });

// ---------------- Paylaş ----------------
async function paylas(metin) {
  const veri = { title: "Rinascita", text: metin, url: PROJE.site };
  if (navigator.share) { try { await navigator.share(veri); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${metin} ${PROJE.site}`); toast(t("kopyalandi")); } catch (e) {}
}

// ---------------- Ambalaj dışı atıklar ----------------
function digerHtml() {
  const sehir = (SEHIRLER[durum.ulke] || {})[durum.sehir];
  return DIGER_ATIKLAR.map(x => {
    const sk = sehir && sehir.diger && sehir.diger[x.id], k = sk || (DIGER_KURALLAR[durum.ulke] || {})[x.id];
    return `<div class="diger-satir"><span aria-hidden="true">${x.emoji}</span><div><b>${kacis(ml(x.ad))}</b><br>
      ${k ? `${kacis(ml(k))} <a href="${kacis(k.source)}" target="_blank" rel="noopener">${kacis(t("kaynak"))}</a>` : kacis(t("digerYok"))}
      <small>${sk ? kacis(t("sehirKurali", ml(sehir.ad))) + " · " : ""}${kacis(ml(x.uyari))}</small></div></div>`;
  }).join("");
}
function digerCiz() { $("digerListe").innerHTML = digerHtml(); }

// ---------------- Öğrenme modu (isteğe bağlı) ----------------
// Taranan ürünün ana parçası için önce tahmin istenir, sonra normal sonuç gösterilir.
function tahminGizle() {
  if ($("tahminKart").classList.contains("gizli")) return;
  gizle("tahminKart"); $("tahminKart").innerHTML = "";
  if (sonUrun) goster("sonuc");
}
// Aynı kutuya giden malzemeler tek seçenek olur (kutu rengine, yoksa metnine göre)
function kutuSecenekleri() {
  const u = ULKELER[durum.ulke], sehir = (SEHIRLER[durum.ulke] || {})[durum.sehir], renkler = (sehir && sehir.renkler) || u.renkler, grup = {};
  Object.keys(MALZEMELER).filter(k => sehir || !(u.belirsiz || []).includes(k)).forEach(k => {
    const a = renkler ? renkler[k] : kutuBilgisi(k).metin; (grup[a] = grup[a] || []).push(k);
  });
  return Object.values(grup).map(l => ({ katlar: l, metin: kutuBilgisi(l[0]).metin }));
}
function tahminSor(sonra) {
  const b = [...sonBilesenler].sort((x, y) => (y.g || 0) * y.adet - (x.g || 0) * x.adet)[0];
  const secenekler = kutuSecenekleri(), kat = kutuKat(b), dogru = secenekler.find(x => x.katlar.includes(kat));
  if (!dogru || secenekler.length < 2) { sonra(); return; }
  gizle("sonuc");
  const parca = `${sekilAdi(b)}: ${turAdi(b)}`, bitir = () => { tahminGizle(); sonra(); };
  $("tahminKart").innerHTML = `<p class="not" style="margin-top:0">${kacis(t("ogrModu"))}${sonUrunAdi ? " · " + kacis(sonUrunAdi) : ""}</p>
    <h3>${kacis(t("ogrSoru", parca))}</h3>
    <div class="tahmin-sec">${secenekler.map((x, i) => `<button class="ikincil" type="button" data-i="${i}">${kacis(x.metin)}</button>`).join("")}</div>
    <button id="tahminGec" class="metin" type="button">${kacis(t("ogrGec"))}</button>`;
  goster("tahminKart");
  $("tahminGec").addEventListener("click", bitir);
  $("tahminKart").querySelectorAll("[data-i]").forEach(btn => btn.addEventListener("click", () => {
    const d = secenekler[+btn.dataset.i] === dogru;
    durum.tahminler.push({ t: Date.now(), u: durum.ulke, k: katOf(b), d }); durum.tahminler = durum.tahminler.slice(-2000);
    depo.yaz("tahminler", durum.tahminler);
    $("tahminKart").innerHTML = `<div class="${d ? "basari" : "uyari"}" role="status"><b>${kacis(d ? t("ogrDogru") : t("ogrYanlis", kutuBilgisi(kat).metin))}</b><br>
      ${kacis(parca)} · ${kacis(kutuBilgisi(kat).metin)}<br>${kacis(ml(MALZEMELER[katOf(b)].bilgi))}</div>`;
    sonra();
    if (sonUrun) goster("sonuc");
    $("tahminKart").scrollIntoView({ block: "center" });
  }));
  $("tahminKart").scrollIntoView({ behavior: "smooth", block: "center" });
}
// Yeni taranan ürün: öğrenme modu açıksa önce tahmin
function urunSonucuGoster() {
  if (durum.ogrModu) tahminSor(() => urunKartiGoster(!durum.ogrModu)); else urunKartiGoster(true);
}
const yuzde = (l) => Math.round(l.filter(x => x.d).length / l.length * 100);
function raporHtml() {
  const l = durum.tahminler;
  if (!durum.ogrModu && !l.length) return `<div class="kart"><h3>${kacis(t("ogrModu"))}</h3><p class="not">${kacis(t("ogrModuAlt"))}</p>
    <button id="ogrAc" class="ikincil" type="button">${kacis(t("ac"))}</button></div>`;
  const satir = Object.keys(MALZEMELER).map(k => { const m = l.filter(x => x.k === k); return m.length ? `<div class="cubuk-satir"><span>${kacis(ml(MALZEMELER[k].ad))}</span>
      <div class="cubuk"><i style="width:${yuzde(m)}%"></i></div><span>${m.filter(x => x.d).length}/${m.length}</span></div>` : ""; }).join("");
  return `<div class="kart"><h3>${kacis(t("raporBaslik"))}</h3>
    ${l.length ? `<p><b>${kacis(t("raporOzet", l.filter(x => x.d).length, l.length))}</b></p>${satir}
      ${l.length >= 20 ? `<p>${kacis(t("raporGelisim", yuzde(l.slice(0, 10)), yuzde(l.slice(-10))))}</p>` : ""}
      <button id="raporIndir" class="ikincil" type="button">${kacis(t("raporIndir"))}</button>` : `<p class="not">${kacis(t("raporBos"))}</p>`}
    <button id="ogrAc" class="ikincil" type="button">${kacis(t("ogrModu"))}: ${kacis(t(durum.ogrModu ? "kapatMod" : "ac"))}</button></div>`;
}

// ---------------- Sekmeler ----------------
document.querySelectorAll(".alt-menu button").forEach(b => b.addEventListener("click", () => ekranAc(b.dataset.ekran)));
function ekranAc(ad) {
  aktifEkran = ad;
  document.querySelectorAll(".ekran").forEach(s => s.classList.toggle("aktif", s.id === ad));
  document.querySelectorAll(".alt-menu button").forEach(b => b.classList.toggle("aktif", b.dataset.ekran === ad));
  if (ad !== "tara" && akis) kamerayiKapat();
  bantGuncelle();
  ekranCiz(ad);
  window.scrollTo(0, 0);
}
function ekranCiz(ad) {
  if (ad === "canta") cantaCiz();
  if (ad === "cuzdan") cuzdanCiz();
  if (ad === "ogren") ogrenCiz();
  if (ad === "ulke") ulkeCiz();
}

// =====================================================================
// BARKOD OKUMA
// =====================================================================
let dedektor = null;
function scriptYukle(src, iz) {
  return new Promise((ok, hata) => {
    const s = document.createElement("script");
    s.src = src; s.integrity = iz; s.crossOrigin = "anonymous"; s.onload = ok; s.onerror = () => hata(new Error("yüklenemedi"));
    document.head.appendChild(s);
  });
}
async function cdnDene(is) {
  let sonHata;
  for (const u of CDNLER) {
    try { return await Promise.race([is(u), new Promise((_, h) => setTimeout(() => h(new Error("zaman aşımı")), 15000))]); }
    catch (e) { sonHata = e; }
  }
  throw sonHata;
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
  if (!window.BarcodeDetectionAPI) await cdnDene(u => scriptYukle(u + OKUYUCU_YOL, OKUYUCU_IZI));
  // Motoru baştan indir: yoksa ilk karede sessizce indirilmeye çalışılır ve
  // başarısız olursa kamera açık göründüğü hâlde hiçbir şey okunmaz.
  const motor = await cdnDene(async u => {
    const y = await fetch(u + MOTOR_YOL, { integrity: MOTOR_IZI }); if (!y.ok) throw new Error("HTTP " + y.status);
    return y.arrayBuffer();
  });
  window.BarcodeDetectionAPI.setZXingModuleOverrides({ wasmBinary: motor });
  const d = new window.BarcodeDetectionAPI.BarcodeDetector({ formats: FORMATLAR });
  const bos = document.createElement("canvas"); bos.width = bos.height = 32; bos.getContext("2d").fillRect(0, 0, 32, 32);
  await d.detect(bos);                             // motor gerçekten çalışıyor mu? (çalışmıyorsa hata görünür)
  dedektor = d;
  return dedektor;
}

// ---------- Kamera ----------
// Bilgisayarda (Windows/Linux Chrome, Firefox) yerleşik okuyucu yok: ZXing yedeği kullanılır.
// Her turda en fazla 960 piksellik farklı bir kesit
// (orta kısım tam çözünürlükte, tam kare, 90° döndürülmüş, keskinleştirilmiş) denenir ki dikey tutulan barkod da okunsun.
let akis = null, dongu = null, mesgul = false, kareSayac = 0, ipucuZaman = null;
const tuval = document.createElement("canvas");
const tuvalCtx = tuval.getContext("2d", { willReadFrequently: true });
const ISLEM_GENISLIK = 960;                      // işlenecek en büyük kenar (piksel)

$("kameraBtn").addEventListener("click", () => akis ? kamerayiKapat() : kameraBaslat());

function kameraHataMetni(e) {
  const ad = e && e.name;
  if (ad === "NotAllowedError" || ad === "SecurityError") return t("kameraIzinYok");
  if (ad === "NotFoundError" || ad === "OverconstrainedError") return t("kameraBulunamadi");
  if (ad === "NotReadableError" || ad === "AbortError") return t("kameraMesgul");
  return t("kameraHata");
}
async function akisAl(secili) {
  const temel = { width: { ideal: 1920 }, height: { ideal: 1080 } };
  const denemeler = secili
    ? [{ ...temel, deviceId: { exact: secili } }, { ...temel, facingMode: { ideal: "environment" } }]
    : [{ ...temel, facingMode: { ideal: "environment" } }, true];   // son çare: herhangi bir kamera
  let sonHata;
  for (const video of denemeler) {
    try { return await navigator.mediaDevices.getUserMedia({ audio: false, video }); }
    catch (e) { sonHata = e; if (e.name === "NotAllowedError" || e.name === "SecurityError") break; }
  }
  throw sonHata;
}

async function kameraBaslat() {
  if (!window.isSecureContext) { okumaDurum(t("kameraGuvenli"), "hata"); return; }
  if (!navigator.mediaDevices?.getUserMedia) { okumaDurum(t("kameraHata"), "hata"); return; }
  $("kameraBtn").disabled = true;
  let acilan = null;
  try {
    // Okuyucuyu ve kamerayı aynı anda hazırla (yedek kütüphanenin inmesi beklenirken izin istenir)
    const [, a] = await Promise.all([
      dedektorHazirla().catch(e => { throw Object.assign(e, { okuyucu: true }); }),
      akisAl($("kameraSecim").value).then(x => (acilan = x))
    ]);
    akis = a;
  } catch (e) {
    if (acilan) acilan.getTracks().forEach(tr => tr.stop());               // okuyucu yoksa kamera ışığı açık kalmasın
    akis = null; $("kameraBtn").disabled = false;
    okumaDurum(e && e.okuyucu ? t("okuyucuHata") : kameraHataMetni(e), "hata");
    return;
  }
  $("kameraBtn").disabled = false;
  const v = $("video");
  v.srcObject = akis;
  const iz = akis.getVideoTracks()[0];
  const ayar = iz.getSettings ? iz.getSettings() : {};
  // Ön kamerada (bilgisayar kamerası) görüntüyü ayna gibi göster: hizalamak kolaylaşır
  v.classList.toggle("ayna", ayar.facingMode === "user" || (!ayar.facingMode && !/Android|iPhone|iPad/i.test(navigator.userAgent)));
  try { await v.play(); } catch (e) {}
  gizle("vizorBos"); goster("cerceve");
  $("kameraBtn").textContent = t("kameraKapat");
  okumaDurum(t("hizala"));

  try { await iz.applyConstraints({ advanced: [{ focusMode: "continuous" }] }); } catch (e) {}
  const yetenek = iz.getCapabilities ? iz.getCapabilities() : {};
  if (yetenek.torch) goster("fenerBtn");
  kameralariListele(ayar.deviceId);
  kareSayac = 0;
  clearTimeout(ipucuZaman);
  ipucuZaman = setTimeout(() => { if (akis) okumaDurum(t("kameraIpucu")); }, 9000);
  dongu = setInterval(kareTara, 120);
}

// Videonun bir bölgesini küçülterek (ve istenirse döndürerek) tuvale çiz
function kareCiz(v, kx, ky, kw, kh, don) {
  const olcek = Math.min(1, ISLEM_GENISLIK / Math.max(kw, kh));
  const w = Math.round(kw * olcek), h = Math.round(kh * olcek);
  if (don) {
    tuval.width = h; tuval.height = w;
    tuvalCtx.save(); tuvalCtx.translate(h, 0); tuvalCtx.rotate(Math.PI / 2);
    tuvalCtx.drawImage(v, kx, ky, kw, kh, 0, 0, w, h); tuvalCtx.restore();
  } else {
    tuval.width = w; tuval.height = h;
    tuvalCtx.drawImage(v, kx, ky, kw, kh, 0, 0, w, h);
  }
}
// Hafif bulanık karelerde çubuk kenarlarını belirginleştir (yatay keskinleştirme)
function keskinlestir() {
  const w = tuval.width, h = tuval.height, r = tuvalCtx.getImageData(0, 0, w, h), d = r.data, k = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; j < k.length; i += 4, j++) k[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
  for (let y = 0; y < h; y++) for (let x = 3; x < w - 3; x++) {
    const j = y * w + x, i = j * 4;
    d[i] = d[i + 1] = d[i + 2] = 3 * k[j] - (k[j - 3] + k[j - 2] + k[j + 2] + k[j + 3]) / 2;
  }
  tuvalCtx.putImageData(r, 0, 0);
}
async function kareTara() {
  const v = $("video");
  if (mesgul || !akis || !v.videoWidth || v.readyState < 2) return;
  mesgul = true;
  try {
    const w = v.videoWidth, h = v.videoHeight, tur = kareSayac++ % 4;
    // Ortadan küçültmeden alınan kesit: ince çizgiler korunur (uzaktan/bulanık okuma için)
    const ow = Math.min(w, ISLEM_GENISLIK), oh = Math.min(h, ISLEM_GENISLIK * 0.6);
    if (tur === 0) kareCiz(v, (w - ow) / 2, (h - oh) / 2, ow, oh, false);     // orta, tam çözünürlük
    else if (tur === 1) kareCiz(v, 0, 0, w, h, false);                        // tam kare (yakın tutulan barkod)
    else if (tur === 2) kareCiz(v, (w - oh) / 2, Math.max(0, (h - ow) / 2), oh, Math.min(h, ow), true);   // dikey tutulan barkod
    else {                                                                   // orta, kontrastı artırılmış
      kareCiz(v, (w - ow) / 2, (h - oh) / 2, ow, oh, false); keskinlestir();
    }
    const sonuc = await dedektor.detect(tuval);
    const bulunan = sonuc.find(x => /^\d{8}$|^\d{12,13}$/.test(x.rawValue));
    if (bulunan && akis) {
      kamerayiKapat();
      barkodBulundu(bulunan.rawValue, "kamera");
    }
  } catch (e) { /* bir sonraki karede tekrar dene */ }
  finally { mesgul = false; }
}

function kamerayiKapat() {
  clearInterval(dongu); dongu = null; clearTimeout(ipucuZaman);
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
  if (dogrulama && aktifEkran === "tara") { dogrulamaKontrol(kod, "tara"); return; }
  sonBarkod = kod;
  $("barkodInput").value = kod;
  okumaDurum(`${t("okundu")} ${kod}`, "basarili");
  if (kaynak !== "elle" && navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
  urunAra(kod);
}

// =====================================================================
// ÜRÜN ARAMA (Open Food Facts)
// =====================================================================
// Ambalaj bileşenleri: her biri { sekil, tur, g (gram/adet ya da null), adet }
const TUR_KURALLARI = [            // sıralama önemli: önce en özel türler
  [/\bpet\b|pet-1|terephthalate|\bpete\b/, "pet"],
  [/hdpe|high-density/, "hdpe"],
  [/ldpe|low-density/, "ldpe"],
  [/\bpp\b|pp-5|polypropylene/, "pp"],
  [/\bps\b|ps-6|polystyrene/, "ps"],
  [/plastic|plastik|plastica|plastique/, "plastik"],   // tür belirtilmemiş plastik: PET sayılmaz
  [/glass|\bcam\b|vetro|verre/, "cam"],
  [/alumin/, "alu"],
  [/steel|\btin\b|tinplate|acciaio|çelik|teneke/, "celik"],
  [/metal/, "metal"],
  [/tetra|beverage-carton|brik|multilayer/, "icecekKarton"],
  [/cardboard|carton|board|karton|cartone/, "karton"],
  [/paper|kağıt|kagit|carta|papier/, "kagit"]
];
const kisaId = (x) => String(typeof x === "string" ? x : (x && (x.id || x.lc_name)) || "")
  .toLowerCase().replace(/^[a-z]{2}:/, "").trim();
function malzemeTuruBul(metin) {
  const m = String(metin || "").toLowerCase();
  const k = TUR_KURALLARI.find(([re]) => re.test(m));
  return k ? k[1] : null;
}
function sekilBul(metin) {
  const s = kisaId(metin).replace(/\s+/g, "-");
  const k = SEKIL_ESANLAM[s] || s;
  return SEKILLER[k] ? k : null;
}
const turBilgi = (tur) => MALZEME_TURLERI[tur];
const katOf = (b) => turBilgi(b.tur).kat;
const veriBul = (id) => Object.values(MALZEMELER).flatMap(m => m.veri).find(v => v.id === id);
const bilesenVeri = (b) => { const v = turBilgi(b.tur).veri; return v ? veriBul(v) : null; };
const sekilAdi = (b) => b.sekil ? ml(SEKILLER[b.sekil]) : t("ambalajGenel");
const turAdi = (b) => ml(turBilgi(b.tur).ad);

// Open Food Facts kaydından bileşen listesi çıkar
function bilesenleriCikar(p) {
  const agirlik = (pk) => { const g = Number(pk.weight_measured ?? pk.weight_specified); return g > 0 ? g : null; };
  // 1) Yapılandırılmış "packagings" alanı
  const yapisal = (p.packagings || []).map(pk => ({
    sekil: sekilBul(pk.shape), tur: malzemeTuruBul(kisaId(pk.material)), g: agirlik(pk),
    adet: Number(pk.number_of_units) > 0 ? Number(pk.number_of_units) : 1
  }));
  // 2) Serbest metindeki "şekil: malzeme (not)" çiftleri (ör. "en:jar: clear glass (recycle)")
  const metinler = [...(p.packaging_tags || []), ...String(p.packaging || "").split(",")].map(x => String(x).trim()).filter(Boolean);
  const ciftler = [];
  metinler.forEach(x => {
    const m = x.replace(/^[a-z]{2}:/i, "").match(/^([^:]+):([^(]+)/);
    if (!m) return;
    const tur = malzemeTuruBul(m[2]);
    if (tur) ciftler.push({ sekil: sekilBul(m[1]), tur, g: null, adet: 1 });
  });
  let liste;
  if (yapisal.length && yapisal.every(b => b.tur)) {
    liste = yapisal;                                   // yapılandırılmış veri eksiksiz
  } else if (ciftler.length) {
    // Yapılandırılmış veri eksik (ör. malzemesi boş bileşen var): metindeki çiftleri kullan.
    // Ağırlığı yalnızca şekli VE malzemesi birebir eşleşen yapılandırılmış kayıttan al.
    liste = ciftler.map(c => {
      const e = yapisal.find(y => y.tur === c.tur && y.sekil === c.sekil && y.g);
      return e ? { ...c, g: e.g, adet: e.adet } : c;
    });
  } else if (yapisal.some(b => b.tur)) {
    liste = yapisal.filter(b => b.tur);
  } else {
    const turler = [...new Set(metinler.map(malzemeTuruBul).filter(Boolean))];
    liste = turler.map(tur => ({ sekil: null, tur, g: null, adet: 1 }));
  }
  // Aynı şekil + malzeme tekrarlarını birleştir
  const sonuc = [];
  liste.forEach(b => {
    const ayni = sonuc.find(x => x.sekil === b.sekil && x.tur === b.tur);
    if (ayni) { if (!ayni.g && b.g) { ayni.g = b.g; ayni.adet = b.adet; } }
    else sonuc.push({ ...b });
  });
  // Şekli bilinmeyen genel "plastik", aynı listede özel bir plastik türü varsa gereksiz
  return sonuc.filter(b => !(b.tur === "plastik" && !b.sekil && sonuc.some(x => x !== b && katOf(x) === "plastik" && x.tur !== "plastik")));
}

// Ağırlığı bilinmeyen bileşen için sunulabilecek tahmini tipler (kaynaklı, bkz. data.js)
// Ürün su mu, gazlı içecek mi? (Open Food Facts kategorisi; başka ürünlerde null)
function icecekGrubu() {
  const k = (sonUrun && sonUrun.p && sonUrun.p.categories_hierarchy) || [];
  return k.includes("en:sodas") ? "gazli" : k.includes("en:waters") ? "su" : null;
}
function tahminiTipler(b) {
  const v = turBilgi(b.tur).veri, grup = icecekGrubu();
  const parca = grup && (TIPIK_PARCA[grup][{ lid: "cap", sleeve: "label" }[b.sekil] || b.sekil] || {})[b.tur];
  if (parca) return [{ ...parca, id: "parca", ad: ml(["cap", "lid"].includes(b.sekil) ? KAPAK_AD : ETIKET_AD) }];
  if (v === "pet") {
    if (![null, "bottle"].includes(b.sekil)) return [];
    return TIPIK_AGIRLIK.pet.filter(x => !grup || x.grup === grup).map(x => ({ ...x, ad: ml(x.ad) }));
  }
  const uygunSekil = { alu: [null, "can"], cam: [null, "bottle"] }[v];   // tipik ağırlıklar yalnızca bu şekiller için
  if (!uygunSekil || !uygunSekil.includes(b.sekil)) return [];
  return (TIPIK_AGIRLIK[v] || []).map(x => ({ id: x.id, g: x.g, ml: x.ml, ad: ml(x.ad), kaynak: AGIRLIK_KAYNAK[x.k].ad }));
}
// Kullanıcı seçim yapmadıysa: hacim (ve PET'te ürün türü) tam uyuyorsa tahmini tip kendiliğinden seçilir.
// tahminSecim[i]: undefined = dokunulmadı, null = "Bilmiyorum", metin = seçilen tip
function secilenTip(b, i) {
  const tipler = tahminiTipler(b);
  if (tahminSecim[i] !== undefined) return tipler.find(x => x.id === tahminSecim[i]) || null;
  const parca = tipler.find(x => x.id === "parca");
  if (parca) return parca;
  const m = sonUrun && sonUrun.p ? miktarBul(sonUrun.p) : null;
  if (!m || m.u !== "ml" || (turBilgi(b.tur).veri === "pet" && !icecekGrubu())) return null;
  return tipler.find(x => x.ml && x.ml === Math.round(m.q / b.adet)) || null;
}
// Bileşenin geçerli ağırlığı: kayıttaki ağırlık ya da kullanıcının seçtiği tahmini tip
function etkinBilesenler() {
  return sonBilesenler.map((b, i) => {
    if (b.g) return { ...b, tahmini: false };
    const tip = secilenTip(b, i);
    return tip ? { ...b, g: tip.g, tahmini: true } : { ...b, g: null, tahmini: false };
  });
}
// Karbon özeti: toplam yalnızca TÜM bileşenlerin ağırlığı ve katsayısı biliniyorsa
function karbonOzeti(liste) {
  const eksik = [];
  let uretim = 0, fark = 0;
  liste.forEach(b => {
    const v = bilesenVeri(b), ad = `${sekilAdi(b)}: ${turAdi(b)}`;
    if (!v) { eksik.push(t("eksikKatsayi", ad)); return; }
    if (!b.g) { eksik.push(t("eksikAgirlik", ad)); return; }
    uretim += b.g * b.adet * v.birincil / 1000;          // g × kg CO2e/ton ÷ 1000 = g CO2e
    fark += b.g * b.adet * (v.birincil - v.geri) / 1000;
  });
  return { tamam: liste.length > 0 && eksik.length === 0, uretim, fark, eksik };
}

// Bir kategori için atık kutusu bilgisi (şehir kuralı > ülke kuralı)
// Bileşenin gittiği kutunun kategorisi (ör. içecek kartonu DE/ES'te sarı kutuya gider)
function kutuKat(b) { return (ULKELER[durum.ulke].turKutu || {})[b.tur] || katOf(b); }
function kutuBilgisi(kat, ulkeKodu = durum.ulke, sehirId = durum.sehir) {
  const u = ULKELER[ulkeKodu];
  const sehir = sehirId && SEHIRLER[ulkeKodu] && SEHIRLER[ulkeKodu][sehirId];
  if (sehir) {
    const kural = sehir.kurallar[kat];
    if (kural && kural.source) return { metin: ml(kural), kaynak: kural.source, not: t("sehirKurali", ml(sehir.ad)) };
    return { metin: ml(u.kutu[kat]), kaynak: null, not: t("sehirKuralYok", ml(sehir.ad)) };
  }
  return { metin: ml(u.kutu[kat]), kaynak: null, not: "" };
}

async function urunAra(kod) {
  gizle("elleSecim"); gizle("malzemeBilgi"); gizle("haritaKart"); gizle("tahminKart");
  secilenMalzemeler = []; sonBilesenler = []; tahminSecim = {}; sonUrun = null; altVeri = null;
  goster("sonuc");
  $("sonuc").innerHTML = `<p class="durum">${kacis(t("aranıyor"))} ${kacis(kod)}</p>`;
  const alanlar = "product_name,product_name_tr,product_name_en,product_name_it,product_name_de,product_name_es,brands,packagings,packaging_tags,packaging,image_front_small_url,ecoscore_grade,environmental_score_grade,categories_hierarchy,product_quantity,product_quantity_unit,quantity";
  try {
    const yanit = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(kod)}.json?fields=${alanlar}`);
    const veri = await yanit.json();
    if (veri.status !== 1 || !veri.product) {
      sonUrunAdi = kod; sonUrun = { kod, bulunamadi: true };
      urunBasligiCiz();
      elleSecimiGoster();
      return;
    }
    const p = veri.product;
    sonUrunAdi = p["product_name_" + durum.dil] || p.product_name_tr || p.product_name || kod;
    const puan = p.environmental_score_grade || p.ecoscore_grade;
    sonUrun = {
      kod, p, puan: puan && !["unknown", "not-applicable"].includes(puan) ? puan : null,
      ham: [...(p.packagings || []).map(x => [kisaId(x.shape), kisaId(x.material), x.weight_measured ?? x.weight_specified].filter(Boolean).join(" / ")),
            ...(p.packaging_tags || []), p.packaging || ""].filter(Boolean)
    };
    sonBilesenler = bilesenleriCikar(p);
    sonUrun.kayitli = sonBilesenler.length > 0;   // ambalaj bilgisi kayıttan mı geldi, kullanıcı mı seçecek?
    urunBasligiCiz();
    if (sonBilesenler.length) urunSonucuGoster(); else elleSecimiGoster();
  } catch (e) {
    $("sonuc").innerHTML = `<p class="durum hata">${kacis(t("baglantiHata"))}</p>`;
  }
}

// "Hangi kutuya?" cevabı: aynı kutuya giden parçalar tek satırda toplanır
function kutuCevabiHtml(liste) {
  const u = ULKELER[durum.ulke], sehir = (SEHIRLER[durum.ulke] || {})[durum.sehir];
  const renkler = (sehir && sehir.renkler) || u.renkler || {}, gruplar = [];
  liste.forEach(b => {
    const kat = kutuKat(b), k = kutuBilgisi(kat);
    const g = gruplar.find(x => x.metin === k.metin) || (gruplar.push({ metin: k.metin, renk: renkler[kat], parcalar: [] }), gruplar[gruplar.length - 1]);
    g.parcalar.push(`${sekilAdi(b)}: ${turAdi(b)}${b.adet > 1 ? ` ×${b.adet}` : ""}`);
  });
  const notlar = [...new Set(liste.map(b => kutuBilgisi(kutuKat(b)).not).filter(Boolean))];
  return `<h3 class="kutu-soru">${kacis(t("kutular"))}</h3>
    <ul class="kutu-cevap">${gruplar.map(g => `<li><span class="kutu-renk"${g.renk ? ` style="background:${g.renk}"` : ""} aria-hidden="true"></span>
      <div><b>${kacis(g.metin)}</b><small>${g.parcalar.map(kacis).join("<br>")}</small></div></li>`).join("")}</ul>
    ${notlar.map(n => `<p class="not">${kacis(n)}</p>`).join("")}`;
}

// Ürün başlığı + kutu cevabı
function urunBasligiCiz() {
  if (!sonUrun) return;
  if (sonUrun.bulunamadi) {
    $("sonuc").innerHTML = `<p class="urun-ad">${kacis(t("bulunamadi"))}</p><p class="not">${kacis(t("barkodLbl"))}: ${kacis(sonUrun.kod)}</p>`;
    return;
  }
  const p = sonUrun.p;
  sonUrunAdi = p["product_name_" + durum.dil] || p.product_name_tr || p.product_name || sonUrun.kod;
  $("sonuc").innerHTML = `
    <div class="urun-baslik">
      ${p.image_front_small_url ? `<img src="${kacis(p.image_front_small_url)}" alt="">` : ""}
      <div><div class="urun-ad">${kacis(sonUrunAdi)}</div><div class="not">${[p.brands, sonUrun.kod].filter(Boolean).map(kacis).join(" · ")}</div></div>
    </div>
    ${sonBilesenler.length ? kutuCevabiHtml(sonBilesenler) : `<p class="not">${kacis(t("bilesenYok"))}</p>`}
    ${sonUrun.puan ? `<p>${kacis(t("cevrePuani"))} <b>${kacis(sonUrun.puan.toUpperCase())}</b></p>` : ""}
    ${sonUrun.ham.length ? `<details class="ham"><summary>${kacis(t("hamBilgi"))}</summary><ul>${sonUrun.ham.map(h => `<li>${kacis(h)}</li>`).join("")}</ul></details>` : ""}
    <p class="not">${kacis(t("offKaynak"))}</p>`;
}

function elleSecimiGoster() {
  goster("elleSecim");
  const secenekler = [["pet", t("plastikTur")], ["plastik", t("plastikDiger")], ["cam", ml(MALZEME_TURLERI.cam.ad)],
                      ["alu", t("aluKutu")], ["celik", t("celikKutu")], ["karton", ml(MALZEME_TURLERI.karton.ad)]];
  $("malzemeButonlari").innerHTML = secenekler
    .map(([tur, ad]) => `<button class="ikincil" type="button" data-t="${tur}">${IKON[MALZEME_TURLERI[tur].kat]}<span>${kacis(ad)}</span></button>`).join("");
  $("malzemeButonlari").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    const tur = b.dataset.t;
    const sekil = { pet: "bottle", alu: "can", celik: "can" }[tur] || null;
    sonBilesenler = [{ sekil, tur, g: null, adet: 1 }]; tahminSecim = {};
    urunKartiGoster(true);
  }));
}

// ---------- Ambalajdaki geri dönüşüm sembolünden seçim ----------
function sembolSvg(kod) {
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4.5 36.5 33.5h-33z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M10.6 17.2l1.6 4.6 3.6-3.1M27.8 21.8l1.6-4.6-4.8.9M21.6 33.5l-3.6 3.1v-6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="20" y="28" text-anchor="middle" font-size="${kod > 9 ? 10.5 : 12}" font-weight="700" fill="currentColor" font-family="system-ui,sans-serif">${kod}</text></svg>`;
}
function sembolleriCiz() {
  const html = SEMBOLLER.map(x => `<button class="sembol-btn" type="button" data-t="${x.tur}" aria-label="${x.kod} ${x.kisa} – ${kacis(ml(MALZEME_TURLERI[x.tur].ad))}">
    ${sembolSvg(x.kod)}<b>${x.kisa}</b><small>${kacis(ml(MALZEME_TURLERI[x.tur].ad))}</small></button>`).join("");
  ["sembolIzgara", "sembolIzgara2"].forEach(id => {
    $(id).innerHTML = html;
    $(id).querySelectorAll("button").forEach(b => b.addEventListener("click", () => sembolSec(b.dataset.t)));
  });
  $("sembolKaynak").innerHTML = `${kacis(t("sembolKaynak"))} · <a href="${SEMBOL_KAYNAK.url}" target="_blank" rel="noopener">${kacis(SEMBOL_KAYNAK.ad)}</a>`;
}
function sembolSec(tur) {
  // Bulunamayan bir barkod okutulduysa o barkod korunur; yoksa ürün bilgisi temizlenir
  if (!(sonUrun && sonUrun.bulunamadi)) { sonUrun = null; sonUrunAdi = ""; sonBarkod = null; altVeri = null; gizle("sonuc"); }
  sonBilesenler = [{ sekil: null, tur, g: null, adet: 1 }]; tahminSecim = {};
  $("sembolDetay").open = false; gizle("malzemeBilgi"); gizle("tahminKart");
  urunSonucuGoster();
}

// ---------- Türkiye DOA ----------
function doaHtml() {
  if (durum.ulke !== "TR") return null;
  const b = sonBilesenler.find(x => DOA.turler.includes(x.tur) && DOA.sekiller.includes(x.sekil));
  if (!b) return "";
  const m = sonUrun && sonUrun.p ? miktarBul(sonUrun.p) : null;
  const disinda = m && m.u === "ml" && (m.q < DOA.enAzMl || m.q > DOA.enFazlaMl);
  return `<div class="doa-kutu"><b>${kacis(t("doaBaslik"))}</b>${kacis(t("doaMetin"))}
    ${disinda ? `<p class="not" style="margin:6px 0 0">${kacis(t("doaHacimDisi"))}</p>` : ""}
    <p class="not" style="margin:6px 0">${kacis(t("doaLogoYok", kutuBilgisi(kutuKat(b)).metin))}</p>
    <a href="${DOA.nereye}" target="_blank" rel="noopener">${kacis(t("doaNereye"))}</a>
    <a href="${DOA.yardim}" target="_blank" rel="noopener">${kacis(t("doaYardim"))}</a></div>`;
}

// ---------- Alternatifler (Open Food Facts, aynı kategori) ----------
// Ürün miktarı: g ya da ml olarak (kg → g, l/cl → ml)
function miktarBul(x) {
  const q = Number(x.product_quantity), u = String(x.product_quantity_unit || "").toLowerCase();
  if (q > 0 && (u === "g" || u === "ml")) return { q, u };
  const m = String(x.quantity || "").toLowerCase().replace(",", ".").match(/(\d+(?:\.\d+)?)\s*(kg|g|gr|ml|cl|l|lt)\b/);
  if (!m) return null;
  const n = parseFloat(m[1]), c = { kg: [1000, "g"], g: [1, "g"], gr: [1, "g"], ml: [1, "ml"], cl: [10, "ml"], l: [1000, "ml"], lt: [1000, "ml"] }[m[2]];
  return n > 0 ? { q: n * c[0], u: c[1] } : null;
}
const urunAdiOf = (x) => x["product_name_" + durum.dil] || x.product_name_tr || x.product_name || x.code;
const bilesenMetni = (bl) => bl.map(b => `${sekilAdi(b)}: ${turAdi(b)}`).join(" · ");

// Kesin bileşen listesi: kayıttaki HER parçanın malzemesi ve ağırlığı biliniyorsa; yoksa null
function kesinBilesenler(x) {
  const l = (x.packagings || []).map(pk => ({ sekil: sekilBul(pk.shape), tur: malzemeTuruBul(kisaId(pk.material)),
    g: Number(pk.weight_measured ?? pk.weight_specified) || null, adet: Number(pk.number_of_units) > 0 ? Number(pk.number_of_units) : 1 }));
  return l.length && l.every(b => b.tur && b.g > 0) ? l : null;
}
// 100 g/ml ürün başına ambalaj: co2 (g CO2e, tüm katsayılar varsa) ve agirlik (g)
function ambalajOlcusu(bl, m) {
  if (!bl || !m || !bl.length || bl.some(b => !b.g)) return { co2: null, agirlik: null, ana: null };
  const oz = karbonOzeti(bl), top = bl.reduce((a, b) => a + b.g * b.adet, 0);
  if (top / m.q > 3) return { co2: null, agirlik: null, ana: null };   // 100 g/ml ürüne 300 g'dan fazla ambalaj: kayıt hatalı say
  const ana = katOf([...bl].sort((a, b) => b.g * b.adet - a.g * a.adet)[0]);     // en ağır parçanın malzemesi
  return { co2: oz.tamam ? oz.uretim / m.q * 100 : null, agirlik: top / m.q * 100, ana };
}

async function alternatifBul() {
  const p = sonUrun.p, kod = sonUrun.kod;
  const kat = (p.categories_hierarchy || []).filter(k => /^[a-z]{2}:[^"\\]+$/.test(k));
  if (!kat.length) { altVeri = { kod, hata: t("altKategoriYok") }; altCiz(); return; }
  altVeri = { kod, yukleniyor: true }; altCiz();
  const alanlar = "code,product_name,product_name_tr,product_name_en,product_name_it,product_name_de,product_name_es,brands,packagings,product_quantity,product_quantity_unit,quantity";
  // Ambalaj ağırlığı kayıtlı ürünler, en çok taranandan başlayarak. (Eski /api/v2/search sık sık 503 veriyor.)
  const ara = async (k) => {
    const y = await fetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(`categories:"${k}" AND misc_tags:"en:packagings-with-weights"`)}&fields=${alanlar}&page_size=100&sort_by=-unique_scans_n`);
    if (!y.ok) throw new Error("HTTP " + y.status);
    return ((await y.json()).hits || []).filter(x => x.code && x.code !== kod);
  };
  try {
    let urunler = await ara(kat[kat.length - 1]);
    if (urunler.length < 5 && kat.length > 1) urunler = await ara(kat[kat.length - 2]);   // çok dar kategori: bir üst kategori
    if (!sonUrun || sonUrun.kod !== kod) return;          // bu arada başka ürün açıldı
    const liste = urunler.map(x => {
      const bl = kesinBilesenler(x), m = miktarBul(x);
      return { kod: x.code, ad: urunAdiOf(x), marka: [].concat(x.brands || []).map(b => String(b).replace(/^[a-z]{2}:/, "")).join(", "), bl, m, o: ambalajOlcusu(bl, m) };
    });
    altVeri = { kod, incelenen: urunler.length, liste };
  } catch (e) {
    if (sonUrun && sonUrun.kod === kod) altVeri = { kod, hata: t("altHata") };
  }
  altCiz();
}
function altCiz() {
  const kutu = $("altSonuc");
  if (!kutu || !altVeri || !sonUrun || altVeri.kod !== sonUrun.kod) { if (kutu) kutu.innerHTML = ""; return; }
  if (altVeri.yukleniyor) { kutu.innerHTML = `<p class="durum">${kacis(t("altAraniyor"))}</p>`; return; }
  if (altVeri.hata) { kutu.innerHTML = `<p class="durum hata">${kacis(altVeri.hata)}</p>`; return; }
  const buM = miktarBul(sonUrun.p);
  // Kayıtta malzemesi tanınmayan parça varsa bu ürünün toplamı eksiktir: kıyaslama yapma
  const eksikParca = (sonUrun.p.packagings || []).some(pk => !malzemeTuruBul(kisaId(pk.material)));
  const buBl = kesinBilesenler(sonUrun.p) || (eksikParca ? null : etkinBilesenler());
  const bu = ambalajOlcusu(buBl, buM);
  // CO₂e tam biliniyorsa CO₂e; yoksa aynı ana malzemede kayıtlı ambalaj ağırlığı
  const olcu = bu.co2 == null && bu.agirlik != null ? "agirlik" : "co2";
  const buDeger = bu[olcu];
  const tamamlar = altVeri.liste.filter(x => x.o[olcu] != null && (!buM || x.m.u === buM.u) && (olcu === "co2" || x.o.ana === bu.ana))
    .sort((a, b) => a.o[olcu] - b.o[olcu]);
  const gosterilen = (buDeger != null ? tamamlar.filter(x => x.o[olcu] < buDeger) : tamamlar).slice(0, 5);
  const birim = buM ? buM.u : (gosterilen[0] && gosterilen[0].m.u) || "g";
  const bicim = (d) => olcu === "co2" ? co2Format(d) : sayi(d, 2) + " g";
  const satir = (x) => `<li><div><b>${kacis(x.ad)}</b><small>${kacis(x.marka)}${x.marka ? " · " : ""}${kacis(bilesenMetni(x.bl))}</small></div>
      <div class="alt-sayi">${bicim(x.o[olcu])}</div>
      <div class="alt-butonlar"><button class="ikincil" type="button" data-ac="${kacis(x.kod)}">${kacis(t("altAc"))}</button>
      <button class="ikincil" type="button" data-kars="${kacis(x.kod)}">${kacis(t("karsilastirmayaEkle"))}</button></div></li>`;
  kutu.innerHTML = `<h3>${kacis(t("altListeBaslik"))}</h3>
    <p class="not">${kacis(t("altOzet", altVeri.incelenen, tamamlar.length))} ${kacis(t(olcu === "co2" ? "altBirim" : "altBirimG", birim))}.</p>
    ${buDeger == null ? `<p class="uyari">${kacis(t("altKarsilastirilamaz"))}</p>` : ""}
    ${olcu === "agirlik" ? `<p class="not">${kacis(t("altAgirlikNot"))}</p>` : ""}
    <ul class="alt-liste">
      ${buDeger != null ? `<li class="bu-urun"><div><b>${kacis(t("altBuUrun"))}</b><small>${kacis(bilesenMetni(buBl))}${buBl.some(b => b.tahmini) ? ` (${kacis(t("tahmini"))})` : ""}</small></div><div class="alt-sayi">${bicim(buDeger)}</div></li>` : ""}
      ${gosterilen.map(satir).join("")}
    </ul>
    ${!gosterilen.length && buDeger != null ? `<p class="not">${kacis(t("altYok", altVeri.incelenen))}</p>` : ""}
    <p class="not">${kacis(t("altNot"))}</p>`;
  kutu.querySelectorAll("[data-ac]").forEach(b => b.addEventListener("click", () => {
    ekranAc("tara"); sonBarkod = b.dataset.ac; $("barkodInput").value = b.dataset.ac; urunAra(b.dataset.ac);
  }));
  kutu.querySelectorAll("[data-kars]").forEach(b => b.addEventListener("click", () => {
    const x = altVeri.liste.find(a => a.kod === b.dataset.kars);
    if (x) karsilastirmayaEkle({ ad: x.ad, b: x.kod, bl: x.bl.map(c => ({ ...c, tahmini: false })) });
  }));
}

// =====================================================================
// ÜRÜN KARTI: bileşen bileşen karbon, bilgi, adet → çanta / karşılaştır
// (Tarama tek başına hiçbir şey kaydetmez.)
// =====================================================================
let urunAdet = 1;
function urunKartiGoster(kaydir) {
  if (kaydir) { urunAdet = 1; karbonAcik = null; }
  const ulke = ULKELER[durum.ulke];
  const katlar = [...new Set(sonBilesenler.map(katOf))];
  secilenMalzemeler = katlar;
  const liste = etkinBilesenler();
  const oz = karbonOzeti(liste);

  const bilesenHtml = liste.map((b, i) => {
    const v = bilesenVeri(b);
    const tipler = !sonBilesenler[i].g && v ? tahminiTipler(b) : [];
    const secili = tipler.length ? secilenTip(sonBilesenler[i], i) : null;
    const kaynakNot = secili && secili.n ? kacis(t("offOrtanca", { n: secili.n, a: sayi(secili.q[0], 1), b: sayi(secili.q[1], 1) }))
      : tipler.some(x => x.n) ? `${kacis(t("kaynak"))}: Open Food Facts`
      : `${kacis(t("agirlikKaynakNot"))} ${[...new Set(tipler.map(x => x.kaynak))].map(kacis).join(" · ")}`;
    let agirlik;
    if (b.g) agirlik = `${sayi(b.g, 2)} g${b.adet > 1 ? ` ×${b.adet}` : ""} · ${kacis(b.tahmini ? t("tahmini") : t("kayitliAgirlik"))}`;
    else agirlik = kacis(t("agirlikBilinmiyor"));
    const co2 = !v ? kacis(t("katsayiYok"))
      : b.g ? `${kacis(t("uretimCo2", co2Format(b.g * b.adet * v.birincil / 1000)))}${b.tahmini ? ` (${kacis(t("tahmini"))})` : ""}` : "";
    return `<div class="bilesen">
      <span class="malzeme-ikon">${IKON[katOf(b)]}</span>
      <div><b>${kacis(sekilAdi(b))}: ${kacis(turAdi(b))}</b>
        <small>${agirlik}</small>${co2 ? `<small>${co2}</small>` : ""}
        ${secili && secili.id === "parca" ? `<small>${kaynakNot}</small>` : tipler.length ? `<p class="not" style="margin:6px 0 0">${kacis(t(secili && tahminSecim[i] === undefined ? "otoTahmin" : "tahminiSec"))}</p>
          <div class="cipler">${tipler.map(x => `<label><input type="radio" name="tip${i}" value="${x.id}" ${secili && secili.id === x.id ? "checked" : ""}>${kacis(x.ad)} · ${sayi(x.g, 1)} g</label>`).join("")}
          <label><input type="radio" name="tip${i}" value="" ${!secili ? "checked" : ""}>${kacis(t("bilmiyorum"))}</label></div>
          <small>${kaynakNot}</small>` : ""}
      </div></div>`;
  }).join("");

  // Ağırlık bilinmiyor ama seçilebiliyorsa ayrıntı açık gelir, seçenekler gözden kaçmasın
  const secimGerek = liste.some((b, i) => !b.g && bilesenVeri(b) && tahminiTipler(sonBilesenler[i]).length);
  const ozetHtml = oz.tamam
    ? `<div class="basari">${kacis(t("toplamUretim", co2Format(oz.uretim)))}<br><b>${kacis(t("toplamFark", co2Format(oz.fark)))}</b>
        ${liste.some(b => b.tahmini) ? `<br><small>(${kacis(t("tahmini"))})</small>` : ""}</div>`
    : `<div class="uyari">${kacis(t("toplamYok", oz.eksik.join("; ")))}</div>`;

  // Bilgi ve öneriler (öneri yalnızca uygun şekil için, ör. "doldurulabilir şişe" sadece şişede)
  const bilgiHtml = katlar.map(k => {
    const m = MALZEMELER[k];
    const sekiller = sonBilesenler.filter(b => katOf(b) === k).map(b => b.sekil);
    const oneriUygun = !m.oneriSekil || sekiller.some(s => m.oneriSekil.includes(s));
    return `<p><b>${kacis(ml(m.ad))}:</b> ${kacis(ml(m.bilgi))}${oneriUygun ? ` <i>${kacis(t("oneri"))} ${kacis(ml(m.oneri))}</i>` : ""}</p>`;
  }).join("");
  const veriler = [...new Set(sonBilesenler.map(b => turBilgi(b.tur).veri).filter(Boolean))].map(veriBul);
  const tablo = veriler.length ? `
    <p class="not" style="margin-bottom:0"><b>${kacis(t("karbon"))}</b> · ${kacis(t("birimNot"))}</p>
    <table class="karbon-tablo"><thead><tr><th>${kacis(t("thMalzeme"))}</th><th class="sayi">${kacis(t("thSifir"))}</th>
      <th class="sayi">${kacis(t("thGeri"))}</th><th class="sayi">${kacis(t("thFark"))}</th></tr></thead><tbody>
      ${veriler.map(v => `<tr><td>${kacis(ml(VERI_ADLARI[v.id]))}</td><td class="sayi">${kgFormat(v.birincil)}</td>
        <td class="sayi">${kgFormat(v.geri)}</td><td class="sayi azalma">−${Math.round((1 - v.geri / v.birincil) * 100)}%</td></tr>`).join("")}
    </tbody></table>` : "";
  // Depozito yalnızca içecek ambalajı (şişe/kutu) için
  const depozito = sonBilesenler.some(b => ulke.depozitoMalzeme.includes(katOf(b)) && [null, "bottle", "can"].includes(b.sekil));
  const doa = doaHtml();                     // Türkiye'de genel depozito mesajı yerine DOA kutusu

  $("malzemeBilgi").innerHTML = `
    ${sonUrun && sonUrun.kayitli ? "" : `${kutuCevabiHtml(sonBilesenler)}<hr>`}
    <h3 style="margin-top:0">${kacis(t("karbon"))}</h3>
    ${ozetHtml}
    ${doa != null ? doa : (depozito ? `<div class="basari">${kacis(t("depozitoUygun"))}</div>` : "")}
    <div class="adet-satir"><span>${kacis(t("adet"))}</span>
      <div class="adet"><button type="button" id="adetEksi" aria-label="−">−</button><output id="adetDeger">${urunAdet}</output><button type="button" id="adetArti" aria-label="+">+</button></div>
    </div>
    <div class="ikili">
      <button id="cantayaBtn" class="birincil" type="button">${kacis(t("cantayaEkle"))}</button>
      <button id="karsilastirBtn" class="ikincil" type="button">${kacis(t("karsilastirmayaEkle"))}</button>
    </div>
    <p class="not">${kacis(t("taramaNot"))}</p>
    <details id="karbonDetay" class="elle"${(karbonAcik ?? secimGerek) ? " open" : ""}><summary>${kacis(t("karbonAyrinti"))}</summary>
      ${bilesenHtml}${bilgiHtml}${tablo}
      <p class="not">${kacis(t("veriKaynak"))} <a href="${KARBON_KAYNAK.url}" target="_blank" rel="noopener">${kacis(KARBON_KAYNAK.ad)}</a>. ${kacis(t("karbonNot"))}</p>
    </details>
    <div class="ikili"><button id="haritaBtn" class="ikincil" type="button">${kacis(t("haritaBtn"))}</button>
      <button id="paylasBtn" class="ikincil" type="button">${kacis(t("paylas"))}</button></div>
    ${sonUrun && sonUrun.p ? `<button id="altBtn" class="ikincil" type="button" style="margin-top:8px">${kacis(t("altBtn"))}</button><div id="altSonuc"></div>` : ""}`;
  goster("malzemeBilgi");
  $("karbonDetay").querySelector("summary").addEventListener("click", () => { karbonAcik = !$("karbonDetay").open; });
  if ($("altBtn")) { $("altBtn").addEventListener("click", alternatifBul); altCiz(); }

  sonBilesenler.forEach((_, i) => document.querySelectorAll(`input[name="tip${i}"]`).forEach(r =>
    r.addEventListener("change", () => { tahminSecim[i] = r.value || null; urunKartiGoster(false); })));
  $("adetEksi").addEventListener("click", () => { urunAdet = Math.max(1, urunAdet - 1); $("adetDeger").textContent = urunAdet; });
  $("adetArti").addEventListener("click", () => { urunAdet++; $("adetDeger").textContent = urunAdet; });
  const kalem = () => ({
    ad: sonUrunAdi || turAdi(sonBilesenler[0]), b: sonBarkod,
    bl: etkinBilesenler().map(b => ({ sekil: b.sekil, tur: b.tur, g: b.g, adet: b.adet, tahmini: b.tahmini }))
  });
  $("cantayaBtn").addEventListener("click", () => cantayaEkle(kalem(), urunAdet));
  $("karsilastirBtn").addEventListener("click", () => karsilastirmayaEkle(kalem()));
  $("haritaBtn").addEventListener("click", haritaAc);
  $("paylasBtn").addEventListener("click", () => paylas(t("paylasUrun", sonUrunAdi || turAdi(sonBilesenler[0]),
    sonBilesenler.map(b => `• ${sekilAdi(b)} (${turAdi(b)}): ${kutuBilgisi(kutuKat(b)).metin}`).join("\n"))));
  if (kaydir) $(sonUrun && sonUrun.kayitli ? "sonuc" : "malzemeBilgi").scrollIntoView({ behavior: "smooth", block: "start" });
}

// Kayıtlı kalem (çanta/karşılaştır/geçmiş) yardımcıları — eski sürüm kayıtlarını da okur
const kalemBilesenleri = (x) => x.bl || (x.v ? [{ sekil: null, tur: { pet: "pet", cam: "cam", alu: "alu", celik: "celik", karton: "karton" }[x.v] || "plastik", g: x.g || null, adet: 1 }] : []);
const kalemKatlari = (x) => [...new Set(kalemBilesenleri(x).map(katOf))];
const depozitoyaUygun = (x, ulke) => kalemBilesenleri(x).some(b => ulke.depozitoMalzeme.includes(katOf(b)) && [null, "bottle", "can"].includes(b.sekil));
const kalemMalzemeMetni = (x) => kalemBilesenleri(x).map(b => `${sekilAdi(b)}: ${turAdi(b)}`).join(" · ");

// =====================================================================
// KARŞILAŞTIR (alışveriş için, hiçbir şey kaydetmez)
// =====================================================================
function karsilastirmayaEkle(k) {
  if (durum.karsilastir.length >= 3) { toast(t("karsilastirDolu")); return; }
  durum.karsilastir.push(k); depo.yaz("karsilastir", durum.karsilastir);
  toast(t("karsilastirEklendi"));
  karsilastirCiz(true);
}
function karsilastirCiz(kaydir) {
  const l = durum.karsilastir;
  if (!l.length) { gizle("karsilastirKart"); return; }
  const ozet = (x) => karbonOzeti(kalemBilesenleri(x));
  const sayilar = l.map(ozet).filter(o => o.tamam).map(o => o.uretim);
  const enAz = sayilar.length >= 2 ? Math.min(...sayilar) : null;
  $("karsilastirKart").innerHTML = `
    <div class="kart-ust"><h3 style="margin:0">${kacis(t("karsilastirBaslik"))}</h3><span class="not">${l.length}/3</span></div>
    <p class="not">${kacis(t("karsilastirAlt"))}</p>
    <table class="karsilastir-tablo"><thead><tr><th>${kacis(t("thUrun"))}</th><th>${kacis(t("thAmbalaj"))}</th>
      <th class="sayi">${kacis(t("thAgirlik"))}</th><th class="sayi">${kacis(t("thUretim"))}</th></tr></thead><tbody>
      ${l.map(x => { const o = ozet(x), bl = kalemBilesenleri(x), c = o.tamam ? o.uretim : null;
        const g = bl.every(b => b.g) ? bl.reduce((a, b) => a + b.g * b.adet, 0) : null;
        return `<tr class="${c != null && c === enAz ? "en-iyi" : ""}">
        <td>${kacis(x.ad)}</td><td>${kacis(kalemMalzemeMetni(x))}</td>
        <td class="sayi">${g ? sayi(g, 1) + " g" : "–"}</td>
        <td class="sayi">${c != null ? co2Format(c) : "–"}${c != null && c === enAz ? `<br><small>${kacis(t("enDusuk"))}</small>` : ""}</td></tr>`; }).join("")}
    </tbody></table>
    <p class="not">${kacis(t("karsilastirNot"))}</p>
    <button id="karsilastirTemizle" class="ikincil" type="button">${kacis(t("karsilastirTemizle"))}</button>`;
  goster("karsilastirKart");
  $("karsilastirTemizle").addEventListener("click", () => { durum.karsilastir = []; depo.yaz("karsilastir", []); karsilastirCiz(); });
  if (kaydir) $("karsilastirKart").scrollIntoView({ behavior: "smooth", block: "start" });
}

// =====================================================================
// ÇANTA: evde biriktir, geri dönüşüm noktasında boşalt
// =====================================================================
const cantaAdet = () => durum.canta.reduce((a, x) => a + x.adet, 0);
function cantaSayacGuncelle() {
  const n = cantaAdet();
  $("cantaSayi").textContent = n;
  $("cantaSayi").classList.toggle("gizli", !n);
}
function cantaKaydet() { depo.yaz("canta", durum.canta); cantaSayacGuncelle(); }

function cantayaEkle(k, adet) {
  const anahtar = (x) => JSON.stringify([x.b, x.ad, kalemBilesenleri(x)]);
  const ayni = durum.canta.find(x => anahtar(x) === anahtar(k));
  if (ayni) ayni.adet += adet; else durum.canta.push({ ...k, adet, id: Date.now() + Math.random() });
  cantaKaydet();
  toast(t("cantayaEklendi", adet));
}

function cantaCiz() {
  const ulke = ULKELER[durum.ulke];
  const depozitoVar = durum.canta.some(x => depozitoyaUygun(x, ulke));
  const satirlar = durum.canta.map(x => `
    <div class="canta-satir" data-id="${x.id}">
      <span class="malzeme-ikon">${IKON[kalemKatlari(x)[0] || "plastik"]}</span>
      <div><b>${kacis(x.ad)}</b><small>${kacis(kalemMalzemeMetni(x))}</small></div>
      <div class="adet"><button type="button" data-is="-">−</button><output>${x.adet}</output><button type="button" data-is="+">+</button></div>
      <button type="button" class="metin" data-is="sil">${kacis(t("sil"))}</button>
    </div>`).join("");
  $("canta").innerHTML = `
    <div class="kart">
      <div class="kart-ust"><h2 style="margin:0">${kacis(t("cantaBaslik"))}</h2><span class="not">${kacis(t("adetBirim", cantaAdet()))}</span></div>
      <p class="not">${kacis(t("cantaAlt"))}</p>
      ${satirlar || `<p class="not">${kacis(t("cantaBos"))}</p>`}
      ${durum.canta.length ? `
        ${depozitoVar ? `<label class="onay"><input type="checkbox" id="depozitoOnay">${kacis(t("depozitoVerdim"))}</label>` : ""}
        <button id="bosaltBtn" class="birincil" type="button">${kacis(t("bosalttim"))}</button>
        <p id="dogrulamaDurum" class="durum" role="status"></p>
        <div id="dogrulamaSecenek"></div>` : ""}
    </div>
    <div class="kart kurallar"><b>${kacis(t("kurallarBaslik"))}</b><br>${kacis(t("cantaKural", CANTA_AYAR.yaricapM, CANTA_AYAR.konumDogrulama))}</div>`;
  $("canta").querySelectorAll(".canta-satir").forEach(el => {
    const x = durum.canta.find(c => String(c.id) === el.dataset.id);
    el.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.is === "+") x.adet++;
      if (b.dataset.is === "-") x.adet--;
      if (b.dataset.is === "sil" || x.adet < 1) durum.canta = durum.canta.filter(c => c !== x);
      cantaKaydet(); cantaCiz();
    }));
  });
  if ($("bosaltBtn")) $("bosaltBtn").addEventListener("click", cantayiBosalt);
  if (dogrulama) {                            // çanta yeniden çizilse de doğrulama sürer
    if (durum.canta.some(x => x.id === dogrulama.hedef.id)) { $("bosaltBtn").disabled = true; dogrulamaPaneliCiz(); }
    else dogrulamaBitir();
  }
}

// ---------- Tarama doğrulaması (Bower yöntemi) ----------
// Boşaltırken çantadaki rastgele bir ürünün barkodu kutunun yanında tekrar okutulur.
function dogrulamaBaslat(iade, oncekiId) {
  const adaylar = durum.canta.filter(x => x.b);
  if (!adaylar.length) {
    $("dogrulamaSecenek").innerHTML = `<div class="dogrulama-kutu"><p style="margin-top:0">${kacis(t("dogrulaBarkodsuz"))}</p>
      <button id="dgPuansiz" class="ikincil" type="button">${kacis(t("dogrulaPuansiz"))}</button></div>`;
    $("dgPuansiz").addEventListener("click", () => cantayiKaydet(false, iade));
    $("bosaltBtn").disabled = false;
    return;
  }
  const secenek = adaylar.length > 1 ? adaylar.filter(x => x.id !== oncekiId) : adaylar;
  dogrulama = { hedef: rastgele(secenek), iade };
  dogrulamaPaneliCiz();
}
function dogrulamaPaneliCiz() {
  const birdenFazla = durum.canta.filter(x => x.b).length > 1;
  $("dogrulamaSecenek").innerHTML = `<div class="dogrulama-kutu">
      <b>${kacis(t("dogrulaBaslik"))}</b><p>${kacis(t("dogrulaMetin", dogrulama.hedef.ad))}</p>
      <div class="ikili"><button id="dgOkut" class="birincil" type="button">${kacis(t("dogrulaOkut"))}</button>
        ${birdenFazla ? `<button id="dgBaska" class="ikincil" type="button">${kacis(t("dogrulaBaska"))}</button>` : ""}</div>
      <div class="satir"><input id="dgInput" type="text" inputmode="numeric" autocomplete="off" placeholder="${kacis(t("dogrulaBarkodYaz"))}" aria-label="${kacis(t("barkodLbl"))}">
        <button id="dgKontrol" class="ikincil dar" type="button">${kacis(t("dogrulaKontrol"))}</button></div>
      <p id="dgDurum" class="durum" role="status"></p>
      <button id="dgPuansiz" class="metin" type="button">${kacis(t("dogrulaPuansiz"))}</button></div>`;
  $("dgOkut").addEventListener("click", () => { ekranAc("tara"); kameraBaslat(); });
  if ($("dgBaska")) $("dgBaska").addEventListener("click", () => dogrulamaBaslat(dogrulama.iade, dogrulama.hedef.id));
  const kontrol = () => { const k = $("dgInput").value.replace(/\s/g, ""); if (k) dogrulamaKontrol(k, "canta"); };
  $("dgKontrol").addEventListener("click", kontrol);
  $("dgInput").addEventListener("keydown", (e) => { if (e.key === "Enter") kontrol(); });
  $("dgPuansiz").addEventListener("click", () => { const iade = dogrulama.iade; dogrulamaBitir(); cantayiKaydet(false, iade); });
}
function dogrulamaKontrol(kod, yer) {
  if (!dogrulama) return;
  if (kod === dogrulama.hedef.b) {
    const iade = dogrulama.iade;
    dogrulamaBitir();
    toast(t("dogrulaBasarili"));
    if (aktifEkran !== "canta") ekranAc("canta");
    cantayiKaydet(true, iade);
    return;
  }
  const mesaj = t("dogrulaEslesmedi", dogrulama.hedef.ad);
  if (yer === "tara") okumaDurum(mesaj, "hata");
  else { $("dgDurum").textContent = mesaj; $("dgDurum").className = "durum hata"; }
}
function dogrulamaBitir() { dogrulama = null; bantGuncelle(); }
function bantGuncelle() {
  const acik = !!dogrulama && aktifEkran === "tara";
  $("dogrulamaBant").classList.toggle("gizli", !acik);
  if (acik) $("dogrulamaBantMetin").textContent = t("dogrulaBant", dogrulama.hedef.ad);
}
$("dogrulamaIptal").addEventListener("click", () => { if (akis) kamerayiKapat(); okumaDurum(""); ekranAc("canta"); });

// ---------- Konum doğrulama ----------
function mesafeM(a, b) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
async function noktalariGetir(merkez, yaricap, limit = 300) {
  const m = `(around:${yaricap},${merkez[0]},${merkez[1]})`;
  const sorgu = `[out:json][timeout:25];(
    nwr["amenity"="recycling"]${m};
    nwr["amenity"="vending_machine"]["vending"~"bottle_return|reverse_vending|recycling"]${m};
    nwr["amenity"="reverse_vending_machine"]${m};
  );out center ${limit};`;
  const yanit = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(sorgu) });
  if (!yanit.ok) throw new Error("HTTP " + yanit.status);
  return (await yanit.json()).elements.map(el => ({
    lat: el.lat ?? el.center?.lat, lon: el.lon ?? el.center?.lon, tags: el.tags || {}
  })).filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lon));
}
const konumAl = () => new Promise((ok, hata) => {
  if (!navigator.geolocation) { hata(new Error("yok")); return; }
  navigator.geolocation.getCurrentPosition(ok, hata, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
});

async function cantayiBosalt() {
  const dd = (m, tur) => { $("dogrulamaDurum").textContent = m; $("dogrulamaDurum").className = "durum" + (tur ? " " + tur : ""); };
  $("bosaltBtn").disabled = true; $("dogrulamaSecenek").innerHTML = "";
  const iade = !!($("depozitoOnay") && $("depozitoOnay").checked);
  if (!CANTA_AYAR.konumDogrulama) {                                          // konum kontrolü kapalı
    if (CANTA_AYAR.taramaDogrulama) { dogrulamaBaslat(iade); return; }        // Bower yöntemi
    cantayiKaydet(true, iade); return;
  }
  const secenekGoster = (konum) => {
    const osm = konum ? `https://www.openstreetmap.org/edit#map=19/${konum[0].toFixed(5)}/${konum[1].toFixed(5)}` : "https://www.openstreetmap.org/";
    $("dogrulamaSecenek").innerHTML = `
      <div class="ikili"><button id="tekrarBtn" class="birincil" type="button">${kacis(t("tekrarDene"))}</button>
        <button id="puansizBtn" class="ikincil" type="button">${kacis(t("puansizKaydet"))}</button></div>
      <p class="not">${kacis(t("osmNot"))} <a href="${osm}" target="_blank" rel="noopener">${kacis(t("osmEkle"))}</a></p>`;
    $("tekrarBtn").addEventListener("click", cantayiBosalt);
    $("puansizBtn").addEventListener("click", () => cantayiKaydet(false, iade));
    $("bosaltBtn").disabled = false;
  };
  dd(t("konumKontrol"));
  let poz;
  try { poz = await konumAl(); } catch (e) { dd(t("konumIzinYok"), "hata"); secenekGoster(null); return; }
  const konum = [poz.coords.latitude, poz.coords.longitude];
  const hassasiyet = Math.round(poz.coords.accuracy || 9999);
  if (hassasiyet > CANTA_AYAR.hassasiyetM) { dd(t("hassasDegil", hassasiyet), "hata"); secenekGoster(konum); return; }
  dd(t("yakinKontrol"));
  let noktalar;
  try { noktalar = await noktalariGetir(konum, CANTA_AYAR.yaricapM, 50); } catch (e) { dd(t("yakinHata"), "hata"); secenekGoster(konum); return; }
  const enYakin = noktalar.map(n => ({ ...n, d: mesafeM(konum, [n.lat, n.lon]) })).sort((a, b) => a.d - b.d)[0];
  if (!enYakin || enYakin.d > CANTA_AYAR.yaricapM) { dd(t("dogrulanamadi", CANTA_AYAR.yaricapM), "hata"); secenekGoster(konum); return; }
  const ad = enYakin.tags.name || (enYakin.tags.amenity === "recycling" ? t("geriDonusumNoktasi") : t("iadeMakinasi"));
  dd(t("dogrulandi", ad, Math.round(enYakin.d)), "basarili");
  cantayiKaydet(true, iade);
}

function cantayiKaydet(dogrulandi, iade) {
  const ulke = ULKELER[durum.ulke];
  const simdi = Date.now();
  let toplamCo2g = 0, toplamPuan = 0;
  const yeni = [];
  durum.canta.forEach(x => {
    const bl = kalemBilesenleri(x), oz = karbonOzeti(bl);
    const co2 = oz.tamam ? oz.fark * x.adet : 0;   // toplam yalnızca tüm bileşenler biliniyorsa
    const p = dogrulandi ? x.adet * CANTA_AYAR.adetPuan : 0;   // günlük sınır yok
    const katlar = kalemKatlari(x);
    yeni.push({ t: simdi, m: katlar[0], ms: katlar, bl, adet: x.adet, co2, p, ad: x.ad, b: x.b,
                iade: iade && depozitoyaUygun(x, ulke), dg: dogrulandi });
    toplamCo2g += co2; toplamPuan += p;
  });
  durum.kayitlar = [...yeni, ...durum.kayitlar].slice(0, 1000);
  durum.puan += toplamPuan;
  const ilkMalzeme = durum.canta[0] ? kalemKatlari(durum.canta[0])[0] : null;
  durum.canta = [];
  depo.yaz("kayitlar", durum.kayitlar); depo.yaz("puan", durum.puan); cantaKaydet();
  cantaCiz();
  canliGoster(ilkMalzeme, toplamCo2g, toplamPuan, dogrulandi);
}

// =====================================================================
// SERİ, ROZETLER (sadece konumu doğrulanmış, puanlı kayıtlar sayılır)
// =====================================================================
const puanli = () => durum.kayitlar.filter(k => k.p > 0);
const adetTop = (l) => l.reduce((a, k) => a + (k.adet || 1), 0);
function seriHesapla() {
  const gunler = new Set(puanli().map(k => gunAnahtari(k.t)));
  let seri = 0; const d = new Date();
  if (!gunler.has(gunAnahtari(d))) d.setDate(d.getDate() - 1);
  while (gunler.has(gunAnahtari(d))) { seri++; d.setDate(d.getDate() - 1); }
  return seri;
}
const toplamCo2 = (liste = durum.kayitlar) => liste.reduce((a, k) => a + (k.co2 || 0), 0);

function rozetleriKontrolEt() {
  const k = puanli(), seri = seriHesapla(), co2 = toplamCo2(k);
  const kosullar = {
    ilk: k.length >= 1, seri3: seri >= 3, seri7: seri >= 7,
    cam: k.some(x => (x.ms || [x.m]).includes("cam")),
    metal5: adetTop(k.filter(x => (x.ms || [x.m]).includes("metal"))) >= 5,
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
function canliGoster(malzeme, co2, puan, dogrulandi) {
  const canli = rastgele(CANLILAR);
  const bilgi = bilgiSec(malzeme);
  if (!durum.bilgiler.includes(bilgi.id)) { durum.bilgiler.push(bilgi.id); depo.yaz("bilgiler", durum.bilgiler); }
  $("canliKatman").innerHTML = `
    <div class="canli-kart" role="dialog" aria-modal="true" aria-labelledby="canliBaslik">
      <div class="canli-emoji" aria-hidden="true">${canli.emoji}</div>
      <div class="balon">
        <p id="canliBaslik" class="canli-ad">${kacis(t("canliDiyor", ml(canli.ad)))}</p>
        <p class="tesekkur">${kacis(rastgele(TESEKKURLER[durum.dil] || TESEKKURLER.en))}</p>
        ${co2 ? `<p>${kacis(t("bufark", co2Format(co2)))}</p>` : ""}
        ${puan ? `<p class="puan-rozet">${kacis(t("puanKazandin", puan))}</p>` : (dogrulandi ? "" : `<p class="not">${kacis(t("dogrulanmadiNot"))}</p>`)}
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
    ${raporHtml()}
    ${DERSLER.filter(d => durum.bilgiler.includes(d.id)).map(d => `<div class="kart ders"><h3>${kacis(ml(d.baslik))}</h3><p>${kacis(ml(d.metin))}</p></div>`).join("")}
    ${bulunan < DERSLER.length ? `<div class="kart"><h3>${kacis(t("bekleyenKartlar", DERSLER.length - bulunan))}</h3><p class="not">${kacis(t("bekleyenAlt"))}</p>
      <ul class="kilitli-liste">${DERSLER.filter(d => !durum.bilgiler.includes(d.id)).map(d => `<li><span aria-hidden="true">🔒</span>${kacis(ml(d.baslik))}</li>`).join("")}</ul></div>` : ""}`;
  $("ogrAc").addEventListener("click", () => ogrModuAyarla(!durum.ogrModu));
  if ($("raporIndir")) $("raporIndir").addEventListener("click", () => dosyaIndir(`rinascita-ogrenme-${bugun()}.csv`,
    "\ufeff" + ["tarih;ulke;malzeme;dogru", ...durum.tahminler.map(x => [new Date(x.t).toISOString(), x.u, x.k, x.d ? 1 : 0].join(";"))].join("\r\n"), "text/csv"));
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
    gunler.push({ ad: d.toLocaleDateString(yerel(), { weekday: "short" }), adet: adetTop(kayit), co2: toplamCo2(kayit) });
  }
  const enCok = Math.max(1, ...gunler.map(g => g.co2));
  const haftaToplam = gunler.reduce((a, g) => a + g.co2, 0);
  const haftaAdet = gunler.reduce((a, g) => a + g.adet, 0);
  const gecmis = durum.kayitlar.slice(0, 40).map(k => {
    const tarih = new Date(k.t).toLocaleDateString(yerel(), { day: "numeric", month: "short" });
    const etiket = k.p > 0 ? `<span class="rozetcik">${kacis(t("dogrulandiKayit"))}</span>` : `<span class="rozetcik gri">${kacis(t("dogrulanmadiKayit"))}</span>`;
    return `<div class="gecmis-satir">
      <span>${kacis(k.ad || kalemMalzemeMetni(k))}${(k.adet || 1) > 1 ? ` ×${k.adet}` : ""} ${etiket}${k.iade ? ` <span class="rozetcik">${kacis(t("depozitoBaslik"))}</span>` : ""}
        <br><small>${tarih} · ${kacis(kalemMalzemeMetni(k))}</small></span>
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
      ${durum.kayitlar.length ? `<button id="cuzdanPaylas" class="ikincil" type="button">${kacis(t("paylas"))}</button>` : ""}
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
      <div class="kurallar"><b>${kacis(t("kurallarBaslik"))}</b><br>${kacis(t("cantaKural", CANTA_AYAR.yaricapM, CANTA_AYAR.konumDogrulama))}</div>
      <button id="sifirlaBtn" class="ikincil" type="button">${kacis(t("sifirla"))}</button>
      <div id="sifirlaOnay" class="gizli uyari">${kacis(t("sifirlaOnay"))}
        <div class="satir"><button id="sifirlaEvet" type="button">${kacis(t("evet"))}</button><button id="sifirlaHayir" class="ikincil" type="button">${kacis(t("vazgec"))}</button></div>
      </div>
    </div>`;
  if ($("cuzdanPaylas")) $("cuzdanPaylas").addEventListener("click", () => paylas(t("paylasCuzdan", co2Format(toplamCo2()), durum.puan, adetTop(durum.kayitlar))));
  $("sifirlaBtn").addEventListener("click", () => goster("sifirlaOnay"));
  $("sifirlaHayir").addEventListener("click", () => gizle("sifirlaOnay"));
  $("sifirlaEvet").addEventListener("click", () => {
    Object.assign(durum, { kayitlar: [], bilgiler: [], gorulenUlkeler: [], rozetler: [], puan: 0, canta: [], karsilastir: [], tahminler: [] });
    ["kayitlar", "bilgiler", "ulkeler", "rozetler", "canta", "karsilastir", "tahminler"].forEach(a => depo.yaz(a, []));
    depo.yaz("puan", 0);
    cantaSayacGuncelle(); karsilastirCiz();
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
  const link = (url) => url ? ` <a href="${kacis(url)}" target="_blank" rel="noopener">${kacis(t("kaynak"))}</a>` : "";
  const secim = Object.entries(ULKELER).map(([k, x]) =>
    `<option value="${k}" ${k === durum.ulke ? "selected" : ""}>${x.bayrak} ${kacis(ml(x.ad))}</option>`).join("");
  const sehirVar = Object.keys(SEHIRLER[durum.ulke] || {}).length > 0;
  const kutular = Object.keys(MALZEMELER).map(k => {
    const sehirK = (SEHIRLER[durum.ulke] || {})[durum.sehir];
    const renkler = (sehirK && sehirK.renkler) || u.renkler, renk = renkler ? renkler[k] : null;
    const kb = kutuBilgisi(k);
    return `<div class="bilgi-satir">
      <span class="renk-nokta" style="background:${renk || "#fff"}"></span>
      <div><span class="baslik">${kacis(ml(MALZEMELER[k].ad))}</span>${kacis(kb.metin)}${link(kb.kaynak)}
        ${kb.not ? `<small class="not" style="display:block">${kacis(kb.not)}</small>` : ""}</div></div>`;
  }).join("");
  $("ulke").innerHTML = `
    <div class="kart">
      <label class="etiketli" style="margin-top:0">${kacis(t("ulkeBaslik"))}<select id="ulkeSecimRehber">${secim}</select></label>
      ${sehirVar ? `<label class="etiketli">${kacis(t("sehirSec"))}<select id="sehirSecimRehber">${sehirSecenekleri(durum.sehir)}</select></label>` : ""}
    </div>
    <div class="kart">
      <h2>${u.bayrak} ${kacis(ml(u.ad))}</h2>
      <h3 class="not" style="margin-top:12px">${kacis(t("kutular"))}</h3>
      ${kutular}
      ${u.not && !durum.sehir ? `<p class="uyari">${kacis(ml(u.not))}${link(u.not.kaynak)}</p>` : ""}
    </div>
    <div class="kart"><h3>${kacis(t("digerKart"))}</h3>${digerHtml()}</div>
    <div class="kart"><h3>${kacis(t("depozitoBaslik"))}</h3><p>${kacis(ml(u.depozito))}</p></div>
    <div class="kart">
      <h3>${kacis(t("cevreBaslik"))}</h3>
      <ul class="cevre-liste">${u.cevre.map(c => `<li>${kacis(ml(c))}${link(c.kaynak)}</li>`).join("")}</ul>
      <p class="not">${kacis(t("bilgiTarihi"))}</p>
    </div>`;
  $("ulkeSecimRehber").addEventListener("change", (e) => {
    durum.ulke = e.target.value; depo.yaz("ulke", durum.ulke);
    $("ulkeSecimTara").value = durum.ulke;
    durum.sehir = ""; depo.yaz("sehir", ""); sehirSecenekleriniDoldur();
    tahminGizle(); digerCiz(); urunBasligiCiz(); if (sonBilesenler.length) urunKartiGoster(false);
    ulkeCiz();
  });
  if ($("sehirSecimRehber")) $("sehirSecimRehber").addEventListener("change", (e) => sehirDegisti(e.target.value));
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
  try {
    const noktalar = await noktalariGetir(merkez, 3000);
    const istenen = secilenMalzemeler.flatMap(k => MALZEMELER[k].osm);
    let uygun = 0, belirsiz = 0;
    noktalar.forEach(({ lat, lon, tags: tg }) => {
      const iadeMakinasi = tg.amenity !== "recycling";
      const etiketli = Object.keys(tg).filter(x => x.startsWith("recycling:") && tg[x] === "yes").map(x => x.slice(10));
      const turler = etiketli.length ? etiketli : (iadeMakinasi ? ["plastic_bottles", "cans"] : []);
      const eslesir = turler.some(x => istenen.includes(x));
      if (turler.length && !eslesir) return;
      eslesir ? uygun++ : belirsiz++;
      const renk = eslesir ? "#1f6b3a" : "#9aa39b";
      const ad = tg.name || (iadeMakinasi ? t("iadeMakinasi") : t("geriDonusumNoktasi"));
      const detay = turler.length ? `${t("kabul")} ${turler.map(x => OSM_TURLERI[x] ? ml(OSM_TURLERI[x]) : x.replace(/_/g, " ")).join(", ")}` : t("turYok");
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
cantaSayacGuncelle();
temaUygula();
dilUygula();
if (!depo.oku("tanitim", false) && !durum.kayitlar.length && !durum.canta.length) tanitimGoster();
})();
