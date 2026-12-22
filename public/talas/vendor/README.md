# TALAŞ · Yerel Çevrimdışı PDF ve OCR Paket Kurulumu (`vendor/`)

Bu klasör, TALAŞ Belge Motoru'nun (`final/belge/belge_motoru.js`) **tamamen çevrimdışı** ve **dış mutlak dosya yolu / dış ağ bağımlılığı olmadan** çalışabilmesi için lisanslı üçüncü parti kütüphanelerin proje içine yerleştirileceği alandır.

> [!IMPORTANT]
> **Önemli Not (Otomatik Kopyalama Yapılmadı):**
> `C:\Users\Emre\Desktop\TEMPO\NotaWeb\ocr` konumu bu çalışma alanı kum havuzunun (workspace sandbox) dışında kaldığı için yerel OCR dosyaları otomatik olarak kopyalanmamıştır. Gerçek raster OCR (`ocrMode: 'gercek_tesseract'`) özelliğini etkinleştirmek için lisanslı paketleri aşağıdaki göreli klasör yapısına elle yerleştirmeniz gerekir.

## 1. Hedef Klasör Yapısı (Göreli Proje İçi Yollar)

Tüm yollar yalnızca proje köküne (`Talas-Antigravity/`) göreli olmalıdır. Hiçbir dosya dış servise gönderilmez ve hiçbir mutlak disk yolu (`C:\...`) koda gömülmez.

```text
Talas-Antigravity/
└── vendor/
    ├── README.md
    ├── ocr/
    │   ├── tesseract.min.js         # Tesseract.js tarayıcı paketi (Apache-2.0)
    │   ├── worker.min.js            # Tesseract.js worker betiği (Apache-2.0)
    │   ├── tesseract-core.wasm.js   # Tesseract WASM çekirdeği (Apache-2.0)
    │   ├── tesseract-core.wasm      # (Sürüme bağlı ayrı .wasm dosyası)
    │   ├── tur.traineddata.gz       # Türkçe dil modeli (Apache-2.0 · tessdata_fast)
    │   └── eng.traineddata.gz       # İngilizce dil modeli (Apache-2.0 · tessdata_fast)
    └── pdfjs/
        ├── pdf.min.js               # PDF.js ana kütüphanesi (Apache-2.0)
        └── pdf.worker.min.js        # PDF.js worker betiği (Apache-2.0)
```

## 2. Lisans ve Kapsam Kuralları

- **Tesseract.js ve tessdata (`tur`, `eng`):** Apache-2.0 / MIT lisanslı resmi sürümler kullanılmalıdır.
- **PDF.js:** Apache-2.0 lisanslı resmi Mozilla `pdfjs-dist` tarayıcı (klasik UMD/global `window.pdfjsLib`) sürümü kullanılmalıdır.
- **Müzik OMR / Porte Silme Yasağı:** TALAŞ yalnızca mobilya teknik çizimleri, ölçü çizgileri, oklar ve parça/donanım tabloları için çalışır. Nota/porte silme veya OMR kodları kesinlikle dahil edilmemelidir.

## 3. Kurulum Adımları (Koordinatör / Kullanıcı İçin)

### A. Yerel OCR (`vendor/ocr/`)
1. Resmi Tesseract.js (v5 klasik tarayıcı paketi) dosyalarını `Talas-Antigravity/vendor/ocr/` klasörüne kopyalayın (`tesseract.min.js`, `worker.min.js`, `tesseract-core.wasm.js`).
2. `tur.traineddata.gz` ve `eng.traineddata.gz` dil dosyalarını aynı `vendor/ocr/` klasörüne yerleştirin.
3. İsteğe bağlı tek dosya / çevrimdışı base64 paket kullanıyorsanız `window.TALAS_OCR_ASSETS = { core, worker, tur, eng }` nesnesini yükleyebilirsiniz; aksi halde `pdf/ocr_adaptor.js` doğrudan `window.Tesseract.createWorker('tur+eng', 1, ...)` akışını kullanır.
4. `index.html` / `kontrol.html` entegrasyonunda (Koordinatör aşamasında) klasik `<script src="vendor/ocr/tesseract.min.js"></script>` etiketi eklenebilir.

### B. Yerel PDF.js (`vendor/pdfjs/`)
1. Resmi `pdf.min.js` ve `pdf.worker.min.js` dosyalarını `Talas-Antigravity/vendor/pdfjs/` klasörüne kopyalayın.
2. Yükleme sonrası worker yolunu yalnızca proje içi göreli yolla tanımlayın:
   ```js
   if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
     window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
   }
   ```
3. `vendor/pdfjs/` henüz yerleştirilmemişse `TALAS.pdf.okuyucu` otomatik olarak yerleşik çevrimdışı ham PDF akış okuyucusu ile çalışmaya devam eder.

## 4. Gerçek OCR Kurulumunu Doğrulama

Tarayıcı konsolunda aşağıdaki çağrı ile gerçek raster görüntü üzerinde yerel OCR durumunu dürüst biçimde doğrulayabilirsiniz:

```js
TALAS.final.belge.verifyRealOcrCapability().then(console.log);
```

- `vendor/ocr/` kurulu ve çalışıyorsa: `ocrMode: 'gercek_tesseract'`, `realOcrAvailable: true` döner.
- `vendor/ocr/` kurulu değilse: `ocrMode: 'yerel_piksel_fallback_temsili'`, `realOcrAvailable: false` döner; hiçbir sentetik metin geçişi gerçek OCR olarak raporlanmaz ve dış servise veri gönderilmez.
