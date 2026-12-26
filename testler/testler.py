# Copyright (c) 2026 Nuri Oğulcan Yüksel. Tüm hakları saklıdır.
# Rinascita testleri: uygulamayı gerçek tarayıcıda açar ve kontrol eder.
# Kurulum:    pip install playwright pillow     (bilgisayarda Google Chrome kurulu olmalı)
# Çalıştırma: python3 testler/testler.py
# Kamera ve harita testleri için kütüphaneler npm'den bir kez indirilir (npm gerekir).
import functools, http.server, io, json, os, pathlib, subprocess, sys, tarfile, tempfile, threading
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

KOK = pathlib.Path(__file__).resolve().parent.parent
KUTU = pathlib.Path(tempfile.gettempdir()) / "rinascita-kutuphane"
PAKET = {"leaflet@1.9.4": "leaflet", "barcode-detector@2.2.5": "barcode-detector", "zxing-wasm@1.2.7": "zxing-wasm"}
KOD = "3274080005003"
CORS = {"access-control-allow-origin": "*"}
hatalar, sayi = [], 0


def kontrol(ad, tamam, ek=""):
    global sayi
    sayi += 1
    if not tamam: hatalar.append(ad)
    print(("  tamam  " if tamam else "  HATA   ") + ad, "" if tamam else ek)


def kutuphaneleri_indir():
    KUTU.mkdir(exist_ok=True)
    for paket, ad in PAKET.items():
        if (KUTU / ad).exists(): continue
        dosya = subprocess.run(["npm", "pack", paket, "--silent"], cwd=KUTU, capture_output=True, text=True, check=True).stdout.split()[-1]
        with tarfile.open(KUTU / dosya) as t: t.extractall(KUTU / ad, filter="data")


def kutuphane(url):
    for paket, ad in PAKET.items():
        if paket + "/" in url: return (KUTU / ad / "package" / url.split(paket + "/")[1]).read_bytes()


