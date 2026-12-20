window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Koordinatör Entegrasyon Köprüsü
// 01–12 paketlerini tek doğruluk kaynağı (sozlesme.store) üzerinde birleştirir,
// revizyon tutarlılığını doğrular ve Paket 12 deneylerini varsayılan kapalı olarak ayırır.
window.TALAS.final.entegrasyon = (function(){
 'use strict';

 let activeStudioHandle = null;

 function runRevisionPipeline(project, opts){
  const cfg = opts || {};
  const F = window.TALAS.final || {};
  const S = F.sozlesme;
  if(!S || !project) return { ok: false, error: 'Sözleşme veya proje eksik.' };

  const prevCost = project.costs && project.costs.diyCost ? project.costs.diyCost.totalTry : null;
  const prevElapsed = project.timeline && project.timeline.tipik ? project.timeline.tipik.elapsedMin : null;

  // 1) Parametrik Geometri & Kısıt Çözümü (Paket 04)
  if(F.geometri && typeof F.geometri.solve === 'function'){
   F.geometri.solve(project);
  }

  // 2) Atölyem & Ekipman Rotası (Paket 06)
  let route = null;
  if(F.atolye && typeof F.atolye.evaluateProductionRoute === 'function'){
   const ws = cfg.workshopState || F.atolye.loadProfile();
   route = F.atolye.evaluateProductionRoute(project, ws);
  }

  // 3) Kesim Planı, Fire ve Bütçe (Paket 07)
  let bom = null;
  let budget = null;
  if(F.kesim){
   if(typeof F.kesim.buildBomFromProject === 'function'){
    bom = F.kesim.buildBomFromProject(project, route);
   }
   if(typeof F.kesim.calculateBudget === 'function'){
    budget = F.kesim.calculateBudget(project, { routeResult: route, priceBook: cfg.priceBook });
    project.costs = budget;
   }
  }

  // 4) Süre Simülasyonu (Paket 08)
  let timeline = null;
  if(F.zaman && typeof F.zaman.simulateProject === 'function'){
   timeline = F.zaman.simulateProject(project, {
    mode: project.mode || 'sifirdan_uretim',
    routeResult: route,
    workerCount: cfg.workerCount || 1
   });
   project.timeline = timeline;
  }

  const nextCost = budget && budget.diyCost ? budget.diyCost.totalTry : null;
  const nextElapsed = timeline && timeline.tipik ? timeline.tipik.elapsedMin : null;

  const costReason = prevCost !== null && prevCost === nextCost
   ? 'Maliyet değişmedi: parça adedi, plaka/kereste hacim dilimi veya dış hizmet kalemleri aynı kaldı.'
   : (nextCost === null ? 'Eksik birim fiyatlar nedeniyle toplam maliyet bilinmiyor olarak bırakıldı (0 ₺ sayılmaz).' : 'Maliyet güncel revizyona göre yeniden hesaplandı.');

  const timeReason = prevElapsed !== null && prevElapsed === nextElapsed
   ? 'Geçen süre değişmedi: işlem sayısı, kurulum ve kritik yol adımları aynı kaldı (yalnızca ölçü ayarı yapıldı).'
   : (nextElapsed === null ? 'Eksik süreli işlemler bulunduğu için toplam geçen süre kesinleştirilmedi.' : 'Süre simülasyonu güncel revizyona göre güncellendi.');

  return {
   ok: true,
   revision: project.revision,
   project,
   route,
   bom,
   budget,
   timeline,
   changeReasons: { costReason, timeReason }
  };
 }

 function unmountProjemiYap(){
  if(activeStudioHandle && typeof activeStudioHandle.unmount === 'function'){
   try{ activeStudioHandle.unmount(); }catch(_){}
  }
  activeStudioHandle = null;
 }

 function openProjemiYap(container, opts){
  unmountProjemiYap();
  const F = window.TALAS.final || {};
  if(!container || !F.arayuz || typeof F.arayuz.mount !== 'function'){
   if(container) container.innerHTML = '<div class="paper"><h1>Ustanın Defteri</h1><p>Stüdyo modülü yüklenemedi.</p></div>';
   return null;
  }

  const cfg = opts || {};
  container.innerHTML = '<div id="final-studio-host"></div><div id="final-exp-host" style="max-width:1280px;margin:14px auto 0"></div>';
  const studioHost = container.querySelector('#final-studio-host');
  const expHost = container.querySelector('#final-exp-host');

  activeStudioHandle = F.arayuz.mount(studioHost, {
   exampleKey: cfg.initialExample || cfg.exampleKey || 'atolyemi_kuruyorum',
   isTrial: cfg.isTrial !== false,
   onOpenLearn: () => {
    if(window.TALAS.uygulama) window.TALAS.uygulama.home();
   },
   onOpenLibrary: () => {
    if(window.TALAS.uygulama) window.TALAS.uygulama.openLibrary();
   }
  });

  // Paket 12: Varsayilan KAPALI ileri urun deneyleri (ana akistan tamamen ayri acilir kutu)
  if(F.deneyler && expHost){
   const renderExp = () => {
    const curProj = activeStudioHandle && activeStudioHandle.getState ? activeStudioHandle.getState().project : null;
    expHost.innerHTML =
     '<details class="paper" style="margin:0;padding:12px 16px;border:1px dashed #93a69c">' +
      '<summary style="cursor:pointer;font-weight:700;color:#193830">🧪 İleri Ürün Deneyleri (Paket 12 · Varsayılan Kapalı Prototipler)</summary>' +
      '<div id="final-exp-inner" style="margin-top:12px">' +
       F.deneyler.renderExperimentsPanel(curProj) +
      '</div>' +
     '</details>';
    const inner = expHost.querySelector('#final-exp-inner');
    if(inner) F.deneyler.bindExperimentsPanel(inner, curProj, () => renderExp());
   };
   renderExp();
  }

  return activeStudioHandle;
 }

 // Tum 12 paketin test fonksiyonlarini sirayla calistirir ve gercek sayilari raporlar
 async function runAllPackageTests(){
  const T = (window.TALAS.final && window.TALAS.final.tests) || {};
  const suiteOrder = [
   ['p01', 'Paket 01 · Gerçek Görsel Analiz ve API'],
   ['p02', 'Paket 02 · PDF, OCR ve Belge Kanıtları'],
   ['p03', 'Paket 03 · Kaynak İnceleme ve AI Diyaloğu'],
   ['p04', 'Paket 04 · Parametrik Mobilya ve Kısıt Çözümü'],
   ['p05', 'Paket 05 · 3D Tasarım ve Dijital Montaj'],
   ['p06', 'Paket 06 · Atölyem, Ekipman ve Kişisel Rota'],
   ['p07', 'Paket 07 · Kesim Planı, Fire ve Bütçe'],
   ['p08', 'Paket 08 · Süre Simülasyonu ve Gerçek Zaman'],
   ['p09', 'Paket 09 · Kılavuz, Teknik Eğitim ve AI Ustası'],
   ['p10', 'Paket 10 · Proje Arşivi, Kütüphane ve Raporlar'],
   ['p11', 'Paket 11 · Ürün Deneyimi, Erişilebilirlik ve E2E'],
   ['p12', 'Paket 12 · İleri Ürün Deneyleri (Özellik Anahtarlı)']
  ];

  const report = [];
  let totalPassed = 0;
  let totalFailed = 0;

  for(const [key, name] of suiteOrder){
   const fn = T[key];
   if(typeof fn !== 'function'){
    report.push({ key, name, ok: false, passed: 0, failed: 1, error: 'Test fonksiyonu bulunamadı: ' + key });
    totalFailed++;
    continue;
   }
   try{
    const res = await fn();
    const passed = Number(res && (res.passedCount !== undefined ? res.passedCount : (res.passed !== undefined ? res.passed : (Array.isArray(res.results) ? res.results.length : 0)))) || 0;
    const failed = Number(res && (res.failedCount !== undefined ? res.failedCount : (res.failed !== undefined ? res.failed : (res.ok === false ? 1 : 0)))) || 0;
    const ok = res && res.ok !== undefined ? !!res.ok : (failed === 0 && passed > 0);
    totalPassed += passed;
    totalFailed += failed;
    const errText = res && res.error
     ? String(res.error)
     : (res && Array.isArray(res.errors) && res.errors.length ? res.errors.join(' | ') : '');
    report.push({ key, name, ok, passed, failed, error: errText });
   }catch(err){
    totalFailed++;
    report.push({ key, name, ok: false, passed: 0, failed: 1, error: err && err.message ? err.message : String(err) });
   }
  }

  return {
   ok: totalFailed === 0 && report.every(r => r.ok),
   totalPassed,
   totalFailed,
   packages: report
  };
 }

 return {
  runRevisionPipeline,
  openProjemiYap,
  unmountProjemiYap,
  getActiveStudio: () => activeStudioHandle,
  runAllPackageTests
 };
})();
