# TALAŞ · Tezgâhlar ve Atölye Kaynakları Durum Raporu (`06-TEZGAHLAR-DURUM.md`)

**Tarih:** 20 Aralık 2026 · **Kaynak Talimat:** `05-TEZGAHLAR-VE-ATOLYE-CODEX.md`
**Kapsam** Antigravity geliştirmesi ve sonraki Codex doğrulaması. Fiziksel kurulum onayı kullanıcıya aittir.

---

## 1. Sürüm ve Değişen / Eklenen Dosyalar

- **Yeni Modüller (`Talas-Antigravity/tezgahlar/`):**
  - `tezgahlar/atolye_motoru.js` (`window.TALAS.tezgahlar.motor`) — `talas.tezgah_atolye.1` atölye hafızası, seçilebilir (opt-in) MATRIX STUDIO 6000×4000 mm örnek profili, 4 aşamalı yaşam döngüsü (`taslak → dijital_prova → yapimda → atolyemde_hazir`), oda sınırı/çakışma/doğrulanmamış fiziksel kontrol denetimi, otomatik istasyon önerisi, eşzamanlı iş çifte atama engeli, `TZ-08 → TT-02` & büyük masa sığma değerlendirici ve parametrik raf regresyonu.
  - `tezgahlar/modeller.js` (`window.TALAS.tezgahlar.modeller`) — 8 düzenlenebilir MATRIX istasyon modeli (`TZ-01..TZ-08`), özgün SVG önizlemeler, 8 farklı 3B Three.js istasyon geometrisi ve `TZ-08` üzerinde aynı ölçekte `TT-02` adım adım 3B provası.
  - `tezgahlar/oda_arayuz.js` (`window.TALAS.tezgahlar.odaUI`) — Sürükle/döndür/kilitle/geri al destekli 6000×4000 mm interaktif SVG oda planı, taban alanı + çalışma alanı ayrımı, canlı güvenlik denetimi ve istasyon yaşam döngüsü denetçisi.
  - `tezgahlar/test_tezgahlar.js` (`window.TALAS.tezgahlar.runTests`) — 42 maddelik bağımsız birim/entegrasyon testi.
- **Küçük Koordinatör Yamaları (önceki çalışmalar korunarak):**
  - `kutuphane/katalog.js`: 8 MATRIX modeli `ITEMS` listesine eklendi (toplam 21 özgün model: 13 mobilya + 8 tezgâh/istasyon).
  - `kutuphane/arayuz.js`: `Tezgâhlar & İstasyonlar (8)` kategori filtresi, 3B istasyon çizici, **✓ Gerçekte Kurdum** onay düğmesi, `TZ-08` hazır olduğunda `TT-02` içinde otomatik öneri kartı ve `TZ-08` üzerinde aynı ölçekte 3B tabure provası.
  - `cekirdek/profil.js`: Taşınabilir JSON profil yedeğine (`BACKUP_KEYS`) `talas.tezgah_atolye.1`, `talas.final.projeler.1` ve `talas.final.atolye.1` eklendi.
  - `cekirdek/uygulama.js`: Atölye Merkezi’ne `🏭 Oda Planı & Tezgâhlar` sekmesi eklendi.
  - `index.html`, `kontrol.html`, `test.js`: Yeni betikler ve 42 maddelik `tezgahlar` test grubu bağlandı (`sosyal/` klasörüne dokunulmadı).

---

## 2. Çalışan 8 MATRIX Modeli (`TZ-01..TZ-08`)

Her model düzenlenebilir parametrelere, ortak `P/A/K/D/G` parça listesine, uyumlu ekipman/eksik makine ölçüsü bilgisine, tahmini süre/maliyet hesabına ve 9 aşamalı 3B provaya sahiptir:

