window.TALAS = window.TALAS || {};
window.TALAS.atolyeler = window.TALAS.atolyeler || {};

// Gelecek kullanıcı hesapları için yerel depolamadan ayrıştırılmış modüler hesap adaptörü
window.TALAS.hesapAdaptoru = {
 provider: 'local',
 mode: 'guest',
 googleSignInAvailable: false,
 storageNote: 'Kayıtlar bu tarayıcıda tutulur.',
 getStatus: function(){
  return {
   mode: this.mode,
   provider: this.provider,
   googleSignInAvailable: false,
   badge: 'Yakında',
   storageNote: this.storageNote
  };
 }
};

window.TALAS.uygulama = (function(){
 const kayit = window.TALAS.kayit;
 const cizim = window.TALAS.cizim;
 const foy = window.TALAS.foy;
 const sahne3d = window.TALAS.sahne3d;

 let appEl = null;
 let sheetEl = null;
 let warnEl = null;

 let currentScreen = 'home'; // home | series | manual | workshop | result | library | hub
 let activeHubTab = 'maliyet'; // maliyet | egitim | aletler | ekipman | pdf
 let track = null;
 let index = 0;
 let task = null;

 // Tezgah oturumlari ve plan girdileri kilavuza donulunce korunur!
 const sessions = {};
 const planDrafts = {};
 let activeScene = null;
 let activeKeyHandler = null;
 let lastResultSummary = '';
 let lastZeroMistake = false;

 function sessionKey(t, j){ return t.id + ':' + j; }

 function destroyScene(){
  if(activeKeyHandler){
   window.removeEventListener('keydown', activeKeyHandler);
   activeKeyHandler = null;
  }
  if(activeScene){
   activeScene.dispose();
   activeScene = null;
  }
  if(window.TALAS.sesliUsta) window.TALAS.sesliUsta.detach();
 }

 function setNavActive(which){
  const map = { project: 'nav-hub', home: 'nav-home', devices: 'nav-devices', library: 'nav-library', hub: 'nav-hub', profile: 'nav-profile', a11y: 'nav-a11y' };
  ['nav-home', 'nav-devices', 'nav-library', 'nav-hub', 'nav-profile', 'nav-a11y'].forEach(id => {
   const el = document.getElementById(id);
   if(el) el.classList.toggle('is-nav-active', map[which] === id);
  });
  if(window.TALAS.profil) window.TALAS.profil.updateHeaderBadge();
 }

 function focusPageHeading(){
  if(!appEl) return;
  const h1 = appEl.querySelector('h1');
  if(h1){
   if(!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
   try{ h1.focus({ preventScroll: true }); }catch(_){}
  }
 }

 function stepperHtml(activeIdx){
  const items = ['1 · Kılavuz ve Malzeme', '2 · 3D Uygulama', '3 · Tamamlandı'];
  return '<div class="stepper" aria-label="Bölüm aşamaları">' +
   items.map((lbl, i) => '<span class="st-item' + (i < activeIdx ? ' is-done' : (i === activeIdx ? ' is-now' : '')) + '">' + (i < activeIdx ? '✓ ' : '') + lbl + '</span>').join('') +
  '</div>';
 }

 function showWarn(){
  if(warnEl){
   warnEl.textContent = 'Kayıt kullanılamıyor. İlerleme yalnız bu oturumda tutulacak.';
  }
 }

 function totalProof(){
  return tracks.reduce((sum, t) => sum + kayit.getProof(t), 0);
 }

 function totalPlan(){
  return tracks.reduce((sum, t) => sum + kayit.getPlan(t), 0);
 }

 function setPage(html, isWorkshop){
  if(window.TALAS.pdf && window.TALAS.pdf.studyo) window.TALAS.pdf.studyo.unmount();
  if(window.TALAS.kutuphaneUI) window.TALAS.kutuphaneUI.unmount();
  if(window.TALAS.cihazStudyo) window.TALAS.cihazStudyo.unmount();
  if(window.TALAS.final && window.TALAS.final.entegrasyon) window.TALAS.final.entegrasyon.unmountProjemiYap();
  if(!isWorkshop) destroyScene();
  document.body.classList.toggle('is-workshop', !!isWorkshop);
  document.body.classList.toggle('is-home', currentScreen === 'home' && !isWorkshop);
  appEl.innerHTML = html;
  if(!isWorkshop){
   window.scrollTo(0, 0);
   if(currentScreen !== 'home') focusPageHeading();
  }
 }

 function openProjectStudio(opts){
  if(window.TALAS.pdf && window.TALAS.pdf.studyo) window.TALAS.pdf.studyo.unmount();
  if(window.TALAS.kutuphaneUI) window.TALAS.kutuphaneUI.unmount();
  destroyScene();
  currentScreen = 'project';
  setNavActive('project');
  document.body.classList.remove('is-workshop');
  document.body.classList.remove('is-home');
  if(window.TALAS.final && window.TALAS.final.entegrasyon){
   window.TALAS.final.entegrasyon.openProjemiYap(appEl, opts || {});
  }
  window.scrollTo(0, 0);
  focusPageHeading();
 }

 function openLibrary(){
  if(window.TALAS.pdf && window.TALAS.pdf.studyo) window.TALAS.pdf.studyo.unmount();
  if(window.TALAS.cihazStudyo) window.TALAS.cihazStudyo.unmount();
  if(window.TALAS.final && window.TALAS.final.entegrasyon) window.TALAS.final.entegrasyon.unmountProjemiYap();
  destroyScene();
  currentScreen = 'library';
  setNavActive('library');
  document.body.classList.remove('is-home');
  if(window.TALAS.kutuphaneUI){
   window.TALAS.kutuphaneUI.mount(appEl, sheetEl);
  }
  focusPageHeading();
 }

 function openDevices(slug){
  if(window.TALAS.pdf && window.TALAS.pdf.studyo) window.TALAS.pdf.studyo.unmount();
  if(window.TALAS.kutuphaneUI) window.TALAS.kutuphaneUI.unmount();
  if(window.TALAS.final && window.TALAS.final.entegrasyon) window.TALAS.final.entegrasyon.unmountProjemiYap();
  destroyScene();
  currentScreen = 'devices';
  setNavActive('devices');
  document.body.classList.remove('is-home');
  if(window.TALAS.cihazStudyo){
   window.TALAS.cihazStudyo.mount(appEl, { slug: slug || null });
  }
  window.scrollTo(0, 0);
  focusPageHeading();
 }

 function openEquipModal(){
  if(!window.TALAS.ekipman) return;
  window.TALAS.ekipman.openModal(() => {
   if(currentScreen === 'manual') manual(index);
   else if(currentScreen === 'hub') openHub(activeHubTab);
   else if(currentScreen === 'home') home();
  });
 }

 function openHub(tab){
  if(tab) activeHubTab = tab;
  if(window.TALAS.kutuphaneUI) window.TALAS.kutuphaneUI.unmount();
  if(window.TALAS.cihazStudyo) window.TALAS.cihazStudyo.unmount();
  if(window.TALAS.final && window.TALAS.final.entegrasyon) window.TALAS.final.entegrasyon.unmountProjemiYap();
  if(activeHubTab !== 'pdf' && window.TALAS.pdf && window.TALAS.pdf.studyo) window.TALAS.pdf.studyo.unmount();
  destroyScene();
  currentScreen = 'hub';
  setNavActive('hub');
  document.body.classList.remove('is-workshop');
  document.body.classList.remove('is-home');

  const tabs = [
   ['defter', '🛠 Ustanın Defteri'],
   ['oda', '🏭 Oda Planı ve Tezgâhlar'],
   ['maliyet', '💰 m³ Fiyat ve Maliyet'],
   ['pafta', '📐 Levha Pafta ve Kesim'],
   ['egitim', '⚡ Alet Eğitimi'],
   ['aletler', '🧰 Aletler ve Güvenlik'],
   ['ekipman', '⚙ Ekipmanım'],
   ['pdf', '📷 Fotoğraf / PDF’ten Model Üret']
  ];

  const headerHtml =
   '<div class="paper" style="max-width:1120px">' +
    '<div class="line" style="justify-content:space-between">' +
     '<h1 style="margin:4px 0">Atölye</h1>' +
     '<div class="line">' +
      '<button type="button" class="btn-dark" onclick="TALAS.uygulama.openProjectStudio({initialExample:\'atolyemi_kuruyorum\'})">🔨 Atölyemi Kuruyorum Planı</button>' +
      '<a href="atolye/index.html" class="btn-dark" style="text-decoration:none;border-radius:6px">Bağımsız 3D Masa Atölyesi ↗</a>' +
     '</div>' +
    '</div>' +
    '<div class="hub-tabs" role="tablist">' +
     tabs.map(([id, lbl]) => '<button type="button" role="tab" aria-selected="'+(activeHubTab===id)+'" class="hub-tab'+(activeHubTab===id?' active':'')+'" data-hub-tab="'+id+'">'+lbl+'</button>').join('') +
    '</div>' +
    '<div id="hub-body"></div>' +
   '</div>';

  appEl.innerHTML = headerHtml;
  appEl.querySelectorAll('[data-hub-tab]').forEach(btn => {
   btn.addEventListener('click', () => openHub(btn.dataset.hubTab));
  });

  const bodyEl = document.getElementById('hub-body');
  if(activeHubTab === 'defter' && window.TALAS.final && window.TALAS.final.defterAsistan){
   window.TALAS.final.defterAsistan.mount(bodyEl, {});
  }else if(activeHubTab === 'oda' && window.TALAS.tezgahlar && window.TALAS.tezgahlar.odaUI){
   window.TALAS.tezgahlar.odaUI.mount(bodyEl, {
    onOpen3D: id => { openLibrary(); if(window.TALAS.kutuphaneUI) window.TALAS.kutuphaneUI.openItem(id); }
   });
  }else if(activeHubTab === 'maliyet' && window.TALAS.maliyet){
   bodyEl.innerHTML = window.TALAS.maliyet.renderHubPanel();
   window.TALAS.maliyet.bindHubPanel(bodyEl);
  }else if(activeHubTab === 'pafta' && window.TALAS.pafta){
   bodyEl.innerHTML = window.TALAS.pafta.renderHubPanel();
   window.TALAS.pafta.bindHubPanel(bodyEl, () => openHub('pafta'), sheetEl);
  }else if(activeHubTab === 'egitim' && window.TALAS.egitimSeti){
   bodyEl.innerHTML = window.TALAS.egitimSeti.renderPage();
   window.TALAS.egitimSeti.bind(bodyEl, () => openHub('egitim'));
  }else if(activeHubTab === 'aletler' && window.TALAS.araclar){
   const arac = window.TALAS.araclar;
   bodyEl.innerHTML =
    '<p class="safety-note">Eğitim amaçlı animasyonlu alet rehberidir; gerçek makinelerde üretici kılavuzu ve KKD zorunludur.</p>' +
    '<div class="tool-grid">' + arac.getAll().map(t => arac.renderToolCard(t, false)).join('') + '</div>';
   arac.bindEffects(bodyEl);
  }else if(activeHubTab === 'ekipman' && window.TALAS.ekipman){
   bodyEl.innerHTML = window.TALAS.ekipman.renderInlinePanel();
   window.TALAS.ekipman.bindInlinePanel(bodyEl, () => openHub('ekipman'));
  }else if(activeHubTab === 'pdf' && window.TALAS.pdf && window.TALAS.pdf.studyo){
   window.TALAS.pdf.studyo.mount(bodyEl, sheetEl);
  }
  window.scrollTo(0, 0);
  focusPageHeading();
 }

 function openA11y(){
  if(window.TALAS.kutuphaneUI) window.TALAS.kutuphaneUI.unmount();
  if(window.TALAS.cihazStudyo) window.TALAS.cihazStudyo.unmount();
  if(window.TALAS.pdf && window.TALAS.pdf.studyo) window.TALAS.pdf.studyo.unmount();
  if(window.TALAS.final && window.TALAS.final.entegrasyon) window.TALAS.final.entegrasyon.unmountProjemiYap();
  destroyScene();
  currentScreen = 'a11y';
  setNavActive('a11y');
  document.body.classList.remove('is-workshop');
  document.body.classList.remove('is-home');
  if(window.TALAS.erisilebilirlik){
   appEl.innerHTML = window.TALAS.erisilebilirlik.renderPage();
   window.TALAS.erisilebilirlik.bindPage(appEl, () => openA11y());
  }
  window.scrollTo(0, 0);
  focusPageHeading();
 }

 function openVideoModal(){
  const dlg = document.getElementById('video-dialog');
  const body = document.getElementById('video-dialog-body');
  if(!dlg || !body) return;
  if(!body.querySelector('iframe')){
   body.innerHTML = '<iframe title="TALAŞ tanıtım videosu · İlk kesimden önce" src="https://www.youtube-nocookie.com/embed/juLez4Lw_dI?playsinline=1&rel=0" style="display:block;width:100%;height:100%;border:0" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
  }
  if(!dlg.open) dlg.showModal();
 }

 function openTrainingSet(){ openHub('egitim'); }
 function openToolGuide(){ openHub('aletler'); }
 function openPdfStudio(){ openHub('pdf'); }

 function openProfile(){
  if(window.TALAS.kutuphaneUI) window.TALAS.kutuphaneUI.unmount();
  if(window.TALAS.cihazStudyo) window.TALAS.cihazStudyo.unmount();
  if(window.TALAS.pdf && window.TALAS.pdf.studyo) window.TALAS.pdf.studyo.unmount();
  if(window.TALAS.final && window.TALAS.final.entegrasyon) window.TALAS.final.entegrasyon.unmountProjemiYap();
  destroyScene();
  currentScreen = 'profile';
  setNavActive('profile');
  document.body.classList.remove('is-workshop');
  document.body.classList.remove('is-home');
  if(window.TALAS.profil){
   appEl.innerHTML = window.TALAS.profil.renderProfilePage();
   window.TALAS.profil.bindProfilePage(appEl, () => openProfile());
  }
  window.scrollTo(0, 0);
  focusPageHeading();
 }

 function home(){
  currentScreen = 'home';
  track = null;
  setNavActive('home');
  const activeSessionKey = Object.keys(sessions)[0] || null;
  const doneTotal = totalProof();
  const sc = window.TALAS.profil ? window.TALAS.profil.computeScore() : null;
  const primaryLabel = activeSessionKey ? 'Kaldığın yerden devam et →' : 'İlk dersine başla';
  const primaryAction = activeSessionKey
   ? (function(){
      const [tid, lvl] = activeSessionKey.split(':');
      const ti = Math.max(0, tracks.findIndex(t => t.id === tid));
      return 'TALAS.uygulama.series(' + ti + ');TALAS.uygulama.manual(' + Number(lvl) + ');TALAS.uygulama.openWorkshop()';
     })()
   : 'TALAS.uygulama.series(0);TALAS.uygulama.manual(0)';

  const rawPreset = (window.TALAS.ekipman && window.TALAS.ekipman.getPreset) ? window.TALAS.ekipman.getPreset() : 'hobi';
  const activePreset = typeof rawPreset === 'string' ? rawPreset : ((rawPreset && rawPreset.id) || 'hobi');
  const expCopy = {
   ev: {
    badge: '🪚 EVDE TEMEL ALETLER DENEYİMİ',
    title: 'Basit el aletleriyle ilk mobilyanı güvenle üret.',
    lead: 'Büyük plakaları yapı markette kestirip evde gönye, matkap ve kavela ile temizce birleştireceğin sade atölye akışı.'
   },
   hobi: {
    badge: '⚡ HOBİ TEZGÂHI DENEYİMİ',
    title: 'Ahşabı kendi hızında öğren, güvenle üret.',
    lead: 'Daire/gönye testere ve kavela şablonuyla kesim payını 3B prova et; 21 hazır modelden seç veya kendi mobilyanı tasarla.'
   },
   atolye: {
    badge: '🏭 TAM MARANGOZHANE DENEYİMİ',
    title: '3 mm kerf paftası ve 6000×4000 mm atölye planıyla üret.',
    lead: 'Tezgâh testere, planya ve MATRIX istasyonlarıyla profesyonel kesim optimizasyonu ve hassas 3B montaj.'
   }
  }[activePreset] || {
   badge: 'İLK KESİMDEN ÖNCE · GÜVENLİ 3B ATÖLYE',
   title: 'Ahşabı kendi hızında öğren, güvenle üret.',
   lead: 'Ölçü almayı, kesim payını ve birleşimleri 3B tezgâhta prova et; 21 hazır modelden seç veya kendi mobilyanı tasarla.'
  };

  const expSwitcherHtml =
   '<div class="d2-exp-strip" role="group" aria-label="Program deneyimi (ekipman seçimi)">' +
    [['ev', '🪚 Evde Temel'], ['hobi', '⚡ Hobi Tezgâhı'], ['atolye', '🏭 Tam Marangozhane']].map(([id, lbl]) =>
     '<button type="button" class="d2-exp-pill' + (activePreset === id ? ' is-active' : '') + '" data-home-preset="' + id + '">' + lbl + '</button>'
    ).join('') +
   '</div>';

  const heroHtml =
   '<section class="d2-hero" aria-label="Başlangıç">' +
    '<div>' +
     '<div class="line" style="justify-content:space-between;align-items:center;margin-bottom:6px">' +
      '<span class="d2-eyebrow" style="margin:0">' + expCopy.badge + '</span>' +
      expSwitcherHtml +
     '</div>' +
     '<h1>' + expCopy.title + '</h1>' +
     '<p class="d2-hero-lead">' + expCopy.lead + '</p>' +
     '<div class="d2-hero-cta-row">' +
      '<button type="button" class="d2-hero-cta" id="home-primary-cta" onclick="' + primaryAction + '">' + primaryLabel + '</button>' +
      '<button type="button" class="d2-hero-subbtn" id="home-open-devices-hero" onclick="TALAS.uygulama.openDevices()">🔧 108 Cihaz 3B Kılavuzu</button>' +
      '<button type="button" class="d2-hero-subbtn" id="home-go-project" onclick="TALAS.uygulama.openProjectStudio()">Kendi mobilyamı tasarla</button>' +
      (activePreset === 'atolye' ? '<button type="button" class="d2-ghost-btn" onclick="TALAS.uygulama.openHub(\'oda\')">🏭 Oda Planı →</button>' : '') +
     '</div>' +
    '</div>' +
    '<div class="d2-hero-meta">' +
     '<strong>' + (sc ? (sc.rank.icon + ' ' + sc.rank.name + ' · ' + sc.total.toLocaleString('tr-TR') + ' TP') : '🪵 Başlangıca Hazır') + '</strong>' +
     '<span>Tamamlanan uygulama: <b>' + doneTotal + ' / 25</b></span>' +
     '<span>108 3B cihaz kılavuzu · 21 hazır model · 6000×4000 mm atölye planı.</span>' +
    '</div>' +
   '</section>';

  setPage(
   heroHtml +
   '<div class="d2-sec-head">' +
    '<h2>Öğren · 5 Temel Ahşap Tekniği</h2>' +
    '<p>Her modelde 5 serbest kademe, canlı ölçüm ve sesli yönlendirme.</p>' +
   '</div>' +
   '<section class="grid" aria-label="Temel ahşap modelleri">' +
   tracks.map((t, i) => {
    const k = kayit.getProof(t);
    return '<button type="button" class="card" onclick="TALAS.uygulama.series('+i+')">' +
     cizim.icon(t) +
     '<h2>'+t.name+'</h2>' +
     '<span class="skill">'+t.skill+'</span>' +
     '<div class="card-stats"><b>5 kademe</b><small>'+k+'/5</small></div>' +
     '<div class="bar"><div style="width:'+(20 * k)+'%"></div></div>' +
    '</button>';
   }).join('') +
   '</section>' +
   '<div class="d2-home-bar">' +
    '<span>Eğitim amaçlı 3B atölye simülasyonu · İlerleme bu tarayıcıda tutulur.</span>' +
    '<div class="d2-home-bar-actions">' +
     '<button type="button" class="d2-ghost-btn" id="home-open-devices" onclick="TALAS.uygulama.openDevices()">🔧 108 Cihaz 3B Kılavuzu →</button>' +
     '<button type="button" class="d2-ghost-btn" id="home-open-video" onclick="TALAS.uygulama.openVideoModal()">▶ Tanıtım Videosu</button>' +
     '<button type="button" class="d2-ghost-btn" onclick="if(TALAS.pano)TALAS.pano.open(\'all\')">Usta Vitrini →</button>' +
     '<button type="button" class="d2-ghost-btn" onclick="TALAS.uygulama.openA11y()">♿ Erişilebilirlik</button>' +
    '</div>' +
   '</div>',
   false
  );
  appEl.querySelectorAll('[data-home-preset]').forEach(btn => {
   btn.addEventListener('click', () => {
    if(window.TALAS.ekipman) window.TALAS.ekipman.setPreset(btn.dataset.homePreset);
    home();
   });
  });
 }

 function series(i){
  if(!Number.isInteger(i) || i < 0 || i >= tracks.length) return;
  currentScreen = 'series';
  setNavActive('home');
  track = tracks[i];
  const proofCount = kayit.getProof(track);
  setPage(
   '<button type="button" onclick="TALAS.uygulama.home()">← Modeller</button>' +
   '<h1>'+track.name+'</h1>' +
   '<p class="lead">'+track.skill+' · Tüm kademeler serbestçe denenebilir ('+proofCount+' / 5 tamamlandı)</p>' +
   '<section class="grid">' +
   levels.map((lvl, j) => {
    const hasSession = !!sessions[sessionKey(track, j)];
    const proofDone = j < proofCount;
    const badge = proofDone ? '✓ Tamamlandı · Tekrarla'
     : hasSession ? '● Tezgâha devam et →'
     : 'Kılavuzu ve 3D atölyeyi aç →';
    return '<button type="button" class="card" onclick="TALAS.uygulama.manual('+j+')">' +
     '<small>0'+(j + 1)+'</small>' +
     '<h2>'+lvl+'</h2>' +
     '<span>'+track.rows[j][0]+'</span>' +
     '<b>'+badge+'</b>' +
    '</button>';
   }).join('') +
   '</section>',
   false
  );
 }

 function backToSeries(){
  if(!track) return home();
  series(tracks.indexOf(track));
 }

 function headingHtml(){
  return '<button type="button" onclick="TALAS.uygulama.backToSeries()">← '+track.name+'</button>' +
   '<h1>'+track.rows[index][0]+'</h1>' +
   '<b>'+levels[index]+' · '+track.skill+'</b>' +
   '<p class="spec">'+task[1]+'</p>';
 }

 function manual(j){
  if(!track) return;
  if(!Number.isInteger(j) || j < 0 || j >= 5) return;
  currentScreen = 'manual';
  setNavActive('home');
  index = j;
  task = track.task(track.rows[j]);
  const panels = cizim.manualPanels(track, track.rows[j]);
  const tier = tierRules[j];
  const sKey = sessionKey(track, j);
  const hasWorkshop = !!sessions[sKey];

  setPage(
   '<div class="paper">' +
    stepperHtml(0) +
    (track.id==='raf'?window.TALAS.rafPlan.html(track.rows[j],levels[j],hasWorkshop):headingHtml() +
    cizim.legendHtml() +
    '<section class="manual-grid">' +
    track.steps.map((stepText, k) =>
     '<article><b>0'+(k + 1)+'</b>' + panels[k] + '<p>'+stepText+'</p></article>'
    ).join('') +
    '</section>' +
    '<div class="spec-pills" aria-label="Hazır hedef ölçüler">' +
     task[2].map(([lbl, val]) => '<div class="spec-pill"><small>'+lbl+'</small><strong>'+val+'</strong></div>').join('') +
    '</div>') +
    (window.TALAS.ekipman ? window.TALAS.ekipman.renderBomAndEquipBlock(track.id, track.rows[j]) : '') +
    (window.TALAS.maliyet ? window.TALAS.maliyet.renderCostCard(window.TALAS.maliyet.partsForTrack(track.id, track.rows[j]), { woodMat: 'pine', hardwareItems: 2, dark: false, uid: 'manual-cost' }) : '') +
    '<div class="tier-note"><strong>'+tier.name+':</strong> '+tier.proof+'</div>' +
    '<p class="safety-note">⚠ Gözlük, kulaklık, toz emişi ve sabitleme her kademede zorunludur.</p>' +
    '<div class="line">' +
     '<button type="button" class="go" id="open-3d-btn" onclick="TALAS.uygulama.openWorkshop()">' + (hasWorkshop ? '3D Tezgâha Devam Et →' : '3D Tezgâhta Uygula →') + '</button>' +
     '<button type="button" onclick="TALAS.uygulama.backToSeries()">← Kademeler</button>' +
    '</div>' +
   '</div>',
   false
  );
  if(track.id==='raf')window.TALAS.rafPlan.bind(appEl,track.rows[j]);
  if(window.TALAS.ekipman) window.TALAS.ekipman.bindBlock(appEl, () => manual(index));
  if(window.TALAS.maliyet){
   window.TALAS.maliyet.bindCostCard(appEl, window.TALAS.maliyet.partsForTrack(track.id, track.rows[j]), { woodMat: 'pine', hardwareItems: 2, uid: 'manual-cost' });
  }
 }

 function plan(){
  if(!track) return;
  if(index > kayit.getProof(track)) return;
  currentScreen = 'plan';
  const sKey = sessionKey(track, index);
  const draft = planDrafts[sKey] || ['', '', ''];
  setPage(
   '<div class="paper">' +
    stepperHtml(1) +
    headingHtml() +
    '<p>'+task[0]+' Birim aksi belirtilmedikçe <strong>mm</strong>. Hesap ekranını geçmek plan puanı verir; kademe kilidi 3D tezgâh ve ölçüm kanıtıyla açılır.</p>' +
    '<form id="plan-form" novalidate>' +
    task[2].map(([labelText], i) =>
     '<label>'+labelText +
      '<input required inputmode="decimal" id="v'+i+'" value="'+(draft[i] || '')+'">' +
      '<output id="o'+i+'" role="status"></output>' +
     '</label>'
    ).join('') +
    '<div class="line">' +
     '<button type="submit" class="go">Planı doğrula</button>' +
     '<button type="button" onclick="TALAS.uygulama.manual('+index+')">Kılavuza dön</button>' +
    '</div>' +
    '<div id="plan-next" class="plan-next" hidden></div>' +
    '</form>' +
   '</div>',
   false
  );

  const form = document.getElementById('plan-form');
  task[2].forEach((_, i) => {
   const inp = document.getElementById('v' + i);
   if(inp){
    inp.addEventListener('input', () => {
     if(!planDrafts[sKey]) planDrafts[sKey] = ['', '', ''];
     planDrafts[sKey][i] = inp.value;
    });
   }
  });
  form.addEventListener('submit', e => {
   e.preventDefault();
   gradePlan();
  });
 }

 function gradePlan(){
  if(!track || !task) return false;
  const sKey = sessionKey(track, index);
  let pass = true;
  if(!planDrafts[sKey]) planDrafts[sKey] = ['', '', ''];
  task[2].forEach(([_, expected, hint], i) => {
   const el = document.getElementById('v' + i);
   const raw = el ? el.value : '';
   planDrafts[sKey][i] = raw;
   const cleaned = raw.trim().replace(',', '.');
   const ok = /^\d+(\.\d+)?$/.test(cleaned) && Math.abs(Number(cleaned) - expected) < 1e-6;
   const out = document.getElementById('o' + i);
   if(out){
    out.textContent = ok ? '✓' : 'Tekrar dene. ' + hint;
    out.className = ok ? 'is-ok' : 'is-err';
   }
   if(!ok) pass = false;
  });
  if(!pass) return false;

  // Plan puanini kaydet (3D yeterlilik kilidini ACMAZ!)
  kayit.passPlan(track.id, index);
  const nextBox = document.getElementById('plan-next');
  if(nextBox){
   nextBox.hidden = false;
   nextBox.innerHTML =
    '<p><strong>✓ Planlama ölçüleri doğrulandı.</strong> Şimdi 3D tezgâhta işlemi fiziksel olarak uygulayıp ölçüm kanıtını tamamla.</p>' +
    '<button type="button" class="go" id="open-3d-btn" onclick="TALAS.uygulama.openWorkshop()">3D Tezgâhta Uygula →</button>';
  }
  return true;
 }

 function openWorkshop(forceReset){
  if(!track) return;
  if(!Number.isInteger(index) || index < 0 || index >= 5) return;
  kayit.passPlan(track.id, index);

  const adapter = window.TALAS.atolyeler[track.id];
  if(!adapter){
   setPage(
    '<div class="paper">'+headingHtml()+'<p>Bu atölyenin 3D modülü yüklenmedi.</p><button type="button" onclick="TALAS.uygulama.backToSeries()">Seriye dön</button></div>',
    false
   );
   return;
  }

  currentScreen = 'workshop';
  const sKey = sessionKey(track, index);
  if(forceReset || !sessions[sKey]){
   sessions[sKey] = adapter.createSession(track.rows[index], index);
  }
  const state = sessions[sKey];

  const sesOn = window.TALAS.ses ? window.TALAS.ses.isEnabled() : false;
  let coachVisible = true;
  setPage(
   '<div class="workshop-shell" id="ws-shell">' +
    '<div class="ws-topbar">' +
     '<div class="ws-title">' +
      '<button type="button" class="btn-dark" onclick="TALAS.uygulama.manual('+index+')">← Kılavuz (tezgâhı koru)</button>' +
      '<span><strong>'+track.name+'</strong> · '+track.rows[index][0]+' <small>('+levels[index]+')</small></span>' +
     '</div>' +
     '<div class="ws-cams" role="group" aria-label="Kamera ve temel araçlar">' +
      '<select id="cam-mode-sel" class="cam-select" aria-label="Kamera açısı">' +
       '<option value="1" selected>Kamera: Tezgâh</option>' +
       '<option value="2">Kamera: Üstten</option>' +
       '<option value="0">Kamera: Atölye</option>' +
      '</select>' +
      '<button type="button" class="cam-btn" id="cam-measure" aria-pressed="false" title="Kısayol: M">📏 Metre</button>' +
      '<button type="button" class="cam-btn" id="cam-xray" aria-pressed="false" title="Kısayol: X">🔍 Röntgen</button>' +
      '<button type="button" class="cam-btn" id="ws-voice-mic" data-vu-mic="1" aria-pressed="false" title="Sesli komut: Sıradaki parça, tekrarla, uygula">🎤 Sesli Usta</button>' +
      '<details class="ws-tools-menu" id="ws-tools-menu">' +
       '<summary>⚙ Araçlar ▾</summary>' +
       '<div class="ws-tools-pop">' +
        '<button type="button" class="cam-btn active" id="cam-labels" aria-pressed="true">Ölçü/Açı Etiketleri: Açık</button>' +
        '<button type="button" class="cam-btn active" id="cam-coach" aria-pressed="true">🧭 Canlı Rehber: Açık</button>' +
        '<button type="button" class="cam-btn" id="ws-voice-read">🔊 Aktif Adımı Sesli Oku</button>' +
        '<select id="cam-wood" class="cam-select" aria-label="Ahşap türü">' +
         '<option value="">Ahşap: Varsayılan</option>' +
         '<option value="pine">Çam</option>' +
         '<option value="oak">Meşe</option>' +
         '<option value="birch">Huş</option>' +
         '<option value="dark">Ceviz</option>' +
        '</select>' +
        '<button type="button" class="cam-btn'+(sesOn?' active':'')+'" id="cam-sound" aria-pressed="'+sesOn+'">'+(sesOn?'🔊 Atölye Sesi: Açık':'🔇 Atölye Sesi: Kapalı')+'</button>' +
        '<div class="ws-pop-row">' +
         '<button type="button" class="cam-btn" id="cam-reset" title="Kamerayı sıfırla (R)">↺ Sıfırla</button>' +
         '<button type="button" class="cam-btn" id="cam-zin" aria-label="Yakınlaştır">+</button>' +
         '<button type="button" class="cam-btn" id="cam-zout" aria-label="Uzaklaştır">−</button>' +
         '<button type="button" class="cam-btn" id="cam-help" title="Klavye kısayolları">?</button>' +
        '</div>' +
       '</div>' +
      '</details>' +
     '</div>' +
    '</div>' +
    '<div class="ws-mobile-toggle" role="group" aria-label="Görünüm seçimi">' +
     '<button type="button" class="active" data-ws-mview="split">Bölünmüş</button>' +
     '<button type="button" data-ws-mview="scene">3B Sahne</button>' +
     '<button type="button" data-ws-mview="steps">Adımlar</button>' +
    '</div>' +
    '<div class="ws-main">' +
     '<div class="ws-view" id="ws-view">' +
      '<div class="ws-hud" id="ws-hud"></div>' +
      '<div class="ws-coach" id="ws-coach" role="region" aria-label="Sıradaki adım rehberi"></div>' +
      '<div class="ws-walk" id="ws-walk" hidden>' +
       '<button type="button" data-walk="0" aria-label="Sola">←</button>' +
       '<button type="button" data-walk="1" aria-label="İleri">↑</button>' +
       '<button type="button" data-walk="2" aria-label="Geri">↓</button>' +
       '<button type="button" data-walk="3" aria-label="Sağa">→</button>' +
      '</div>' +
      '<div class="ws-tip" id="ws-tip">Sürükle ve döndür · Tekerlek veya iki parmakla yakınlaş</div>' +
     '</div>' +
     '<aside class="ws-aside">' +
      '<div class="ws-aside-top">' +
       '<div id="ws-step-status" style="font:bold 12px monospace;color:#ffd27d"></div>' +
       '<div id="ws-msg" class="ws-msg" role="status"></div>' +
      '</div>' +
      '<div class="ws-aside-scroll" id="ws-aside-scroll">' +
       '<div id="ws-panel"></div>' +
      '</div>' +
      '<div class="ws-aside-actions" id="ws-aside-actions">' +
       '<button type="button" class="lego-action" id="ws-primary-action"></button>' +
       '<div class="ws-footer-actions">' +
        '<button type="button" id="ws-print">İş föyünü yazdır</button>' +
        '<button type="button" id="ws-reset">Tezgâhı sıfırla</button>' +
       '</div>' +
      '</div>' +
     '</aside>' +
    '</div>' +
   '</div>',
   true
  );

  destroyScene();
  const viewEl = document.getElementById('ws-view');
  activeScene = sahne3d.create(viewEl);
  if(adapter.getCameraPreset){
   activeScene.focus(adapter.getCameraPreset(state));
  }

  const hudEl = document.getElementById('ws-hud');
  const coachEl = document.getElementById('ws-coach');
  const tipEl = document.getElementById('ws-tip');
  const walkEl = document.getElementById('ws-walk');
  const msgEl = document.getElementById('ws-msg');
  const panelEl = document.getElementById('ws-panel');
  const stepStatusEl = document.getElementById('ws-step-status');
  const primaryActEl = document.getElementById('ws-primary-action');
  const shellEl = document.getElementById('ws-shell');

  if(shellEl){
   shellEl.querySelectorAll('[data-ws-mview]').forEach(btn => {
    btn.addEventListener('click', () => {
     const v = btn.dataset.wsMview;
     shellEl.dataset.mobileView = v === 'split' ? '' : v;
     shellEl.querySelectorAll('[data-ws-mview]').forEach(b => b.classList.toggle('active', b === btn));
    });
   });
  }

  if(window.TALAS.sesliUsta){
   const getWsVoiceInfo = () => {
    const c = computeWorkshopCoach();
    return {
     code: track.name,
     name: (c && c.step ? c.step + ' · ' : '') + track.rows[index][0],
     qty: state.targetCount || 1,
     length: state.targetLen || state.markPos || null,
     width: state.width || null,
     thickness: state.thick || null,
     angleL: (state.angle !== undefined ? (state.angle + '°') : '90°'),
     angleR: (state.angle !== undefined ? (state.angle + '°') : '90°'),
     hint: c ? c.title.replace(/^Şimdi bunu yap:\s*/i, '') : ''
    };
   };
   window.TALAS.sesliUsta.attach({
    containerEl: viewEl,
    getPartInfo: getWsVoiceInfo,
    nextPart: getWsVoiceInfo,
    prevPart: getWsVoiceInfo,
    triggerAction: () => {
     const c = computeWorkshopCoach();
     if(c && typeof c.run === 'function') c.run();
     return { spoken: 'Adım uygulandı.' };
    }
   });
   const vMic = document.getElementById('ws-voice-mic');
   const vRead = document.getElementById('ws-voice-read');
   if(vMic) vMic.addEventListener('click', () => window.TALAS.sesliUsta.toggleListening());
   if(vRead) vRead.addEventListener('click', () => window.TALAS.sesliUsta.speakCurrent());
  }

  const coachToggle = document.getElementById('cam-coach');
  function updateCoachVisibility(){
   if(coachEl) coachEl.hidden = !coachVisible;
   if(coachToggle){
    coachToggle.classList.toggle('active', coachVisible);
    coachToggle.setAttribute('aria-pressed', String(coachVisible));
    coachToggle.textContent = coachVisible ? '🧭 Rehber: Açık' : '🧭 Rehber: Kapalı';
   }
  }
  if(coachToggle){
   coachToggle.addEventListener('click', () => {
    coachVisible = !coachVisible;
    updateCoachVisibility();
   });
  }

  // Her 5 model icin canli "Simdi bunu yap" adim kocu (Numlock'a / ince surguye gerek kalmadan tek tikla yonlendirir!)
  function computeWorkshopCoach(){
   const tId = track.id;
   if(tId === 'raf'){
    if(state.faultySample && !state.faultySample.resolved){
     return {
      step: 'Ön Kontrol',
      title: 'Şimdi bunu yap: Hatalı örneği teşhis et',
      hint: 'Testere çizgi ortasından geçtiği için parça yarım iz kısa kaldı — başka iş için ayır.',
      action: '⚡ Teşhis ve Kararı Uygula',
      target: '#raf-resolve-sample',
      run: () => {
       const r = adapter.resolveFaultySample(state, 'orta', 'ayir');
       setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err');
       refresh();
      }
     };
    }
    const pending = state.pieces.find(p => p.status === 'bekliyor');
    if(pending){
     const diff = pending.len - state.targetLen;
     const kind = Math.abs(diff) < 1e-4 ? 'uygun' : (diff > 0 ? 'uzun' : 'kisa');
     return {
      step: 'Ölçüm Doğrulama',
      title: 'Şimdi bunu yap: Kesilen #' + pending.id + ' parçayı cetvelle onayla (' + pending.len + ' mm)',
      hint: 'Hedef ölçü ' + state.targetLen + ' mm — tek tıkla ölçüm kararını ver.',
      action: kind === 'uygun' ? '✓ Hedefe Uygun (Onayla)' : (kind === 'uzun' ? 'Fazla Uzun İşaretle' : 'Kısa Parçayı İşaretle'),
      target: '.measure-box',
      run: () => {
       state.selectedPieceId = pending.id;
       const r = adapter.verifyPiece(state, pending.id, kind);
       setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err');
       refresh();
      }
     };
    }
    const verified = state.pieces.filter(p => p.status === 'dogrulandi').length;
    if(verified < state.targetCount){
     if(!state.clamped){
      return {
       step: 'Adım 1 / 4',
       title: 'Şimdi bunu yap: Tahtayı sol 0 dayamasına yaslayıp sabitle',
       hint: 'Kesime başlamadan önce güvenlik ve dayama kilidini aç.',
       action: '⚡ Tahtayı Sabitle',
       target: '#raf-clamp',
       run: () => { state.clamped = true; setMsg('Tahta sol 0 dayamasına sabitlendi.', 'ok'); refresh(); }
      };
     }
     if(Number(state.angle) !== 90 || state.kerfSide !== 'sag'){
      return {
       step: 'Adım 2 / 4',
       title: 'Şimdi bunu yap: Açıyı 90° dik ve testere izini Sağ (Fire) tarafına al',
       hint: 'İnce açı veya kerf ayarıyla uğraşmadan tek tıkla hizala.',
       action: '⚡ 90° Dik ve Fire Tarafı Yap',
       target: '#raf-side',
       run: () => { state.angle = 90; state.kerfSide = 'sag'; setMsg('90° dik kesim ve Sağ (fire) izi ayarlandı.', 'ok'); refresh(); }
      };
     }
     if(Math.abs(Number(state.markPos) - state.targetLen) > 1e-4){
      return {
       step: 'Adım 3 / 4',
       title: 'Şimdi bunu yap: Kesim çizgisini tam ' + state.targetLen + ' mm hedefine getir',
       hint: 'Numlock ile yazmana gerek yok — tek tıkla hedef çizgiye hizala.',
       action: '⚡ Çizgiyi ' + state.targetLen + ' mm Yap',
       target: '#raf-pos',
       run: () => { state.markPos = state.targetLen; setMsg('Kesim çizgisi ' + state.targetLen + ' mm olarak ayarlandı.', 'ok'); refresh(); }
      };
     }
     return {
      step: 'Adım 4 / 4 · Raf ' + (verified + 1) + '/' + state.targetCount,
      title: 'Şimdi bunu yap: Testereyle kesimi uygula!',
      hint: 'Tüm ayarlar (90°, ' + state.targetLen + ' mm, fire tarafı) tam yerinde.',
      action: '🪚 Kesimi Uygula',
      target: '#raf-cut',
      run: () => { const b = panelEl.querySelector('#raf-cut'); if(b) b.click(); }
     };
    }
    if(state.levelIdx === 4 && (!state.proDryFit || !state.proReportConfirmed)){
     return {
      step: 'Son Kontrol',
      title: 'Şimdi bunu yap: Kuru prova ve sipariş föyünü onayla',
      hint: '5 rafın boy eşleşmesini ve stok dengesini tek tıkla onayla.',
      action: '⚡ Kuru Prova ve Raporu Onayla',
      target: '#raf-pro-dry',
      run: () => { state.proDryFit = true; state.proReportConfirmed = true; setMsg('Profesyonel rapor onaylandı.', 'ok'); refresh(); }
     };
    }
    return {
     step: 'Tamamlandı',
     done: true,
     title: '🎉 Tüm raflar kesildi ve ölçüldü! Ürünü bitirebilirsin.',
     hint: 'Bitirince sonuç özetini görüp doğrudan Ana Sayfaya dönebilirsin.',
     action: '✓ Ürünü Tamamla →',
     target: '#raf-complete',
     run: () => { const b = panelEl.querySelector('#raf-complete'); if(b) b.click(); }
    };
   }

   if(tId === 'kutu'){
    if(state.faultySample && !state.faultySample.resolved){
     return {
      step: 'Ön Kontrol',
      title: 'Şimdi bunu yap: Dipte kalan kavela hatasını teşhis et',
      hint: 'İki delik toplamı kavela boyundan kısa; ikinci delik derinleştirilmeli.',
      action: '⚡ Teşhis ve Kararı Onayla',
      target: '#kutu-resolve',
      run: () => { const r = adapter.resolveFaultySample(state, 'dipte', 'derinlestir'); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    const hole = state.holes[state.currentHoleIdx];
    if(hole){
     if(!state.clamped){
      return {
       step: 'Adım 1 / 4',
       title: 'Şimdi bunu yap: Parçayı ve dik delme kılavuzunu sabitle',
       hint: 'Matkap kaymasını önlemek için önce sabitleme kilidini aç.',
       action: '⚡ Kılavuzu Sabitle',
       target: '#kutu-clamp',
       run: () => { state.clamped = true; setMsg('Dik delme kılavuzu sabitlendi.', 'ok'); refresh(); }
      };
     }
     if(state.currentHoleIdx >= 2 && state.currentHoleIdx % 2 === 0){
      return {
       step: 'Şablon Aktarımı · ' + state.currentHoleIdx + '/' + state.holes.length,
       title: 'Şimdi bunu yap: Doğrulanan delik şablonunu sıradaki çifte uygula',
       hint: 'Aynı koordinatları tekrar yazmana gerek yok — tek tıkla kopyala.',
       action: '⚡ Sıradaki Kavela Çiftini Del',
       target: '#kutu-repeat',
       run: () => { const r = adapter.repeatPairTemplate(state); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
      };
     }
     const aligned = state.face === hole.face && Number(state.bit) === 8 &&
      Math.abs(Number(state.x) - hole.targetX) < 1e-4 &&
      Math.abs(Number(state.y) - hole.targetY) < 1e-4 &&
      Math.abs(Number(state.depth) - hole.targetDepth) < 1e-4;
     if(!aligned){
      return {
       step: 'Adım 2 / 4 · Delik ' + (state.currentHoleIdx + 1) + '/' + state.holes.length,
       title: 'Şimdi bunu yap: ' + hole.faceLabel + ' için Ø8 uç ve stoperi (' + hole.targetDepth + ' mm) ayarla',
       hint: 'Numlock ile x/y/derinlik yazmana gerek yok — hazır hizalama düğmesine tıkla.',
       action: '⚡ Delik Ölçülerini Hizala',
       target: '#kutu-face',
       run: () => {
        state.face = hole.face; state.bit = 8; state.x = hole.targetX; state.y = hole.targetY; state.depth = hole.targetDepth;
        setMsg(hole.faceLabel + ' koordinatları (' + hole.targetX + '×' + hole.targetY + ' mm, stoper ' + hole.targetDepth + ' mm) hizalandı.', 'ok');
        refresh();
       }
      };
     }
     return {
      step: 'Adım 3 / 4 · Delik ' + (state.currentHoleIdx + 1) + '/' + state.holes.length,
      title: 'Şimdi bunu yap: Kör deliği aç!',
      hint: 'Ø8 uç ve stoper hazır.',
      action: '🔩 Deliği Aç',
      target: '#kutu-drill',
      run: () => { const b = panelEl.querySelector('#kutu-drill'); if(b) b.click(); }
     };
    }
    if(!state.concentricChecked){
     return {
      step: 'Adım 4 / 4',
      title: 'Şimdi bunu yap: Kuru provada +' + state.p + ' mm tutkal payını onayla',
      hint: 'İki yüzün eş merkez hizasını ve omuz kapanışını tek tıkla doğrula.',
      action: '⚡ Kuru Provayı Onayla (' + state.p + ' mm)',
      target: '#kutu-verify-dry',
      run: () => { const r = adapter.verifyDryFit(state, state.p, true); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(state.levelIdx === 4 && !state.proReportConfirmed){
     return {
      step: 'Son Kontrol',
      title: 'Şimdi bunu yap: Profesyonel kavela raporunu onayla',
      hint: 'Delik derinlikleri ve eş merkez kanıtını onayla.',
      action: '⚡ Raporu Onayla',
      target: '#kutu-pro-rep',
      run: () => { state.proReportConfirmed = true; setMsg('Rapor onaylandı.', 'ok'); refresh(); }
     };
    }
    return {
     step: 'Tamamlandı',
     done: true,
     title: '🎉 Tüm delikler ve kuru prova tamam! Ürünü bitirebilirsin.',
     hint: 'Onaylayınca Ana Sayfaya dönebilirsin.',
     action: '✓ Ürünü Tamamla →',
     target: '#kutu-complete',
     run: () => { const b = panelEl.querySelector('#kutu-complete'); if(b) b.click(); }
    };
   }

   if(tId === 'cerceve'){
    if(state.faultySample && !state.faultySample.resolved){
     return {
      step: 'Ön Kontrol',
      title: 'Şimdi bunu yap: Eşit çapraz yanılgısını teşhis et',
      hint: 'Çapraz eşit olsa bile burkulma ve gönye açıklığı varsa çerçeve hatalıdır.',
      action: '⚡ Teşhis ve Kararı Onayla',
      target: '#cer-resolve',
      run: () => { const r = adapter.resolveFaultySample(state, 'duzlem_kose', 'gonye_duzlem'); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(state.rails.some(r => r.flipped)){
     return {
      step: 'Adım 1 / 4',
      title: 'Şimdi bunu yap: Ters duran çıtaları 45° gönye yönüne çevir',
      hint: 'Kırmızı çıtalara 3D’de tıklayabilir ya da tek tıkla hepsini hizalayabilirsin.',
      action: '⚡ Tüm Çıtaları 45° Yöne Çevir',
      target: '.piece-list',
      run: () => { state.rails.forEach(r => { r.flipped = false; }); setMsg('Tüm 4 çıta 45° gönye yönüne hizalandı.', 'ok'); refresh(); }
     };
    }
    if(Math.abs(state.skew) > 1e-4 || Math.abs(state.miterErrorDeg) > 1e-4 || Math.abs(state.twistMm) > 1e-4){
     return {
      step: 'Adım 2 / 4',
      title: 'Şimdi bunu yap: Çaprazları (AC=BD), 45° köşeyi ve düzlemi tek tıkla sıfırla',
      hint: 'İnce açı sürgüleriyle uğraşmana gerek yok — hepsini milimetrik sıfırla.',
      action: '⚡ Gönye, Çapraz ve Düzlemi Sıfırla',
      target: '#cer-miter',
      run: () => {
       state.skew = 0; state.miterErrorDeg = 0; state.twistMm = 0;
       if(ctx.fx){ ctx.fx.snap([0, 82, 0]); ctx.fx.play('snap'); }
       setMsg('Çaprazlar eşitlendi (0 mm), 45° köşeler 0° ve düzlem 0 mm sıfırlandı.', 'ok');
       refresh();
      }
     };
    }
    if(!state.innerMeasured || !state.cornersChecked || !state.planeChecked || !state.clamped){
     return {
      step: 'Adım 3 / 4',
      title: 'Şimdi bunu yap: 90° köşe, iç açıklık, düzlem ve mengene onaylarını işaretle',
      hint: 'Tüm 4 kontrol kutusunu tek tıkla onaylayabilirsin.',
      action: '⚡ Tüm Ölçü ve Güvenlik Onaylarını İşaretle',
      target: '#cer-check',
      run: () => {
       state.innerMeasured = true; state.cornersChecked = true; state.planeChecked = true; state.clamped = true;
       const r = adapter.verifyFrame(state);
       setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err');
       refresh();
      }
     };
    }
    if(state.levelIdx === 4 && !state.proReportConfirmed){
     return {
      step: 'Son Kontrol',
      title: 'Şimdi bunu yap: Galeri çerçeve raporunu onayla',
      hint: 'Son raporu onaylayıp teslimatı aç.',
      action: '⚡ Raporu Onayla',
      target: '#cer-pro',
      run: () => { state.proReportConfirmed = true; setMsg('Galeri raporu onaylandı.', 'ok'); refresh(); }
     };
    }
    return {
     step: 'Tamamlandı',
     done: true,
     title: '🎉 Çerçeve gönyesi, açıları ve düzlemi kusursuz! Ürünü bitirebilirsin.',
     hint: 'Bitirince Ana Sayfaya dönebilirsin.',
     action: '✓ Çerçeveyi Tamamla →',
     target: '#cer-complete',
     run: () => { const b = panelEl.querySelector('#cer-complete'); if(b) b.click(); }
    };
   }

   if(tId === 'cekmece'){
    if(state.faultySample && !state.faultySample.resolved){
     return {
      step: 'Ön Kontrol',
      title: 'Şimdi bunu yap: Ray sıkışma hatasını teşhis et',
      hint: 'Sağ/sol ray boşluğu dengesiz ve raylar paralel değil — eşitleme gerekir.',
      action: '⚡ Teşhis ve Kararı Onayla',
      target: '#cek-resolve',
      run: () => { const r = adapter.resolveFaultySample(state, 'paralel_bosluk', 'esitle'); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    const fit = adapter.inspectFit(state);
    if(!fit.smooth){
     return {
      step: 'Adım 1 / 3',
      title: 'Şimdi bunu yap: Ray boşluklarını (' + state.r + ' mm), ön parçayı (' + state.targetFrontW + ' mm) ve paralelliği ayarla',
      hint: 'Tek tek sayı girmene gerek yok — tek tıkla paralel hizala.',
      action: '⚡ Ray ve Ön Parçayı Hizala',
      target: '#cek-fw',
      run: () => {
       state.leftGap = state.r; state.rightGap = state.r; state.frontWidth = state.targetFrontW; state.parallelSkew = 0;
       setMsg('Raylar ' + state.r + ' mm paralel ve ön parça ' + state.targetFrontW + ' mm olarak ayarlandı.', 'ok');
       refresh();
      }
     };
    }
    if(!state.reachedOpen){
     return {
      step: 'Adım 2 / 3',
      title: 'Şimdi bunu yap: Çekmeceyi tam açarak (%100) ray akışını dene',
      hint: '3D’de çekmeceyi öne çekebilir veya aşağıdaki düğmeye basabilirsin.',
      action: '⚡ Çekmeceyi Tam Aç (%100)',
      target: '#cek-slide',
      run: () => { const r = adapter.testSlide(state, 100); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(!state.reachedClosedAfterOpen){
     return {
      step: 'Adım 2 / 3',
      title: 'Şimdi bunu yap: Çekmeceyi tam kapatarak (%0) testi tamamla',
      hint: 'Sürtünmesiz tam açılma–kapanma döngüsünü kapat.',
      action: '⚡ Çekmeceyi Tam Kapat (%0)',
      target: '#cek-slide',
      run: () => { const r = adapter.testSlide(state, 0); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(!state.hardwareNoteAck || !state.safetyAck){
     return {
      step: 'Adım 3 / 3',
      title: 'Şimdi bunu yap: Donanım ve güvenlik notlarını onayla',
      hint: 'İki onay kutusunu tek tıkla işaretle.',
      action: '⚡ Kontrolleri Onayla',
      target: '#cek-hw',
      run: () => { state.hardwareNoteAck = true; state.safetyAck = true; setMsg('Donanım ve güvenlik kontrolleri onaylandı.', 'ok'); refresh(); }
     };
    }
    if(state.levelIdx === 4 && !state.proReportConfirmed){
     return {
      step: 'Son Kontrol',
      title: 'Şimdi bunu yap: Profesyonel çekmece raporunu onayla',
      hint: 'Son raporu onaylayıp teslimatı aç.',
      action: '⚡ Raporu Onayla',
      target: '#cek-pro',
      run: () => { state.proReportConfirmed = true; setMsg('Rapor onaylandı.', 'ok'); refresh(); }
     };
    }
    return {
     step: 'Tamamlandı',
     done: true,
     title: '🎉 Çekmece akışı sürtünmesiz doğrulandı! Ürünü bitirebilirsin.',
     hint: 'Bitirince Ana Sayfaya dönebilirsin.',
     action: '✓ Çekmeceyi Tamamla →',
     target: '#cek-complete',
     run: () => { const b = panelEl.querySelector('#cek-complete'); if(b) b.click(); }
    };
   }

   if(tId === 'masa'){
    if(state.faultySample && !state.faultySample.resolved){
     return {
      step: 'Ön Kontrol',
      title: 'Şimdi bunu yap: Eski 80/50 sabit ölçü hatasını ayıkla',
      hint: 'Ölçüler bu satırın gerçek ayak ve taşma değerinden türetilmeli.',
      action: '⚡ Teşhis ve Kararı Onayla',
      target: '#masa-resolve',
      run: () => { const r = adapter.resolveFaultySample(state, 'sabit_deger', 'satirdan_hesapla'); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(state.phase === 0){
     return {
      step: 'Faz 1 / 7 · Hazırlık',
      title: 'Şimdi bunu yap: Güvenlik ve düz referans yüzü kontrollerini onayla',
      hint: 'Üç hazırlık onayını tek tıkla tamamlayıp kesime geç.',
      action: '⚡ Tezgâhı Hazırla →',
      target: '#m-step',
      run: () => { state.ppe = true; state.guard = true; state.ref = true; const r = adapter.stepAction(state); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(state.phase === 1){
     const curItem = state.items[state.cutIdx];
     return {
      step: 'Faz 2 / 7 · Kesim (' + (state.cutIdx + 1) + '/9)',
      title: 'Şimdi bunu yap: ' + curItem[0] + ' (' + curItem[1] + ' mm) parçasını 90° kes',
      hint: 'Ölçü, 90° dik açı ve fire tarafı izini tek tıkla hizalayıp kes.',
      action: '🪚 Hizala ve Kes (' + curItem[1] + ' mm)',
      target: '#m-step',
      run: () => {
       state.pos = curItem[1]; state.side = 'sag'; state.square = 90; state.secure = true;
       const r = adapter.stepAction(state);
       if(ctx.fx && r.ok){ ctx.fx.sawdust([0, 86, 0], 18); ctx.fx.play('cut'); }
       setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err');
       refresh();
      }
     };
    }
    if(state.phase === 2){
     if(state.holeIdx >= 4 && adapter.repeatJointTemplate){
      return {
       step: 'Faz 3 / 7 · Delik Şablonu (' + state.holeIdx + '/32)',
       title: 'Şimdi bunu yap: Doğrulanan kavela şablonunu sıradaki birleşime aktar',
       hint: 'Aynı delik koordinatlarını tekrar yazmadan şablonla devam et.',
       action: '⚡ Şablonla 4 Delik Aktar',
       target: '#m-repeat',
       run: () => { const r = adapter.repeatJointTemplate(state); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
      };
     }
     const isLegFace = (state.holeIdx % 4) >= 2;
     const exX = isLegFace ? state.legCenter : 9;
     const exY = (state.holeIdx % 2) ? 70 : 20;
     const exD = isLegFace ? 20 : 22;
     return {
      step: 'Faz 3 / 7 · Delik (' + (state.holeIdx + 1) + '/32)',
      title: 'Şimdi bunu yap: Ø8 delik merkezini (' + exX + '×' + exY + ' mm) ve ' + exD + ' mm stoperi del',
      hint: 'Numlock ile sayı girmene gerek yok — tek tıkla hizalayıp del.',
      action: '🔩 Hizala ve Del (' + (state.holeIdx + 1) + '/32)',
      target: '#m-step',
      run: () => {
       state.hx = exX; state.hy = exY; state.hbit = 8; state.hdepth = exD; state.hclamp = true;
       const r = adapter.stepAction(state);
       setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err');
       refresh();
      }
     };
    }
    if(state.phase === 3){
     return {
      step: 'Faz 4 / 7 · Kuru Prova',
      title: 'Şimdi bunu yap: 2 mm dip tutkal payını ve omuz kapanışını onayla',
      hint: '22 + 20 − 40 = 2 mm hesabını tek tıkla doğrula.',
      action: '⚡ Kuru Provayı Onayla',
      target: '#m-step',
      run: () => { state.gap = '2'; state.flush = true; const r = adapter.stepAction(state); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(state.phase === 4){
     return {
      step: 'Faz 5 / 7 · Gönye ve Düzlem',
      title: 'Şimdi bunu yap: Çerçeve kaçıklığını 0 mm yap ve düzlemi onayla',
      hint: 'Tek tıkla çaprazları eşitleyip gönyeyi sıfırla.',
      action: '⚡ Gönye ve Düzlemi Sıfırla',
      target: '#m-step',
      run: () => { state.skew = 0; state.plane = true; const r = adapter.stepAction(state); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(state.phase === 5){
     return {
      step: 'Faz 6 / 7 · Yapıştırma',
      title: 'Şimdi bunu yap: Tutkallama sırası ve kür süresini onayla',
      hint: 'Önce ayır, temizle, tutkalla, sık ve gönyeyi tekrar kontrol et.',
      action: '⚡ Yapıştırmayı Tamamla',
      target: '#m-step',
      run: () => { state.glue = 'dogru'; state.cure = true; const r = adapter.stepAction(state); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(state.phase === 6){
     return {
      step: 'Faz 7 / 7 · Tabla Bağlantısı',
      title: 'Şimdi bunu yap: ' + state.e + ' mm eşit taşma ve 8-klips bağlantısını uygula',
      hint: 'Masif ahşap çalışmasına izin veren 8-klips donanımıyla tablayı bağla.',
      action: '⚡ Tablayı Bağla (' + state.e + ' mm taşma)',
      target: '#m-step',
      run: () => { state.edge = state.e; state.fix = 'sekiz'; state.hardware = true; const r = adapter.stepAction(state); setMsg(r.ok ? r.message : r.error, r.ok ? 'ok' : 'err'); refresh(); }
     };
    }
    if(state.levelIdx === 4 && !state.proReportConfirmed){
     return {
      step: 'Son Kontrol',
      title: 'Şimdi bunu yap: Profesyonel teslimat raporunu onayla',
      hint: 'Raporu onaylayıp masayı teslim et.',
      action: '⚡ Raporu Onayla',
      target: '#m-pro',
      run: () => { state.proReportConfirmed = true; setMsg('Rapor onaylandı.', 'ok'); refresh(); }
     };
    }
    return {
     step: 'Tamamlandı',
     done: true,
     title: '🎉 Çalışma masasının tüm 7 fazı tamamlandı! Teslim edebilirsin.',
     hint: 'Onaylayınca Ana Sayfaya dönebilirsin.',
     action: '✓ Masayı Tamamla →',
     target: '#masa-complete',
     run: () => { const b = panelEl.querySelector('#masa-complete'); if(b) b.click(); }
    };
   }
   return null;
  }

  function renderCoach(){
   const c = computeWorkshopCoach();
   if(stepStatusEl){
    stepStatusEl.textContent = c ? ('🧭 ' + c.step + ' · ' + c.title.replace(/^Şimdi bunu yap:\s*/i, '')) : '';
   }
   if(primaryActEl){
    if(c){
     primaryActEl.hidden = false;
     primaryActEl.textContent = c.action;
     primaryActEl.classList.toggle('is-done', !!c.done);
     primaryActEl.onclick = () => {
      if(window.TALAS.ses) window.TALAS.ses.play('pick');
      c.run();
     };
    }else{
     primaryActEl.hidden = true;
    }
   }
   if(!coachEl) return;
   if(!c){ coachEl.hidden = true; return; }
   coachEl.className = 'ws-coach' + (c.done ? ' is-done' : '');
   coachEl.innerHTML =
    '<div class="ws-coach-body">' +
     '<div class="ws-coach-top"><span>🧭 ' + c.step + '</span></div>' +
     '<div class="ws-coach-title">' + c.title + '</div>' +
     '<div class="ws-coach-hint">' + c.hint + '</div>' +
    '</div>' +
    '<div class="ws-coach-actions">' +
     '<button type="button" class="ws-coach-btn" id="ws-coach-do">' + c.action + '</button>' +
     '<button type="button" class="ws-coach-min" id="ws-coach-hide" title="Rehberi gizle">Gizle</button>' +
    '</div>';
   updateCoachVisibility();

   const doEl = document.getElementById('ws-coach-do');
   if(doEl) doEl.addEventListener('click', () => {
    if(window.TALAS.ses) window.TALAS.ses.play('pick');
    c.run();
   });
   const hideEl = document.getElementById('ws-coach-hide');
   if(hideEl) hideEl.addEventListener('click', () => {
    coachVisible = false;
    updateCoachVisibility();
   });

   // Sag panelde ilgili kontrolu hafif sari halka ile vurgula
   panelEl.querySelectorAll('.coach-pulse').forEach(el => el.classList.remove('coach-pulse'));
   if(c.target){
    const tgt = panelEl.querySelector(c.target);
    if(tgt) tgt.classList.add('coach-pulse');
   }
  }

  const tips = [
   'WASD veya ok tuşlarıyla yürü · Sürükleyerek etrafa bak',
   'Parçaları doğrudan tutup sürükle · Boş alanda kamerayı döndür · Tekerlek veya +/- ile yakınlaş',
   'Üstten ölçüm görünümü · Parçaları sürükle veya tıkla · Yakınlaştırma aktif'
  ];

  const camModeSel = document.getElementById('cam-mode-sel');
  if(camModeSel){
   camModeSel.addEventListener('change', () => {
    const m = Number(camModeSel.value);
    activeScene.setMode(m);
    walkEl.hidden = m !== 0;
    tipEl.textContent = tips[m];
   });
  }
  appEl.querySelectorAll('[data-cam]').forEach(btn => {
   btn.addEventListener('click', () => {
    const m = Number(btn.dataset.cam);
    activeScene.setMode(m);
    appEl.querySelectorAll('[data-cam]').forEach(b => b.classList.toggle('active', Number(b.dataset.cam) === m));
    walkEl.hidden = m !== 0;
    tipEl.textContent = tips[m];
   });
  });

  const lblToggle = document.getElementById('cam-labels');
  let labelsOn = true;
  function toggleLabels(){
   labelsOn = !labelsOn;
   activeScene.setCalloutsVisible(labelsOn);
   if(lblToggle){
    lblToggle.classList.toggle('active', labelsOn);
    lblToggle.setAttribute('aria-pressed', String(labelsOn));
    lblToggle.textContent = labelsOn ? 'Ölçü/Açı: Açık' : 'Ölçü/Açı: Kapalı';
   }
  }
  if(lblToggle) lblToggle.addEventListener('click', toggleLabels);

  const measureToggle = document.getElementById('cam-measure');
  function toggleMeasure(){
   const next = !activeScene.isMeasureMode();
   activeScene.setMeasureMode(next);
   if(measureToggle){
    measureToggle.classList.toggle('active', next);
    measureToggle.setAttribute('aria-pressed', String(next));
    measureToggle.textContent = next ? '📏 Metre: Açık' : '📏 Metre: Kapalı';
   }
   tipEl.textContent = next
    ? 'Lazer metre aktif: 3D sahnede herhangi iki noktaya tıklayıp gerçek mm mesafe ve açıyı ölç (Esc: temizle)'
    : tips[activeScene.mode];
  }
  if(measureToggle) measureToggle.addEventListener('click', toggleMeasure);

  const xrayToggle = document.getElementById('cam-xray');
  function toggleXRay(){
   const next = !activeScene.isXRay();
   activeScene.setXRay(next);
   if(xrayToggle){
    xrayToggle.classList.toggle('active', next);
    xrayToggle.setAttribute('aria-pressed', String(next));
    xrayToggle.textContent = next ? '🔍 Röntgen: Açık' : '🔍 Röntgen';
   }
  }
  if(xrayToggle) xrayToggle.addEventListener('click', toggleXRay);

  const woodSel = document.getElementById('cam-wood');
  if(woodSel){
   woodSel.addEventListener('change', () => {
    activeScene.setWoodOverride(woodSel.value || null);
    redraw3D();
   });
  }

  const soundBtn = document.getElementById('cam-sound');
  if(soundBtn && window.TALAS.ses){
   soundBtn.addEventListener('click', () => {
    const on = window.TALAS.ses.toggle();
    soundBtn.classList.toggle('active', on);
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.textContent = on ? '🔊 Ses' : '🔇 Sessiz';
   });
  }

  const resetCamBtn = document.getElementById('cam-reset');
  if(resetCamBtn) resetCamBtn.addEventListener('click', () => activeScene.resetCamera());

  const helpBtn = document.getElementById('cam-help');
  if(helpBtn){
   helpBtn.addEventListener('click', () => {
    const dlg = document.getElementById('help-dialog');
    if(dlg && typeof dlg.showModal === 'function') dlg.showModal();
   });
  }

  activeKeyHandler = e => {
   if(e.target && e.target.matches('input,select,textarea')) return;
   try{ if(localStorage.getItem('talas.shortcuts.1') === '0') return; }catch(_){}
   const k = e.key.toLowerCase();
   if(k === 'l'){ e.preventDefault(); toggleLabels(); }
   else if(k === 'm'){ e.preventDefault(); toggleMeasure(); }
   else if(k === 'x'){ e.preventDefault(); toggleXRay(); }
  };
  window.addEventListener('keydown', activeKeyHandler);

  const zin = document.getElementById('cam-zin');
  const zout = document.getElementById('cam-zout');
  if(zin) zin.addEventListener('click', () => activeScene.zoomBy(-28));
  if(zout) zout.addEventListener('click', () => activeScene.zoomBy(28));

  walkEl.querySelectorAll('[data-walk]').forEach(btn => {
   btn.addEventListener('click', () => activeScene.moveStep(Number(btn.dataset.walk)));
  });

  document.getElementById('ws-print').addEventListener('click', () => {
   if(sheetEl) sheetEl.innerHTML = foy.render(track, index, adapter.getStatusLine ? adapter.getStatusLine(state) : '');
   window.print();
  });

  document.getElementById('ws-reset').addEventListener('click', () => {
   openWorkshop(true);
  });

  function setMsg(text, type){
   state.lastMsg = text || '';
   state.lastMsgType = type || 'info';
   msgEl.textContent = state.lastMsg;
   msgEl.className = 'ws-msg' + (state.lastMsg ? ' is-' + state.lastMsgType : '');
   if(window.TALAS.ses){
    if(type === 'err') window.TALAS.ses.play('err');
    else if(type === 'ok') window.TALAS.ses.play('ok');
   }
  }

  function redraw3D(){
   if(!activeScene) return;
   adapter.render3D(activeScene, state, ctx);
   if(hudEl && adapter.getStatusLine) hudEl.textContent = adapter.getStatusLine(state);
  }

  function refresh(){
   panelEl.innerHTML = adapter.renderPanel(state);
   adapter.bindPanel(panelEl, state, ctx);
   redraw3D();
   renderCoach();
   if(state.lastMsg){
    msgEl.textContent = state.lastMsg;
    msgEl.className = 'ws-msg is-' + state.lastMsgType;
   }
  }

  const ctx = {
   refresh,
   redraw3D,
   message: setMsg,
   fx: {
    sawdust: (pos, count) => activeScene && activeScene.burstSawdust(pos, count),
    snap: (pos, color) => activeScene && activeScene.pulseSnap(pos, color),
    sawPass: (x, y, z1, z2, ang, zMin, zMax) => activeScene && activeScene.animateSawPass(x, y, z1, z2, ang, zMin, zMax),
    play: kind => window.TALAS.ses && window.TALAS.ses.play(kind)
   },
   resetSession: () => openWorkshop(true),
   complete: summary => {
    lastResultSummary = summary || '';
    lastZeroMistake = (state.attempts || 0) === 0;
    if(window.TALAS.ses) window.TALAS.ses.play('fanfare');
    kayit.passProof(track.id, index, [track.skillId || track.id], lastZeroMistake);
    if(window.TALAS.profil) window.TALAS.profil.recordWorkshopComplete(track.id, track.name, index, lastZeroMistake);
    delete sessions[sKey];
    resultScreen();
   }
  };

  refresh();
 }

 function resultScreen(){
  currentScreen = 'result';
  if(sheetEl){
   sheetEl.innerHTML = foy.render(track, index, lastResultSummary);
  }
  const hasNext = index < 4;
  const sc = window.TALAS.profil ? window.TALAS.profil.computeScore() : null;
  const earnedPts = window.TALAS.profil ? ((window.TALAS.profil.TIER_POINTS[index] || 50) + (lastZeroMistake ? 25 : 0)) : 0;
  setPage(
   '<div class="paper">' +
    stepperHtml(2) +
    '<small>✓ '+track.name+' / '+levels[index]+' · 3D Yeterlilik Kanıtlandı'+(lastZeroMistake ? ' · ★ Hatasız Uygulama' : '')+'</small>' +
    '<h1>'+(index === 4 ? 'Seri tamamlandı.' : 'Üretim ve ölçüm doğrulandı.')+'</h1>' +
    (sc ? '<p class="box-alert-light" style="margin:8px 0 12px"><strong>'+sc.rank.icon+' +'+earnedPts+' TP Kazanıldı!</strong> Toplam Kariyer Puanın: <b>'+sc.total.toLocaleString('tr-TR')+' TP</b> ('+sc.rank.name+')</p>' : '') +
    (lastResultSummary ? '<p class="spec">'+lastResultSummary+'</p>' : '') +
    '<div class="result-list">' +
     task[2].map(([s, n]) => '<p><strong>'+s+':</strong> '+n+'</p>').join('') +
    '</div>' +
    '<p class="safety-note">Not: Öğrenme puanı gerçek mesleki yetki belgesi değildir. Gerçek imalat öncesi iş föyünü ve fiziksel prototipi uzmanla doğrula.</p>' +
    '<div class="line">' +
     '<button type="button" class="go" id="res-go-home" onclick="TALAS.uygulama.home()">🏠 Ana Sayfaya Dön</button>' +
     (hasNext ? '<button type="button" onclick="TALAS.uygulama.manual('+(index + 1)+')">Sonraki Kademe ('+levels[index + 1]+') →</button>' : '') +
     '<button type="button" onclick="window.print()">İş föyünü yazdır</button>' +
     '<button type="button" onclick="TALAS.uygulama.backToSeries()">Seriye dön</button>' +
    '</div>' +
   '</div>',
   false
  );
 }

 function init(){
  appEl = document.getElementById('app');
  sheetEl = document.getElementById('sheet');
  warnEl = document.getElementById('warning');
  kayit.setWarnHandler(showWarn);
  kayit.load();
  if(window.TALAS.profil){
   window.TALAS.profil.load();
   window.TALAS.profil.updateHeaderBadge();
  }
  if(window.TALAS.erisilebilirlik){
   window.TALAS.erisilebilirlik.load();
  }
  const brandBtn = document.getElementById('talas-brand-btn');
  if(brandBtn && window.TALAS.logo){
   brandBtn.innerHTML = window.TALAS.logo.brandImg
    ? window.TALAS.logo.brandImg({ width: 108, alt: 'TALAŞ' })
    : window.TALAS.logo.svg({ width: 112, tone: 'light', title: 'TALAŞ' });
  }
  const params = new URLSearchParams(window.location.search);
  const deepDevice = params.get('cihaz') || params.get('product');
  const deepSection = params.get('bolum');
  if(deepDevice){
   openDevices(deepDevice);
  }else if(deepSection === 'cihazlar'){
   openDevices();
  }else{
   home();
   if(window.TALAS.intro) window.TALAS.intro.maybeOpenOnFirstVisit();
  }
 }

 return {
  init,
  home,
  openProjectStudio,
  openProfile,
  openA11y,
  openVideoModal,
  openEquipModal,
  openHub,
  openTrainingSet,
  openToolGuide,
  openLibrary,
  openDevices,
  openPdfStudio,
  series,
  backToSeries,
  manual,
  plan,
  gradePlan,
  openWorkshop,
  getScreen: () => currentScreen,
  getTrack: () => track,
  getIndex: () => index,
  getTask: () => task,
  getSession: (tId, lvl) => sessions[tId + ':' + lvl] || null,
  clearSessions: () => {
   for(const k of Object.keys(sessions)) delete sessions[k];
   for(const k of Object.keys(planDrafts)) delete planDrafts[k];
  }
 };
})();
