# TALAŞ · Ustalık Defteri ve PDF Atölye Stüdyosu (v1.0)

`index.html` dosyasını doğrudan tarayıcıda açarak çevrimdışı çalıştırabilirsin. Kurulum, hesap veya ağ bağlantısı gerekmez. Dosya adresi değiştiğinde tarayıcıdaki `localStorage` kayıtları taşınmayabilir.

## Çalıştırma ve Doğrulama

1. **Uygulamayı aç:** `index.html` dosyasını tarayıcıda aç.
   - **Ustalık Defteri (25 Bölüm):** Beş açık başlangıç modeli (*Duvar rafı, Kalem kutusu, Resim çerçevesi, Çekmece, Çalışma masası*) × 5 kademe (`Başlangıç → Orta → İleri → Zor → Profesyonel`). Her bölüm `kılavuz → planlama → 3D uygulama → ölçüm → sonuç` döngüsüyle ilerler.
   - **PDF Atölye Stüdyosu:** Üst menüdeki **PDF Atölye Stüdyosu** sekmesinden PDF/görüntü yükleyebilir veya 4 özgün sentetik test kılavuzuyla (*Metin katmanlı raf, Taranmış/OCR raf, Ölçüsüz çizim, Çelişkili kılavuz*) uçtan uca iki yan panelli raf üretim provasını inceleyebilirsin.
   - **Bağımsız 3D Masa Atölyesi:** `atolye/index.html` korunmuştur ve işletme kasasını (`talas.ekonomi.1`) ana akademiyle paylaşır.
2. **Otomatik test paketini çalıştır:** `kontrol.html` dosyasını izole tarayıcı profilinde (veya yerel statik sunucuda) aç. Tüm sonuçlar sayfada listelenir ve `document.body.dataset.test` değerine `PASS_V1_ALL` yazılır.

## Proje Dosyaları

- `index.html` — Ana uygulama kabuğu, Ustalık Defteri ve PDF Atölye Stüdyosu arayüzü, `@media print` iş föyü/kılavuz stilleri.
- `bolumler.js` — 5 modelin 25 bölüm verisi, beceri kimlikleri, kademe kuralları ve hesap formülleri.
- `cekirdek/` — Ortak çekirdek modülleri:
  - `kayit.js` — `talas.akademi.1` geriye dönük göçü, `talas.akademi.2` (`plan` ve `kanit` ayrımı, beceri kimlikleri) ve `talas.ekonomi.1`.
  - `cizim.js` — Bölüm verisinden dinamik ölçülenen 3 panelli SVG kılavuzlar ve tutarlı sembol anahtarı.
  - `foy.js` — Tüm modeller için yazdırılabilir iş föyü üreteci.
  - `sahne3d.js` — Ortak Three.js atölye odası, kamera modları (`Atölye`, `Tezgâh`, `Üstten`), dokunmatik/tekerlek/klavye denetimleri.
  - `uygulama.js` — Durum makinesi, kilit koruması ve tezgâh belleği.
- `atolyeler/` — 5 etkileşimli 3D atölye modülü: `raf.js`, `kutu.js`, `cerceve.js`, `cekmece.js`, `masa.js`.
- `pdf/` — PDF Atölye Stüdyosu v1.0 modülleri:
  - `ocr_adaptor.js` — Nota Defteri (`Tesseract.createWorker('tur+eng')`, `offlineData`, `worker.terminate()`, `URL.revokeObjectURL()`) yaklaşımını izleyen, ölçü çizgilerini ve okları koruyan (OMR/porte silme içermeyen) yerel OCR adaptörü.
  - `pdf_okuyucu.js` — Yerel PDF.js (`vendor/pdfjs/`) destekli ve yerleşik çevrimdışı PDF akış okuyuculu sayfa kuyruğu (iptal, yeniden deneme ve bellek temizliği).
  - `ayristirici.js` — Bağlam duyarlı token ayrıştırıcı (`12×`, `Ø8`, `M8`, `Ø8×40`, `100123`, `cm/mm/inç`, virgüllü ölçüler), çok sayfalı parça kanıt birleştirme (çift sayım engeli) ve çelişki onay kuyruğu.
  - `sentetik_belge.js` — 4 özgün sentetik test kılavuzu (metin katmanlı, taranmış/OCR, ölçüsüz perspektif, çelişkili belge).
  - `olcu_motoru.js` — PDF katmanından bağımsız parametrik ölçü, belirsizlik, kaynak takibi (`belge / kullanıcı ölçümü / türetilmiş / varsayım / bilinmiyor`) ve parça ağacı motoru.
  - `sure_motoru.js` — Kaynak takvimli DAG süre motoru, `Kutu Montajı` vs `Sıfırdan Üretim` karşılaştırması, 3 senaryo (`İyimser / Tipik / Temkinli`) ve duraklatma hariç kronometre.
  - `proje_kayit.js` — Ayrı `talas.pdf.projeler.1` deposu, JSON dışa/içe aktarım, CSV parça listesi, kaynaklı ölçü raporu ve yazdırılabilir eğitim kılavuzu.
  - `studyo.js` — 5 aşamalı PDF stüdyosu, Kanıt Paneli (bölge çizme ve yüz eşleştirme), 3D patlatılmış raf provası ve değerlendirme arayüzü.