| Kod | Model | Taban (mm) | Durum & Özel Notlar |
|---|---|---|---|
| `TZ-01` | Gönye kesim istasyonu | 2400 × 700 | **Çalışan** — Gönye testere modeli ve `miterSawDeckHeightMm` bilinmiyor olarak işaretli; girildiğinde kanat/orta tabla kotu parametrik hesaplanır. |
| `TZ-02` | Modüler arka raf | 2000 × 500 | **Çalışan** — Kutu ölçülerine göre dikme/kat/raf boyu hesaplanır; depolama kaynağıdır. |
| `TZ-03` | İ03 elektronik tezgâhı | 1400 × 700 | **Çalışan** — MATRIX hedef yükseklik 900 mm; 18 mm çam + 18 mm huş üst tabla, 80×80 ayak, 50×100 kayıt, 18 mm çam alt tabla, kablo geçişi & kapak seçenekli. |
| `TZ-04` | Mobil tezgâh testere sehpası | 800 × 1200 | **Çalışan** — Bosch GTS 254 bağlantısı, tabla kotu, kilitli mobil taban ve çıkış desteği ayrı tanımlı. |
| `TZ-05` | Planya sehpası | 800 × 1050 | **Çalışan** — Einhell TC-SP 204/2 giriş/çıkış doğrultusu, parça boyu ve emiş alanı denetimli. |
| `TZ-06` | Toz emiş istasyonu | 650 × 650 | **Çalışan** — Scheppach DC500 park alanı, bağlantı noktaları ve hortum güzergâhı (destek kaynağı). |
| `TZ-07` | Freze ve el aletleri tezgâhı | 1450 × 650 | **Çalışan** — Bosch POF 1200 AE çalışma yüzeyi + Einhell akülü yassı freze/el planyası modülleri; üretici uyumu doğrulanmadan ters montaj (`routerMountVerified: false`) varsayılmaz. |
| `TZ-08` | Merkez montaj adası | 1800 × 850 | **Çalışan** — Değişken yükseklik, alt raf, işkence payı, sökülebilir modüller; mobilya montajının ana kaynağı (`TT-02` ile uçtan uca doğrulandı). |

- **Ek ekipman & geçici istasyonlar:** Japon Ryoba testere, Dasqua dijital kumpas, Hands minifix aparatı, matkap ve işkenceler bağımsız kullanılabilir + saklama yeri önerir; 2 geçici testere istasyonu (`gecici_testere_1`, `gecici_testere_2`) kalıcı `TZ-*` modellerden ayrı tutulur; kereste/kontrplak stokları `bilinmiyor` (`null`) olarak saklanır.

---

## 3. Gerçek Chrome Test Sonuçları (`http://127.0.0.1:8765/`)

- **`kontrol.html`:** **`PASS_V1_ALL`** — **441 üst kontrol + 487 Final 12 paket kontrolü + 42 Tezgâhlar/MATRIX kontrolü geçti, 0 başarısız, 0 JS/sayfa hatası.**
  - Doğrulanan Tezgâhlar senaryoları (`42/42`): 8 model düzenlenebilirlik & parametrik yayılım, oda dışına taşma & çakışma tespiti, doğrulanmamış kapı/malzeme/emiş/kılavuz kontrolleri varken `layoutSafe: false`, `TZ-01` eksik makine ölçüsü & `TZ-07` ters montaj kalkanı, `TZ-08` öz-bağımlılık/döngü engeli, eşzamanlı iş çifte atama engeli, dijital provanın `atolyemde_hazir` sayılmaması, `TZ-08` fiziksel onay → `TT-02` otomatik öneri (`"Tabure ve işkence alanı bu yüzeye sığıyor"`), `TM-04` (2000×900) sığmama gerekçesi + ürün ölçüsünün küçültülmemesi, `TZ-08` hazır durumunu geri almada bağlı projeleri uyarma (planı sessizce değiştirmeme), `800 / 18→16 / 762→766` raf hesabının `parametrik_hesap` (`attributedToAi: false`) etiketli olması, profil dışa/içe aktarım ve MATRIX örneğinin başka kullanıcı profillerine otomatik yazılmaması.
