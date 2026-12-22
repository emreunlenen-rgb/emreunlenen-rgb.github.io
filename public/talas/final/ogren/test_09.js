window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 09 Doğrulama Test Paketi (Kılavuz, Teknik Eğitim ve Yapay Zekâ Ustası)
window.TALAS.final.tests.p09 = function(opts){
 const S = window.TALAS.final.sozlesme;
 const G = window.TALAS.final.ogren;
 const O = window.TALAS.final.ornekler;

 const results = [];
 const errors = [];

 function assert(cond, label){
  if(cond){
   results.push('✓ ' + label);
  }else{
   errors.push('✗ ' + label);
  }
 }

 try{
  assert(!!S && !!G, 'sozlesme ve ogren modülleri window.TALAS.final altında yüklü');

  // =========================================================================
  // 1. 5 BAŞLANGIÇ MODELİ / 25 SEVİYE + 4 ELEKTRİKLİ ALET MODÜLÜ VE KÖPRÜLEME
  // =========================================================================
  const catalog = G.getCurriculumCatalog();
  assert(catalog.tracksCount === 5 && catalog.totalLevels === 25, 'Mevcut 5 başlangıç modeli ve 25 seviye (bolumler.js) eksiksiz korundu');
  assert(catalog.powerToolModulesCount === 4, 'Mevcut 4 elektrikli alet eğitim modülü (egitim_seti.js) eksiksiz korundu');

  const bKesim = G.getLessonBridgeForOperation('kesim');
  const bDelme = G.getLessonBridgeForOperation('delme');
  const bGonye = G.getLessonBridgeForOperation('gonye');
  const bRay = G.getLessonBridgeForOperation('ray');
  const bMasa = G.getLessonBridgeForOperation('masa');
  const bTezgah = G.getLessonBridgeForOperation('tezgah');

  assert(bKesim.trackId === 'raf' && bKesim.relatedToolIds.indexOf('tezgah_testere') !== -1, 'Köprü: kesim → raf (Ölçü ve kesim · tezgah_testere)');
  assert(bDelme.trackId === 'kutu' && bDelme.relatedToolIds.indexOf('matkap') !== -1, 'Köprü: delme → kutu (Kavela ve kör delik · matkap)');
  assert(bGonye.trackId === 'cerceve', 'Köprü: gonye → cerceve (Gönye ve çapraz kontrolü)');
  assert(bRay.trackId === 'cekmece' && bRay.relatedToolIds.indexOf('freze') !== -1, 'Köprü: ray → cekmece (Ray payı ve boşluklar · freze)');
  assert(bMasa.trackId === 'masa', 'Köprü: masa → masa (Kayıt ve ayak montajı)');
  assert(bTezgah.trackId === 'masa' && bTezgah.relatedToolModules.length >= 2, 'Köprü: tezgah → masa (çalışma tezgâhı iskelet pratiği ve elektrikli alet modülleri)');

  // =========================================================================
  // 2. SERBEST PROJE -> İLGİLİ DERS -> DURUMU KORUYARAK GERİ DÖNÜŞ
  // =========================================================================
  const freeProj = O && typeof O.createAtolyemiKuruyorumTezgah === 'function'
   ? O.createAtolyemiKuruyorumTezgah({ isTrial: true })
   : S.createProject({
      id: 'serbest-raf-09',
      title: 'Özel Kitaplık Projesi',
      revision: 4,
      templateId: 'tezgah',
      isTrial: true,
      parts: [
       S.createPart({ id: 'P01', name: 'Üst Tabla', quantity: 1, material: 'hus_kontrplak', netSizeMm: { length: 1500, width: 700, thickness: 36 } })
      ],
      measurements: {
       dis_en: S.createMeasurement({ id: 'dis_en', label: 'Dış genişlik', valueMm: 1500, source: 'kullanici' })
      }
     });
  freeProj.revision = 4;
  const originalTitle = freeProj.title;
  const originalPartCount = freeProj.parts.length;
  const originalFirstPartLength = freeProj.parts[0].netSizeMm.length;

  const jump = G.enterLessonFromProject(freeProj, 'delme', {
   uiState: { activeTab: 'geometri', selectedPartId: freeProj.parts[0].id, zoom: 1.25 }
  });
  assert(jump.ok === true && !!jump.returnToken && jump.savedRevision === 4, 'Serbest projeden derse geçiş: returnToken ve revizyon (4) kaydedildi');
  assert(jump.lesson.trackId === 'kutu', 'Serbest projeden delme işlemiyle ilgili kavela/kör delik (kutu) dersine geçildi');

  // Ders sırasında serbest proje nesnesi dışarıdan yanlışlıkla bozulsa bile anlık görüntü etkilenmemeli
  freeProj.title = 'BOZULMUS_BASLIK';
  freeProj.revision = 999;
  freeProj.parts.length = 0;

  // Derste pratik yap ve tamamla
  const jumpLoop = jump.practiceLoop;
  jumpLoop.predict([9, 22, 4]);
  jumpLoop.tryAttempt([9, 20, 4]); // Bilerek +2 pay unutuldu -> hata + varyant
  const jumpVar = jumpLoop.getState().activeVariant;
  jumpLoop.retryVariant(jumpVar.fields.map(f => f.expected));

  const back = G.returnToProject(jump.returnToken);
  assert(back.ok === true && back.revisionPreserved === true && back.revision === 4, 'Dersten dönüş: proje revizyonu (4) kayıpsız korundu');
  assert(
   back.project.title === originalTitle &&
   back.project.parts.length === originalPartCount &&
   back.project.parts[0].netSizeMm.length === originalFirstPartLength,
   'Dersten dönüş: serbest projenin başlığı, parça listesi ve ölçüleri bozulmadan geri yüklendi'
  );
  assert(
   back.uiState && back.uiState.activeTab === 'geometri' && back.uiState.zoom === 1.25 &&
   back.lessonResult && back.lessonResult.transferProven === true,
   'Dersten dönüş: UI durumu ve tamamlanan ders transfer özeti birlikte döndü'
  );

  // =========================================================================
  // 3. UYGULAMA ÖNCESİ 3 ESKİZLİ MİKRO KILAVUZ + DURUM SIFIRLAMAMA GARANTİSİ
  // =========================================================================
  const allTrackIds = ['raf', 'kutu', 'cerceve', 'cekmece', 'masa'];
  let allGuidesValid = true;
  allTrackIds.forEach(tid => {
   const g = G.buildThreeSketchGuide(tid, 1);
   const svgsOk = g.ok === true &&
    Array.isArray(g.sketches) && g.sketches.length === 3 &&
    g.sketches.every(sk => typeof sk.svg === 'string' && sk.svg.indexOf('<svg') !== -1 && sk.svg.indexOf('</svg>') !== -1 && !!sk.title && !!sk.caption) &&
    new Set(g.sketches.map(sk => sk.svg)).size === 3;
   const metaOk = !!g.referenceFace && !!g.tool && !!g.tool.name && !!g.difficulty && !!g.difficulty.label && !!g.successCriterion && g.preservesPracticeState === true;
   if(!svgsOk || !metaOk) allGuidesValid = false;
  });
  assert(allGuidesValid, '3 eskizli mikro kılavuz: 5 bölümün tamamında 3 özgün SVG + referans yüzü + alet + zorluk + başarı ölçütü üretildi');

  // =========================================================================
  // 4. TAHMİN (predict) -> DENE (try, hatalı + açıklama) -> FARKLI ÖLÇÜYLE TEKRAR (retryVariant)
  // =========================================================================
  const loop = G.createPracticeLoop('raf', 1); // İkiz raf: stok 1250, boy 550, kerf 3, n 2 -> net 1100, kayip 6, kalan 144
  assert(loop.getState().phase === 'predict', 'Uygulama döngüsü başlangıç fazı: predict');

  // Tahmin yapmadan deneme reddedilmeli
  const skipTry = loop.tryAttempt([1100, 6, 144]);
  assert(skipTry.ok === false, 'Tahmin adımı atlanarak doğrudan try yapılması reddedildi');

  // Adım 1: Tahmin
  const predRes = loop.predict([1100, 6, 150]);
  assert(predRes.ok === true && predRes.phase === 'try', 'Adım 1 (predict): tahmin kaydedildi ve faz try aşamasına geçti');

  // Adım 2: Hatalı deneme (kerf düşmeyi unutarak 1250 - 1100 = 150 girdi)
  const wrongTry = loop.tryAttempt([1100, 6, 150]);
  assert(wrongTry.ok === true && wrongTry.passed === false, 'Adım 2 (try): hatalı deneme doğru şekilde yakalandı');
  assert(
   wrongTry.errorExplanations.length === 1 &&
   /kerf|iz/i.test(wrongTry.errorExplanations[0].diagnosis),
   'Hata açıklaması: testere izinin (kerf) unutulduğu özel olarak açıklandı'
  );
  assert(
   wrongTry.phase === 'retryVariant' &&
   wrongTry.variant && wrongTry.variant.isDifferentSize === true &&
   JSON.stringify(wrongTry.variant.variantRow.slice(1)) !== JSON.stringify(loop.getState().baseRow.slice(1)),
   'Farklı ölçü varyantı: temel satırdan kesinlikle farklı yeni ölçüler üretildi'
  );

  // Kılavuza dönüş aktif uygulama durumunu ASLA sıfırlamamalı!
  const beforeGuide = loop.getState();
  const openedGuide = loop.openGuide();
  const afterClose = loop.closeGuide();
  assert(
   openedGuide.ok === true && openedGuide.sketches.length === 3 &&
   afterClose.phase === beforeGuide.phase &&
   afterClose.tryAttempts.length === beforeGuide.tryAttempts.length &&
   JSON.stringify(afterClose.prediction) === JSON.stringify(beforeGuide.prediction) &&
   JSON.stringify(afterClose.activeVariant.variantRow) === JSON.stringify(beforeGuide.activeVariant.variantRow) &&
   afterClose.guideViewCount === 1,
   'Kılavuza dönüş kuralı: openGuide/closeGuide aktif tahmin, deneme ve varyant durumunu ASLA sıfırlamadı'
  );

  // Eski ölçünün cevabını ezberden girmek varyantta başarısız olmalı!
  const memorizedAttempt = loop.retryVariant([1100, 6, 144]);
  assert(
   memorizedAttempt.ok === true &&
   memorizedAttempt.passed === false &&
   memorizedAttempt.memorizedOldAnswer === true &&
   /ezber/i.test(memorizedAttempt.errorExplanations[0].diagnosis),
   'Ezber engeli: yeni varyantta eski ölçünün yanıtını girmek reddedildi ve ezber uyarısı verildi'
  );

  // Adım 3: Yeni varyantın doğru ölçüleriyle transfer kanıtı
  const expectedVariantVals = loop.getState().activeVariant.fields.map(f => f.expected);
  const retryPass = loop.retryVariant(expectedVariantVals);
  assert(
   retryPass.ok === true &&
   retryPass.passed === true &&
   retryPass.transferProven === true &&
   retryPass.phase === 'completed',
   'Adım 3 (retryVariant): yeni ölçü varyantıyla doğru çözüm yapıldı ve transfer kanıtlandı'
  );

  // 5 bölümün tamamında generateVariant farklı ve geçerli ölçü üretmeli
  const variantsAllDistinct = allTrackIds.every(tid => {
   const tr = (typeof tracks !== 'undefined' ? tracks : window.tracks).find(x => x.id === tid);
   const base = tr.rows[0];
   const v = G.generateVariant(tid, base, { seed: 2 });
   return v.ok === true && v.isDifferentSize === true && v.fields.every(f => Number.isFinite(f.expected) && f.expected >= 0);
  });
  assert(variantsAllDistinct, 'generateVariant: 5 bölümün tamamı için geçerli ve farklı ölçülü varyant üretti');

  // =========================================================================
  // 5. KATI PUAN AYRIMI: HESAP/PLAN PUANI vs 3B UYGULAMA KANIT PUANI
  // =========================================================================
  // Kullanıcı localStorage verisine dokunmadan izole sahte kayitApi ile doğrulama
  const mockPlans = { raf: 4, kutu: 3, cerceve: 2, cekmece: 0, masa: 0 }; // 9/25 (%36)
  const mockProofs = { raf: 0, kutu: 0, cerceve: 0, cekmece: 0, masa: 0 }; // 0/25 (%0)
  const mockTools = [
   { id: 'tezgah_testere', teori: 30, pratik: 0 },
   { id: 'planya', teori: 30, pratik: 0 },
   { id: 'freze', teori: 10, pratik: 0 },
   { id: 'matkap', teori: 0, pratik: 0 }
  ];
  const mockKayit = {
   getPlan: id => mockPlans[id] || 0,
   getProof: id => mockProofs[id] || 0,
   getAllToolScores: () => mockTools.slice()
  };

  const sep1 = G.getSeparatedScores(mockKayit);
  assert(
   sep1.strictlySeparated === true &&
   sep1.conflated === false &&
   sep1.combinedScore === undefined,
   'Puan ayrımı: hesapPuani ve uygulamaPuani tek bir karma puanda birleştirilmedi'
  );
  assert(
   sep1.hesapPuani.planTamamlanan === 9 && sep1.hesapPuani.puan === 36 && sep1.hesapPuani.aletTeoriPuani === 70,
   'Hesap puanı: 9/25 (%36) plan + 70/120 alet teorisi doğru hesaplandı'
  );
  assert(
   sep1.uygulamaPuani.kanitTamamlanan === 0 && sep1.uygulamaPuani.puan === 0 && sep1.uygulamaPuani.aletPratikPuani === 0 &&
   sep1.planExceedsProof === true,
   '3B Uygulama Kanıt puanı: hesap geçilmesine rağmen 3B kanıt yapılmadıysa kesinlikle 0 (%0) kaldı'
  );

  // 3B kanıt eklendiğinde yalnız uygulamaPuani yükselir
  mockProofs.raf = 2;
  mockTools[0].pratik = 28;
  const sep2 = G.getSeparatedScores(mockKayit);
  assert(
   sep2.hesapPuani.planTamamlanan === 9 &&
   sep2.uygulamaPuani.kanitTamamlanan === 2 &&
   sep2.uygulamaPuani.puan === 8 &&
   sep2.uygulamaPuani.aletPratikPuani === 28,
   '3B kanıt kaydı: uygulamaPuani bağımsız güncellendi (2/25 · %8 · 28 pratik), hesapPuani değişmedi'
  );

  // =========================================================================
  // 6. BAĞLAMI KATI SINIRLI YAPAY ZEKÂ USTASI (askMaster)
  // =========================================================================
  const dirtyContext = {
   selectedPart: {
    id: 'P02',
    name: 'Alt Alet Rafı',
    quantity: 1,
    material: 'hus_kontrplak',
    netSizeMm: { length: 1260, width: 460, thickness: null }, // kalınlık bilinmiyor!
    rawImage: 'data:image/png;base64,GIZLI_HAM_GORSEL',
    otherProjects: [{ id: 'baska-proje-99', title: 'Müşteri Gizli Projesi' }]
   },
   permittedProjectSummary: {
    id: 'prj-tezgah-1',
    title: 'İlk Çalışma Tezgâhım',
    templateId: 'tezgah',
    mode: 'sifirdan_uretim',
    partCount: 5,
    measurements: {
     tabla_kalinlik: { id: 'tabla_kalinlik', label: 'Tabla kalınlığı', valueMm: 36, source: 'varsayim', reviewState: 'bekliyor' }
    },
    apiKey: 'sk-GIZLI-ANAHTAR',
    rawImage: 'data:image/jpeg;base64,IZINSIZ'
   },
   // Üst düzey izinsiz alanlar (tamamen ayıklanmalı!)
   rawImage: 'data:image/png;base64,UST_DUZEY_GORSEL',
   imageDataUrl: 'data:image/webp;base64,XXX',
   otherProjects: [{ id: 'prj-baska', title: 'Diğer Proje' }],
   unselectedParts: [{ id: 'P99', name: 'Seçilmemiş Parça' }],
   apiKey: 'sk-test-secret'
  };

  // 6a) Canlı API YOKKEN -> dürüstlük kuralı + bağlam temizliği + belirsizlik itirafı
  const localResp = G.askMaster('Bu parçada kesim ve kerf payını nasıl ayarlamalıyım?', dirtyContext);
  assert(
   localResp.mode === 'kuralli_ipucu' &&
   localResp.isAiResponse === false &&
   localResp.label === 'Kurallı Yerel İpucu (Canlı Yapay Zekâ API yok)',
   'Dürüstlük kuralı: canlı API yokken mode="kuralli_ipucu", isAiResponse=false ve açık yerel etiket döndü (ASLA canlı YZ gibi sunulmadı)'
  );

  const ctxJson = JSON.stringify(localResp.contextUsed);
  assert(
   Object.keys(localResp.contextUsed).sort().join(',') === 'permittedProjectSummary,selectedPart' &&
   ctxJson.indexOf('GIZLI_HAM_GORSEL') === -1 &&
   ctxJson.indexOf('baska-proje-99') === -1 &&
   ctxJson.indexOf('prj-baska') === -1 &&
   ctxJson.indexOf('P99') === -1 &&
   ctxJson.indexOf('sk-GIZLI-ANAHTAR') === -1 &&
   ctxJson.indexOf('sk-test-secret') === -1,
   'Katı bağlam sınırı: ham görseller, diğer projeler, seçilmemiş parçalar ve gizli anahtarlar tamamen ayıklandı'
  );
  assert(
   localResp.strippedKeys.indexOf('rawImage') !== -1 &&
   localResp.strippedKeys.indexOf('otherProjects') !== -1 &&
   localResp.strippedKeys.indexOf('selectedPart.rawImage') !== -1,
   'Ayıklama izi: strippedKeys temizlenen izinsiz alanları şeffafça kaydetti'
  );
  assert(
   localResp.sourceUncertain === true &&
   localResp.uncertainFields.length >= 2 &&
   /(belirsiz|bilinmiyor|varsayım)/i.test(localResp.answer),
   'Belirsizlik itirafı: bilinmeyen kalınlık ve varsayım ölçüsü için sourceUncertain=true ve açık uyarı verildi'
  );

  // 6b) Doğrulanmış ölçülerde sourceUncertain === false olmalı
  const verifiedResp = G.askMaster('Kavela deliği merkezi kaç mm olmalı?', {
   selectedPart: {
    id: 'P01',
    name: 'Yan Panel',
    quantity: 2,
    material: 'hus_kontrplak',
    netSizeMm: { length: 500, width: 300, thickness: 18 },
    source: 'kullanici'
   },
   permittedProjectSummary: {
    id: 'prj-ok',
    title: 'Doğrulanmış Raf',
    templateId: 'raf',
    measurements: {
     dis_en: { id: 'dis_en', label: 'Dış genişlik', valueMm: 800, source: 'belge', reviewState: 'onaylandi' }
    }
   }
  });
  assert(
   verifiedResp.sourceUncertain === false && verifiedResp.uncertainFields.length === 0 && verifiedResp.isAiResponse === false,
   'Doğrulanmış bağlam: tüm ölçüler belgeli/kullanıcı onaylı iken sourceUncertain=false'
  );

  // 6c) Canlı API adaptörü sağlandığında bile adaptöre YALNIZ izinli bağlam gönderilir
  let capturedAdapterPayload = null;
  const liveResp = G.askMaster('Bu parçayı nasıl gönyelerim?', Object.assign({}, dirtyContext, {
   liveApiAdapter: function(payload){
    capturedAdapterPayload = payload;
    return { ok: true, provider: 'test-llm', answer: 'Dört köşeyi gönyeleyip AC = BD çaprazlarını ölçün.' };
   }
  }));
  const adapterPayloadJson = JSON.stringify(capturedAdapterPayload);
  assert(
   liveResp.mode === 'canli_ai' &&
   liveResp.isAiResponse === true &&
   adapterPayloadJson.indexOf('GIZLI_HAM_GORSEL') === -1 &&
   adapterPayloadJson.indexOf('prj-baska') === -1 &&
   adapterPayloadJson.indexOf('sk-test-secret') === -1 &&
   /(belirsiz|bilinmiyor|varsayım)/i.test(liveResp.answer),
   'Canlı API adaptörü: yalnız katı temizlenmiş bağlamı aldı ve belirsiz ölçü notunu koruyarak isAiResponse=true döndü'
  );

  // 6d) Canlı API hata verirse dürüstçe yerel kurallı ipucuna düşmeli (isAiResponse === false)
  const failedLiveResp = G.askMaster('Kerf nedir?', {
   selectedPart: { id: 'P1', name: 'Raf', netSizeMm: { length: 500, width: 200, thickness: 18 }, source: 'kullanici' },
   liveApiAdapter: function(){ throw new Error('Ağ zaman aşımı'); }
  });
  assert(
   failedLiveResp.mode === 'kuralli_ipucu' &&
   failedLiveResp.isAiResponse === false &&
   failedLiveResp.fallbackFromLiveApi === true &&
   failedLiveResp.label === 'Kurallı Yerel İpucu (Canlı Yapay Zekâ API yok)',
   'Canlı API hata yedeği: ağ hatasında dürüstçe yerel kurallı ipucuna (isAiResponse=false) düştü'
  );

 }catch(err){
  errors.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.message ? err.message : String(err)));
 }

 const passed = errors.length === 0;
 const report = {
  id: 'p09',
  name: 'Paket 09 · Kılavuz, Teknik Eğitim ve Yapay Zekâ Ustası',
  ok: passed,
  passed,
  total: results.length + errors.length,
  passedCount: results.length,
  failedCount: errors.length,
  results,
  errors
 };

 if(!passed && opts && opts.throwOnFail){
  throw new Error('P09 TEST BAŞARISIZ:\n' + errors.join('\n'));
 }
 return report;
};
