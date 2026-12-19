window.TALAS = window.TALAS || {};
window.TALAS.atolyeler = window.TALAS.atolyeler || {};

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
 }

 function setNavActive(which){
  const map = { home: 'nav-home', library: 'nav-library', hub: 'nav-hub' };
  Object.keys(map).forEach(k => {
   const el = document.getElementById(map[k]);
   if(el) el.classList.toggle('is-nav-active', k === which);
  });
 }

 function stepperHtml(activeIdx){
  const items = ['1 · Kılavuz & Malzeme', '2 · 3D Uygulama', '3 · Tamamlandı'];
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
  if(!isWorkshop) destroyScene();
  document.body.classList.toggle('is-workshop', !!isWorkshop);
  appEl.innerHTML = html;
  if(!isWorkshop) window.scrollTo(0, 0);
 }

 function openLibrary(){
  if(window.TALAS.pdf && window.TALAS.pdf.studyo) window.TALAS.pdf.studyo.unmount();
  destroyScene();
  currentScreen = 'library';
  setNavActive('library');
  if(window.TALAS.kutuphaneUI){
   window.TALAS.kutuphaneUI.mount(appEl, sheetEl);
  }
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
  if(activeHubTab !== 'pdf' && window.TALAS.pdf && window.TALAS.pdf.studyo) window.TALAS.pdf.studyo.unmount();
  destroyScene();
  currentScreen = 'hub';
  setNavActive('hub');
  document.body.classList.remove('is-workshop');

  const tabs = [
   ['maliyet', '💰 m³ Fiyat & Maliyet'],
   ['pafta', '📐 Levha Pafta & Kesim'],
   ['egitim', '⚡ Alet Eğitimi'],
   ['aletler', '🧰 Aletler & Güvenlik'],
   ['ekipman', '⚙ Ekipmanım'],
   ['pdf', '📷 Fotoğraf / PDF’ten Model Üret']
  ];

  const headerHtml =
   '<div class="paper" style="max-width:1120px">' +
    '<div class="line" style="justify-content:space-between">' +
     '<h1 style="margin:4px 0">Atölye Merkezi</h1>' +
     '<a href="atolye/index.html" class="btn-dark" style="text-decoration:none;border-radius:6px">Bağımsız 3D Masa Atölyesi ↗</a>' +
    '</div>' +
    '<div class="hub-tabs" role="tablist">' +
     tabs.map(([id, lbl]) => '<button type="button" role="tab" class="hub-tab'+(activeHubTab===id?' active':'')+'" data-hub-tab="'+id+'">'+lbl+'</button>').join('') +
    '</div>' +
    '<div id="hub-body"></div>' +
   '</div>';

  appEl.innerHTML = headerHtml;
  appEl.querySelectorAll('[data-hub-tab]').forEach(btn => {
   btn.addEventListener('click', () => openHub(btn.dataset.hubTab));
  });

  const bodyEl = document.getElementById('hub-body');
  if(activeHubTab === 'maliyet' && window.TALAS.maliyet){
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
 }

 function openTrainingSet(){ openHub('egitim'); }
 function openToolGuide(){ openHub('aletler'); }
 function openPdfStudio(){ openHub('pdf'); }

 function home(){
  currentScreen = 'home';
  track = null;
  setNavActive('home');
  const m = window.TALAS.maliyet;
  const pricePill = m ? ('Çam ' + m.fmtTL(m.getWoodPrice('pine')) + '/m³ · Meşe ' + m.fmtTL(m.getWoodPrice('oak')) + '/m³') : '';
  setPage(
   '<div class="hero-bar"><small>TALAŞ · MİMARİ AHŞAP PLANLAMA &amp; 3D ATÖLYE · 25 UYGULAMA AÇIK</small>' +
   (pricePill ? '<button type="button" class="eco-pill" style="border:none" onclick="TALAS.uygulama.openHub(\'maliyet\')">💰 '+pricePill+' ✎</button>' : '') + '</div>' +
   '<h1>Üretmek istediğin modeli seç.</h1>' +
   '<section class="grid">' +
   tracks.map((t, i) => {
    const k = kayit.getProof(t);
    return '<button type="button" class="card" onclick="TALAS.uygulama.series('+i+')">' +
     cizim.icon(t) +
     '<h2>'+t.name+'</h2>' +
     '<span class="skill">'+t.skill+'</span>' +
     '<div class="card-stats"><b>5 boyut / varyant açık</b><small>'+k+'/5 çalışıldı</small></div>' +
     '<div class="bar"><div style="width:'+(20 * k)+'%"></div></div>' +
    '</button>';
   }).join('') +
   '</section>',
   false
  );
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
    headingHtml() +
    cizim.legendHtml() +
    '<section class="manual-grid">' +
    track.steps.map((stepText, k) =>
     '<article><b>0'+(k + 1)+'</b>' + panels[k] + '<p>'+stepText+'</p></article>'
    ).join('') +
    '</section>' +
    '<div class="spec-pills" aria-label="Hazır hedef ölçüler">' +
     task[2].map(([lbl, val]) => '<div class="spec-pill"><small>'+lbl+'</small><strong>'+val+'</strong></div>').join('') +
    '</div>' +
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
  setPage(
   '<div class="workshop-shell">' +
    '<div class="ws-topbar">' +
     '<div class="ws-title">' +
      '<button type="button" class="btn-dark" onclick="TALAS.uygulama.manual('+index+')">← Kılavuz (tezgâhı koru)</button>' +
      '<span><strong>'+track.name+'</strong> · '+track.rows[index][0]+' <small>('+levels[index]+')</small></span>' +
     '</div>' +
     '<div class="ws-cams" role="group" aria-label="Kamera ve araç çubuğu">' +
      '<button type="button" class="cam-btn" data-cam="0">Atölye</button>' +
      '<button type="button" class="cam-btn active" data-cam="1">Tezgâh</button>' +
      '<button type="button" class="cam-btn" data-cam="2">Üstten</button>' +
      '<button type="button" class="cam-btn active" id="cam-labels" aria-pressed="true" title="Kısayol: L">Ölçü/Açı: Açık</button>' +
      '<button type="button" class="cam-btn" id="cam-measure" aria-pressed="false" title="Kısayol: M">📏 Metre: Kapalı</button>' +
      '<button type="button" class="cam-btn" id="cam-xray" aria-pressed="false" title="Kısayol: X (İç kavela/delik röntgeni)">🔍 Röntgen</button>' +
      '<select id="cam-wood" class="cam-select" aria-label="Ahşap türü">' +
       '<option value="">Ahşap: Varsayılan</option>' +
       '<option value="pine">Çam</option>' +
       '<option value="oak">Meşe</option>' +
       '<option value="birch">Huş</option>' +
       '<option value="dark">Ceviz</option>' +
      '</select>' +
      '<button type="button" class="cam-btn'+(sesOn?' active':'')+'" id="cam-sound" aria-pressed="'+sesOn+'">'+(sesOn?'🔊 Ses':'🔇 Sessiz')+'</button>' +
      '<button type="button" class="cam-btn" id="cam-reset" title="Kamerayı sıfırla (R)">↺</button>' +
      '<button type="button" class="cam-btn" id="cam-zin" aria-label="Yakınlaştır">+</button>' +
      '<button type="button" class="cam-btn" id="cam-zout" aria-label="Uzaklaştır">−</button>' +
      '<button type="button" class="cam-btn" id="cam-help" title="Klavye kısayolları">?</button>' +
     '</div>' +
    '</div>' +
    '<div class="ws-main">' +
     '<div class="ws-view" id="ws-view">' +
      '<div class="ws-hud" id="ws-hud"></div>' +
      '<div class="ws-walk" id="ws-walk" hidden>' +
       '<button type="button" data-walk="0" aria-label="Sola">←</button>' +
       '<button type="button" data-walk="1" aria-label="İleri">↑</button>' +
       '<button type="button" data-walk="2" aria-label="Geri">↓</button>' +
       '<button type="button" data-walk="3" aria-label="Sağa">→</button>' +
      '</div>' +
      '<div class="ws-tip" id="ws-tip">Sürükle ve döndür · Tekerlek veya iki parmakla yakınlaş</div>' +
     '</div>' +
     '<aside class="ws-aside">' +
      '<div id="ws-msg" class="ws-msg" role="status"></div>' +
      '<div id="ws-panel"></div>' +
      '<div class="ws-footer-actions">' +
       '<button type="button" id="ws-print">İş föyünü yazdır</button>' +
       '<button type="button" id="ws-reset">Tezgâhı sıfırla</button>' +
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
  const tipEl = document.getElementById('ws-tip');
  const walkEl = document.getElementById('ws-walk');
  const msgEl = document.getElementById('ws-msg');
  const panelEl = document.getElementById('ws-panel');

  const tips = [
   'WASD veya ok tuşlarıyla yürü · Sürükleyerek etrafa bak',
   'Parçaları doğrudan tutup sürükle · Boş alanda kamerayı döndür · Tekerlek veya +/- ile yakınlaş',
   'Üstten ölçüm görünümü · Parçaları sürükle veya tıkla · Yakınlaştırma aktif'
  ];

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
    sawPass: (x, y, z1, z2, ang) => activeScene && activeScene.animateSawPass(x, y, z1, z2, ang),
    play: kind => window.TALAS.ses && window.TALAS.ses.play(kind)
   },
   resetSession: () => openWorkshop(true),
   complete: summary => {
    lastResultSummary = summary || '';
    lastZeroMistake = (state.attempts || 0) === 0;
    if(window.TALAS.ses) window.TALAS.ses.play('fanfare');
    kayit.passProof(track.id, index, [track.skillId || track.id], lastZeroMistake);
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
  setPage(
   '<div class="paper">' +
    stepperHtml(2) +
    '<small>✓ '+track.name+' / '+levels[index]+' · 3D Yeterlilik Kanıtlandı'+(lastZeroMistake ? ' · ★ Hatasız Uygulama' : '')+'</small>' +
    '<h1>'+(index === 4 ? 'Seri tamamlandı.' : 'Üretim ve ölçüm doğrulandı.')+'</h1>' +
    (lastResultSummary ? '<p class="spec">'+lastResultSummary+'</p>' : '') +
    '<div class="result-list">' +
     task[2].map(([s, n]) => '<p><strong>'+s+':</strong> '+n+'</p>').join('') +
    '</div>' +
    '<p class="safety-note">Not: Öğrenme puanı gerçek mesleki yetki belgesi değildir. Gerçek imalat öncesi iş föyünü ve fiziksel prototipi uzmanla doğrula.</p>' +
    '<div class="line">' +
     (hasNext ? '<button type="button" class="go" onclick="TALAS.uygulama.manual('+(index + 1)+')">'+levels[index + 1]+' kılavuzu →</button>' : '') +
     '<button type="button" onclick="window.print()">İş föyünü yazdır</button>' +
     '<button type="button" onclick="TALAS.uygulama.backToSeries()">Seriye dön</button>' +
     '<button type="button" onclick="TALAS.uygulama.home()">Modeller</button>' +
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
  home();
 }

 return {
  init,
  home,
  openEquipModal,
  openHub,
  openTrainingSet,
  openToolGuide,
  openLibrary,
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
