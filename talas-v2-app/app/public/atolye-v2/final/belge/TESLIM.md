# Paket 02 Teslim Notu · PDF, OCR ve Belge Kanıtları (`final/belge/`)

## 1. Oluşturulan Dosyalar

- `vendor/README.md`: Lisanslı yerel `vendor/ocr/` (Apache-2.0/MIT Tesseract.js + `tur.traineddata.gz` + `eng.traineddata.gz`) ve `vendor/pdfjs/` (`pdf.min.js`, `pdf.worker.min.js`) kurulum rehberi. `C:\Users\Emre\Desktop\TEMPO\NotaWeb\ocr` konumu çalışma alanı kum havuzu dışında olduğundan otomatik kopyalama yapılmadığı dürüstçe belirtilmiştir.
- `final/belge/belge_motoru.js`: Klasik non-ESM tarayıcı betiği; `window.TALAS.final.belge` altında `TALAS.pdf.okuyucu`, `TALAS.pdf.ocrAdaptor` (`TALAS.pdf.ocr` uyumlu) ve `TALAS.pdf.ayristirici` katmanlarını `TALAS.final.sozlesme` sözleşmesine sarar.
- `final/belge/test_02.js`: `window.TALAS.final.tests.p02()` otomatik test paketi (41 doğrulama).
- `final/belge/TESLIM.md`: Bu teslim notu.

## 2. Sağlanan Özellikler (`window.TALAS.final.belge`)

- **20 MB Dosya Sınırı ve Doğrulama:** `validateFile(file)` ve `loadDocument(file, opts)` >20 MB dosyaları bellek okumadan `FILE_TOO_LARGE` ile reddeder; yalnızca PDF ve desteklenen görüntü biçimlerini kabul eder.
- **Sayfa Kuyruğu, İptal, Yeniden Deneme ve Temizlik:** `processDocumentQueue(doc, opts)`, `retryPage(doc, pageNumber, opts)`, `cancel()`, `trackObjectUrl()` / `createTrackedObjectUrl()` ve `cleanup()` (izlenen tüm Object URL'leri `URL.revokeObjectURL` ile serbest bırakır, OCR worker'larını sonlandırır).
- **Metin-Katmanı-Önce ve Bölgesel Tekilleştirme:** Metin katmanı bulunan sayfalarda gereksiz OCR çalıştırmaz; karma sayfalarda yalnızca boş/taranmış `ocrRegions` alanlarında `tur+eng` OCR uygular ve `deduplicateRegions(textItems, ocrItems)` (0–1 normalize bbox üzerinde IoU + kapsama + metin benzerliği) ile aynı bölgedeki metin+OCR tekrarlarını çift sayım olmadan birleştirir.
- **Sıkı Token Ayrıştırma (`parseTokens`):** Adet (`8×`), çap (`Ø8`), metrik diş (`M8`), bağlantı ölçüsü (`8×40`, `Ø8×40`, `M6×35`) ve parça/donanım kodlarını (`100123`, `P01`, `D01`) birbirine karıştırmadan ayırır; her kanıtta sayfa numarası (`>= 1`) ve 0–1 normalize `bbox` korur.
- **Dürüst Gerçek Raster OCR Doğrulaması:** `createLocalScannedTestCanvas()` sentetik metin geçişi olmadan gerçek rasterize Türkçe teknik belge kanvası çizer; `verifyRealOcrCapability()` ve `classifyOcrResult()` sonuçları açıkça `ocrMode: 'gercek_tesseract'` vs `ocrMode: 'yerel_piksel_fallback_temsili'` olarak ayırır, sentetik metin geçişini asla gerçek OCR olarak raporlamaz.
- **Sözleşme Aktarımı (`ingestToProject`):** Normalize `evidence[]`, `measurements{}`, `parts[]`, `operations[]`, `issues[]` ve `assumptions[]` alanlarıyla geçerli `TALAS.final.sozlesme` `Project` nesnesi üretir; çelişkili ölçülerde rastgele değer seçmez (`bilinmiyor` + `gozden_gecir` + `olcu_celiskisi`), belge metnindeki zararlı script/XSS izlerini temizler.

## 3. Kapsam ve Güvenlik Kontrolleri

- Yalnızca `Talas-Antigravity/final/belge/` ve `Talas-Antigravity/vendor/README.md` oluşturuldu; `index.html`, `kontrol.html`, `test.js`, `cekirdek/*` ve diğer `final/*` klasörlerine dokunulmadı.
- Müzik OMR / porte silme kodu, dış mutlak yol bağımlılığı veya dış ağ çağrısı yoktur.

## 4. Test Sonucu

- `TALAS.final.tests.p02()` Node VM + Canvas 2D mock koşumunda çalıştırıldı: **41 / 41 geçti, 0 hata**.
- Yerel `vendor/ocr/` henüz proje içine yerleştirilmediği için `verifyRealOcrCapability()` beklenen ve dürüst biçimde `ocrMode: 'yerel_piksel_fallback_temsili'`, `realOcrAvailable: false` döndürmüştür.
