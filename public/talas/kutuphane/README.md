# TALAŞ · Ahşap Masa, Sandalye ve Tabure Kütüphanesi

Bu klasör, **IKEA’nın ahşap (masif çam, kayın, akasya, huş/dişbudak) masa, sandalye ve tabure** modellerine ait doğrulanmış ürün kodlarını, resmi ölçülerini (`mm`), resmi `ikea.com.tr` bağlantılarını ve TALAŞ için hazırlanmış özgün marangozluk eğitim kılavuzlarını içerir.

> **Telif Hakkı ve Resmi PDF Notu:** Resmi IKEA montaj PDF belgeleri telif haklarıyla korunduğundan bu depoda kopyalanıp yeniden dağıtılmaz. Her kayıtta yer alan resmi `ikea.com.tr` bağlantısından güncel PDF kılavuzunu indirip doğrudan TALAŞ içindeki **PDF Atölye Stüdyosu**’na yükleyebilir veya yerelde `kutuphane/resmi_pdf/` klasöründe kendi arşivin olarak saklayabilirsin.

## Klasör Yapısı

- `katalog.json` — Makine okunur tam katalog (12 model: 4 masa, 4 sandalye, 4 tabure).
- `katalog.js` — TALAŞ web uygulamasının çevrimdışı (`file://`) okuduğu katalog modülü.
- `kilavuzlar/masalar/` — `ingo.md`, `jokkmokk_masa.md`, `lisabo.md`, `skogsta.md`
- `kilavuzlar/sandalyeler/` — `stefan.md`, `ivar_sandalye.md`, `ingolf_sandalye.md`, `jokkmokk_sandalye.md`
- `kilavuzlar/tabureler/` — `bekvam.md`, `oddvar.md`, `ingolf_tabure.md`, `kyrre.md`
- `resmi_pdf/` — *(İsteğe bağlı)* Kendi indirdiğin resmi PDF montaj kılavuzlarını saklayabileceğin yerel dizin.

## Modeller Özeti

| Kategori | Model | Ürün Kodu | Ölçüler (mm) | Ahşap |
|---|---|---|---|---|
| Masa | INGO | `146.300.09` | `1200 × 750 × 730` | Masif çam |
| Masa | JOKKMOKK | `502.111.04` | `1180 × 740 × 740` | Masif çam (antika vernik) |
| Masa | LISABO | `702.943.39` | `1400 × 780 × 740` | Dişbudak kaplama + masif huş |
| Masa | SKOGSTA | `704.192.64` | `2350 × 1000 × 730` | Masif akasya |
| Sandalye | STEFAN | `903.392.33` | `420 × 490 × 900` (oturma `450`) | Masif çam / sert ağaç |
| Sandalye | IVAR | `902.639.02` | `410 × 500 × 950` (oturma `450`) | Masif çam |
| Sandalye | INGOLF | `701.032.50` | `430 × 520 × 910` (oturma `440`) | Masif ahşap |
| Sandalye | JOKKMOKK | `502.111.04` | `410 × 470 × 900` (oturma `440`) | Masif çam |
| Tabure | BEKVÄM | `601.788.87` | `430 × 390 × 500` | Masif kayın |
| Tabure | ODDVAR | `202.493.30` | `320 × 320 × 450` | Masif çam |
| Tabure | INGOLF | `402.485.27` | `400 × 300 × 450` | Masif ahşap |
| Tabure | KYRRE | `604.169.25` | `420 × 380 × 450` (oturma `Ø340`) | Bükülmüş huş kontrplak |
