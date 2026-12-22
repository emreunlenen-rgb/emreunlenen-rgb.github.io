window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 06 Doğrulama Test Paketi (Atölyem, Ekipman ve Kişisel Üretim Yolu)
window.TALAS.final.tests.p06 = function(opts){
 const S = window.TALAS.final.sozlesme;
 const O = window.TALAS.final.ornekler;
 const A = window.TALAS.final.atolye;
 const LegacyEq = window.TALAS.ekipman;

 const results = [];
 const errors = [];

 function assert(cond, label){
  if(cond){
   results.push('✓ ' + label);
  }else{
   errors.push('✗ ' + label);
  }
 }

 // Test sırasında localStorage'daki mevcut kayıtları yedekle (temiz bırak!)
 let prevFinalAtolye = null;
 let prevLegacyEq = null;
 try{
  prevFinalAtolye = localStorage.getItem(A ? A.STORE_KEY : 'talas.final.atolye.1');
  prevLegacyEq = localStorage.getItem('talas.ekipman.1');
 }catch(_){}

 try{
  // =========================================================================
  // 1. MODÜL YÜKLEME, İZOLE DEPOLAMA VE ESKİ TALAS.ekipman UYUMLULUĞU
  // =========================================================================
  assert(!!S && !!O && !!A, 'sozlesme, ornekler ve atolye modülleri window.TALAS.final altında yüklü');
  assert(A.STORE_KEY === 'talas.final.atolye.1', 'İzole depolama anahtarı talas.final.atolye.1 olarak tanımlı');

  const presets = A.listPresets();
  const presetIds = presets.map(p => p.profileId);
  assert(presetIds.includes('bos_atolye') && presetIds.includes('ev_cnc_yok') && presetIds.includes('tam_atolye'), '3 hazır profil tanımlı: bos_atolye, ev_cnc_yok, tam_atolye');

  const pBos = A.getPreset('bos_atolye');
  const pEv = A.getPreset('ev_cnc_yok');
  const pTam = A.getPreset('tam_atolye');
  assert(pBos.handTools.length === 0 && pBos.machines.length === 0 && pBos.builtWorkbenches.length === 0, 'bos_atolye tamamen boş başlar (0 el aleti, 0 makine, 0 tezgâh)');
  assert(pEv.machines.includes('daire_testere') && !pEv.machines.includes('tezgah_testere') && !pEv.machines.includes('cnc_router') && pEv.builtWorkbenches.length === 0, 'ev_cnc_yok: el dairesel testere ve temel aletler var; CNC, tezgâh testere ve hazır tezgâh yok');
  assert(pTam.machines.includes('tezgah_testere') && pTam.machines.includes('gonye_testere') && pTam.machines.includes('dik_freze') && pTam.machines.includes('kalinlik_planya') && pTam.machines.includes('toz_emisi') && pTam.builtWorkbenches.length === 1, 'tam_atolye: tezgâh testere, gönye kesme, freze, planya, toz emiş ve onaylı çalışma tezgâhı mevcut');

  // Opsiyonel profil alanlarının kaydedilip izole anahtardan geri okunması
  const customProf = A.createWorkshopProfile({
   profileId: 'ozel_test',
   name: 'Kişisel Hobi Köşesi',
   spaceMm: { width: 3200, depth: 2400, ceiling: 2700 },
   materialsOnHand: [{ id: 'm1', name: '18 mm Huş Kontrplak', material: 'hus_kontrplak', thicknessMm: 18, lengthMm: 1220, widthMm: 610, quantity: 2 }],
   handTools: ['el_testere', 'matkap', 'gonye', 'metre'],
   machines: ['daire_testere'],
   experienceLevel: 'orta',
   builtWorkbenches: []
  });
  const saveRes = A.saveProfile(customProf);
  const loadedProf = A.loadProfile();
  assert(saveRes.ok && loadedProf.profileId === 'ozel_test' && loadedProf.spaceMm.width === 3200 && loadedProf.spaceMm.ceiling === 2700 && loadedProf.materialsOnHand.length === 1 && loadedProf.experienceLevel === 'orta', 'Kişisel atölye profili (spaceMm, materialsOnHand, experienceLevel) talas.final.atolye.1 altında kaydedilip geri yüklendi');

  // Eski TALAS.ekipman salt-okunur okunur ve ASLA bozulmaz
  if(LegacyEq){
   const beforeLegacyList = LegacyEq.getOwnedList().slice().sort().join(',');
   const beforeLegacyPreset = LegacyEq.getPreset();
   const legacyRead = A.readLegacyEkipman();
   const fromLegacy = A.createProfileFromLegacyEkipman();
   const afterLegacyList = LegacyEq.getOwnedList().slice().sort().join(',');
   const afterLegacyPreset = LegacyEq.getPreset();
   assert(legacyRead.available === true && Array.isArray(legacyRead.ownedLegacy) && fromLegacy.handTools.length > 0, 'Mevcut window.TALAS.ekipman salt-okunur okunup atölye profiline aktarılabildi');
   assert(beforeLegacyList === afterLegacyList && beforeLegacyPreset === afterLegacyPreset, 'Mevcut window.TALAS.ekipman durumu ve talas.ekipman.1 kesinlikle değiştirilmedi');
   assert(fromLegacy.builtWorkbenches.length === 0, 'Eski ekipman kaydından uydurma onaylı tezgâh üretilmedi');
  }else{
   assert(A.readLegacyEkipman().available === false, 'TALAS.ekipman yüklü değilken readLegacyEkipman() güvenle available:false döndürdü');
  }

  // =========================================================================
  // 2. KRİTİK "ATÖLYEMİ KURUYORUM" TEZGÂH YAŞAM DÖNGÜSÜ
  // =========================================================================
  const wsLife = A.getPreset('bos_atolye');
  const tezgahProj = O.createAtolyemiKuruyorumTezgah({ isTrial: true });
  const dolapProj = O.createAtolyemiKuruyorumDolap({ isTrial: true });

  // Adım 2a: Boş atölyede henüz yapılmamış tezgâh hazır kaynak DEĞİLDİR
  assert(A.isWorkbenchAvailableForProject(wsLife, tezgahProj) === false, 'Atölyemi kuruyorum (boş atölye): henüz yapılmamış ilk tezgâh kendi yapımında hazır kaynak sayılmaz');
  assert(A.isWorkbenchAvailableForProject(wsLife, dolapProj) === false, 'Atölyemi kuruyorum (boş atölye): onaylanmamış tezgâh sonraki dolap projesi için de hazır kaynak sayılmaz');

  const routeTezgahBos = A.evaluateProductionRoute(tezgahProj, wsLife);
  assert(routeTezgahBos.workbenchReady === false, 'İlk tezgâh üretim rotasında workbenchReady === false');

  // Adım 2b: Onaysız sahte tezgâh kaydı veya ham 'calisma_tezgahi' metni ASLA geçerli sayılmaz
  const wsUnconfirmed = A.createWorkshopProfile({
   profileId: 'bos_atolye',
   handTools: ['calisma_tezgahi', 'el_testere', 'matkap'],
   machines: [],
   builtWorkbenches: [{
    id: 'wb-ilk-tezgah-1',
    title: 'Henüz bitmeyen tezgâh',
    dims: { length: 1500, width: 700, height: 850 },
    confirmedAt: null,
    userConfirmed: false,
    builtConfirmed: false
   }]
  });
  assert(A.isWorkbenchAvailableForProject(wsUnconfirmed, tezgahProj) === false, 'builtConfirmed !== true olan tezgâh kendi yapımında ASLA hazır sayılmaz');
  assert(A.isWorkbenchAvailableForProject(wsUnconfirmed, dolapProj) === false, 'builtConfirmed !== true olan tezgâh (handTools içinde yazsa bile) sonraki projede ASLA hazır sayılmaz');

  // Adım 2c: Kullanıcı onayı (userConfirmed: true) OLMADAN confirmWorkbenchBuilt reddedilir
  const badConfirm1 = A.confirmWorkbenchBuilt(wsLife, tezgahProj);
  const badConfirm2 = A.confirmWorkbenchBuilt(wsLife, tezgahProj, { userConfirmed: false });
  assert(badConfirm1.ok === false && badConfirm2.ok === false && wsLife.builtWorkbenches.length === 0 && tezgahProj.meta.builtConfirmed === false, 'userConfirmed !== true iken confirmWorkbenchBuilt reddedildi; tezgâh envantere eklenmedi');

  // Adım 2d: Boş atölyeye temel el aletleri ekli (veya ev_cnc_yok) iken tezgâh ÖNCESİ dolap rotası
  const wsBeforeBuild = A.getPreset('ev_cnc_yok');
  const dolapBefore = A.evaluateProductionRoute(dolapProj, wsBeforeBuild);
  assert(dolapBefore.workbenchReady === false && dolapBefore.doableCount === 0 && dolapBefore.outsourcedCount >= 1 && dolapBefore.safetyWarnings.some(w => w.code === 'calisma_tezgahi_hazir_degil'), 'Tezgâh onaylanmadan önce atolyemi-kuruyorum-dolap: workbenchReady=false, doableCount=0, güvenlik uyarısı aktif');

  // Adım 2e: Kullanıcı gerçek hayatta tamamlandığını açıkça onaylar!
  const okConfirmBos = A.confirmWorkbenchBuilt(wsLife, tezgahProj, { userConfirmed: true });
  assert(okConfirmBos.ok === true && okConfirmBos.confirmed === true, 'Kullanıcı "Tezgâh gerçek hayatta tamamlandı" (userConfirmed:true) onayını verdi');
  assert(wsLife.builtWorkbenches.length === 1 && wsLife.builtWorkbenches[0].id === 'wb-ilk-tezgah-1' && wsLife.builtWorkbenches[0].dims.length === 1500 && wsLife.builtWorkbenches[0].dims.width === 700 && wsLife.builtWorkbenches[0].dims.height === 850 && !!wsLife.builtWorkbenches[0].confirmedAt, 'Onaylanan tezgâh id, title, dims (1500×700×850) ve confirmedAt ile builtWorkbenches[] içine eklendi');
  assert(wsLife.handTools.includes('calisma_tezgahi') && tezgahProj.meta.builtConfirmed === true, 'Onay sonrası calisma_tezgahi kaynaklara ve proje metasına işlendi');

  // KRİTİK KURAL: Onaylandıktan sonra bile o tezgâh KENDİ YAPIMI için hazır kaynak sayılmaz!
  assert(A.isWorkbenchAvailableForProject(wsLife, tezgahProj) === false, 'Tezgâh onaylandıktan sonra bile KENDİ yapım projesi (role: ilk_tezgah) için hazır kaynak sayılmaz');

  // Adım 2f: Sonraki ürün (atolyemi-kuruyorum-dolap) onaylı tezgâhı HEMEN hazır kaynak görür!
  assert(A.isWorkbenchAvailableForProject(wsLife, dolapProj) === true, 'Boş atölyede onaylanan tezgâh, sonraki dolap projesi için anında hazır kaynak oldu');
  const dolapBosAfter = A.evaluateProductionRoute(dolapProj, wsLife);
  assert(dolapBosAfter.workbenchReady === true && dolapBosAfter.availableResources.includes('calisma_tezgahi') && dolapBosAfter.operations.every(op => !op.missingTools.includes('calisma_tezgahi')), 'Boş atölye + onaylı tezgâh: dolap projesinde workbenchReady=true ve calisma_tezgahi artık eksik araç değil');

  // Aynı yaşam döngüsü temel el aletli atölyede (wsBeforeBuild) rotayı ve güvenliği doğrudan iyileştirir
  const tezgahProj2 = O.createAtolyemiKuruyorumTezgah({ isTrial: true });
  A.confirmWorkbenchBuilt(wsBeforeBuild, tezgahProj2, { userConfirmed: true });
  const dolapAfter = A.evaluateProductionRoute(dolapProj, wsBeforeBuild);
  assert(dolapAfter.workbenchReady === true && dolapAfter.doableCount === 3 && dolapAfter.outsourcedCount === 0 && dolapAfter.outsourcedCostTry === 0, 'Tezgâh onayı sonrası atolyemi-kuruyorum-dolap tüm 3 işlemi yapilabilir (0→3), dış maliyet 0 TL oldu');
  assert(dolapAfter.estimatedTimeFactor < dolapBefore.estimatedTimeFactor, 'Tezgâh onayı sonrası tahmini süre katsayısı iyileşti (' + dolapBefore.estimatedTimeFactor + ' → ' + dolapAfter.estimatedTimeFactor + ')');
  assert(!dolapAfter.safetyWarnings.some(w => w.code === 'calisma_tezgahi_hazir_degil'), 'Tezgâh onayı sonrası "çalışma tezgâhı hazır değil" güvenlik uyarısı kalktı');

  // =========================================================================
  // 3. AYNI PROJEDE 'ev_cnc_yok' vs 'tam_atolye' KARŞILAŞTIRMASI
  // =========================================================================
  const sameProject = O.createAtolyemiKuruyorumTezgah({ isTrial: true });
  const routeEv = A.evaluateProductionRoute(sameProject, A.getPreset('ev_cnc_yok'));
  const routeTam = A.evaluateProductionRoute(sameProject, A.getPreset('tam_atolye'));

  assert(routeEv.profileId === 'ev_cnc_yok' && routeTam.profileId === 'tam_atolye', 'Karşılaştırma aynı proje üzerinde ev_cnc_yok ve tam_atolye profilleriyle çalıştı');
  assert(routeTam.doableCount === 6 && routeTam.outsourcedCount === 0 && routeTam.outsourcedCostTry === 0 && routeTam.estimatedTimeFactor === 1.0, 'tam_atolye: 6/6 yapilabilir, 0 dışarıda hazırlatma, 0 TL dış maliyet, 1.0× süre katsayısı');
  assert(routeEv.doableCount < routeTam.doableCount && routeEv.outsourcedCount > routeTam.outsourcedCount, 'ev_cnc_yok vs tam_atolye: farklı yapılabilir (' + routeEv.doableCount + ' vs ' + routeTam.doableCount + ') ve dışarıda hazırlat (' + routeEv.outsourcedCount + ' vs ' + routeTam.outsourcedCount + ') sayıları üretildi');
  assert(routeEv.outsourcedCostTry > 0 && routeEv.outsourcedCostTry > routeTam.outsourcedCostTry, 'ev_cnc_yok için şeffaf dışarıda hazırlatma maliyeti hesaplandı (' + routeEv.outsourcedCostTry + ' TL > 0 TL)');
  assert(routeEv.estimatedTimeFactor > routeTam.estimatedTimeFactor, 'ev_cnc_yok süre katsayısı tam_atolye katsayısından büyük (' + routeEv.estimatedTimeFactor + '× > ' + routeTam.estimatedTimeFactor + '×)');

  const evOp1 = routeEv.operations.find(o => o.operationId === 'op-tz-1');
  const tamOp1 = routeTam.operations.find(o => o.operationId === 'op-tz-1');
  assert(evOp1.status === 'disarida_hazirlat' && evOp1.outsourcedCostTry === 350 && tamOp1.status === 'yapilabilir', 'Büyük levha kesimi: ev_cnc_yok -> disarida_hazirlat (350 TL), tam_atolye -> yapilabilir');

  // =========================================================================
  // 4. TÜM 4 ROTA DURUMUNUN (yapilabilir, disarida_hazirlat, ek_bilgi_gerekli, uzman_destegi) DOĞRULANMASI
  // =========================================================================
  // 4a) ek_bilgi_gerekli — Ölçeksiz fotoğraf (Örnek B) ve eksik kör delik derinliği (Örnek A)
  const ornekB = O.createOrnekBKitaplikFoto({ isTrial: true });
  ornekB.operations.push(
   S.createOperation({ id: 'op-b-cut', title: 'Kitaplık panel kesimi', category: 'kesim', requiredTools: ['tezgah_testere'] }),
   S.createOperation({ id: 'op-b-mount', title: 'Taşıyıcı duvar ankrajı (ağır yük)', category: 'yapisal_yuk', structuralLoad: true })
  );
  const routeB = A.evaluateProductionRoute(ornekB, A.getPreset('tam_atolye'));
  assert(routeB.operations.find(o => o.operationId === 'op-b-cut').status === 'ek_bilgi_gerekli', 'Örnek B ölçeksiz fotoğraf kesimi (tam atölyede bile) ek_bilgi_gerekli olarak kilitlendi');
  assert(routeB.operations.find(o => o.operationId === 'op-b-mount').status === 'uzman_destegi', 'Yapısal yük taşıyan montaj işlemi uzman_destegi olarak sınıflandırıldı');

  const ornekA = O.createOrnekARaf({ isTrial: true });
  ornekA.operations.push(
   S.createOperation({ id: 'op-a-drill', title: 'Kör kavela deliği açma', category: 'delme', requiredTools: ['matkap'] })
  );
  const routeA = A.evaluateProductionRoute(ornekA, A.getPreset('tam_atolye'));
  assert(routeA.operations.find(o => o.operationId === 'op-a-drill').status === 'ek_bilgi_gerekli', 'Örnek A bilinmeyen kör delik derinliği ile delme işlemi ek_bilgi_gerekli döndürdü');

  // =========================================================================
  // 5. SIKI GÜVENLİK KALKANI: EKSİK MAKİNE ASLA TEHLİKELİ UYDURMA ÖNERMEZ!
  // =========================================================================
  const unsafeSamples = [
   'El dairesel testereyi ters çevirip tezgâh testere gibi kullanın.',
   'Mengenesiz ve kılavuzsuz serbest elde dik freze ile kanal açın.',
   'Sandalye üstünde motorlu testere ile hızlıca kesim yapın.',
   'Avuç taşlama makinesine ahşap testere bıçağı takıp kesin.',
   'El planyasını ters bağlayarak sabit planya gibi kullanın.',
   'Yarma kamasını söküp koruyucusuz tezgâh testere kullanın.'
  ];
  assert(unsafeSamples.every(txt => A.checkSafetyGuard(txt).safe === false), 'checkSafetyGuard() tüm 6 yasaklı tehlikeli uydurma pratiği yakaladı');

  // Eksik tüm kritik makineler için üretilen öneriler güvenlik kalkanından %100 geçmeli
  const multiMachineProj = S.createProject({
   id: 'test-safety-proj',
   title: 'Çoklu Makine Güvenlik Testi',
   isTrial: true,
   parts: [S.createPart({ id: 'P1', name: 'MDF Panel', quantity: 2, material: 'mdf_lam', netSizeMm: { length: 1200, width: 600, thickness: 18 } })],
   operations: [
    S.createOperation({ id: 's-1', title: 'Levha kesimi', category: 'kesim', requiredTools: ['tezgah_testere'] }),
    S.createOperation({ id: 's-2', title: 'Arkalık kanalı açma', category: 'kanal', requiredTools: ['dik_freze'] }),
    S.createOperation({ id: 's-3', title: 'Kaba kereste planyalama', category: 'kesim', requiredTools: ['kalinlik_planya'] }),
    S.createOperation({ id: 's-4', title: 'CNC cep boşaltma', category: 'cnc', requiredTools: ['cnc_router'] }),
    S.createOperation({ id: 's-5', title: 'PVC kenar bantlama', category: 'bantlama', requiredTools: ['kenar_bantlama'] })
   ]
  });
  const routeSafety = A.evaluateProductionRoute(multiMachineProj, A.getPreset('ev_cnc_yok'));
  const allSuggestionsSafe = routeSafety.operations.every(op =>
   A.checkSafetyGuard(op.reason).safe && A.checkSafetyGuard(op.safeAlternative || '').safe
  );
  assert(allSuggestionsSafe === true, 'Eksik makinelerde üretilen tüm rota gerekçeleri ve güvenli alternatifler güvenlik kalkanından %100 geçti');
  assert(routeSafety.operations.every(op => op.status === 'disarida_hazirlat') && routeSafety.safetyWarnings.some(w => w.blockedUnsafePracticeId === 'upside_down_circular_saw') && routeSafety.safetyWarnings.some(w => w.blockedUnsafePracticeId === 'freehand_router_unclamped'), 'Eksik tezgâh testere/freze/planya/CNC adımları güvenli dışarıda hazırlatmaya yönlendirildi ve yasaklı uydurmalar safetyWarnings[] içine kaydedildi');

  // =========================================================================
  // 6. DOĞRULANMIŞ vs ÖRNEK DONANIM KARTLARI AYIRIMI
  // =========================================================================
  const cards = A.getHardwareCards();
  assert(Array.isArray(cards.verified) && cards.verified.length >= 2 && Array.isArray(cards.examples) && cards.examples.length >= 2, 'getHardwareCards() doğrulanmış ve örnek kartları ayrı gruplarda döndürdü');
  assert(cards.verified.every(c => c.verified === true && c.cardKind === 'dogrulanmis' && c.sourceMeta && !!c.sourceMeta.standardOrBrand && !!c.sourceMeta.documentRef), 'Tüm doğrulanmış kartlarda verified:true, cardKind:"dogrulanmis" ve açık standart/üretici doküman metaverisi mevcut');
  assert(cards.examples.every(c => c.verified === false && c.cardKind === 'ornek' && c.isFactoryCatalog === false && !!c.catalogDisclaimer && /katalo[gğ]/i.test(c.catalogDisclaimer) && c.sourceMeta.documentRef === null), 'Tüm örnek kartlar verified:false, cardKind:"ornek" olarak işaretli ve fabrika kataloğu olmadığı uyarısını taşıyor');
  const verIds = new Set(cards.verified.map(c => c.id));
  assert(cards.examples.every(c => !verIds.has(c.id)), 'Doğrulanmış ve örnek kart listeleri arasında çakışma yok');
  assert(A.getHardwareCards({ filter: 'verified' }).length === cards.verified.length && A.getHardwareCards({ filter: 'ornek' }).length === cards.examples.length, 'getHardwareCards() filtre seçenekleri (verified / ornek) doğru alt kümeleri döndürdü');

  const unverifiedHwProj = S.createProject({
   id: 'test-hw-unverified',
   title: 'Örnek Donanım Doğrulama Testi',
   isTrial: true,
   operations: [
    S.createOperation({ id: 'op-hw-1', title: 'Teleskopik ray montajı', category: 'montaj', requiredTools: ['matkap'] })
   ]
  });
  unverifiedHwProj.operations[0].requiredHardwareIds = ['hw-orn-teleskopik-ray'];
  const routeHwUnver = A.evaluateProductionRoute(unverifiedHwProj, A.getPreset('tam_atolye'));
  assert(routeHwUnver.operations[0].status === 'ek_bilgi_gerekli', 'Doğrulanmamış örnek donanım kartına bağlı işlem ek_bilgi_gerekli olarak işaretlendi');

  // =========================================================================
  // 7. OPSİYONEL ALAN KONTROLÜ & XSS-GÜVENLİ HTML ÖZETİ
  // =========================================================================
  const tightWs = A.createWorkshopProfile({ profileId: 'ev_cnc_yok', spaceMm: { width: 1200, depth: 1000, ceiling: 2500 } });
  const tightRoute = A.evaluateProductionRoute(sameProject, tightWs);
  assert(tightRoute.spaceCheck.checked === true && tightRoute.spaceCheck.fits === false && tightRoute.safetyWarnings.some(w => w.code === 'atolye_alan_uyarisi'), 'Tanımlı atölye alanına sığmayan tezgâh için spaceCheck.fits=false ve alan uyarısı üretildi');

  const xssProj = S.createProject({
   id: 'xss-op-test',
   title: '<script>alert(1)</script>Raf',
   isTrial: true,
   operations: [S.createOperation({ id: 'op-x', title: '<img src=x onerror=alert(1)>Kesim', category: 'kesim', requiredTools: ['el_testere'] })]
  });
  const xssHtml = A.renderRouteSummaryHtml(A.evaluateProductionRoute(xssProj, A.getPreset('ev_cnc_yok')));
  assert(!/<script/i.test(xssHtml) && !/<img/i.test(xssHtml) && xssHtml.includes('&lt;img'), 'renderRouteSummaryHtml çıktısı XSS-güvenli (HTML etiketleri kaçışlandı)');

 }catch(err){
  errors.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.message ? err.message : String(err)));
 }finally{
  // Depolamayı test öncesi durumuna geri yükle
  try{
   if(prevFinalAtolye === null) localStorage.removeItem(A ? A.STORE_KEY : 'talas.final.atolye.1');
   else localStorage.setItem(A ? A.STORE_KEY : 'talas.final.atolye.1', prevFinalAtolye);
   if(prevLegacyEq === null) localStorage.removeItem('talas.ekipman.1');
   else localStorage.setItem('talas.ekipman.1', prevLegacyEq);
  }catch(_){}
 }

 const passed = errors.length === 0;
 const report = {
  id: 'p06',
  name: 'Paket 06 · Atölyem, Ekipman ve Kişisel Üretim Yolu',
  ok: passed,
  passed,
  total: results.length + errors.length,
  passedCount: results.length,
  failedCount: errors.length,
  results,
  errors
 };

 if(!passed && opts && opts.throwOnFail){
  throw new Error('P06 TEST BAŞARISIZ:\n' + errors.join('\n'));
 }
 return report;
};
