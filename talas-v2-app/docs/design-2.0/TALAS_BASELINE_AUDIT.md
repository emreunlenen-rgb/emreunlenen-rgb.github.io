# TALAŞ — Design 2.0 | Başlangıç Denetimi (`TALAS_BASELINE_AUDIT.md`)

**Tarih:** 2026-12-20  
**İncelenen Dal / Başlangıç Commit:** `main` (`86f55e9`) → çalışma dalı `feat/talas-design-2`  
**Çalışma Ortamı:** Saf statik HTML5 + Vanilla JS (klasik non-ESM `<script>`) + Three.js (`atolye/three.min.js`), paket yöneticisi/build adımı yok, yayın yolu `/talas/` (`emreunlenen.com/talas/`).

---

## 1. Başlangıç Ölçümleri (`http://127.0.0.1:8765/index.html`)

| Ekran & Viewport | Ölçüm | Başlangıç (Önce) | Gözlenen Sorun |
|---|---|---|---|
| **Ana Sayfa (`1440×900`)** | Üst navigasyon düğme sayısı | **6** (`Bana Öğret`, `Mobilya Kütüphanesi`, `Atölye Merkezi`, `Usta Vitrini`, `🛠 Ustanın Defteri`, `Profil`) | 3 temel alan hedefinin üzerinde; zihinsel yük yüksek |
| **Ana Sayfa (`1440×900`)** | `#app` içi görünür kontrol | **12** (11 düğme + 1 bağlantı; çıkış yapılınca giriş formu girdileri eklenir) | Birden fazla rakip CTA (Video, Kariyer, 5 kart, Kütüphane şeridi, Vitrin, Defter) |
| **Ana Sayfa (`1440×900`)** | Skip link (`a.skip-link`) | **0** (yok) | Klavye kullanıcıları her sayfada tüm üst menüyü geçmek zorunda |
| **Ana Sayfa (İlk açılış)** | Etkileşimli onboarding intro | **0** (yok) | İlk gelen kullanıcıya 45–60 sn yönlendirmeli başlangıç deneyimi yok |
| **Duvar Rafı 3B Tezgâh (`1440×900`)** | `.ws-topbar` görünür kontrol | **16** (15’i `.ws-cams` içinde; 2 satıra taşıyor) | Aşırı araç çubuğu kalabalığı; ikincil ayarlar birincil araçlarla aynı ağırlıkta |
| **Duvar Rafı 3B Tezgâh (`1440×900`)** | `.ws-aside` görünür kontrol | **17** (12 düğme + 3 girdi + 2 seçim) | Normal çalışma alanında kabul edilebilir ancak üst çubukla birleşince yoğun |
| **Mobil (`320×568`)** | Yatay taşma | `false` (`0 px`) | Yatay taşma yok ancak 16 düğmeli `.ws-topbar` dikey alanı tüketiyor |
| **Konsol & Ağ** | Hata sayısı | **0** JS hatası, **0** ağ hatası | Temiz başlangıç |

---

## 2. Özellik Envanteri ve Sınıflandırma Özeti

| Mevcut Özellik / Kontrol | Sınıflandırma | Gerekçe & Korunan Erişim Yolu |
|---|---|---|
| 5 Başlangıç Modeli / 25 Bölüm (`bolumler.js`, `atolyeler/*.js`) | `KEEP` | Çekirdek öğrenme deneyimi (`Öğren` ana alanı) |
| Mobilya Kütüphanesi (21 model, `kutuphane/`) + Usta Vitrini (`sosyal/pano.js`) | `MERGE` | `Keşfet` ana alanında iki temiz sekme (`Mobilya Kütüphanesi` \| `Usta Vitrini`) olarak birleştirildi |
| Atölye Merkezi (`oda`, `maliyet`, `pafta`, `egitim`, `aletler`, `ekipman`, `pdf`) + Ustanın Defteri (`defter_asistan.js`) | `MERGE` | `Atölye` ana alanında tek çatı altında toplandı (`Ustanın Defteri` ilk sekme) |
| Profil, TP, 5 Rütbe Merdiveni & JSON Yedekleme (`cekirdek/profil.js`) | `KEEP` | Üst çubukta kompakt `Profil` düğmesi; kayıtlı projeler & Vitrinim erişimi korunur |
| `.ws-cams` ikincil görünüm kontrolleri (`Etiketler`, `Rehber`, `Ahşap`, `Ses`, `Oku`, `↺`, `+`, `−`, `?`) | `CONTEXTUALIZE` | Tek `⚙ Görünüm & Araçlar ▾` açılır menüsünde toplandı; birincil 3B araçlar (`Kamera`, `Metre`, `Röntgen`, `Sesli Usta`) doğrudan görünür |
| Ana sayfa çift Kütüphane/Eğitim/Vitrin şeritleri | `REMOVE_DUPLICATE` / `CONTEXTUALIZE` | Üst menüdeki `Keşfet` ve `Atölye` ile çakışan tekrarlı bloklar sadeleştirildi; tanıtım videosu açılır/kapanır karta alındı |
| Skip link, tek tuş kısayol kapatma, 5 adımlı intro, WCAG 2.2 AA odak/kontrast/44px hedef | `FIX` | Yeni eklendi / güçlendirildi |
