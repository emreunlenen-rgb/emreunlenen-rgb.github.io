# Paket 08 · Süre Simülasyonu ve Gerçek Zaman Kaydı — Teslim Notu

## Oluşturulan Dosyalar
- `final/zaman/zaman_motoru.js` — `window.TALAS.final.zaman` modülü (klasik non-ESM tarayıcı betiği)
- `final/zaman/test_08.js` — `window.TALAS.final.tests.p08()` doğrulama test paketi
- `final/zaman/TESLIM.md` — teslim özeti

## Uygulanan Özellikler

### 1. Kaynak Takvimli DAG Süre Motoru ve Mod Karşılaştırması (`TALAS.pdf.sureMotoru` Sarmalı)
- **Çift mod karşılaştırması (`compareModes(project)`)**: Aynı `TALAS.final.sozlesme` `Project` nesnesi üzerinde `kutu_montaji` (hazır montaj) ile `sifirdan_uretim` (sıfırdan üretim) modlarını 3 senaryo boyunca yan yana çalıştırır; süre farkı, işçilik farkı, tasarruf yüzdesi ve özet metni üretir. Operasyonları boş olan raf projelerinde `TALAS.pdf.sureMotoru.buildShelfSteps` sarmalanır; `toSureMotoruStep`, `fromSureMotoruStep` ve `runLegacySureMotoru` ile geriye dönük tam uyumluluk sağlanır.
- **6 ayrı zaman kategorisi (`breakdown`)**:
  - `setupMin` — kurulum (parti başına **yalnızca bir kez** sayılır; parça adediyle çarpılmaz)
  - `laborMin` — aktif işçilik (`kişi-dakika`)
  - `machineMin` — makine kullanım süresi
  - `passiveWaitMin` — pasif bekleme (tutkal/yüzey kürü; bekleme sırasında bağımsız aktif işler paralel yürütülür)
  - `reworkMin` — tekrar / düzeltme süresi
  - `outsourcedMin` — dış hizmet bekleme / teslim süresi
- **3 senaryo (`iyimser`: 0.8×, `tipik`: 1.0×, `temkinli`: 1.35×)**: Kimyasal tutkal ve yüzey kür süreleri (`passiveMin`) iyimser senaryoda **asla kısaltılmaz** (`passiveFactor = 1.0`).
- **Darboğaz, kritik zincir ve tam sayı zaman çubukları**: `darbogaz`, `kritikZincir` / `kritikZincirIds` ve tüm zaman çubukları (`timeline[]`) ondalık karmaşası olmadan tam sayı dakika cinsinden üretilir.
- **Bilinmeyen süre kuralı (`null` / `undefined` asla `0` sayılmaz)**: Süresi bilinmeyen işlemler `missing: true`, `durationMin: null` olarak işaretlenir; çıktı `knownTotalMin`, `missingTimeOps[]`, `hasMissingDurations: true` ve `elapsedMin: null` döndürür.

### 2. Gerçek Kronometre ve Tahmin-Gerçekleşen Kaydı
- **`createStopwatch()`**: `start`, `pause`, `resume`, `stop`, `reset`, `getState` ve `stopAndRecord` arayüzleriyle çalışır; tüm duraklatma aralıklarını (`pauseIntervals[]`) aktif süreden tamamen hariç tutar (duraklatma hâlindeyken `stop()` çağrılması dâhil).
- **`recordActualDuration(project, opId, actualMin, pausedMin)`**: Gerçekleşen süreyi tahmin edilen süreyle karşılaştırır (`diffMin`, `ratio`, Türkçe `note`), kayıtları `project.timeline.actualLogs[]` ve `project.timeline.actualSummary` altında saklar ve yeniden simülasyonlarda bu kayıtları korur.

## Test Özeti (`window.TALAS.final.tests.p08`)
- Başarılı test sayısı: **40 / 40** (`failedCount: 0`)
- Kanonik paralel süre testi doğrulandı: `10 dk` hazırlık + paralel (`30 dk` pasif bekleme & `15 dk` bağımsız aktif iş) + `5 dk` son kontrol = **tam `30 kişi-dakika` işçilik ve `45 dk` geçen süre** (`60 dk` değil).
