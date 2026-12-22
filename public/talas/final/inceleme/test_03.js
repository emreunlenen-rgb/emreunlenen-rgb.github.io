window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 03 Doğrulama Testleri (window.TALAS.final.tests.p03)
window.TALAS.final.tests.p03 = function(){
 'use strict';

 const S = window.TALAS.final.sozlesme;
 const O = window.TALAS.final.ornekler;
 const I = window.TALAS.final.inceleme;

 const passed = [];
 const failed = [];

 function assert(cond, label){
  if(cond){
   passed.push('✓ ' + label);
  }else{
   failed.push('✗ ' + label);
  }
 }

 try{
  assert(!!S && !!O && !!I, 'Sözleşme, Örnekler ve Paket 03 İnceleme modülleri yüklü');

  // -------------------------------------------------------------------------
  // 1. Dosya adından bağımsız model çözümleme & açık demo bayrağı
  // -------------------------------------------------------------------------
  const rSofaFile = I.resolveInitialModel({ fileName: 'ceviz_kanepe.jpg', kind: 'fotograf' });
  assert(
   rSofaFile.modelId === null && rSofaFile.isDemo === false && rSofaFile.usedFilenameGuess === false && rSofaFile.requiresUserSelection === true,
   'ceviz_kanepe.jpg dosya adı açık demo bayrağı olmadan kanepe seçmez'
  );

  const rTableFile = I.resolveInitialModel('iskandinav_masa_foto.png');
  assert(
   rTableFile.modelId === null && rTableFile.templateId === 'serbest' && rTableFile.usedFilenameGuess === false,
   'Dosya adındaki masa kelimesine göre tahmin yapılmaz'
  );

  const rRandom = I.resolveInitialModel({ fileName: 'rastgele_odam_123.jpg', kind: 'fotograf' });
  assert(
   rRandom.modelId !== 'ceviz_kanepe' && rRandom.modelId === null,
   'İlgisiz fotoğraf asla varsayılan ceviz_kanepe modeline düşmez'
  );

  const rExplicitDemo = I.resolveInitialModel({ fileName: 'herhangi.jpg' }, { explicitDemoId: 'ceviz_kanepe' });
  assert(
   rExplicitDemo.modelId === 'ceviz_kanepe' && rExplicitDemo.isDemo === true && rExplicitDemo.usedFilenameGuess === false,
   'opts.explicitDemoId === "ceviz_kanepe" verildiğinde kanepe demosu yüklenir'
  );

  // -------------------------------------------------------------------------
  // 2. Paket 01 (final/ai) ve Paket 02 (final/belge) birleşik veri aktarımı
  // -------------------------------------------------------------------------
  const unifiedProj = S.createProject({ id: 'p03-unified', title: 'Birleşik Kaynak Testi', templateId: 'raf' });
  I.ingestSources(unifiedProj, {
   belge: {
    sourceRef: { kind: 'pdf', fileName: 'teknik_foy.pdf', demo: false },
    evidence: [{ id: 'ev-doc-1', kind: 'belge_metni', page: 1, bbox: [0.1, 0.1, 0.5, 0.12], rawText: 'Dış yükseklik 900 mm', confidence: 0.98 }],
    measurements: { dis_boy: { valueMm: 900, source: 'belge', evidenceIds: ['ev-doc-1'] } },
    parts: [{ id: 'P01', name: 'Yan Panel', quantity: 2, netSizeMm: { length: 900, width: 280, thickness: 18 }, evidenceIds: ['ev-doc-1'] }]
   },
   ai: {
    provider: 'yerel_gorsel',
    scaleKnown: false,
    regions: [{ id: 'ev-ai-1', page: 1, bbox: [0.2, 0.3, 0.4, 0.35], label: 'Raf adayı bölge', confidence: 0.71 }],
    parts: [{ id: 'P02', name: 'Raf Adayı', quantity: 3, evidenceIds: ['ev-ai-1'], representative: true }],
    joints: [{ id: 'j-ai-1', type: 'bilinmiyor', parts: ['P01', 'P02'], verified: false, representative: true }]
   }
  });
  assert(
   unifiedProj.evidence.some(e => e.id === 'ev-doc-1') && unifiedProj.evidence.some(e => e.id === 'ev-ai-1'),
   'Paket 01 (AI) ve Paket 02 (Belge) kanıtları tek Project üzerinde birleştirildi'
  );
  assert(
   unifiedProj.measurements.dis_boy.valueMm === 900 && unifiedProj.measurements.dis_boy.source === 'belge',
   'Belge ölçüsü kaynak türü korunarak projeye aktarıldı'
  );

  // -------------------------------------------------------------------------
  // 3. Belirsizlik sorusu öncelik sırası (1: Ölçek, 2: Kalınlık, 3: Birleşim, 4: Derinlik/Detay)
  // -------------------------------------------------------------------------
  const ornekB = O.createOrnekBKitaplikFoto({ isTrial: true });
  const qs = I.buildUncertaintyQuestions(ornekB);
  const ids = qs.map(q => q.id);
  const idxScale = Math.min(ids.indexOf('dis_en'), ids.indexOf('dis_boy'));
  const idxThick = ids.indexOf('yan_kalinlik');
  const idxJoint = ids.indexOf('joints');
  const idxDepth = ids.indexOf('derinlik');

  assert(
   ids[0] === 'dis_en' && ids[1] === 'dis_boy',
   'Belirsizlik diyaloğunda 1. sırada ölçek / dış uzunluklar (dis_en, dis_boy) sorulur'
  );
  assert(
   idxScale >= 0 && idxThick > idxScale && idxJoint > idxThick && idxDepth > idxJoint,
   'Sıralama doğrulandı: Ölçek (1) → Panel kalınlığı (2) → Birleşim tipi (3) → Derinlik ve detaylar (4)'
  );

  // -------------------------------------------------------------------------
  // 4. Ölçeksiz fotoğraf (Örnek B) yanıtlanana kadar kesin kesim listesini kilitler
  // -------------------------------------------------------------------------
  const readyBefore = I.evaluateCutListReadiness(ornekB);
  assert(
   readyBefore.ready === false && I.canGenerateDefiniteCutList(ornekB) === false && readyBefore.blockers.length >= 3,
   'Örnek B (ölçeksiz fotoğraf) yanıtlanmadan kesin kesim listesini kilitler'
  );

  // -------------------------------------------------------------------------
  // 5. Soru erteleme (deferQuestion) projeyi geçerli tutar ve belirsizliği işaretler
  // -------------------------------------------------------------------------
  const deferRes = I.deferQuestion(ornekB, 'yan_kalinlik', 'Kumpas yanımda değil');
  const qsAfterDefer = I.buildUncertaintyQuestions(ornekB);
  const deferredThickQ = qsAfterDefer.find(q => q.id === 'yan_kalinlik');
  assert(
   deferRes.ok === true &&
   ornekB.measurements.yan_kalinlik.valueMm === null &&
   ornekB.measurements.yan_kalinlik.source === 'bilinmiyor' &&
   !!deferredThickQ && deferredThickQ.deferred === true &&
   ornekB.issues.some(i => i.id === 'defer-yan_kalinlik' && i.deferred === true),
   'deferQuestion projeyi geçerli tutar, değer uydurmaz ve belirsizliği işaretler'
  );

  // -------------------------------------------------------------------------
  // 6. Türkçe virgül/nokta ondalık ile yanıtlama ve Örnek B kilidinin açılması
  // -------------------------------------------------------------------------
  const badAns = I.answerQuestion(ornekB, 'dis_en', 'gecersiz_metin', 'kullanici');
  assert(
   badAns.ok === false && ornekB.measurements.dis_en.valueMm === null,
   'Geçersiz sayısal yanıt reddedilir ve asla 0 uydurulmaz'
  );

  const ansComma = I.answerQuestion(ornekB, 'yan_kalinlik', '18,5', 'kullanici');
  assert(
   ansComma.ok === true && ornekB.measurements.yan_kalinlik.valueMm === 18.5 && ornekB.measurements.yan_kalinlik.source === 'kullanici',
   'Türkçe ondalık virgül ("18,5") doğru ayrıştırıldı ve ertelenen soru temizlendi'
  );

  const ansDot = I.answerQuestion(ornekB, 'dis_en', '800.5', 'kullanici');
  assert(
   ansDot.ok === true && ornekB.measurements.dis_en.valueMm === 800.5,
   'Noktalı ondalık ("800.5") doğru ayrıştırıldı'
  );

  // Şimdi Örnek B'nin kalan kritik sorularını temiz değerlerle tamamlayalım
  I.answerQuestion(ornekB, 'dis_en', '800', 'kullanici');
  I.answerQuestion(ornekB, 'dis_boy', '1800', 'kullanici');
  I.answerQuestion(ornekB, 'yan_kalinlik', '18', 'kullanici');
  I.answerQuestion(ornekB, 'joints', 'kavela', 'kullanici');
  I.answerQuestion(ornekB, 'derinlik', '300', 'kullanici');
  I.answerQuestion(ornekB, 'toplam_bosluk', '2', 'kullanici');

  const readyAfter = I.evaluateCutListReadiness(ornekB);
  assert(
   readyAfter.ready === true &&
   I.canGenerateDefiniteCutList(ornekB) === true &&
   ornekB.measurements.raf_net_en.valueMm === 762 &&
   ornekB.measurements.raf_net_en.source === 'hesap',
   'Örnek B tüm kritik sorular yanıtlanınca kesin kesim listesi kilidi açılır (raf_net_en = 762 mm)'
  );

  // -------------------------------------------------------------------------
  // 7. Çelişkili iki belge değerinin tespiti ve çözümü (bağımlı onaylar gözden_gecir)
  // -------------------------------------------------------------------------
  const confProj = O.createOrnekARaf({ isTrial: true });
  // Önce bağımlı raf_net_en ölçüsünü onaylayalım
  S.approveMeasurement(confProj, 'raf_net_en', 'kullanici');
  assert(confProj.measurements.raf_net_en.reviewState === 'onaylandi', 'Çelişki öncesi bağımlı raf_net_en onaylandı');

  // Sayfa 2'den çelişkili dis_en = 820 mm gelsin (Sayfa 1: 800 mm)
  I.ingestDocumentOutput(confProj, {
   dimCandidates: {
    dis_en: [
     { valueMm: 800, source: 'belge', page: 1, bbox: [0.1, 0.14, 0.4, 0.1], rawText: 'Dış en 800 mm (Sayfa 1)' },
     { valueMm: 820, source: 'belge', page: 2, bbox: [0.12, 0.2, 0.4, 0.1], rawText: 'Dış en 820 mm (Sayfa 2)' }
    ]
   }
  });

  const conflicts = I.detectAndListConflicts(confProj);
  const disEnConf = conflicts.find(c => c.field === 'dis_en' && !c.resolved);
  assert(
   !!disEnConf && disEnConf.candidates.length >= 2 && I.canGenerateDefiniteCutList(confProj) === false,
   'Çelişkili iki belge değeri (800 mm vs 820 mm) tespit edildi ve kesin kesim listesi kilitlendi'
  );

  const resConf = I.resolveConflict(confProj, disEnConf.id, '820', 'belge');
  assert(
   resConf.ok === true &&
   confProj.measurements.dis_en.valueMm === 820 &&
   confProj.measurements.dis_en.source === 'belge' &&
   confProj.measurements.raf_net_en.valueMm === 782 &&
   confProj.measurements.raf_net_en.reviewState === 'gozden_gecir' &&
   resConf.invalidatedDependencies.includes('raf_net_en') &&
   confProj.approvals.some(a => a.targetId === 'raf_net_en' && a.reviewState === 'gozden_gecir'),
   'resolveConflict seçilen 820 mm değerini uyguladı ve bağımlı onayları gozden_gecir yaptı'
  );

  // -------------------------------------------------------------------------
  // 8. Bölge işaretleme + Parça birleştirme + Yüz eşleştirme + Şablon değiştirme
  // -------------------------------------------------------------------------
  const editProj = O.createOrnekARaf({ isTrial: true });

  // 8a) Bölge işaretleme (0..1 sınırları ve kullanici_bolgesi kanıtı)
  const regRes = I.addRegionMark(editProj, {
   page: 1,
   bbox: [0.15, 0.22, 0.3, 0.25],
   label: 'Sol yan panel alt kenarı',
   targetPartId: 'P01'
  });
  assert(
   regRes.ok === true &&
   regRes.evidence.kind === 'kullanici_bolgesi' &&
   editProj.evidence.some(e => e.id === regRes.evidence.id) &&
   editProj.parts.find(p => p.id === 'P01').evidenceIds.includes(regRes.evidence.id),
   'addRegionMark 0..1 kullanıcı bölgesini oluşturup hedef parçaya bağladı'
  );

  // 8b) Tekrarlanan parça birleştirme (çift sayım olmadan)
  editProj.parts.push(S.createPart({
   id: 'P02-DUP',
   name: 'Ara Raf (Sayfa 2 tekrar tespiti)',
   quantity: 3,
   material: 'mdf_lam',
   netSizeMm: { length: 762, width: 278, thickness: 18 },
   evidenceIds: ['ev-dup-2']
  }));
  const qtyBefore = editProj.parts.find(p => p.id === 'P02').quantity;
  const mergeRes = I.mergeParts(editProj, 'P02', 'P02-DUP');
  const mergedP02 = editProj.parts.find(p => p.id === 'P02');
  assert(
   mergeRes.ok === true &&
   mergedP02.quantity === qtyBefore &&
   mergedP02.evidenceIds.includes('ev-a-1') &&
   mergedP02.evidenceIds.includes('ev-dup-2') &&
   !editProj.parts.some(p => p.id === 'P02-DUP'),
   'mergeParts tekrarlanan parçayı çift sayım yapmadan birleştirdi ve kanıtları korudu'
  );

  // 8c) İki yüz eşleştirme (pairFaces)
  const pairRes = I.pairFaces(editProj, 'P01', 'ic', 'P02', 'uc', { jointType: 'kavela' });
  assert(
   pairRes.ok === true &&
   editProj.joints.some(j => j.facePair && j.facePair.partA === 'P01' && j.facePair.faceA === 'ic' && j.facePair.partB === 'P02' && j.facePair.faceB === 'uc'),
   'pairFaces iki parça yüzünü project.joints kaydına ekledi'
  );

  // 8d) Şablon değiştirme (switchTemplate) — kullanıcı kanıtlarını kaybetmeden
  const evCountBefore = editProj.evidence.length;
  const swRes = I.switchTemplate(editProj, 'tezgah');
  assert(
   swRes.ok === true &&
   editProj.templateId === 'tezgah' &&
   editProj.evidence.length === evCountBefore &&
   editProj.evidence.some(e => e.id === regRes.evidence.id) &&
   !!editProj.measurements.tabla_kalinlik,
   'switchTemplate şablonu değiştirdi ve tüm kullanıcı kanıtlarını korudu'
  );

  // -------------------------------------------------------------------------
  // 9. XSS Güvenliği ve Bölünmüş Ekran UI Bağlama (renderEditor + bindEditor)
  // -------------------------------------------------------------------------
  const xssProj = S.createProject({
   id: 'p03-xss',
   title: '<script>alert("xss-title")</script>Raf',
   sourceRef: { kind: 'fotograf', fileName: '" onclick="alert(1).jpg', demo: false },
   evidence: [S.createEvidence({ id: 'ev-xss', kind: 'kullanici_bolgesi', page: 1, bbox: [0.1, 0.1, 0.3, 0.2], rawText: '<img src=x onerror=alert(2)><b>Kanıt</b>' })],
   parts: [S.createPart({ id: 'P1', name: '<svg onload=alert(3)>Yan', quantity: 2, evidenceIds: ['ev-xss'] })]
  });
  const html = I.renderEditor(xssProj, { page: 1, selectedEvidenceId: 'ev-xss' });
  assert(
   !html.includes('<script>alert') &&
   !html.includes('<img src=x') &&
   !html.includes('<svg onload=') &&
   html.includes('tfi-split') &&
   html.includes('tfi-left') &&
   html.includes('tfi-right'),
   'renderEditor bölünmüş ekranı üretir ve tüm zararlı HTML/script girdilerini kaçırır (XSS = 0)'
  );

  if(typeof document !== 'undefined' && document.createElement){
   const host = document.createElement('div');
   let changeCount = 0;
   const ctrl = I.bindEditor(host, ornekB, {
    onChange: () => { changeCount++; }
   });
   const bboxBtn = host.querySelector('[data-tfi-action="select-evidence"]');
   if(bboxBtn) bboxBtn.click();
   assert(
    !!ctrl && host.querySelectorAll('.tfi-bbox').length >= 1 && changeCount >= 1,
    'bindEditor sol/sağ bölünmüş ekranı bağlar ve kanıt kutusu tıklamasını işler'
   );
   if(ctrl) ctrl.destroy();
  }
 }catch(err){
  failed.push('✗ Beklenmeyen hata: ' + (err && err.message ? err.message : String(err)));
 }

 return {
  package: 'p03',
  name: 'Paket 03 · Kaynak İnceleme ve Yapay Zekâ Diyaloğu',
  ok: failed.length === 0,
  passed: passed.length,
  failed: failed.length,
  total: passed.length + failed.length,
  results: passed,
  errors: failed
 };
};
