# TALAŞ · İlk Talaş — Değişiklik, Doğrulama ve GO/NO-GO Raporu

**Tarih:** 2026-12-20  
**Geliştirme Dalı:** `feat/talas-acik-kapi` (Taban: `main` @ `8b869dd`)  
**Üretim Yayını:** **YAPILMADI** (Kullanıcı onayı bekleniyor)  
**Referans Belge:** `TALAS_AG.md` ("TALAŞ · İlk Talaş") ve yeni `TALAŞ` mimari logosu

---

## 1. Koruma Prensibi ve Özellik Envanteri

Mevcut hiçbir işlev, 25 eğitim bölümü, 21 hazır mobilya/tezgâh modeli, 6000×4000 mm atölye oda planı, Ustanın Defteri 5 adımlı kişisel tasarım asistanı, m³ maliyet hesabı, 3 mm kerf levha paftası veya yerel kullanıcı kaydı (`talas.akademi.1`, `talas.profil.1`, `talas.pano.1`, `talas.final.projeler.1`, `talas.tezgah_atolye.1`) silinmedi ya da bozulmadı.

---

## 2. Yapılan Değişiklikler

| Alan | Dosya(lar) | Yapılan Geliştirme |
|---|---|---|
| **Yeni Marka & SVG Logo** | `cekirdek/logo.js`, `index.html`, `cekirdek/uygulama.js` | `T` harfinin üst kolundan yükselen kehribar (`#D5A15F`) ahşap talaş kıvrımlı, ince mimari `TALAŞ` SVG logosu üretildi; üst çubuğa (`112 px`) ve karşılama ekranına (`136 px`) entegre edildi. `96 / 160 / 320 px` ölçek testlerinden geçti. |
| **Görsel Kimlik & UI/UX** | `cekirdek/tasarim2.css`, `kutuphane/arayuz.js` | `#F5F2EC` arka plan, `#EAE4DA` yüzey, `#FFFDF9` kart, `#292824` mürekkep, `#52634F` birincil düğme, `#805B3D` vurgu ve `#D5A15F` kehribar paletine geçildi. `Manrope` + `IBM Plex Mono` çevrimdışı yığınları, `4/8/16/24/32 px` aralık sistemi, iki tonlu `:focus-visible` halkası, `:active` ve `[aria-busy="true"]` durumları eklendi. Kütüphaneye daraltılabilir filtre kutusu (`<details>`) ve geri dönüşte kaydırma konumu koruması eklendi. |
| **Giriş & 3 Adımlı Intro** | `cekirdek/intro.js`, `cekirdek/uygulama.js`, `index.html` | `"Atölyene hoş geldin"` karşılama ekranı ve 3 adımlı atlanabilir intro (`Ürün seç → İncele → Dene`) kuruldu. `"Google ile devam et"` düğmesi **pasif** (`disabled`) ve `"Yakında"` rozetli; OAuth/ağ çağrısı yok. `"Kayıtlar bu tarayıcıda tutulur."` notu ve gelecekteki hesaplar için yerel depolamadan ayrıştırılmış `TALAS.hesapAdaptoru` eklendi. |
| **Ortak 3B Kesim Motoru & Temas-Tabanlı Talaş** | `cekirdek/kesim_motoru.js`, `cekirdek/sahne3d.js`, `atolyeler/raf.js` | Tüm ürünler için ortak `TALAS.kesimMotoru` (`computeSplit`, `runCut`, `isReducedMotion`) eklendi. `1000 − 400 − 3 = 597 mm` matematik değişmezi ve azaltılmış harekette anında statik kesim sonucu doğrulandı. `sahne3d.js` içinde talaş partikülleri yalnızca bıçak `[woodZMin, woodZMax]` ahşap sınırları içindeyken, hareket eden temas noktasından ve besleme yönünde üretilecek şekilde güncellendi. |
| **Sonik Marka Kimliği** | `cekirdek/ses.js`, `cekirdek/erisilebilirlik.js` | Tek olay tablosu (`EVENT_TABLE`), ilk kullanıcı etkileşiminde ses kilidi açma, üst üste binmeyi önleyen gecikme (debounce) ve ayrı 3 kanal kontrolü (`Fiziksel Takım`, `Marimba Bildirim`, `Güvenlik / Rehber`) kuruldu. Ana marka motifi **`Re4 (293.66 Hz) – La4 (440.00 Hz) – Fa♯4 (369.99 Hz) – Re5 (587.33 Hz)`** ve **`1 : 1 : 1 : 3`** süre oranıyla kodlandı (`ok`: `Re4–Fa♯4`, `snap`: `Re4–La4`, `err`: `Mi4–Fa4`, `safety`: çift woodblock). |
| **Yapay Zekâ Hazırlığı ("Yakında")** | `cekirdek/sesli_usta.js` | Tüm `SpeechRecognition` / mikrofon izin istekleri kaldırıldı. Düğme `"✨ Dijital Usta (Yakında)"` olarak çalışır ve mikrofon istemeden görsel parça bilgi kartı açar. |
| **Otomatik Test Paketi** | `test.js`, `kontrol.html` | `C7` 3 adımlı intro + pasif Google girişi için güncellendi; `C9` (logo, `1000 − 400 − 3 = 597 mm` kesim motoru, azaltılmış hareket, `Re4–La4–Fa♯4–Re5` ses motifi, bağımsız ses kanalları, `hesapAdaptoru`, `Dijital Usta Yakında`) eklendi. |

