window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 04 Doğrulama Test Paketi (Parametrik Mobilya ve Kısıt Çözümü)
window.TALAS.final.tests.p04 = function(opts){
 const S = window.TALAS.final.sozlesme;
 const G = window.TALAS.final.geometri;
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
  assert(!!S && !!G, 'sozlesme ve geometri modülleri window.TALAS.final altında yüklü');
  assert(G.getTemplates().length === 6, '6 parametrik ürün ailesi tanımlı (raf, kutu, cerceve, cekmece, masa, tezgah)');

  // =========================================================================
  // 1. RAF REGRESYON: 800 - 2*18 - 2 = 762 -> 18->16 = 766, GECMELI ENGEL, ONAY GECERSIZ KILMA
  // =========================================================================
  const raf = O ? G.solve(O.createOrnekARaf({ isTrial: true })) : G.createTemplateProject('raf', { isTrial: true });
  assert(raf.measurements.raf_net_en.valueMm === 762, 'Raf: başlangıç net boyu 800 - 2×18 - 2 = 762 mm');
  assert(raf.parts.find(p => p.id === 'P02').netSizeMm.length === 762, 'Raf: P02 parça boyu 762 mm');
  assert(raf.meta.cutListReady === true, 'Raf: geçerli ölçülerde cutListReady = true');

  // Onaylama + yukari yonlu degisimde bagimli olcunun onayinin gozden_gecir'e dusmesi
  const apYan = S.approveMeasurement(raf, 'yan_kalinlik', 'test');
  const apNet = S.approveMeasurement(raf, 'raf_net_en', 'test');
  assert(apYan.ok && apNet.ok && raf.measurements.yan_kalinlik.reviewState === 'onaylandi' && raf.measurements.raf_net_en.reviewState === 'onaylandi', 'Raf: yan_kalinlik ve raf_net_en onaylandı');

  G.updateMeasurement(raf, 'yan_kalinlik', 16, 'kullanici');
  assert(raf.measurements.raf_net_en.valueMm === 766, 'Raf: yan kalınlık 18 → 16 mm değişince raf_net_en 762 → 766 mm güncellendi');
  assert(raf.parts.find(p => p.id === 'P01').netSizeMm.thickness === 16 && raf.parts.find(p => p.id === 'P02').netSizeMm.length === 766 && raf.parts.find(p => p.id === 'P02').netSizeMm.thickness === 16, 'Raf: 16 mm kalınlık ve 766 mm boy P01/P02 parçalarına yayıldı');
  assert(raf.measurements.yan_kalinlik.reviewState === 'gozden_gecir' && raf.measurements.raf_net_en.reviewState === 'gozden_gecir', 'Raf: yukarı yönlü değişimde yan_kalinlik ve bağımlı raf_net_en onaylandı → gozden_gecir oldu');

  // Yalniz kaynak degisikliginde de bagimli onay gozden_gecir olmali
  S.approveMeasurement(raf, 'yan_kalinlik', 'test');
  S.approveMeasurement(raf, 'raf_net_en', 'test');
  G.updateMeasurement(raf, 'yan_kalinlik', 16, 'varsayim');
  assert(raf.measurements.raf_net_en.reviewState === 'gozden_gecir', 'Raf: yalnızca kaynak türü değiştiğinde (değer aynı kalsa bile) bağımlı onay gozden_gecir oldu');

  // Malzeme yayilimi
  G.setMaterial(raf, 'hus_kontrplak');
  assert(raf.parts.every(p => p.material === 'hus_kontrplak'), 'Raf: malzeme değişikliği tüm parçalara yayıldı');

  // Gecmeli modda yanlar arasi formul ASLA uygulanmamali
  G.setShelfMount(raf, 'gecmeli');
  assert(raf.measurements.raf_net_en.valueMm === null && raf.measurements.raf_net_en.source === 'bilinmiyor', 'Raf (gecmeli): kanal derinliği olmadan arada formülü (766 mm) uygulanmadı');
  assert(raf.issues.some(i => i.code === 'gecmeli_formul_durdu'), 'Raf (gecmeli): gecmeli_formul_durdu uyarısı/hatası üretildi');
  assert(raf.meta.cutListReady === false && raf.meta.scenarioLabel === 'Eğitim senaryosu — doğrulanmamış', 'Raf (gecmeli): kanal derinliği eksik iken cutListReady = false ve doğrulanmamış damgası basıldı');

  // Gecmeli modda gecerli kanal derinligi (6 mm) ile yeniden hesap
  G.updateMeasurement(raf, 'kanal_derinligi', 6, 'kullanici');
  assert(raf.measurements.raf_net_en.valueMm === 780 && raf.joints[0].type === 'gecmeli_kanal' && raf.joints[0].channelDepthMm === 6, 'Raf (gecmeli): 6 mm kanal ile raf_net_en = 800 - 2×(16 - 6) = 780 mm ve bağlantı güncellendi');

  // =========================================================================
  // 2. TUM 6 SABLONUN GECERLI + CELISKILI ORNEKLERI (TOPLAM 12 ORNEK)
  // =========================================================================
  const examples = G.getProductExamples();
  assert(examples.length === 12, 'getProductExamples() tam 12 örnek döndürdü (6 geçerli + 6 çelişkili)');

  const families = ['raf', 'kutu', 'cerceve', 'cekmece', 'masa', 'tezgah'];
  families.forEach(fam => {
   const famEx = examples.filter(e => e.templateId === fam);
   const validEx = famEx.find(e => e.valid === true);
   const invalidEx = famEx.find(e => e.valid === false);
   assert(!!validEx && !!invalidEx, fam + ': en az 1 geçerli ve 1 çelişkili örnek mevcut');

   // Gecerli ornek kontrolleri
   const vp = validEx.project;
   assert(Array.isArray(vp.parts) && vp.parts.length >= 2 && vp.measurements && typeof vp.measurements === 'object', fam + ' geçerli: ortak Project.parts[] & measurements{} sözleşmesine uyuyor');
   assert(vp.meta.cutListReady === true && vp.issues.filter(i => i.severity === 'kritik').length === 0, fam + ' geçerli: sıfır kritik hata ve cutListReady = true');

   // Celiskili ornek kontrolleri
   const ip = invalidEx.project;
   assert(ip.issues.some(i => i.severity === 'kritik'), fam + ' çelişkili: en az bir kritik kısıt hatası tespit edildi');
   assert(ip.meta.cutListReady === false && ip.meta.scenarioLabel === 'Eğitim senaryosu — doğrulanmamış', fam + ' çelişkili: cutListReady = false ve "Eğitim senaryosu — doğrulanmamış" damgalandı');
  });

  // 6 sablonun spesifik formul kontrolleri
  const exKutuOk = examples.find(e => e.id === 'ex-kutu-gecerli').project;
  assert(exKutuOk.measurements.d2.valueMm === 14 && exKutuOk.measurements.merkez_x.valueMm === 9, 'Kutu geçerli: d2 = 30 - 18 + 2 = 14 mm, merkez = 9 mm');
  const exKutuBad = examples.find(e => e.id === 'ex-kutu-celiskili').project;
  assert(exKutuBad.measurements.d2.valueMm === 24 && exKutuBad.issues.some(i => i.code === 'delik_tasmasi' && i.severity === 'kritik'), 'Kutu çelişkili: d2 = 24 >= 18 mm duvar delinmesi yakalandı');

  // Kutu dipte kalma (bottoming: a + d2 <= l) testi
  const kutuBottom = G.createTemplateProject('kutu', { isTrial: true, values: { t: 22, l: 30, a: 18, p: 0 } });
  assert(kutuBottom.measurements.d2.valueMm === 12 && kutuBottom.issues.some(i => i.code === 'dipte_kalan_kavela' && i.severity === 'kritik') && kutuBottom.meta.cutListReady === false, 'Kutu bottoming: a + d2 = 30 <= 30 (p=0) dipte kalan kavela hatası yakalandı');

  const exCerceveOk = examples.find(e => e.id === 'ex-cerceve-gecerli').project;
  assert(exCerceveOk.measurements.innerW.valueMm === 350 && exCerceveOk.measurements.innerH.valueMm === 250 && exCerceveOk.measurements.diagonal_target.valueMm === 500, 'Çerçeve geçerli: iç 350×250 mm ve hedef çapraz hypot(400, 300) = 500 mm');

  const exCekmeceOk = examples.find(e => e.id === 'ex-cekmece-gecerli').project;
  assert(exCekmeceOk.measurements.boxW.valueMm === 590 && exCekmeceOk.measurements.frontW.valueMm === 554, 'Çekmece geçerli: boxW = 590 mm, frontW = 554 mm');
  // Cekmece ray boslugu degisimi yayilimi
  G.updateMeasurement(exCekmeceOk, 'r', 13, 'kullanici');
  assert(exCekmeceOk.measurements.boxW.valueMm === 589 && exCekmeceOk.measurements.frontW.valueMm === 553 && exCekmeceOk.parts.find(p => p.id === 'P02').netSizeMm.length === 553, 'Çekmece: ray boşluğu 12,5 → 13 mm değişimi boxW/frontW ve P02 parçasına yayıldı');

  const exMasaOk = examples.find(e => e.id === 'ex-masa-gecerli').project;
  assert(exMasaOk.measurements.legLen.valueMm === 730 && exMasaOk.measurements.longRail.valueMm === 1200 && exMasaOk.measurements.shortRail.valueMm === 515 && exMasaOk.measurements.legCenter.valueMm === 32.5, 'Masa geçerli: legLen=730, longRail=1200, shortRail=515, legCenter=32,5 mm');
  // Masa tasma degisimi yayilimi
  G.updateMeasurement(exMasaOk, 'e', 55, 'kullanici');
  assert(exMasaOk.measurements.longRail.valueMm === 1180 && exMasaOk.measurements.shortRail.valueMm === 495 && exMasaOk.parts.find(p => p.id === 'K01').netSizeMm.length === 1180, 'Masa: taşma 45 → 55 mm değişimi uzun/kısa kayıtlara ve K01 parçasına yayıldı');

  // =========================================================================
  // 3. BAGIMLILIK DONGUSU TESPITI (A -> B -> A)
  // =========================================================================
  const cycProj = S.createProject({
   id: 'test-cycle',
   title: 'Döngü Testi',
   templateId: 'serbest',
   isTrial: true,
   measurements: {
    A: S.createMeasurement({ id: 'A', label: 'Ölçü A', valueMm: null, source: 'hesap', formula: 'B + 10', dependsOn: ['B'] }),
    B: S.createMeasurement({ id: 'B', label: 'Ölçü B', valueMm: null, source: 'hesap', formula: 'A - 10', dependsOn: ['A'] })
   }
  });
  const cycRes = G.detectCycle(cycProj.measurements);
  assert(cycRes.hasCycle === true && cycRes.cycle.length === 3 && cycRes.cycle[0] === cycRes.cycle[2] && cycRes.cycle.includes('A') && cycRes.cycle.includes('B'), 'detectCycle: A → B → A döngüsü topolojik DFS ile yakalandı (' + cycRes.cycle.join(' → ') + ')');

  G.solve(cycProj);
  const cycIssue = cycProj.issues.find(i => i.code === 'bagimlilik_dongusu' && i.severity === 'kritik');
  assert(!!cycIssue && Array.isArray(cycIssue.cycle) && cycIssue.cycle.length === 3, 'solve: döngü yolu issues[] içine kritik hata olarak eklendi');
  assert(cycProj.meta.cutListReady === false && cycProj.meta.scenarioLabel === 'Eğitim senaryosu — doğrulanmamış', 'solve: döngü varken cutListReady = false ve doğrulanmamış damgası korundu');

  // =========================================================================
  // 4. DOGRULANMAMIS PERSPEKTIF PIKSEL ORANI REDDI
  // =========================================================================
  const photoProj = O ? O.createOrnekBKitaplikFoto({ isTrial: true }) : G.createTemplateProject('raf', { isTrial: true, values: { dis_en: null }, meta: { unscaledPhoto: true } });
  const pxAttempt = G.convertPixelRatioToMm(photoProj, 640, 0.8, 'dis_en');
  assert(pxAttempt.ok === false && pxAttempt.refused === true && pxAttempt.valueMm === null, 'Perspektif piksel oranı: doğrulanmamış ölçekte mm dönüşümü reddedildi');
  assert(photoProj.measurements.dis_en.valueMm === null && photoProj.measurements.dis_en.source === 'bilinmiyor', 'Perspektif piksel oranı: dis_en bilinmiyor (null) kaldı, gerçek mm uydurulmadı');
  G.solve(photoProj);
  assert(photoProj.issues.some(i => i.code === 'perspektif_piksel_reddedildi'), 'Perspektif piksel oranı: issues[] içinde uyarı üretildi');
  assert(photoProj.meta.cutListReady === false && photoProj.meta.scenarioLabel === 'Eğitim senaryosu — doğrulanmamış', 'Perspektif piksel oranı: cutListReady = false ve doğrulanmamış damgası basıldı');

  // Olcu nesnesinin kendisinde 'px' denemesi de solve icinde reddedilmeli
  const pxMeasureProj = G.createTemplateProject('raf', { isTrial: true });
  pxMeasureProj.measurements.dis_en.originalUnit = 'px';
  pxMeasureProj.measurements.dis_en.fromPerspectivePixel = true;
  G.solve(pxMeasureProj);
  assert(pxMeasureProj.measurements.dis_en.valueMm === null && pxMeasureProj.issues.some(i => i.code === 'perspektif_piksel_reddedildi'), 'solve: ölçüm içi perspektif piksel girişimi otomatik sıfırlandı ve uyarı verildi');

  // =========================================================================
  // 5. TEZGAH ("Atölyemi kuruyorum"): ODAYA SIGMA TASMASI & SIFIR DAYANIM IDDIASI
  // =========================================================================
  const tzOk = O ? G.solve(O.createAtolyemiKuruyorumTezgah({ isTrial: true })) : examples.find(e => e.id === 'ex-tezgah-gecerli').project;
  assert(tzOk.measurements.ayak_boyu.valueMm === 814 && tzOk.measurements.uzun_kayit.valueMm === 1260 && tzOk.measurements.kisa_kayit.valueMm === 460 && tzOk.measurements.alt_raf_en.valueMm === 1260, 'Tezgâh geçerli: ayak_boyu=814, uzun_kayit=1260, kisa_kayit=460, alt_raf_en=1260 mm');
  assert(tzOk.meta.cutListReady === true, 'Tezgâh geçerli: 2600×2100 atölye alanına güvenli yürüme payıyla sığıyor');
  assert(tzOk.meta.educationalOnly === true && tzOk.meta.noStructuralClaim === true && tzOk.meta.loadClaim === false, 'Tezgâh: educationalOnly=true, noStructuralClaim=true, loadClaim=false işaretli');
  assert(tzOk.assumptions.some(a => /eğitim/i.test(a.text) && /dayanım|mukavemet|yük/i.test(a.text) && /içermez|yok/i.test(a.text)), 'Tezgâh: varsayımlarda açıkça yapısal yük/taşıma dayanımı iddiası olmadığı belirtiliyor');

  // Odaya sigmayan tezgah tasmasi + dar yurume payi kontrolu
  const tzBad = examples.find(e => e.id === 'ex-tezgah-celiskili').project;
  assert(tzBad.issues.some(i => i.code === 'oda_tasmasi' && i.severity === 'kritik'), 'Tezgâh çelişkili: 1800 mm > 1400 mm oda taşması kritik hata olarak yakalandı');
  assert(tzBad.meta.cutListReady === false && tzBad.meta.scenarioLabel === 'Eğitim senaryosu — doğrulanmamış', 'Tezgâh çelişkili: cutListReady = false ve doğrulanmamış damgalandı');
  assert(tzBad.meta.noStructuralClaim === true && tzBad.assumptions.some(a => /dayanım|mukavemet|yük/i.test(a.text)), 'Tezgâh çelişkili: sıfır dayanım iddiası varsayımı korunuyor');

  // Yalniz yurume payi yetersiz olan durum testi (oda eni 1650, tezgah 1500 -> 150 mm < 300 mm kritik)
  const tzTight = G.createTemplateProject('tezgah', {
   isTrial: true,
   values: { alan_en: 1650, alan_derinlik: 2100, dis_en: 1500, derinlik: 700 }
  });
  assert(tzTight.issues.some(i => i.code === 'yurume_payi_yetersiz' && i.severity === 'kritik') && tzTight.meta.cutListReady === false, 'Tezgâh dar yürüme payı: 150 mm kalan boşluk kritik hata olarak yakalandı');

 }catch(err){
  errors.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.message ? err.message : String(err)));
 }

 const passed = errors.length === 0;
 const report = {
  id: 'p04',
  name: 'Paket 04 · Parametrik Mobilya ve Kısıt Çözümü',
  ok: passed,
  passed,
  total: results.length + errors.length,
  passedCount: results.length,
  failedCount: errors.length,
  results,
  errors
 };

 if(!passed && opts && opts.throwOnFail){
  throw new Error('P04 TEST BAŞARISIZ:\n' + errors.join('\n'));
 }
 return report;
};
