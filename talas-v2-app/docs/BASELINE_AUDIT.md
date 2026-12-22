# TALAŞ 2.0 — Aşama 0 & Aşama 1: Salt Okunur Ürün Denetimi (`BASELINE_AUDIT.md`)

**Tarih:** 22 Aralık 2026  
**Marka Anayasası Kaynağı:** `public/assets/aistudio/01_BRAND_DNA_f8d8876a.md`  
**Ana Komut Kaynağı:** `public/assets/aistudio/02_AI_STUDIO_BUILD_c3884aad.md`  
**Sabit Logo:** `public/assets/aistudio/TALAS_Logo_459fa788.png` (`1774 × 887 px`, 2:1 oran — yeniden çizilmeyecek)

---

## 1. Kaynak Erişim Durumu (Dürüst Durum Raporu)

| Kaynak | Durum | Doğrulanan Kapsam / Eksik |
|---|---|---|
| **Canlı TALAŞ V4 (`https://emreunlenen.com/talas/`)** | **ERİŞİLDİ (`v=8b869dd`)** | Tüm 58 çalışan JS/CSS modülü doğrulandı (`cekirdek/sahne3d.js`, `final/kesim/kesim_butce.js`, `cekirdek/ses.js`, `cekirdek/sesli_usta.js`, `pdf/studyo.js`, `final/ai/analiz.js`, `sosyal/pano.js` dahil). |
| **Yerel AI Studio 54 Kategori / 108 Cihaz Projesi** | **ERİŞİLDİ (Tam)** | 9 ana kategori, 54 alt kategori, **108/108 bağımsız ürün HTML sayfası** (toplam 172 HTML), 108 Flow prompt JSON, 3B prosedürel makine kütüphanesi doğrulandı. |
| **GitHub Deposu (`emreunlenen-rgb/talas`)** | **ERİŞİM YOK (404 / Private)** | `AGENTS.md`, `README.md`, commit geçmişi ve otomatik test dosyaları okunamadı. |
| **Google Drive (`TALAŞ AI Studio`)** | **ERİŞİM YOK (Özel Drive)** | AI Studio geliştirme ortamı kullanıcının özel Google Drive'ını doğrudan okuyamaz. |
| **Canlı Yayın (`emreunlenen.com/talas/`)** | **HENÜZ GÜNCELLENMEDİ** | Yeni sürüm yalnızca AI Studio önizlemesinde çalışır; Aşama 2 görsel onayı ve Aşama 7 kalite kapısı geçilmeden canlıya taşınmayacaktır. |

---

## 2. Özellik & Modül Envanteri (`KEEP / MERGE / CONTEXTUALIZE / REMOVE_DUPLICATE / FIX`)