- **Canlı Masaüstü Chrome (`1440×900`):**
  - `Mobilya Kütüphanesi → Tezgâhlar & İstasyonlar (8)`: 8 model ve 8 özgün SVG önizleme doğrulandı.
  - `Atölye Merkezi → 🏭 Oda Planı & Tezgâhlar`: MATRIX STUDIO 6000×4000 mm interaktif SVG planı, taban/çalışma alanı ayrımı ve güvenlik denetimi doğrulandı.
  - `TZ-08 → TT-02` akışı: `TZ-08` 3B provada açılıp **✓ Gerçekte Kurdum** onaylandı → `TT-02` açıldığında önerilen istasyon kartı (`TZ-08 Merkez Montaj Adası · Tabure ve işkence alanı bu yüzeye sığıyor`) ve `TZ-08` üzerinde aynı ölçekte `TT-02` 3B provası doğrulandı (**0 JS/sayfa hatası**).

---

## 4. Bilinen Eksikler ve Sınırlamalar

1. **TT-02 ve TZ-08** Montaj adası artık zeminde. Varsayılan tezgâh ve yan destekler tam görünümde kapanır. Kesim ve ölçüm adımlarında geri gelir.
2. **Fiziksel doğrulama gerektiren alanlar:** Oda kapı açılımı, pencere/engel konumları, makine kılavuzu açıklıkları, toz emiş hortum güzergâhı, `TZ-01` gönye testere modeli ve `TZ-07` ters freze uyumu kullanıcı tarafından yerinde doğrulanmadığı için yerleşim kasıtlı olarak `"güvenli"` işaretlenmez.
3. **Tanıtım** YouTube oynatıcısı ve doğrudan bağlantı eklendi. Oynatma ağ ve video sahibinin izinlerine bağlı.

---

## 5. Chrome’da İzlenecek Kontrol Adımları (Kişisel Kayıt İçermeyen Örnek Akış)

1. Yerel sunucudan `http://127.0.0.1:8765/index.html` adresini aç.
2. **Mobilya Kütüphanesi → Tezgâhlar & İstasyonlar (8)** filtresini seç; `TZ-01..TZ-08` kartlarını incele.
3. **Atölye Merkezi → 🏭 Oda Planı & Tezgâhlar** sekmesinde **MATRIX STUDIO Örnek Profilini Yükle (6000×4000 mm)** düğmesine bas; bir istasyonu sürükle, döndür, kilitle ve **Önerilen Yerleşime Geri Al** seçeneğini dene.
4. `TZ-08 Merkez Montaj Adası` modelini 3B provada aç; **✓ Gerçekte Kurdum** demeden önce `TT-02 Üç Ayaklı Üçgen Tabure` sayfasında adanın hazır görünmediğini doğrula.
5. `TZ-08` sayfasında **✓ Gerçekte Kurdum** düğmesine bas, ardından `TT-02`’yi yeniden aç: sağ panelde **TZ-08 önerisi** ve 3B sahnede **adanın üzerinde aynı ölçekte `TT-02` provası** görünür.
6. Otomatik test kanıtı için `http://127.0.0.1:8765/kontrol.html` adresini aç (`PASS_V1_ALL` — 441 üst kontrol + 487 Final + 42 Tezgâhlar kontrolü).

## 6. Son kontrol

Edge üzerinde kontrol.html PASS_V1_ALL verdi. TT-02 ve TZ-08 provasında alt sınır 0, varsayılan tezgâh sayısı 0, ölçümde 1 ve dönüşte 0 olarak ölçüldü. Yüzey seçimi ve 40 dersin çizimleri kontrol edildi. Katalogda 21 ürün, 137 parça kalemi ve 52 sayfa şematik kesim föyü oluşturuldu. Beşli seride son artık 5 mm. Bu kontroller fiziksel üretim doğrulaması içermez.
