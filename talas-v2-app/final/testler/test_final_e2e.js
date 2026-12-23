window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 11 Uçtan Uca Ürün Deneyimi, Erişilebilirlik ve Kalite Test Paketi
window.TALAS.final.tests.p11 = function(opts){
 'use strict';

 const A = window.TALAS && window.TALAS.final && window.TALAS.final.arayuz;
 const S = window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme;
 const O = window.TALAS && window.TALAS.final && window.TALAS.final.ornekler;

 const results = [];
 const errors = [];

 function assert(cond, label){
  if(cond){
   results.push('✓ ' + label);
  }else{
   errors.push('✗ ' + label);
  }
 }

 // Kişisel localStorage anahtarlarını test öncesi yedekle ve sonunda geri yükle
 const backupKeys = [
  'talas.final.projeler.1',
  'talas.final.atolye.1',
  'talas.akademi.puan',
  'talas.profil.1'
 ];
 const lsBackup = {};
 backupKeys.forEach(k => {
  try{ lsBackup[k] = localStorage.getItem(k); }catch(_){ lsBackup[k] = null; }
 });

 const host = document.createElement('div');
 host.id = 'tfs-p11-test-host';
 host.style.width = '1440px';
 document.body.appendChild(host);

 let studio = null;

 try{
  assert(!!A && typeof A.renderTwoEntryHero === 'function' && typeof A.mount === 'function',
   'window.TALAS.final.arayuz yüklü ve renderTwoEntryHero / mount API\'lerini sunuyor');
  assert(!!S && !!O, 'sozlesme ve ornekler modülleri hazır');

  // =========================================================================
  // 1. İKİ GİRİŞLİ KARŞILAMA (Projemi yap & Bana öğret — sıfır puan/ders kilidi!)
  // =========================================================================
  const personalProjSnapshot = JSON.stringify([{
   id: 'kisisel-raf-01',
   schemaVersion: '2.0.0',
   revision: 3,
   title: 'Kişisel Salon Rafım',
   isTrial: false,
   meta: { updatedAt: '2026-01-01T00:00:00.000Z' }
  }]);
  const academySnapshot = JSON.stringify({ xp: 0, completedLessons: [] });
  const profileSnapshot = JSON.stringify({ name: 'Test Kullanıcısı', level: 0 });
  localStorage.setItem('talas.final.projeler.1', personalProjSnapshot);
  localStorage.setItem('talas.akademi.puan', academySnapshot);
  localStorage.setItem('talas.profil.1', profileSnapshot);

  let startProjCount = 0;
  let startLearnCount = 0;
  let loadedExampleKey = null;
  let resetTrialCount = 0;

  const heroMount = A.renderTwoEntryHero(host, {
   onStartProject: () => { startProjCount++; },
   onStartLearn: () => { startLearnCount++; },
   onLoadExample: key => { loadedExampleKey = key; },
   onResetTrial: () => { resetTrialCount++; }
  });

  const btnProj = host.querySelector('[data-tfs-action="start-project"]');
  const btnLearn = host.querySelector('[data-tfs-action="start-learn"]');
  const btnAtolye = host.querySelector('[data-tfs-example="atolyemi_kuruyorum"]');
  const btnOrnekA = host.querySelector('[data-tfs-example="ornek_a"]');
  const btnOrnekB = host.querySelector('[data-tfs-example="ornek_b"]');
  const btnResetHero = host.querySelector('[data-tfs-action="reset-trial"]');

  assert(!!btnProj && /Projemi yap/i.test(btnProj.textContent), 'Birincil giriş "Projemi yap" butonu render edildi');
  assert(!!btnLearn && /Bana öğret/i.test(btnLearn.textContent), 'İkincil giriş "Bana öğret" butonu render edildi');
  assert(btnProj && !btnProj.disabled, 'Sıfır puan / sıfır ders ile "Projemi yap" üzerinde hiçbir kilit yok (disabled=false)');
  assert(!!btnAtolye && !!btnOrnekA && !!btnOrnekB && !!btnResetHero,
   'Tek tık örnek butonları (Atölyemi Kuruyorum, Örnek A, Örnek B, Deneme Örneğini Sıfırla) render edildi');

  btnProj.click();
  btnLearn.click();
  btnOrnekA.click();
  btnResetHero.click();
  assert(startProjCount === 1 && startLearnCount === 1 && loadedExampleKey === 'ornek_a' && resetTrialCount === 1,
   'İki girişli karşılama geri çağrıları (Projemi yap, Bana öğret, örnek yükle, sıfırla) doğru tetiklendi');

  // 360px mobil genişlikte taşma kontrolü (Hero)
  host.style.width = '360px';
  const heroRect360 = heroMount.element.getBoundingClientRect();
  assert(heroRect360.width <= 362 && heroMount.element.scrollWidth <= 362,
   'İki girişli karşılama 360px mobil genişlikte yatay taşma üretmiyor');
  host.style.width = '1440px';
  heroMount.unmount();

  // =========================================================================
  // 2. ÖRNEK A CANLI AKIŞI (18 → 16 mm ⇒ 762 → 766 mm, +4 mm boşluk, bütçe & süre)
  // =========================================================================
  studio = A.mount(host, { exampleKey: 'ornek_a', isTrial: true, initialTab: 'geometri' });
  const initialStateA = studio.getState();
  const initialProjA = studio.getProject();
  const initialRevA = studio.getRevision();
  const initialDiyCost = initialStateA.budget ? initialStateA.budget.diyCost.knownSubtotalTry : null;

  assert(initialProjA.measurements.dis_en.valueMm === 800 &&
   initialProjA.measurements.yan_kalinlik.valueMm === 18 &&
   initialProjA.measurements.raf_net_en.valueMm === 762,
   'Örnek A başlangıç ölçüleri doğru: dış en 800 mm, yan 18 mm, raf net 762 mm');

  // Kaynak şeffaflığı şeridi kontrolü
  const bApi = host.querySelector('[data-tfs-source-badge="canli_api"]');
  const bYerel = host.querySelector('[data-tfs-source-badge="yerel_hesap"]');
  const bOrnek = host.querySelector('[data-tfs-source-badge="kayitli_ornek"]');
  const bElle = host.querySelector('[data-tfs-source-badge="elle_girilen"]');
  assert(!!bApi && !!bYerel && !!bOrnek && !!bElle,
   'Kaynak şeffaflığı şeridi 4 etiketi birlikte gösteriyor (Canlı API / Yerel Hesap / Kayıtlı Örnek / Elle Girilen Veri)');
  assert(bApi.getAttribute('data-active') === 'false' && bYerel.getAttribute('data-active') === 'true' && bOrnek.getAttribute('data-active') === 'true',
   'Örnek A açılışında Canlı API pasif, Yerel Hesap ve Kayıtlı Örnek aktif (sahte Canlı API yok)');

  // DOM input üzerinden ondalık virgül destekli 18 → 16,0 mm değişimi
  const thickInput = host.querySelector('input[data-tfs-measure="yan_kalinlik"]');
  assert(!!thickInput, 'Yan kalınlık parametrik giriş kutusu DOM\'da mevcut');
  thickInput.value = '16,0';
  thickInput.dispatchEvent(new Event('change', { bubbles: true }));

  const afterProjA = studio.getProject();
  const afterStateA = studio.getState();
  const p02After = afterProjA.parts.find(p => p.id === 'P02');
  const p01After = afterProjA.parts.find(p => p.id === 'P01');
  const afterDiyCost = afterStateA.budget ? afterStateA.budget.diyCost.knownSubtotalTry : null;

  assert(afterProjA.revision === initialRevA + 1,
   '18 → 16 mm değişimi tek revizyon artışı ile kaydedildi (Rev ' + initialRevA + ' → ' + afterProjA.revision + ')');
  assert(afterProjA.measurements.yan_kalinlik.valueMm === 16 && afterProjA.measurements.raf_net_en.valueMm === 766,
   'Örnek A 18 → 16 mm değişimi raf_net_en değerini anında 762 → 766 mm güncelledi');
  assert(p01After && p01After.netSizeMm.thickness === 16 && p02After && p02After.netSizeMm.length === 766 && p02After.netSizeMm.thickness === 16,
   'Parça listesi (P01 kalınlık 16 mm, P02 boy 766 mm ve kalınlık 16 mm) aynı revizyonda güncellendi');
  assert(afterStateA.gapInfo && afterStateA.gapInfo.extraGapMm === 4 && afterStateA.gapInfo.newShelfLenMm === 766,
   '3D yakın çekim +4 mm ekstra boşluk farkını (+2 mm/yan) doğru hesapladı');
  assert(!!host.querySelector('[data-tfs-gap-callout="true"]'),
   '3D yakın çekim +4 mm boşluk kartı arayüzde görünür');
  assert(initialDiyCost !== null && afterDiyCost !== null && afterDiyCost !== initialDiyCost,
   'Bütçe (Kendin Yap) 18 → 16 mm değişimiyle birlikte güncellendi (' + initialDiyCost + ' → ' + afterDiyCost + ' TL)');
  assert(!!afterStateA.timeline && afterStateA.timeline.iyimser.elapsedMin > 0 && afterStateA.timeline.temkinli.elapsedMin >= afterStateA.timeline.tipik.elapsedMin,
   'Süre simülasyonu (iyimser / tipik / temkinli) aynı revizyonda hazır');
  assert(host.querySelector('[data-tfs-source-badge="elle_girilen"]').getAttribute('data-active') === 'true',
   'Kullanıcı düzenlemesi sonrası "Elle Girilen Veri" kaynağı aktif işaretlendi');

  // =========================================================================
  // 3. GEÇERSİZ GİRDİ REDDİ & KAPATILABİLİR BİLDİRİM & DENEME SIFIRLAMA
  // =========================================================================
  const revBeforeBad = studio.getRevision();
  const badNeg = studio.updateMeasurement('yan_kalinlik', '-18');
  const badText = studio.updateMeasurement('yan_kalinlik', 'abc');
  const badZero = studio.updateMeasurement('yan_kalinlik', '0');

  assert(!badNeg.ok && !badText.ok && !badZero.ok,
   'Negatif (-18), sayısal olmayan ("abc") ve sıfır (0) ölçü girişleri nazikçe reddedildi');
  assert(studio.getProject().measurements.raf_net_en.valueMm === 766 && studio.getRevision() === revBeforeBad,
   'Geçersiz girişler geçerli 766 mm revizyonunu bozmadı ve NaN üretmedi');
  assert(!!host.querySelector('input[data-tfs-measure="yan_kalinlik"][aria-invalid="true"]'),
   'Geçersiz ölçü alanında erişilebilir aria-invalid="true" işaretlendi');

  // Kapatılabilir bildirim çubuğu
  const toastEl = host.querySelector('[data-tfs-toast]');
  const closeToastBtn = host.querySelector('[data-tfs-action="dismiss-toast"]');
  assert(!!toastEl && !!closeToastBtn, 'Bildirim çubuğu ve "× Kapat" butonu görünür');
  closeToastBtn.click();
  assert(!host.querySelector('[data-tfs-toast]'), '"× Kapat" tıklandığında bildirim çubuğu temiz biçimde kapandı');

  // Escape tuşuyla bildirim kapatma
  studio.showToast('Klavye test bildirimi', 'info');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert(!host.querySelector('[data-tfs-toast]'), 'Escape tuşu aktif bildirimi kapattı');

  // Deneme örneğini sıfırla
  studio.resetTrialExample();
  const resetProjA = studio.getProject();
  assert(resetProjA.measurements.yan_kalinlik.valueMm === 18 && resetProjA.measurements.raf_net_en.valueMm === 762,
   '"↺ Deneme Örneğini Sıfırla" Örnek A\'yı başlangıç haline (18 mm → 762 mm) geri döndürdü');

  // =========================================================================
  // 4. ÖRNEK B (ÖLÇEKSİZ FOTOĞRAF) KESİM KİLİDİ VE YANITLAMA İLE AÇILMA
  // =========================================================================
  studio.loadExample('ornek_b');
  studio.setTab('inceleme');
  const stB0 = studio.getState();
  assert(stB0.readiness && stB0.readiness.ready === false && stB0.budget === null,
   'Örnek B (ölçeksiz fotoğraf) kesin kesim listesini ve bütçeyi kilitledi');
  assert(!!host.querySelector('[data-tfs-cutlist-gate="locked"]'),
   'İnceleme sekmesinde Örnek B kilit uyarısı görünür');

  studio.setTab('rapor');
  assert(!!host.querySelector('[data-tfs-cutlist-blocked="true"]'),
   'Kesim/Bütçe sekmesi Örnek B için kesin kesim listesi üretmeyi engelledi');

  // Belirsizlik sorularını yanıtla -> kesin kesim açılsın
  studio.answerQuestion('dis_en', '900');
  studio.answerQuestion('dis_boy', '1800');
  studio.answerQuestion('yan_kalinlik', '18');
  studio.answerQuestion('derinlik', '300');
  studio.answerQuestion('joints', 'kavela');
  studio.answerQuestion('toplam_bosluk', '2');

  const stB1 = studio.getState();
  assert(stB1.readiness && stB1.readiness.ready === true && stB1.budget !== null,
   'Örnek B ölçek, kalınlık ve birleşim soruları yanıtlanınca kesin kesim listesi ve bütçe açıldı');

  // =========================================================================
  // 5. "ATÖLYEMİ KURUYORUM" TEZGÂH ONAYI → DUVAR TAKIM RAFI AKIŞI
  // =========================================================================
  studio.loadExample('atolyemi_kuruyorum');
  studio.setTab('atolye');
  const stTz0 = studio.getState();
  assert(stTz0.route && stTz0.route.workbenchReady === false,
   'Atölyemi Kuruyorum başlangıcında tamamlanmamış tezgâh hazır kaynak sayılmıyor');

  // Profil geçişi testi
  const btnEv = host.querySelector('[data-tfs-preset="ev_cnc_yok"]');
  const btnTam = host.querySelector('[data-tfs-preset="tam_atolye"]');
  const btnBos = host.querySelector('[data-tfs-preset="bos_atolye"]');
  assert(!!btnEv && !!btnTam && !!btnBos, 'Atölye profil düğmeleri (Boş / Ev CNC Yok / Tam Atölye) mevcut');
  btnEv.click();
  assert(studio.getWorkshopState().profileId === 'ev_cnc_yok', 'Ev (CNC Yok) profiline geçiş çalıştı');
  const btnBosFresh = host.querySelector('[data-tfs-preset="bos_atolye"]');
  if(btnBosFresh) btnBosFresh.click();
  assert(studio.getWorkshopState().profileId === 'bos_atolye', 'Boş Atölye profiline dönüş çalıştı');

  // "✓ Tezgâhı Gerçek Hayatta Tamamladım" tıkla
  const btnConfirmWb = host.querySelector('[data-tfs-action="confirm-workbench"]');
  assert(!!btnConfirmWb && !btnConfirmWb.disabled, '"✓ Tezgâhı Gerçek Hayatta Tamamladım" butonu erişilebilir');
  btnConfirmWb.click();
  const wsAfterConfirm = studio.getWorkshopState();
  assert(Array.isArray(wsAfterConfirm.builtWorkbenches) && wsAfterConfirm.builtWorkbenches.some(w => w.builtConfirmed),
   'Tezgâh onayı sonrası çalışma tezgâhı atölye envanterine eklendi');

  // "▶ Yeni Tezgâhımda Duvar Takım Rafı Başlat" tıkla
  const btnStartShelf = host.querySelector('[data-tfs-action="start-workbench-shelf"]');
  assert(!!btnStartShelf, '"▶ Yeni Tezgâhımda Duvar Takım Rafı Başlat" butonu mevcut');
  btnStartShelf.click();
  const stShelf = studio.getState();
  assert(stShelf.route && stShelf.route.workbenchReady === true && stShelf.route.availableResources.includes('calisma_tezgahi'),
   'Duvar Takım Rafı projesinde onaylı çalışma tezgâhı hazır kaynak (calisma_tezgahi) olarak tanındı');
  assert(/Hazır \(Onaylı\)/i.test((host.querySelector('[data-tfs-workbench-status]') || {}).textContent || ''),
   'Arayüzde çalışma tezgâhı durumu "Hazır (Onaylı)" olarak gösteriliyor');

  // =========================================================================
  // 6. İZOLE DENEME KORUMASI (KİŞİSEL KAYITLAR ASLA KİRLENMEMELİ!)
  // =========================================================================
  assert(localStorage.getItem('talas.final.projeler.1') === personalProjSnapshot,
   'Deneme işlemleri sonrası talas.final.projeler.1 kişisel kayıtları hiç değişmedi');
  assert(localStorage.getItem('talas.akademi.puan') === academySnapshot &&
   localStorage.getItem('talas.profil.1') === profileSnapshot,
   'Deneme işlemleri sonrası talas.akademi.* ve talas.profil.1 kayıtları hiç değişmedi');

  // =========================================================================
  // 7. GÖRSELSİZ JSON DIŞA AKTARIM, ERİŞİLEBİLİRLİK & DUYARLI DÜZEN (360px & 1440px)
  // =========================================================================
  const dirtyProj = studio.getProject();
  dirtyProj.sourceRef.imageDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';
  dirtyProj.thumbnailDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  const exportedJson = A.exportProjectJsonWithoutImages(dirtyProj);
  const parsedExport = JSON.parse(exportedJson);
  assert(parsedExport.imagesIncluded === false && !/data:image\/|base64,/i.test(exportedJson),
   'Görselsiz JSON dışa aktarım tüm base64/görsel alanlarını temizledi');

  // Tüm sekmelerde erişilebilir etiket ve odak kontrolü
  let allInputsAccessible = true;
  ['inceleme', 'geometri', 'atolye', 'rapor'].forEach(tabId => {
   studio.setTab(tabId);
   const controls = host.querySelectorAll('input, select');
   controls.forEach(ctrl => {
    const id = ctrl.getAttribute('id');
    const hasLabel = !!(ctrl.getAttribute('aria-label') || (id && host.querySelector('label[for="' + id + '"]')));
    if(!hasLabel) allInputsAccessible = false;
   });
  });
  assert(allInputsAccessible, 'Tüm 4 sekmedeki her input/select öğesi <label for> veya aria-label taşıyor');
  assert(host.querySelectorAll('[role="tab"]').length === 4 && !!host.querySelector('[role="tablist"]'),
   'Sekme çubuğu WAI-ARIA role="tablist" ve 4 adet role="tab" öğesi içeriyor');

  // 360px mobil ve 1440px masaüstü duyarlı yerleşim kontrolü
  studio.setTab('geometri');
  host.style.width = '360px';
  const root360 = host.querySelector('.tfs-root');
  assert(root360 && root360.getBoundingClientRect().width <= 362,
   'Stüdyo 360px mobil genişliğe taşmadan uyum sağlıyor');
  host.style.width = '1440px';
  const root1440 = host.querySelector('.tfs-root');
  assert(root1440 && root1440.getBoundingClientRect().width >= 1000,
   'Stüdyo 1440px masaüstü genişlikte geniş düzenli yerleşim kullanıyor');

  // =========================================================================
  // 8. ÇEVRİMDIŞI & EKSİK ALT MODÜL DAYANIKLILIĞI + TEMİZ UNMOUNT
  // =========================================================================
  studio.unmount();
  assert(host.innerHTML === '' && studio.getState().unmounted === true,
   'unmount() kapsayıcıyı ve dinleyicileri temizledi');
  studio.unmount(); // İdempotent kontrol
  assert(true, 'unmount() tekrar çağrıldığında hata fırlatmadı (idempotent)');

  const savedUc = window.TALAS.final.ucboyut;
  const savedKes = window.TALAS.final.kesim;
  const savedZam = window.TALAS.final.zaman;
  let offlineOk = true;
  try{
   window.TALAS.final.ucboyut = undefined;
   window.TALAS.final.kesim = undefined;
   window.TALAS.final.zaman = undefined;
   window.dispatchEvent(new Event('offline'));
   const mini = A.mount(host, { exampleKey: 'ornek_a', isTrial: true });
   mini.setTab('geometri');
   mini.updateMeasurement('yan_kalinlik', '16');
   mini.setTab('rapor');
   mini.unmount();
  }catch(_){
   offlineOk = false;
  }finally{
   window.TALAS.final.ucboyut = savedUc;
   window.TALAS.final.kesim = savedKes;
   window.TALAS.final.zaman = savedZam;
   window.dispatchEvent(new Event('online'));
  }
  assert(offlineOk, 'Çevrimdışı durumda ve opsiyonel alt modüller eksik olduğunda sıfır yakalanmamış hata ile çalıştı');

 }catch(err){
  errors.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.message ? err.message : String(err)));
 }finally{
  if(studio && !studio.getState().unmounted){
   try{ studio.unmount(); }catch(_){}
  }
  if(host.parentNode) host.parentNode.removeChild(host);
  backupKeys.forEach(k => {
   try{
    if(lsBackup[k] === null) localStorage.removeItem(k);
    else localStorage.setItem(k, lsBackup[k]);
   }catch(_){}
  });
 }

 const passed = errors.length === 0;
 const report = {
  id: 'p11',
  name: 'Paket 11 · Ürün Deneyimi, Erişilebilirlik ve Kalite (E2E)',
  ok: passed,
  passed,
  total: results.length + errors.length,
  passedCount: results.length,
  failedCount: errors.length,
  results,
  errors
 };

 if(!passed && opts && opts.throwOnFail){
  throw new Error('P11 TEST BAŞARISIZ:\n' + errors.join('\n'));
 }
 return report;
};
