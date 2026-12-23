# TALAŞ Design 2.0 — Orchestrator ve Skill Entegrasyon Yönergesi

Bu belge, proje kökündeki yeniden kullanılabilir [product-design-experience](file:///c:/Users/Emre/Desktop/Talaş/TALAS-Antigravity-v03/Talas-Antigravity/.agent/skills/product-design-experience/SKILL.md) skill’inin **TALAŞ** geliştirme ve yayın döngüsüne nasıl bağlandığını tanımlar.

## Keşif ve Etkinleştirme

- Antigravity çalışma alanı keşif kuralı (`.agent/skills/*/SKILL.md`) üzerinden skill otomatik olarak keşfedilir.
- Herhangi bir UI/UX değişikliği, yeni ekran veya yayın öncesi kontrolde skill doğrudan etkinleştirilir.

## TALAŞ’a Özgü Tasarım ve Güvenlik Kuralları

1. **Kimlik ve Sıcaklık:** TALAŞ’ın kökenindeki marangoz atölyesi merakı sakin, davetkâr İskandinav ahşap paletiyle (`#F5F2EC`, `#EAE4DA`, `#292824`, `#805B3D`, `#2E4B3E`, `#52634F`) yansıtılır; arayüz uzun hikâyelerle doldurulmaz.
2. **3 Temel Alan Mimarisi:** Üst gezinme **Öğren · Keşfet · Atölye** + kompakt **Yardım (`?`)** ve **Profil** alanından oluşur. Mevcut tüm benzersiz işlevler (5 başlangıç modeli / 25 bölüm, 21 kütüphane/tezgâh modeli, Usta Vitrini, 6000×4000 Oda Planı, 2D Pafta, m³ Maliyet, Alet Eğitimi, Ustanın Defteri 5 adımlı asistan, Sesli Usta, JSON yedekleme) %100 korunur.
3. **Fiziksel Atölye Güvenliği:** Elektrikli el aleti güvenlik uyarıları, KKD listeleri ve *"Eğitim amaçlı simülasyondur; gerçek alet kullanımı için yeterlilik belgesi yerine geçmez"* uyarısı intro atlansa dahi ilgili tezgâh adımlarında görünür kalır.
4. **Sürüm ve Veri Koruma:** Mevcut `talas.akademi.*`, `talas.profil.1`, `talas.pano.1`, `talas.final.projeler.1`, `talas.tezgah_atolye.1` kayıt anahtarları asla bozulmaz; yeni intro tercihi ayrı sürümlü anahtarda (`talas.intro.v2`) saklanır.
5. **Yayın Kapısı (GO / NO-GO):** Her teslimde `kontrol.html` otomatik regresyon paketi + tarayıcı UI/UX, erişilebilirlik (`320/390/768/1024/1440 px`, klavye, kontrast) ve güvenlik kontrolleri tamamlanmadan `GO` verilmez; canlı üretim yayını (`emreunlenen.com/talas`) yalnız kullanıcı onayıyla yapılır.