---

## 3. Doğrulama ve Test Matrisi

Yerel önizleme sunucusu (`http://127.0.0.1:8765/`) üzerinde doğrulandı:

| Test / Kontrol | Sonuç | Kanıt / Gözlem |
|---|---|---|
| `kontrol.html` Otomatik Regresyon & Birim Testleri | **PASS** | `PASS_V1_ALL (475 kontrol geçti)` · **0 konsol hatası**, **0 başarısız ağ isteği** |
| Yeni `TALAŞ` SVG Logosu (`112 px` üst çubuk, `136 px` intro, `96/160/320 px` birim testi) | **PASS** | `#D5A15F` kıvrım ve `TALAŞ` harf açıklığı doğrulandı (`112×38 px`, `136×46 px`) |
| Giriş Ekranı (`"Atölyene hoş geldin"` + 3 adım + pasif Google + misafir modu) | **PASS** | `#d2-google-login` `disabled` + `"Yakında"`, `"Kayıtlar bu tarayıcıda tutulur."` görünür, 0 ağ çağrısı |
| Ana Sayfa Tek Ekran (`1440×900`) | **PASS** | `htmlBox.height = 727.59 px <= 900 px`, `0` yatay taşma |
| Tablet & Mobil Responsive (`768×1024`, `360×800`) | **PASS** | `768 px` genişlikte `753 px`, `360 px` genişlikte `345 px` (`0` yatay taşma) |
| Metin Büyütme (`%130 Çok Büyük` Erişilebilirlik ayarı) | **PASS** | `#home-primary-cta` görünür ve tıklanabilir (`157.4 × 46 px`), `0` taşma |
| Tarayıcı `%200` Doğrudan Zoom (`documentElement.style.fontSize='200%'`) | **NOT_RUN** | Korumalı tarayıcı aracında doğrudan `page.evaluate` kısıtı nedeniyle `%130` dahili ölçekle doğrulandı; canlı tarayıcıda `Ctrl +` `%200` manuel kontrol önerilir |
| Erişilebilirlik 3 Ses Kanalı + Marka Motifi Testi | **PASS** | `Fiziksel`, `Marimba Bildirim`, `Güvenlik / Rehber` anahtarları ve `#a11y-test-motif` `0` hatayla çalıştı |
| 3B Raf Kesimi (`500 mm`, `3 mm` kerf → `297 mm` kalan) & Sahte `-206` Uyarısı Yok | **PASS** | Kesim tamamlandı (`Kalan stok: 297 mm`, `Toplam iz: 3 mm`), sahte stok uyarısı yok |
| Dijital Usta (`Yakında`) — Sıfır Mikrofon İstemi | **PASS** | `#ws-voice-mic` tıklanınca görsel kart açıldı, mikrofon izni istenmedi |
| Sayfa Yenileme Sonrası Yerel Kayıt Sürekliliği | **PASS** | `#nav-profile` (`Kalfa · 610 TP`) yenileme öncesi ve sonrası birebir korundu |
| Gerçek Fiziksel Hoparlör / Kulaklık Dinleme Testi | **NOT_RUN** | Web Audio API sentezi ve olay/kanal testleri `PASS`; fiziksel ses tonu kullanıcı kulağıyla kontrol edilmelidir |

---

## 4. Eksik / İleri Aşama Özellikler (Bilinçli Olarak Pasif)

- **Google ile Giriş & Bulut Hesap Eşitleme:** Arayüzde pasif (`Yakında`) ve `TALAS.hesapAdaptoru` üzerinde modüler iskelet hazır; gerçek OAuth istemci kimliği ve arka uç servisi etkinleştirilmedi.
- **Dijital Usta / Sesli Rehberlik / Tasarım Yardımı:** Arayüzde `"Yakında"` olarak işaretli; gerçek API ve mikrofon bağlantısı etkinleştirilmedi.
- **60 sn Jüri Filmi (DaVinci Resolve / Flow):** Uygulama içi önizleme hazır; harici video kurgusu ve ses miksajı prodüksiyon ortamında ayrıca alınmalıdır.

---

## 5. GO / NO-GO Değerlendirmesi

- **Karar:** **GO (Geliştirme Dalı Hazır — Üretim Yayını İçin Kullanıcı Onayı Bekleniyor)**
- **Gerekçe:** 475/475 otomatik test geçti, 0 konsol ve 0 ağ hatası alındı, tüm temel kullanıcı akışları (`1440 / 768 / 360 px`), yeni `TALAŞ` logosu, ortak kesim motoru, temas-tabanlı talaş ve `Re4–La4–Fa♯4–Re5` ses kimliği doğrulandı. Mevcut yerel kayıtlar ve 25 bölüm / 21 model eksiksiz korundu.