| Modül / Özellik | Kaynak | Karar | Gerekçe & Entegrasyon Notu |
|---|---|---|---|
| **Özgün `TALAS_Logo.png`** | Marka 2.0 | **FIX (Zorunlu Ekleme)** | Şu anki header'da metin/ikon yer alıyor; sabit `TALAS_Logo.png` 96 / 160 / 320 px okunabilirlik testleriyle eklenecek. |
| **54 Kategori / 108 Ürün 3B Cihaz Akademisi** | AI Studio | **KEEP & MERGE** | 108 ürün sayfası ve 3B etkileşimli stüdyo mevcut; ortak ürün şemasına (`categoryId`, `productId`, güvenlik kaynağı, fiyat tarihi/kaynağı, eğitim bağlantısı) taşınacak. |
| **Bana Öğret (5 Parkur × 5 Kademe + İnteraktif Dersler)** | Canlı V4 (`bolumler.js`, `ogren/*`) | **KEEP & MERGE** | 25 görev + `ogren/dersler.js` (ahşap türleri, lif yönü, kesit, yüz) tek "Öğren" akışında birleştirilecek; proje kimliğiyle bağlanacak. |
| **Mobilya Kütüphanesi (13 Mimari Plan)** | Canlı V4 (`kutuphane/katalog.js`) | **KEEP & MERGE** | 13 model + editoryal revizyon / sürüm / alet alternatifi / 3B prova bağlantısı ile tek Kütüphane kaydına bağlanacak. |
| **3B Kesim & Talaş Motoru (`animateSawPass` / `burstSawdust` / X-Ray)** | Canlı V4 (`cekirdek/sahne3d.js`) | **KEEP & PORT** | Canlı sitede **var ve çalışıyor** (1.122 satır). TALAŞ v2 React/Three.js mimarisine henüz aktarılmadı — Aşama 6'da tüm ürünlere ortak kesim motoru olarak taşınacak. |
| **Deterministik Kesim & Bütçe Motoru** | Canlı V4 (`final/kesim/kesim_butce.js`) | **KEEP & PORT** | 1.842 satırlık deterministik fiyat defteri, kenar bandı, dış kaynak işçilik ve fire hesabı doğrulandı. AI tasarım yardımcısını doğrulama katmanı olarak kullanılacak. |
| **PDF & Fotoğraf Ölçü Stüdyosu + AI Analiz Güvenliği** | Canlı V4 (`pdf/studyo.js`, `final/ai/analiz.js`) | **KEEP & UPGRADE** | Metadata temizliği (`stripImageMetadata`), kullanıcı ölçü onayı ve prompt-injection koruması canlı kodda mevcut. Aşama 5'te gerçek sunucu tarafı Gemini API proxy ile bağlanacak. |
| **Sonik Kimlik (`ses.js`) & Sesli Dijital Usta (`sesli_usta.js`)** | Canlı V4 | **KEEP & REFINE** | WebAudio ahşap oda IR + Türkçe sesli tutor mevcut. Marka 2.0 sonik şemasına (marimba Re4–La4–Fa#4–Re5, 2 woodblock güvenlik, sessiz eşdeğer) ve push-to-talk onay akışına uyarlanacak. |
| **Topluluk Panosu (`sosyal/pano.js`)** | Canlı V4 | **CONTEXTUALIZE** | Kişisel galeri, dijital/fiziksel ayrımı ve moderasyon/raporlama tasarlanacak; Demo Day kapsamını aşan sosyal özellikler açıkça backlog'a ayrılacak. |
| **Ustalık Defteri & 13 Eski `localStorage` Anahtarı** | Canlı V4 (`cekirdek/profil.js`) | **FIX & MIGRATE** | Mevcut v2 `talas.v2.ustalik.1` anahtarı canlı V4'ün 13 anahtarını (`talas.profil.1`, `talasDers` vb.) henüz içe aktarmıyor. Aşama 4'te sürümlü, geri alınabilir göç ve Firebase Auth/Firestore eklenecek. |
| **108 Bağımsız HTML Sayfası (`/kilavuzlar/...`)** | AI Studio | **KEEP (İzole Adaptör / Ortak Route)** | 108/108 ürün HTML'i doğrulandı. Ana uygulamada kör iframe kullanmadan ortak React + URL route (`#/cihaz/:slug`) ve bağımsız statik export birlikte sürdürülecek. |
| **Cihaz Görsel Doğruluğu & Statik Assetler** | AI Studio | **FIX (Şeffaf İşaretleme)** | 108 üründen 0 statik `.glb` ve yalnız 4 bireysel stüdyo fotoğrafı var; 104 ürün prosedürel 3B + fotoğraf eşleştirme kullanıyor. Doğrulanmamış özellikler/fiyatlar açıkça etiketlenecek. |
| **Tekrarlayan Kartlar / Yoğun Bilgi Blokları** | Mevcut v2 UI | **REMOVE_DUPLICATE** | Aşama 2 görsel yön seçimiyle sadeleştirilecek: bir ekran, bir soru, bir baskın eylem; 3B sahne odakta. |

---

## 3. Baseline Build & Teknik Doğrulama

- **Yerel v2 Build (`npm run build`):** `PASS` (`dist/` temiz derlendi, `base: './'` ile `/talas/` uyumlu).
- **Yerel v2 TypeScript (`tsc --noEmit`):** `PASS` (0 hata).
- **108 Ürün Sayfası Doğrulaması:** `PASS` (`108` bireysel ürün HTML + `54` alt kategori + `9` ana kategori + `1` kök = `172` HTML, `108` Flow prompt JSON).
- **Eksik Erişimler:** `emreunlenen-rgb/talas` (Private) ve Google Drive (`TALAŞ AI Studio`) henüz okunmadı.

---

## 4. Sonraki Zorunlu Kapı: Aşama 2 — Görsel Yön Seçimi

Aşama 2 kapsamında, sabit `TALAS_Logo.png` korunarak gerçek TALAŞ verileriyle **3 yüksek kaliteli görsel yön alternatifi** (`A: Doğal Atölye / Editoryal`, `B: Çağdaş Teknik Minimalizm`, `C: Özgün Yenilikçi Yön`) etkileşimli prototip olarak hazırlanıp kurucu onayına sunulacaktır.
