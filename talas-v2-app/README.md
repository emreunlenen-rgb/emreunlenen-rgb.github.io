# TALAŞ v2 — Ustalık Defteri & İnteraktif 3B Atölye Akademisi

**TALAŞ v2 (`talas-v2`)**, mevcut `emreunlenen.com/talas` ("TALAŞ · Ustalık defteri — İlk kesimden önce") platformunun tüm pedagojik içeriklerini ve marka değerlerini koruyarak yeni İskandinav endüstriyel tasarım sisteminde birleştirir:

- **Öğren (5 Ustalık Parkuru · 25 Görev):** Duvar Rafı (Kerf), Kalem Kutusu (Kavela & Kör Delik), Resim Çerçevesi (45° Gönye & Çapraz), Çekmece Modülü (Ray Payı) ve Çalışma Masası (Kayıt & Ayak Montajı) — 5 zorluk kademesi (`Başlangıç` → `Profesyonel`).
- **3B Kılavuzlar (9 Kategori · 54 Cihaz Türü · 108 Model):** Her cihaz türü için özgün 3B PBR model, canlı çalışma animasyonu, ses sentezi, 20 oyunlaştırılmış görev ve `kilavuzlar/` altında 172 bağımsız HTML sayfası.
- **Mobilya Kütüphanesi (13 Mimari İmalat Planı):** Masa, sandalye, tabure ve masif kanepe modelleri için gerçek zamanlı 3B önizleme, milimetrik kesim listesi, gönye açıları, donanım ve montaj adımları.
- **Atölye Çalışma Masası:** Gerçek m³ kereste & bütçe motoru, 2D levha pafta kesim optimizasyonu, birleşik 5 rütbeli Ustalık Defteri (`Çırak` → `Profesyonel Tasarımcı`) ve JSON yedekleme.

## `emreunlenen.com/talas/` Alt Klasöründe Yayınlama

Proje `vite.config.ts` içinde `base: './'` ile yapılandırılmıştır; `npm run build` çalıştırıldığında `dist/` klasörüne tüm görseller ve 172 bağımsız HTML sayfası (`dist/kilavuzlar/`) otomatik kopyalanır:

```bash
npm install
npm run build
```

Üretilen `dist/` klasörünün içeriğini `emreunlenen.com/talas/` altına (veya GitHub Pages `talas-v2` reposuna) doğrudan yayınlayabilirsiniz.
