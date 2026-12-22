window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 10 Doğrulama Test Paketi (Proje Arşivi, Kütüphane ve Raporlar)
window.TALAS.final.tests.p10 = function(opts){
 'use strict';

 const S = window.TALAS.final.sozlesme;
 const O = window.TALAS.final.ornekler;
 const A = window.TALAS.final.arsiv;

 const results = [];
 const errors = [];

 function assert(cond, label){
  if(cond){
   results.push('✓ ' + label);
  }else{
   errors.push('✗ ' + label);
  }
 }

 // Kullanici deposunu test sonrasinda bozmamak icin yedekle
 let prevRawStore = null;
 try{
  prevRawStore = typeof localStorage !== 'undefined' ? localStorage.getItem(S.STORE_KEY) : null;
 }catch(_){}

 try{
  assert(!!S && !!O && !!A, 'sozlesme, ornekler ve final.arsiv modülleri window.TALAS.final altında yüklü');

  // Temiz test deposu baslat
  S.store.clearInMemory();
  try{ localStorage.removeItem(S.STORE_KEY); }catch(_){}

  // =========================================================================
  // 1. ARŞİV YÖNETİCİSİ: KAYIT, KLONLAMA, YENİDEN AÇMA, FAVORİ, ARAMA, REVİZYON FARKI
  // =========================================================================
  const rafOrig = O.createOrnekARaf({ isTrial: false });
  // Olcu onayla ve guncelle -> revizyon ve onay gecmisi olussun
  S.approveMeasurement(rafOrig, 'dis_en', 'usta_emre');
  S.approveMeasurement(rafOrig, 'yan_kalinlik', 'usta_emre');
  const save1 = S.store.save(rafOrig, 'İlk arşiv kaydı', 'kullanici');
  assert(save1.ok === true && save1.project.revision === 1, 'Örnek A kişisel arşive revizyon 1 olarak kaydedildi');

  const rafRev2 = S.store.get(rafOrig.id);
  S.updateMeasurement(rafRev2, 'toplam_bosluk', 3, 'kullanici');
  const save2 = S.store.save(rafRev2, 'Boşluk 2 mm → 3 mm kullanıcı ölçümüne güncellendi', 'kullanici');
  assert(save2.ok === true && save2.project.revision === 2, 'İkinci kayıt revizyon 2 olarak arttı');

  // Klonlama: yeni benzersiz ID, revizyon 1, orijinale dokunmadan derin kopya
  const cloneRes = A.cloneProject(rafOrig.id, 'Salon Kitaplık Rafım (Kopya)');
  assert(
   cloneRes.ok === true &&
   cloneRes.project &&
   cloneRes.project.id !== rafOrig.id &&
   cloneRes.project.revision === 1 &&
   cloneRes.project.title === 'Salon Kitaplık Rafım (Kopya)' &&
   cloneRes.project.meta.clonedFromId === rafOrig.id,
   'cloneProject: yeni benzersiz ID ve taze revizyon 1 ile klonlandı'
  );

  // Klon uzerinde mutasyon orijinali etkilememeli!
  cloneRes.project.measurements.dis_en.valueMm = 1200;
  cloneRes.project.parts[0].name = 'Değiştirilen Parça';
  const origCheck = S.store.get(rafOrig.id);
  assert(
   origCheck.revision === 2 &&
   origCheck.title === rafOrig.title &&
   origCheck.measurements.dis_en.valueMm === 800 &&
   origCheck.parts[0].name === 'Yan Panel',
   'cloneProject: klon üzerinde yapılan değişiklik orijinal projeyi asla bozmadı'
  );

  // Bellegi sifirlayip localStorage'dan reopenProject ile birebir geri acma
  S.store.clearInMemory();
  const reopened = A.reopenProject(rafOrig.id);
  assert(
   reopened.ok === true &&
   reopened.revision === 2 &&
   reopened.project.revision === 2 &&
   reopened.project.measurements.dis_en.source === 'belge' &&
   reopened.project.measurements.dis_en.reviewState === 'onaylandi' &&
   reopened.project.measurements.toplam_bosluk.source === 'kullanici' &&
   reopened.project.measurements.toplam_bosluk.valueMm === 3 &&
   reopened.project.measurements.delik_derinligi.source === 'bilinmiyor' &&
   reopened.approvalCount === 2 &&
   reopened.historyCount >= 3,
   'reopenProject: localStorage\'dan tam revizyon (2), ölçüler, kaynaklar, onaylar (2) ve geçmiş eksiksiz yüklendi'
  );

  // Favori degistirme
  const favOn = A.toggleFavorite(rafOrig.id);
  assert(favOn.ok === true && favOn.favorite === true && S.store.get(rafOrig.id).favorite === true, 'toggleFavorite: proje favorilere eklendi');
  const favOff = A.toggleFavorite(cloneRes.project.id);
  assert(favOff.ok === true && favOff.favorite === true, 'toggleFavorite: ikinci proje favori açıldı');
  const favOff2 = A.toggleFavorite(cloneRes.project.id);
  assert(favOff2.ok === true && favOff2.favorite === false, 'toggleFavorite: ikinci kez çağrıldığında favori kapatıldı');

  // Arama ve filtreleme icin Tezgah (tezgah, sorunsuz) ve Ornek B (raf, sorunlu, kutu_montaji) ekle
  const tezgah = O.createAtolyemiKuruyorumTezgah({ isTrial: false });
  S.store.save(tezgah, 'Tezgâh projesi eklendi', 'kullanici');

  const ornekB = O.createOrnekBKitaplikFoto({ isTrial: false });
  ornekB.mode = 'kutu_montaji';
  S.store.save(ornekB, 'Örnek B fotoğraf projesi eklendi', 'kullanici');

  const searchTezgah = A.searchArchive('tezgâh', { templateId: 'tezgah' });
  assert(
   searchTezgah.length === 1 && searchTezgah[0].id === tezgah.id,
   'searchArchive: metin + templateId ("tezgah") filtresi doğru sonucu döndürdü'
  );

  const searchFav = A.searchArchive('', { favorite: true });
  assert(
   searchFav.length === 1 && searchFav[0].id === rafOrig.id,
   'searchArchive: favorite=true filtresi yalnızca favori projeyi döndürdü'
  );

  const searchModeAndIssues = A.searchArchive('', { mode: 'kutu_montaji', hasIssues: true });
  assert(
   searchModeAndIssues.length === 1 && searchModeAndIssues[0].id === ornekB.id,
   'searchArchive: mode="kutu_montaji" ve hasIssues=true birlikte yalnızca Örnek B\'yi döndürdü'
  );

  const searchNoIssues = A.searchArchive('', { templateId: 'raf', hasIssues: false });
  assert(
   searchNoIssues.length === 2 && searchNoIssues.every(p => p.issues.length === 0),
   'searchArchive: templateId="raf" ve hasIssues=false sorunsuz 2 raf projesini döndürdü'
  );

  // Revizyon farki (history[] ozeti)
  const latestOrig = S.store.get(rafOrig.id);
  const diff = A.getRevisionDiff(latestOrig);
  assert(
   diff.ok === true &&
   diff.currentRevision === 3 &&
   diff.totalEntries >= 4 &&
   diff.transitions.length === diff.totalEntries &&
   diff.latestChange &&
   /Favorilere eklendi/i.test(diff.latestChange.summary) &&
   diff.actors.includes('kullanici') &&
   typeof diff.summaryText === 'string' &&
   diff.summaryText.includes('Revizyon'),
   'getRevisionDiff: project.history[] geçişlerini, aktörleri ve son değişikliği eksiksiz özetledi'
  );

  // =========================================================================
  // 2. KILAVUZDAN KİŞİSEL 3 ADIMLI MİKRO DERS ÜRETİMİ
  // =========================================================================
  const lesson = A.convertGuideToPersonalLesson(tezgah);
  assert(
   typeof lesson.lessonId === 'string' && lesson.lessonId.startsWith('ders-') &&
   typeof lesson.title === 'string' && lesson.title.includes(tezgah.title) &&
   lesson.fromProjectId === tezgah.id &&
   Array.isArray(lesson.steps) && lesson.steps.length === 3 &&
   lesson.steps[0].order === 1 && lesson.steps[1].order === 2 && lesson.steps[2].order === 3 &&
   lesson.referencePart && lesson.referencePart.id === 'P01' &&
   Array.isArray(lesson.successCriteria) && lesson.successCriteria.length >= 3,
   'convertGuideToPersonalLesson: projeden 3 adımlı kişisel mikro ders nesnesi (lessonId, title, steps[3], referencePart, successCriteria, fromProjectId) üretti'
  );

  // =========================================================================
  // 3. JSON DIŞA AKTARIMDA VARSAYILAN GÖRSEL TEMİZLEME (NO BASE64 IMAGE LEAK!)
  // =========================================================================
  const imgProj = O.createOrnekARaf({ isTrial: false });
  const fakePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const fakeJpg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRof';
  imgProj.sourceRef.imageDataUrl = fakePng;
  imgProj.evidence[0].imageDataUrl = fakeJpg;

  const expDefault = A.exportProjectJson(imgProj);
  const parsedDefault = JSON.parse(expDefault.json);
  assert(
   expDefault.ok === true &&
   expDefault.imagesStripped === true &&
   parsedDefault.imagesStripped === true &&
   expDefault.strippedImageCount === 2 &&
   !expDefault.json.includes('data:image/') &&
   !expDefault.json.includes('iVBORw0KGgo') &&
   !expDefault.json.includes('/9j/4AAQ') &&
   parsedDefault.project.sourceRef.imageDataUrl === undefined &&
   parsedDefault.project.evidence[0].imageDataUrl === undefined,
   'exportProjectJson (varsayılan): sourceRef.imageDataUrl ve evidence[].imageDataUrl temizlendi, imagesStripped=true, sıfır base64 sızıntısı'
  );

  // Orijinal nesnedeki gorseller mutasyona ugramamali
  assert(
   imgProj.sourceRef.imageDataUrl === fakePng && imgProj.evidence[0].imageDataUrl === fakeJpg,
   'exportProjectJson: dışa aktarım kaynak proje nesnesindeki görselleri silmeden temiz klon üretti'
  );

  // Acik izin (includeOriginalImages: true) ile gorseller korunabilmeli
  const expWithImg = A.exportProjectJson(imgProj, { includeOriginalImages: true });
  const parsedWithImg = JSON.parse(expWithImg.json);
  assert(
   expWithImg.ok === true &&
   expWithImg.imagesStripped === false &&
   parsedWithImg.imagesStripped === false &&
   parsedWithImg.project.sourceRef.imageDataUrl === fakePng &&
   parsedWithImg.project.evidence[0].imageDataUrl === fakeJpg,
   'exportProjectJson (includeOriginalImages:true): açık izinle orijinal görseller korundu ve imagesStripped=false oldu'
  );

  // =========================================================================
  // 4. YEREL DIŞA AKTARIM → YENİDEN İÇE AKTARIM ROUNDTRIP (KAYNAKLAR & ONAYLAR)
  // =========================================================================
  const rtProj = O.createOrnekARaf({ isTrial: false });
  S.updateMeasurement(rtProj, 'derinlik', 300, 'kullanici');
  S.approveMeasurement(rtProj, 'dis_en', 'usta_ayse');
  S.approveMeasurement(rtProj, 'derinlik', 'usta_ayse');
  S.approveMeasurement(rtProj, 'toplam_bosluk', 'usta_ayse'); // varsayim olarak onaylandi, kaynak korunmali!

  const rtExp = A.exportProjectJson(rtProj);
  const rtImp = A.importProjectJson(rtExp.json);
  assert(
   rtImp.ok === true &&
   rtImp.migratedFromLegacy === false &&
   rtImp.project.id === rtProj.id &&
   rtImp.project.measurements.dis_en.source === 'belge' &&
   rtImp.project.measurements.dis_en.reviewState === 'onaylandi' &&
   rtImp.project.measurements.derinlik.source === 'kullanici' &&
   rtImp.project.measurements.derinlik.valueMm === 300 &&
   rtImp.project.measurements.derinlik.reviewState === 'onaylandi' &&
   rtImp.project.measurements.raf_net_en.source === 'hesap' &&
   rtImp.project.measurements.toplam_bosluk.source === 'varsayim' &&
   rtImp.project.measurements.toplam_bosluk.reviewState === 'onaylandi' &&
   rtImp.project.measurements.delik_derinligi.source === 'bilinmiyor' &&
   rtImp.project.measurements.delik_derinligi.valueMm === null &&
   rtImp.project.approvals.length === 3 &&
   rtImp.project.approvals[2].sourceAtApproval === 'varsayim',
   'Export → Import roundtrip: 5 kaynak türü (belge/kullanici/hesap/varsayim/bilinmiyor) ve 3 onay kaydı birebir korundu'
  );

  // =========================================================================
  // 5. BOZUK JSON REDDİ (ÇÖKMEDEN ZARİF HATA)
  // =========================================================================
  const bad1 = A.importProjectJson('{ "title": "Yarım kalmış JSON');
  const bad2 = A.importProjectJson('');
  const bad3 = A.importProjectJson('[1, 2, 3]');
  const bad4 = A.importProjectJson('{"alakasiz": true}');
  const bad5 = A.importProjectJson('{"id":"x","title":"Hatalı","measurements":[1,2,3]}');
  const bad6 = A.importProjectJson(null);
  assert(
   bad1.ok === false && typeof bad1.error === 'string' &&
   bad2.ok === false && typeof bad2.error === 'string' &&
   bad3.ok === false && typeof bad3.error === 'string' &&
   bad4.ok === false && typeof bad4.error === 'string' &&
   bad5.ok === false && typeof bad5.error === 'string' &&
   bad6.ok === false && typeof bad6.error === 'string',
   'importProjectJson: 6 farklı bozuk/geçersiz JSON girdisini istisna fırlatmadan ({ ok: false, error }) reddetti'
  );

  // =========================================================================
  // 6. SİMÜLE EDİLMİŞ DEPOLAMA KOTASI DOLU (QuotaExceededError) ZARİF YÖNETİMİ
  // =========================================================================
  let quotaSaveRes = null;
  let quotaFallbackRes = null;
  const origSetItem = Storage.prototype.setItem;
  try{
   Storage.prototype.setItem = function(){
    const e = new Error('The quota has been exceeded.');
    e.name = 'QuotaExceededError';
    throw e;
   };
   const quotaProj = O.createAtolyemiKuruyorumDolap({ isTrial: false });
   quotaProj.sourceRef.imageDataUrl = fakePng;
   quotaSaveRes = S.store.save(quotaProj, 'Kota dolu testi', 'kullanici');
   quotaFallbackRes = A.handleStorageQuotaExceeded(quotaSaveRes, quotaProj);
  }finally{
   Storage.prototype.setItem = origSetItem;
  }

  const backupReimport = A.importProjectJson(quotaFallbackRes.backupJson);
  assert(
   quotaSaveRes && quotaSaveRes.ok === false && quotaSaveRes.quotaExceeded === true &&
   quotaFallbackRes &&
   quotaFallbackRes.quotaExceeded === true &&
   quotaFallbackRes.handled === true &&
   quotaFallbackRes.needsManualBackup === true &&
   quotaFallbackRes.canDownloadBackup === true &&
   quotaFallbackRes.imagesStripped === true &&
   !quotaFallbackRes.backupJson.includes('data:image/') &&
   typeof quotaFallbackRes.recommendation === 'string' &&
   quotaFallbackRes.suggestedFileName.endsWith('.json') &&
   backupReimport.ok === true &&
   backupReimport.project.id === 'atolyemi-kuruyorum-dolap',
   'QuotaExceededError simülasyonu: çökmeden indirilebilir, görselsiz ve yeniden içe aktarılabilir JSON yedeği önerildi'
  );

  const normalFallback = A.handleStorageQuotaExceeded({ ok: true });
  assert(
   normalFallback.quotaExceeded === false && normalFallback.handled === false,
   'handleStorageQuotaExceeded: normal kayıt sonucu için gereksiz uyarı üretmedi'
  );

  // =========================================================================
  // 7. ESKİ talas.pdf.projeler.1 BİÇİMİ KAYIPSIZ GÖÇÜ
  // =========================================================================
  const legacyRecord = {
   schemaVersion: 1,
   projectId: 'pdf-eski-raf-42',
   createdAt: '2025-11-10T09:15:00.000Z',
   updatedAt: '2025-11-12T14:20:00.000Z',
   title: 'Eski PDF İki Yanlı Raf',
   activeMode: 'sifirdan_uretim',
   workerCount: 2,
   doc: { id: 'doc-42', sourceKind: 'pdf_metin', verifiedScale: true, syntheticLabel: null, pages: [{ pageNumber: 1 }] },
   model: {
    title: 'Eski PDF İki Yanlı Raf',
    measurements: {
     dis_en: { label: 'Dış genişlik', value: 800, unit: 'mm', sourceType: 'belge', approved: true },
     yan_kalinlik: { label: 'Yan kalınlık', value: 18, unit: 'mm', sourceType: 'kullanici_olcumu', approved: true },
     toplam_bosluk: { label: 'Boşluk', value: 2, unit: 'mm', sourceType: 'varsayim', approved: false },
     raf_net_en: { label: 'Raf net boyu', value: 762, unit: 'mm', sourceType: 'turetilmis', formula: 'dis_en - 2*yan_kalinlik - toplam_bosluk', dependsOn: ['dis_en', 'yan_kalinlik', 'toplam_bosluk'], approved: false }
    },
    parts: [
     { kod: 'P01', ad: 'Yan Panel', adet: 2, malzeme: 'mdf_lam', boy: 900, en: 280, kalinlik: 18, damar: 'boyuna', bant: ['on'] },
     { kod: 'P02', ad: 'Ara Raf', adet: 3, malzeme: 'mdf_lam', boy: 762, en: 278, kalinlik: 18, damar: 'boyuna', bant: ['on'] }
    ]
   },
   stopwatchLogs: [{ opId: 'kesim-1', actualMin: 14 }]
  };

  const legImp = A.importProjectJson(JSON.stringify(legacyRecord));
  assert(
   legImp.ok === true &&
   legImp.migratedFromLegacy === true &&
   legImp.format === 'talas.pdf.projeler.1' &&
   legImp.project.schemaVersion === S.SCHEMA_VERSION &&
   legImp.project.id === 'pdf-eski-raf-42' &&
   legImp.project.measurements.dis_en.source === 'belge' &&
   legImp.project.measurements.dis_en.reviewState === 'onaylandi' &&
   legImp.project.measurements.yan_kalinlik.source === 'kullanici' &&
   legImp.project.measurements.yan_kalinlik.reviewState === 'onaylandi' &&
   legImp.project.measurements.toplam_bosluk.source === 'varsayim' &&
   legImp.project.measurements.raf_net_en.source === 'hesap' &&
   legImp.project.measurements.raf_net_en.valueMm === 762 &&
   legImp.project.parts.length === 2 &&
   legImp.project.parts[1].netSizeMm.length === 762 &&
   legImp.project.approvals.length === 2 &&
   legImp.project.meta.createdAt === '2025-11-10T09:15:00.000Z',
   'Eski talas.pdf.projeler.1 göçü: kaynak eşlemeleri (kullanici_olcumu→kullanici, turetilmis→hesap), onaylar, parçalar ve meta kayıpsız aktarıldı'
  );

  // =========================================================================
  // 8. YAZDIRILABİLİR İŞ FÖYÜ (ZORUNLU EĞİTİM FİLİGRANI + KAYNAK ROZETLERİ) & TEMİZ CSV
  // =========================================================================
  const ornekBWork = O.createOrnekBKitaplikFoto({ isTrial: true });
  ornekBWork.title = 'Örnek B · Kitaplık <script>alert("xss")</script>';
  const htmlB = A.renderPrintableWorkSheet(ornekBWork);
  assert(
   htmlB.includes(A.WATERMARK_TEXT) &&
   htmlB.includes('data-watermark="education"') &&
   htmlB.includes('data-source="bilinmiyor"') &&
   htmlB.includes('data-source="varsayim"') &&
   htmlB.includes('data-legend-source="belge"') &&
   htmlB.includes('data-legend-source="kullanici"') &&
   htmlB.includes('data-legend-source="hesap"') &&
   htmlB.includes('Varsayımlar ve Doğrulama Notları') &&
   htmlB.includes('Süre Özeti') &&
   htmlB.includes('Bütçe Özeti') &&
   !htmlB.includes('<script>alert'),
   'renderPrintableWorkSheet (Örnek B): zorunlu Eğitim Filigrani, tüm kaynak rozetleri, varsayımlar, süre/bütçe özeti mevcut ve XSS güvenli'
  );

  // Tam dogrulanmis (cutListReady:true ve belirsizlik yok) projede egitim filigrani olmamali
  const verifiedProj = S.createProject({
   id: 'dogrulanmis-raf-1',
   title: 'Doğrulanmış Atölye Rafı',
   templateId: 'raf',
   mode: 'sifirdan_uretim',
   sourceRef: { kind: 'kullanici', fileName: 'atolye-olcum.txt', demo: false },
   measurements: {
    dis_en: S.createMeasurement({ id: 'dis_en', label: 'Dış en', valueMm: 800, source: 'kullanici', reviewState: 'onaylandi' }),
    yan_kalinlik: S.createMeasurement({ id: 'yan_kalinlik', label: 'Yan kalınlık', valueMm: 18, source: 'kullanici', reviewState: 'onaylandi' }),
    raf_net_en: S.createMeasurement({ id: 'raf_net_en', label: 'Raf net', valueMm: 764, source: 'hesap', formula: 'dis_en - 2*yan_kalinlik', reviewState: 'onaylandi' })
   },
   parts: [
    S.createPart({ id: 'P01', name: 'Yan Panel', quantity: 2, material: 'hus_kontrplak', netSizeMm: { length: 900, width: 280, thickness: 18 }, grain: 'boyuna', edges: ['on'], representative: false })
   ],
   issues: [],
   meta: { cutListReady: true }
  });
  const htmlReady = A.renderPrintableWorkSheet(verifiedProj);
  assert(
   !htmlReady.includes(A.WATERMARK_TEXT) && htmlReady.includes('data-cutlist-ready="true"'),
   'renderPrintableWorkSheet (cutListReady:true ve sıfır belirsizlik): doğrulanmış iş föyünde eğitim filigranı kapalı'
  );

  // CSV ciktisi (tam baslik, temiz UTF-8, tirnak kacisi ve null -> Bilinmiyor)
  const csvTezgah = A.exportCsv(tezgah);
  const csvLines = csvTezgah.split('\n');
  assert(
   csvLines[0] === 'id,name,quantity,material,length_mm,width_mm,thickness_mm,grain,edges,representative' &&
   csvLines.length === tezgah.parts.length + 1 &&
   csvLines[1].includes('P01,') &&
   csvLines[1].includes('1500,700,18,boyuna,on|arka|sol|sag,false'),
   'exportCsv (Tezgâh): temiz UTF-8 başlık ve 5 parça satırı eksiksiz üretildi'
  );

  const csvB = A.exportCsv(ornekBWork);
  const csvBLines = csvB.split('\n');
  assert(
   csvBLines[0] === 'id,name,quantity,material,length_mm,width_mm,thickness_mm,grain,edges,representative' &&
   csvBLines.length === 3 &&
   csvBLines[1].includes('Bilinmiyor,Bilinmiyor,Bilinmiyor') &&
   csvBLines[1].endsWith(',true'),
   'exportCsv (Örnek B): bilinmeyen boyutlar asla 0 yazılmadı (Bilinmiyor) ve representative=true işaretlendi'
  );

 }catch(err){
  errors.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.message ? err.message : String(err)));
 }finally{
  // Onceki localStorage durumunu geri yukle
  try{
   S.store.clearInMemory();
   if(prevRawStore === null){
    localStorage.removeItem(S.STORE_KEY);
   }else{
    localStorage.setItem(S.STORE_KEY, prevRawStore);
    S.store.loadAll();
   }
  }catch(_){}
 }

 const passed = errors.length === 0;
 const report = {
  id: 'p10',
  name: 'Paket 10 · Proje Arşivi, Kütüphane ve Raporlar',
  ok: passed,
  passed,
  total: results.length + errors.length,
  passedCount: results.length,
  failedCount: errors.length,
  results,
  errors
 };

 if(!passed && opts && opts.throwOnFail){
  throw new Error('P10 TEST BAŞARISIZ:\n' + errors.join('\n'));
 }
 return report;
};
