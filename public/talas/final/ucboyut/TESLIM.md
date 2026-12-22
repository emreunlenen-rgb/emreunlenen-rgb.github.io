# Paket 05 · 3D Tasarım ve Dijital Montaj — Teslim Notu

## Oluşturulan Dosyalar
- `final/ucboyut/ucboyut.js` — `window.TALAS.final.ucboyut` modülü (klasik non-ESM tarayıcı betiği)
- `final/ucboyut/test_05.js` — `window.TALAS.final.tests.p05()` doğrulama test paketi
- `final/ucboyut/TESLIM.md` — teslim özeti

## Uygulanan Özellikler

### 1. Dijital Montaj ve 3D Kontrolcü (`createController(sceneApi, project, opts)`)
- Mevcut `TALAS.sahne3d` API'sini sarmalar; WebGL yoksa veya düşük donanım / `null` sahne verilirse `createFallbackSceneAdapter()` üzerinden hatasız 2D/yedek modda çalışır.
- Tüm 6 ürün şablonunu (`raf`, `kutu`, `cerceve`, `cekmece`, `masa`, `tezgah` — "Atölyemi kuruyorum" çalışma tezgâhı dâhil) mm hassasiyetinde dijital montaj düğümlerine açar (`buildAssemblyLayout`).
- Parça etkileşimleri ve durum yönetimi:
  - `selectPart(partId)` — parça/örnek seçimi ve vurgulama
  - `isolatePart(partId | null)` — diğer parçaları soluklaştırma (`dim`) veya gizleme (`hide`) ve `null` ile geri yükleme
  - `movePart(partId, dx, dy, dz)` ve `rotatePart(partId, drx, dry, drz)` — çok adımlı **Undo yığını (`undo()`)** ve tam **Sıfırlama (`reset()`)**
  - `setExploded(factor0to1)` — `0..1` aralığında pürüzsüz patlatılmış görünüm
  - `stepForward()` / `stepBack()` / `setAssemblyStep(idx)` — proje parçaları ve `operations[]` adımlarına bağlı montaj sırası oynatma
  - `toggleDimensionLines(on)` — 3D ölçü çizgileri ve etiketleri
  - `toggleReferenceFace(on)` — her parçanın `localFaces.refFace` referans yüzünü vurgulama
- Kamera önayarları (`setCameraPreset('on' | 'arka' | 'ust' | 'yakin_bosluk' | 'izometrik')`) ve mobil/dokunmatik ekran güvenlik yardımcısı (`getViewportSafety`).

### 2. Veri Güdümlü Donanım İşaretleme (`buildHardwareMarkers(project)`)
- Yalnızca `project.joints`, `project.parts[].holes` ve `project.tools` içindeki açık donanım kayıtlarını (ray, kavela, vida, cıvata, menteşe, minifiks, geçme kanalı) üretir; veri yoksa **sıfır** uydurma donanım döndürür.
- Doğrulanmamış veya varsayım olan her donanım işareti açıkça `representative: true` ve `label: 'Temsili donanım — doğrulanmamış'` ile damgalanır.

### 3. Görsel Hata Açıklamaları (`explainVisualErrors(project, opts)`)
- 4 temel atölye hatası için Türkçe açıklama, düzeltme önerisi ve 3D etiket çapası üretir:
  - `delik_hiza` (delik hizalama / derinlik sapması)
  - `kesim_tarafi` (kerf / bıçak payının net parça tarafına alınması)
  - `kuru_prova` (kuru prova çakışma / sıkışma hatası)
  - `aciklik_hatasi` (kalınlık veya ray boşluğu değişiminden doğan açıklık hatası)

### 4. Özel `18 → 16 mm` Raf Boşluk Yakın Çekimi (`inspectThicknessChangeGap(project, oldShelfLenMm = 762)`)
- `800 mm` dış genişlikte yan panel `18 → 16 mm` değiştiğinde iç açıklığı `768 mm`, nominal `2 mm` boşlukla yeni raf boyunu `766 mm`, eski `762 mm` raf ile toplam boşluğu `6 mm` (`3 mm`/yan) ve **ekstra boşluğu tam `+4 mm` (`+2 mm`/yan)** olarak hesaplar.
- `focusCloseUpGap()` ile kamerayı `'yakin_bosluk'` önayarına odaklar ve 3D boşluk blokları ile görsel etiketleri ekler.

### 5. Görsel Temsilden Ayrılmış Matematiksel AABB Çarpışma Denetimi ve Bellek Temizliği
- `checkCollisions(project)` / `ctrl.checkCollisions()` yalnızca `parts[].netSizeMm` + `transform` üzerinde saf matematiksel AABB denetimi yapar (`method: 'matematiksel_aabb'`, `visualOnly: false`); WebGL veya sahne kurulumuna bağımlı değildir.
- `dispose()` sahneyi, etiketleri, dahili kaynakları ve kontrolcü durumunu temizler; tekrar çağrıda güvenlidir (idempotent).

## Doğrulama Sonucu
- Headless Chrome üzerinde `window.TALAS.final.tests.p05()` çalıştırıldı: **55 / 55 test geçti (0 hata)** (hem `geometri.js` + gerçek `cekirdek/sahne3d.js` yedek modu ile hem de bağımsız olarak doğrulandı).
