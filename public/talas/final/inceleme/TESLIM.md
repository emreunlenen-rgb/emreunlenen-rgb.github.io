# Paket 03 Teslim Notu · Kaynak İnceleme ve Yapay Zekâ Diyaloğu

## Oluşturulan Dosyalar
- `final/inceleme/inceleme.js` (`window.TALAS.final.inceleme`)
- `final/inceleme/test_03.js` (`window.TALAS.final.tests.p03`)
- `final/inceleme/TESLIM.md`

## Temel Yetenekler
1. **Dosya Adından Bağımsız Başlangıç Çözümleme (`resolveInitialModel`)**:
   - Dosya adına bakarak mobilya türü tahmin etmez (`guessId` tamamen kaldırıldı).
   - İlgisiz fotoğrafları asla `ceviz_kanepe` modeline yönlendirmez; `ceviz_kanepe` yalnızca `opts.explicitDemoId === 'ceviz_kanepe'` verildiğinde yüklenir.
2. **Birleşik Kanıt ve Diyalog Motoru (`ingestSources`, `ingestAiOutput`, `ingestDocumentOutput`)**:
   - Paket 01 (`final/ai`) ve Paket 02 (`final/belge`) çıktılarını `TALAS.final.sozlesme` `Project` modeli üzerinde birleştirir.
   - `buildUncertaintyQuestions(project)` eksik bilgileri en yüksek belirsizlik azaltma sırasına göre sıralar:
     1. Ölçek / bilinen dış ölçü (`dis_en`, `dis_boy`)
     2. Panel / tabla kalınlığı (`yan_kalinlik` / `panel_kalinlik` / `tabla_kalinlik`)
     3. Birleşim / montaj tipi (`shelfMount` / `joints`)
     4. Derinlik ve kalan bilinmeyen detaylar
   - `deferQuestion(project, qId)` herhangi bir soruyu değer uydurmadan ertelemeyi ve belirsizliği `project.issues` üzerinde işaretlemeyi destekler.
   - `answerQuestion(project, qId, value, source)` Türkçe virgül/nokta ondalıkları (`18,5` / `18.5`) ayrıştırır; geçersiz girişte asla `0` uydurmaz.
   - `evaluateCutListReadiness(project)` / `canGenerateDefiniteCutList(project)` ölçeksiz fotoğraflarda (`Örnek B`) veya çözülmemiş çelişkilerde kesin kesim listesini kilitli tutar.
3. **Etkileşimli Düzenleme ve Çelişki Çözümü**:
   - `addRegionMark(project, { page, bbox, label, targetPartId })`: `0..1` aralığında `kullanici_bolgesi` kanıtı ekler.
   - `mergeParts(project, keepPartId, removePartId)`: tekrarlanan parça tespitlerini çift sayım yapmadan birleştirir ve `evidenceIds` listelerini korur.
   - `pairFaces(project, partAId, faceA, partBId, faceB)`: iki parça yüzünü `project.joints` altında eşleştirir.
   - `detectAndListConflicts(project)` ve `resolveConflict(project, conflictId, chosenValue, chosenSource)`: çelişkili belge değerlerini (ör. `800 mm` vs `820 mm`) çözer ve bağımlı onayları `gozden_gecir` durumuna çeker.
   - `switchTemplate(project, newTemplateId)`: kullanıcı kanıtlarını kaybetmeden mobilya şablonunu değiştirir.
4. **XSS-Güvenli Bölünmüş Ekran Arayüzü (`renderEditor`, `bindEditor`)**:
   - Sol panelde kaynak önizleme, tıklanabilir vurgulu kanıt kutuları (`bbox`) ve bölge işaretleme; sağ panelde belirsizlik diyaloğu, çelişki çözümü, kaynak rozetli ölçüler (`belge | kullanici | hesap | varsayim | bilinmiyor`), parça birleştirme ve yüz eşleştirme bulunur.
   - Tüm kullanıcı ve belge metinleri HTML kaçışından (`escapeHtml`) ve temizleyiciden geçirilir.

## Doğrulama
- `window.TALAS.final.tests.p03()` ile tüm senaryolar doğrulandı.
- Kapsam dışı hiçbir dosyaya (`index.html`, `kontrol.html`, `test.js`, `cekirdek/*`, `pdf/studyo.js` veya diğer `final/*` klasörleri) dokunulmadı.
