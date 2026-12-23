# Paket 07 · Kesim Planı, Fire ve Bütçe — Teslim Notu

## Oluşturulan Dosyalar
- `final/kesim/kesim_butce.js` — `window.TALAS.final.kesim` modülü (klasik non-ESM tarayıcı betiği)
- `final/kesim/test_07.js` — `window.TALAS.final.tests.p07()` doğrulama test paketi
- `final/kesim/TESLIM.md` — teslim özeti

## Uygulanan Özellikler

### 1. Kapsamlı BOM Üreticisi (`buildBomFromProject(project, routeResult)`)
- `project.parts[]`, `project.joints[]`, `project.operations[]` ve `routeResult` üzerinden şu yapılandırılmış listeleri üretir:
  - `panels[]`: Kontrplak, MDF, suntalam vb. levha parçaları (net alan, yüzey alanı, hacim, kenar bandı)
  - `lumber[]`: Masif ayak, kayıt, çıta vb. doğrusal boy parçaları
  - `hardware[]`: Kavela, gövde cıvatası, vida, L braket, minifiks, teleskopik ray, menteşe, duvar dübeli
  - `consumables[]`: D3 PVA tutkal, zımpara, doğal ahşap yağı/yüzey işlem (`m²`), kenar bandı (`m`)
  - `outsourcedServices[]`: `routeResult` içinde `disarida_hazirlat` olarak işaretlenen işlemler (ör. `op-tz-1` panel ebatlama)

### 2. 1D Boy Kesim Yerleşimi (`plan1D(lengthsMm, opts)`)
- `stockLengthMm`, `kerfMm`, `endTrimMm` ve mevcut `offcutsMm[]` (etkinleştirildiğinde önce mevcut artıkları yeniden kullanır) parametrelerini hesaplar.
- Regresyon doğrulaması: `1250 mm` stokta iki adet `550 mm` parça ve iki adet `3 mm` bıçak izi (kerf) → `1250 - 2×550 - 2×3 = 144 mm` artık.
- Açık sezgisel etiketleme: `algorithm: 'sezgisel_ffd'`, `isGuaranteedOptimal: false`, `label: 'Sezgisel yerleşim (garantili optimum değildir)'`.

### 3. 2D Levha Kesim Yerleşimi (`plan2D(panelParts, opts)`)
- `sheetW`, `sheetH`, `kerfMm`, `trimMm`, `grainLock` (lif yönü kilidi), `allowRotate` (90° dönme izni) ve mevcut `offcuts[]` artık plakalarını destekler.
- Yüklü olduğunda `cekirdek/pafta.js` giyotin şerit motorunu sarar, bağımsız çalışmada eşdeğer yerleşik giyotin şerit motorunu kullanır; ölçüsü eksik parçaları atlar (asla sahte ölçü uydurmaz).
- Açık sezgisel etiketleme: `algorithm: 'sezgisel_serit'`, `isGuaranteedOptimal: false`, `label: 'Sezgisel 2D yerleşim (garantili optimum değildir)'`.

### 4. Şeffaf Düzenlenebilir Bütçe ve Fiyat Defteri (`calculateBudget(project, opts)`)
- Her fiyat girdisi `{ value, unit, currency, updatedAt, userSource }` alanlarını taşır (`TRY`, `EUR`, `m3`, `plaka`, `adet`, `cift`, `m2`, `m`, `islem`, `kit`) ve `setPriceEntry` / `getPriceEntry` / `createPriceBook` ile düzenlenebilir.
- **Kesin Kural (Eksik Fiyat ASLA 0 Sayılmaz)**: `null`, `undefined`, boş değer veya döviz kuru eksik fiyatlar asla `0` olarak toplanmaz; `knownSubtotalTry`, `missingPriceItems[]`, `isComplete: missingPriceItems.length === 0` ve `totalTry` (`isComplete ? knownSubtotalTry : null`) ayrı ayrı raporlanır.
- **Kendi Üretimi (`diyCost`) vs Hazır Montaj (`readyAssemblyCost`) Ayrımı**: Aynı proje üzerinde `diyCost` (malzeme + donanım + sarf + dış hizmet) ile `readyAssemblyCost` (hazır kit + montaj donanımı) birbirine karıştırılmadan ayrı hesaplanır.
- **Canlı Güncelleme**: Ölçü veya kalınlık değiştiğinde (ör. `18 → 16 mm`) hacim (`netVolumeM3`, `grossVolumeM3`) ve maliyet anlık güncellenir.

## Test Sonuçları
- `window.TALAS.final.tests.p07()` headless Edge üzerinde hem tam (`cekirdek/maliyet.js` + `cekirdek/pafta.js` ile) hem bağımsız modda çalıştırıldı: **26 / 26 geçti (0 hata)**.