def barkod_videosu(yol, aci=0):
    """Kamerada görünen barkod: sahte kamera için kısa bir y4m videosu üretir."""
    L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"]
    es = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][int(KOD[0])]
    ters = lambda s: "".join("10"[int(c)] for c in s)
    b = "101" + "".join(L[int(c)] if e == "L" else ters(L[int(c)])[::-1] for c, e in zip(KOD[1:7], es)) + "01010" + "".join(ters(L[int(c)]) for c in KOD[7:]) + "101"
    e = Image.new("L", (460, 200), 245); c = ImageDraw.Draw(e)
    for i, x in enumerate(b):
        if x == "1": c.rectangle([40 + i * 4, 20, 43 + i * 4, 180], fill=20)
    k = Image.new("L", (1280, 720), 110); e = e.rotate(aci, expand=True, fillcolor=110, resample=Image.BICUBIC)
    k.paste(e, ((1280 - e.width) // 2, (720 - e.height) // 2))
    with open(yol, "wb") as f:
        f.write(b"YUV4MPEG2 W1280 H720 F10:1 Ip A1:1 C420\n")
        for _ in range(5): f.write(b"FRAME\n" + k.tobytes() + bytes([128]) * (1280 * 720 // 2))


def pk(sekil, malzeme, gram=None, adet=1):
    return {"shape": sekil, "material": malzeme, "number_of_units": adet, **({"weight_measured": gram} if gram is not None else {})}


def urun(ad="Su", ml=500, kat="en:waters", paketler=None, **ek):
    return {"status": 1, "product": {"product_name": ad, "brands": "Marka", "categories_hierarchy": [kat], "product_quantity": ml, "product_quantity_unit": "ml",
            "packagings": paketler if paketler is not None else [pk("en:bottle", "en:pet-1-polyethylene-terephthalate"), pk("en:bottle-cap", "en:hdpe"), pk("en:label", "en:pp-5")], **ek}}


OKUNURLUK = """()=>{const l=c=>{c=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]},p=s=>(s.match(/[\\d.]+/g)||[]).map(Number),o=[];
for(const e of document.querySelectorAll('body *')){if(!e.checkVisibility()||e.closest('.kilitli,.vizor,:disabled')||![...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim()))continue;
let b=e,z=[255,255,255];while(b){const c=p(getComputedStyle(b).backgroundColor);if(c.length==3||c[3]>.95){z=c;break}b=b.parentElement}
const a=l(p(getComputedStyle(e).color).slice(0,3)),d=l(z.slice(0,3)),k=(Math.max(a,d)+.05)/(Math.min(a,d)+.05);if(k<4.5)o.push(e.textContent.trim().slice(0,30)+' '+k.toFixed(1))}return o}"""


class Test:
    def __init__(self, p, port, kamera=None):
        self.adres = f"http://localhost:{port}/index.html"
        a = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] + ([f"--use-file-for-fake-video-capture={kamera}"] if kamera else [])
        self.b = p.chromium.launch(channel="chrome", args=a)

    def ac(self, veri=None, arama=None, osm=None, kayit=None, dil="tr-TR", dilim="Europe/Istanbul", tema="light", bozuk=(), sw="block", tanitim=True):
        c = self.b.new_context(viewport={"width": 390, "height": 844}, locale=dil, timezone_id=dilim, color_scheme=tema, service_workers=sw,
                               permissions=["camera", "geolocation"], geolocation={"latitude": 45.46, "longitude": 9.19})
        g = c.new_page(); g.hata = []; g.konsol = []
        g.on("pageerror", lambda e: g.hata.append(str(e))); g.on("console", lambda m: g.konsol.append(m.text))
        def cdn(r):
            v, u = kutuphane(r.request.url), r.request.url
            if v is None: return r.abort()
            if any(x in u for x in bozuk): v += b"\nself.__kotu=1;" if u.endswith(".js") else b"\0"
            r.fulfill(status=200, headers=CORS, body=v, content_type={"js": "text/javascript", "css": "text/css", "wasm": "application/wasm"}[u.rsplit(".", 1)[1]])
        for a in ("cdn.jsdelivr.net", "unpkg.com"): c.route(f"**/{a}/**", cdn)
        c.route("**/tile.openstreetmap.org/**", lambda r: r.abort())
        c.route("**/overpass-api.de/**", lambda r: r.fulfill(json=osm or {"elements": []}, headers=CORS))
        c.route("**/*openfoodfacts.org/**", lambda r: r.fulfill(json=(arama or {"hits": []}) if "search." in r.request.url else (veri or urun()), headers=CORS))
        ilk = {**({"tanitim": True} if tanitim else {}), **(kayit or {})}
        g.add_init_script("if(!sessionStorage.k){sessionStorage.k=1;" + "".join(f"localStorage.setItem('eco.{a}',{json.dumps(json.dumps(v))});" for a, v in ilk.items()) + "}")
        g.goto(self.adres); g.wait_for_timeout(350); return g


def ara(g):
    g.evaluate("document.getElementById('barkodInput').closest('details').open=true")
    g.fill("#barkodInput", KOD); g.click("#araBtn"); g.wait_for_timeout(500)


def ekran(g, e): g.evaluate("e=>document.querySelector(`.alt-menu [data-ekran=${e}]`).click()", e); g.wait_for_timeout(120)
def metin(g, s): return g.inner_text(s).replace("\n", " | ")


def test_sonuc(T):
    print("Sonuç ekranı")
    g = T.ac(); ara(g); g.wait_for_timeout(900)
    kontrol("cevap önce: kutu ekranda görünüyor", 60 < g.evaluate("document.querySelector('.kutu-cevap').getBoundingClientRect().top") < 400)
    kontrol("aynı kutuya giden 3 parça tek satırda", g.locator(".kutu-cevap li").count() == 1 and "Sarı kutu" in metin(g, "#sonuc") and "Kapak" in metin(g, "#sonuc"), metin(g, "#sonuc"))
    kontrol("tahmini toplam: 13 g PET + 1,4 g HDPE + 0,4 g PP = 55,6 g", "55,6 g" in metin(g, "#malzemeBilgi") and "tahmini" in metin(g, "#malzemeBilgi"))
    kontrol("karbon ayrıntısı kapalı geliyor", not g.evaluate("document.getElementById('karbonDetay').open"))
    g.click("#karbonDetay summary"); g.click("input[name=tip0][value=petSu1500]"); g.wait_for_timeout(100)
    kontrol("şişe boyu değişince ayrıntı açık kalıyor ve hesap değişiyor", g.evaluate("document.getElementById('karbonDetay').open") and "27 g" in metin(g, "#malzemeBilgi"))
    g.click("#cantayaBtn"); ekran(g, "canta"); kontrol("çantaya ekleniyor", "Su" in metin(g, "#canta") and metin(g, "#cantaSayi") == "1")
    g = T.ac(urun(paketler=[pk("en:jar", "en:glass", 200), pk("en:lid", "en:steel", 10)])); ara(g)
    kontrol("farklı kutular ayrı satırda", g.locator(".kutu-cevap li").count() == 2, metin(g, "#sonuc"))
    kontrol("hesap: 200 g cam + 10 g çelik = 309 g", "309" in metin(g, "#malzemeBilgi"), metin(g, "#malzemeBilgi")[:200])
    g = T.ac(urun(paketler=[pk("en:brick", "en:tetra-pak", 30)])); ara(g)
    kontrol("değeri olmayan malzemede sayı uydurulmuyor", "Toplam hesaplanamadı" in metin(g, "#malzemeBilgi"), metin(g, "#malzemeBilgi")[:200])
    g = T.ac(urun(ml=1000, kat="en:oils", paketler=[pk("en:bottle", "en:pet-1")])); ara(g)
    kontrol("tahmin edilemeyince seçenekler açık geliyor", g.evaluate("document.getElementById('karbonDetay').open") and "ağırlık bilinmiyor" in metin(g, "#malzemeBilgi"))
    g = T.ac({"status": 0}); ara(g); g.click("#malzemeButonlari [data-t=cam]")
    kontrol("ürün bulunamazsa elle seçim de kutuyu söylüyor", "Yeşil kutu" in metin(g, "#malzemeBilgi .kutu-cevap"))
    g = T.ac(); g.evaluate("document.getElementById('sembolDetay').open=true"); g.click("#sembolIzgara [data-t=alu]")
    kontrol("geri dönüşüm sembolü kutuyu söylüyor", "Gri kutu" in metin(g, "#malzemeBilgi .kutu-cevap"))
    g = T.ac(kayit={"ogrModu": True}); ara(g); once = metin(g, "#tahminKart"); gizli = not g.is_visible("#sonuc")
    g.locator("#tahminKart button").first.click(); g.wait_for_timeout(200)
    kontrol("öğrenme modu: önce soru, sonra cevap", "Sence" in once and gizli and g.is_visible("#sonuc"))


def test_gorunum(T):
    print("Diller, temalar, taşma")
    for dil, dilim, d, u in (("tr-TR", "Europe/Istanbul", "tr", "TR"), ("it-IT", "Europe/Rome", "it", "IT"), ("en-US", "America/New_York", "en", "TR"), ("fr-FR", "Europe/Paris", "en", "TR"), ("de-DE", "Europe/Berlin", "de", "DE"), ("es-ES", "Europe/Madrid", "es", "ES")):
        g = T.ac(dil=dil, dilim=dilim); kontrol(f"{dil} açılışı: dil {d}, ülke {u}", (g.input_value("#dilSecim"), g.input_value("#ulkeSecimTara")) == (d, u))
        ara(g); tas = []
        for e in ("tara", "canta", "cuzdan", "ogren", "ulke"):
            ekran(g, e); tas.append(g.evaluate("document.documentElement.scrollWidth"))
        kontrol(f"{d}: yazı eksik değil, sayfa taşmıyor", max(tas) <= 390 and not g.hata and "undefined" not in g.inner_text("body"), f"{tas} {g.hata}")
    for tema in ("light", "dark"):
        for renk in ("yaprak", "sonsuz", "kelebek", "filiz"):
            g = T.ac(tema=tema, kayit={"tema": renk}); ara(g); g.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); kotu = g.evaluate(OKUNURLUK)
            g.click("#cantayaBtn"); g.mouse.move(1, 1)
            for e in ("canta", "cuzdan", "ogren", "ulke"): ekran(g, e); g.wait_for_timeout(200); kotu += g.evaluate(OKUNURLUK)
            kontrol(f"okunurluk {tema}/{renk}", not kotu, str(kotu[:5]))


X = '"><img src=x onerror="window.__x=1"><svg onload="window.__x=1"></svg><script>window.__x=1</script>\'`'


def test_guvenlik(T):
    print("Güvenlik")
    kotu = urun(X, paketler=[pk("en:bottle", "en:pet" + X, 5), pk("en:" + X, "en:plastic", 5)], product_name_tr=X, image_front_small_url='x" onerror="window.__x=1', packaging="bottle: plastic " + X, ecoscore_grade=X)
    hit = {"hits": [{"code": X, "product_name": X, "brands": [X], "product_quantity": 500, "product_quantity_unit": "ml", "packagings": [pk("en:bottle", "en:pet-1", 1)]}]}
    osm = {"elements": [{"lat": 45.46, "lon": 9.191, "tags": {"amenity": "recycling", "name": X, "recycling:plastic": "yes", "recycling:" + X: "yes"}}, {"lat": X, "lon": 9, "tags": {"amenity": "recycling"}}]}
    g = T.ac(kotu, hit, osm); ara(g); g.click("#altBtn"); g.wait_for_timeout(500); g.click("#karsilastirBtn"); g.click("#cantayaBtn"); g.click("#haritaBtn"); g.wait_for_timeout(1200)
    g.evaluate("document.querySelectorAll('.leaflet-interactive').forEach(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:200,clientY:300})))"); g.wait_for_timeout(200)
    nokta = g.locator(".leaflet-interactive").count()
    for e in ("canta", "cuzdan", "ogren", "ulke"): ekran(g, e)
    kontrol("zararlı ürün, alternatif ve harita verisi kod çalıştıramıyor", not g.evaluate("window.__x") and nokta == 2 and not g.hata, f"nokta {nokta} {g.hata}")
    g = T.ac(urun({"a": 1}, paketler=[pk("constructor", "en:plastic", "NaN"), pk("__proto__", "en:glass", -5), {"shape": {"id": 1}, "material": 7}])); ara(g); kontrol("bozuk tipte ürün verisi", not g.hata, str(g.hata))
    c = "constructor"
    for ad, v in {"ülke": {"ulke": c}, "dil": {"dil": c}, "şehir": {"ulke": "TR", "sehir": c}, "malzeme": {"kayitlar": [{"t": 1, "m": c, "ad": "a"}]}, "parça": {"canta": [{"ad": "a", "adet": 1, "bl": [{"sekil": c, "tur": c, "g": 1}]}]},
                  "dev sayı": {"puan": 1e308, "kayitlar": [{"t": 1e300, "m": "cam", "ad": "a", "co2": 1}]}, "gömülü kod": {"canta": [{"ad": X, "adet": 1, "bl": [{"tur": "cam", "g": 1, "adet": 1}]}], "kayitlar": [{"t": 1, "m": "cam", "ad": X, "co2": 1}]}}.items():
        g = T.ac(); g.on("dialog", lambda d: d.accept()); g.click("#ayarBtn")
        g.set_input_files("#yedekDosya", files=[{"name": "y.json", "mimeType": "application/json", "buffer": json.dumps({"uygulama": "rinascita", "veri": v}).encode()}]); g.wait_for_timeout(300)
        g.reload(); g.wait_for_timeout(350)
        for e in ("canta", "cuzdan", "ogren", "ulke", "tara"): ekran(g, e)
        kontrol(f"kötü yedek dosyası ({ad}) uygulamayı bozmuyor", not g.hata and not g.evaluate("window.__x"), str(g.hata))
    for a, v in {"canta": {}, "ulke": "XX", "dil": "xx", "kayitlar": None, "tema": 5}.items():
        g = T.ac(kayit={a: v}); kontrol(f"bozuk kayıt ({a}) açılışı engellemiyor", not g.hata, str(g.hata))
    g = T.ac(); kontrol("CSP açılışta sorun çıkarmıyor", not [k for k in g.konsol if "Content Security" in k or "integrity" in k], str(g.konsol))
    kontrol("CSP başka siteye veri göndermeyi engelliyor", g.evaluate("new Promise(ok=>{addEventListener('securitypolicyviolation',()=>ok(true));fetch('https://example.com/').catch(()=>0);setTimeout(()=>ok(false),2000)})"))
    g.evaluate("(()=>{const d=document.createElement('div');d.innerHTML='<img src=x onerror=\"window.__x=1\">';document.body.append(d)})()"); g.wait_for_timeout(300)
    kontrol("CSP gömülü kodu engelliyor", not g.evaluate("window.__x"))


def oku(g):
    g.click("#kameraBtn")
    for _ in range(60):
        g.wait_for_timeout(200)
        m = g.inner_text("#okumaDurum")
        if KOD in m or "yüklenemedi" in m: return m
    return m


def test_kamera(p, port):
    print("Kamera ve çevrimdışı")
    d = tempfile.mkdtemp()
    for ad, aci in (("düz", 0), ("eğik", 12), ("dikey", 90)):
        y = os.path.join(d, f"{aci}.y4m"); barkod_videosu(y, aci); T = Test(p, port, y)
        g = T.ac(); m = oku(g); g.wait_for_timeout(600); kontrol(f"{ad} barkod kameradan okunuyor", KOD in m and g.is_visible("#sonuc"), m)
        if aci == 0:
            m = oku(T.ac(bozuk=["cdn.jsdelivr.net"])); kontrol("ilk dağıtım sitesi bozuksa ikincisi kullanılıyor", KOD in m, m)
            for b in ("barcode-detector@", "zxing-wasm@"):
                g = T.ac(bozuk=[b]); m = oku(g); kontrol(f"değiştirilmiş kütüphane reddediliyor ({b[:-1]})", "yüklenemedi" in m and not g.evaluate("window.__kotu"), m)
        T.b.close()


def test_cevrimdisi(T):
    g = T.ac(sw="allow"); g.evaluate("navigator.serviceWorker.ready"); g.wait_for_timeout(2500); surum = g.evaluate("caches.keys()")
    g.context.set_offline(True); g.reload(); g.wait_for_timeout(700)
    kontrol("internetsiz açılıyor", g.inner_text("#kameraBtn") == "Taramayı başlat" and not g.hata, f"{surum} {g.hata}")
    sw, ix = (KOK / "sw.js").read_text("utf-8"), (KOK / "index.html").read_text("utf-8"); n = surum[0].split("-v")[1]
    kontrol(f"sürüm numaraları tutarlı (v{n})", sw.count(f"?v={n}") == 4 and ix.count(f"?v={n}") == 4 and len(surum) == 1)


if __name__ == "__main__":
    kutuphaneleri_indir()
    class Sessiz(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(("localhost", 0), functools.partial(Sessiz, directory=str(KOK))); threading.Thread(target=s.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        T = Test(p, s.server_port)
        test_sonuc(T); test_gorunum(T); test_guvenlik(T); test_kamera(p, s.server_port); test_cevrimdisi(T); T.b.close()
    print(f"\n{sayi - len(hatalar)}/{sayi} kontrol geçti"); sys.exit(1 if hatalar else 0)