- `atolye/` — Korunan bağımsız 3D masa atölyesi (`index.html`, `atolye.js`, `three.min.js`, `LICENSE.txt`).
- `kontrol.html` ve `test.js` — 25 bölüm + PDF Stüdyosu otomatik birim ve entegrasyon test paketi.

## Otomatik, Elle ve Yalnız Görsel İşlemler (v1.0 Ayrımı)

| Tür | Kapsam |
|---|---|
| **Otomatik** | Metin katmanlı PDF akış ayrıştırma, bağlam duyarlı token ayırma (`adet / çap / kod / ölçü`), çok sayfalı parça tekilleştirme, çelişki tespiti, parametrik ölçü yayılımı (`800 − 2×18 − 2 = 762` → `766 mm`), stok/kerf dengesi, kaynak takvimli DAG süre ve kritik yol hesabı, JSON/CSV/rapor üretimi. |
| **Elle** | Çelişki onay kuyruğu kararları, eksik ölçü girişi, sayfa üzerinde özel bölge çizme ve iki yüz eşleştirme, kenar bantlama / tutkallama / duvara güvenlik sabitleme adımları, kronometre kaydı ve kullanıcı ölçümü doğrulamaları. |
| **Yalnız Görsel Temsil** | Patlatılmış 3D raf önizlemesi, kavela/L-braket yerleşim gösterimi, pasif kür bekleme süreci ve doğrulanmış ölçek olmayan çizimlerdeki boyutsuz eğitim modeli. |

## Test Sonuçları ve İlk Sürüm Kabul Listesi

Son doğrulama (`kontrol.html` + `1440×900` masaüstü + `360×780` mobil tarayıcı testi): **`PASS_V1_ALL` — 339 / 339 kontrol geçti, 0 konsol hatası.**

- [x] Metin katmanlı ve taranmış örnek belgelerden aynı ürün oluşturulabiliyor (`762 mm` raf, `YP-01 = 2`, `RF-01 = 3`).
- [x] Her bulgu kaynak sayfaya veya açıkça etiketlenmiş bir varsayıma bağlanıyor (varsayım onayı kaynağı belgeye dönüştürmüyor).
- [x] Ölçüsüz bir çizim kesin üretim ölçüsü oluşturmuyor (`bilinmiyor` bırakılır, makineye hazır çıktı engellenir).
- [x] Panel değişikliği raf örneğinde `762 mm` değerini `766 mm` olarak güncelliyor (geçmeli rafta arada formülü otomatik uygulanmıyor).
- [x] İki üretim modu (`Kutu Montajı` ve `Sıfırdan Üretim`) aynı projede karşılaştırılabiliyor.
- [x] Zaman örneği tam `30 kişi-dakika` işçilik ve `45 dakika` geçen süre veriyor (`60 dk` değil).
- [x] Kılavuzdan 3D provaya ve geri dönüldüğünde işlem durumu korunuyor.
- [x] Kaydedilen proje yeniden açıldığında düzeltmeler ve ölçü kaynakları korunuyor; yeni belge önceki projeyi ve `talas.akademi.1` kayıtlarını değiştirmiyor.
- [x] Beş başlangıç modeli ve 25 bölümün kilit ve 3D kanıt testleri geçiyor.
- [x] Eksik, elle tamamlanan, görsel ve otomatik işlenen adımlar raporda ayırt edilebiliyor.

## Bilinen Sınırlamalar ve Sıradaki İşler

1. **Gerçek taranmış harici PDF/görsel OCR:** Harici klasörlere (`NotaWeb/ocr/`) çalışma zamanı bağımlılığı kurulmamıştır. Gerçek taranmış kullanıcı PDF’lerinde tam Tesseract OCR çalıştırmak için Apache-2.0/MIT lisanslı `tesseract.min.js`, `worker.min.js`, `tesseract-core-lstm.wasm.js`, `tur.traineddata.gz`, `eng.traineddata.gz` dosyaları proje içi `vendor/ocr/` altına ve isteğe bağlı `pdf.min.js` dosyası `vendor/pdfjs/` altına eklenebilir. Paket yokken hiçbir dosya dış servise gönderilmez; sentetik taranmış test kılavuzu ve elle bölge çizme akışı tam çalışır.
2. **Fiziksel prototip ve usta doğrulaması:** Tüm eğitim föyleri ve simülasyon önerileri gerçek makine kesimi öncesi deneyimli bir marangoz ve donanım üreticisi teknik föyü ile doğrulanmalıdır.
3. **Sıradaki işler:** Aynı PDF → parametrik model → iki modlu 3D prova akışının iki yanlı raftan kalem kutusu, resim çerçevesi, çekmece ve çalışma masası şablonlarına genişletilmesi; gerçek donanım kataloğu şablonlarının ayrı doğrulanmış veri seti olarak bağlanması.
