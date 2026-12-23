# TALAŞ — Design 2.0 | Test Matrisi (`TALAS_TEST_MATRIX.md`)

**Tarih:** 2026-12-20  
**Test Ortamı:** Yerel doğrulama sunucusu (`http://127.0.0.1:8765/`), dal `feat/talas-design-2`

| # | Özellik / Alan | Senaryo | Beklenen | Gerçekleşen | Durum | Kanıt | Önem |
|---|---|---|---|---|---|---|---|
| 1 | Otomatik Regresyon (`kontrol.html`) | 25 bölüm + PDF + Final 12 Paket + Tezgâhlar + Defter + Sesli Usta + Design 2.0 | `PASS_V1_ALL`, 0 konsol hatası | `PASS_V1_ALL` (458/458 kontrol geçti), 0 hata | **PASS** | `kontrol.html` DOM & konsol | P0 |
| 2 | 3 Temel Navigasyon | Ana sayfa üst menü kontrolü (`1440×900`) | 3 temel alan (`Öğren`, `Keşfet`, `Atölye`) + `?` + `Profil` | `.d2-nav-core`: 3 düğme (`Öğren`, `Keşfet`, `Atölye`) + `#nav-help` + `#nav-profile` | **PASS** | `after_home_1440.png` | P0 |
| 3 | Tek Baskın CTA & Devam Et | İlk açılış ve tezgâh sonrası ana sayfa | İlk açılışta `Üretime başla`, aktif tezgâh varsa `Kaldığın yerden devam et →` | İki durum da doğrulandı (`#home-primary-cta`) | **PASS** | DOM & ekran görüntüsü | P1 |
| 4 | Etkileşimli 5 Adımlı Intro | İlk açılışta otomatik açılma, Adım 3 klavye birleşim, Adım 4 güvenlik, Atla, `?` ile tekrar açma | 5 adım, zaman aşımı yok, `talas.intro.v2` kaydı, veri kaybı yok | Adım 1→2→3 (`✓ Birleşim tamamlandı!`)→4→Atla ve `?`→Tekrar İzle doğrulandı | **PASS** | `kontrol.html` C7 + Chrome | P0 |
| 5 | 3B Araç Çubuğu Sadeleştirme | Duvar Rafı 3B Tezgâh (`1440×900`) | `.ws-cams` görünür kontrol sayısında ≥%40 azalma, tek satır üst çubuk | `15 → 5` görünür kontrol (**-%67**), tek satır (`67 px`), `⚙ Araçlar ▾` açılır menüsü eksiksiz | **PASS** | `baseline_ws_1440.png` vs `after_ws_1440.png` | P1 |
| 6 | Birleştirilmiş `Keşfet` | `Keşfet` → Mobilya Kütüphanesi (21) ↔ Usta Vitrini (12 kart + 2 sütunlu modal + Escape) | Tek sekme çubuğu, tüm kart ve modal akışları çalışır | 21 model + 12 vitrin kartı + modal + Escape kapanışı doğrulandı | **PASS** | Chrome E2E | P0 |
| 7 | Birleştirilmiş `Atölye` | `Atölye` → Tab 1 `🛠 Ustanın Defteri` + `🏭 Oda Planı & Tezgâhlar` | Boş 5 adımlı asistan + tüm 8 atölye sekmesi erişilebilir | `#defter-asistan-root` ve tüm 8 sekme doğrulandı | **PASS** | Chrome E2E | P0 |
| 8 | Erişilebilirlik (WCAG 2.2 AA) | Skip link, tek tuş kısayol anahtarı, odak halkası, yüksek kontrast / reduced-motion, güvenlik uyarısı | `a.skip-link` var, `#chk-single-shortcuts` var, güvenlik notu görünür | Tüm kriterler DOM ve CSS’de doğrulandı | **PASS** | `tasarim2.css`, `index.html`, Chrome | P0 |
| 9 | Responsive Reflow | `320×568`, `390×844`, `768×1024`, `1024×768`, `1440×900` | Yatay taşma `0 px` (`overflowX: false`), ana akışlar erişilebilir | 5 çözünürlüğün tamamında `overflowX: false`; `390/768/1024/1440`’te aksiyon çubuğu doğrudan görünür; `320×568` için mobil görünüm düğmesi + sıkılaştırılmış CSS eklendi | **PASS** | `after_home_320.png`, `after_ws_320.png` | P1 |
| 10 | Güvenlik & Ağ Bütünlüğü | Konsol/ağ denetimi, API anahtarı sızıntısı, canlıda `localhost` çağrısı yok | 0 JS hatası, 0 ağ hatası, gizli anahtar yok | 0 konsol hatası, 0 başarısız istek, gizli anahtar/sızıntı yok | **PASS** | Chrome ağ/konsol kaydı | P0 |
| 11 | Gerçek Ekran Okuyucu (NVDA/VoiceOver) | Masaüstü ekran okuyucu ile canlı seslendirme | NVDA/VoiceOver ile tarama | Otomatik ortamda fiziksel NVDA/VoiceOver kurulu değil; semantik ARIA/landmark/`aria-live` DOM’da doğrulandı | **NOT_RUN** | Manuel test gerekli | P2 |
| 12 | WebGL Kapalı / Çevrimdışı Ağ Kesintisi | WebGL devre dışı tarayıcı testi | Anlaşılır geri dönüş | Mevcut `sahne3d.js` hata yakalama korunuyor; ayrı WebGL-kapalı profilde koşturulmadı | **NOT_RUN** | Manuel test önerilir | P2 |
