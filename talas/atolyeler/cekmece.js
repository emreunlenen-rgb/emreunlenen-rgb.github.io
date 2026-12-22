window.TALAS = window.TALAS || {};
window.TALAS.atolyeler = window.TALAS.atolyeler || {};

window.TALAS.atolyeler.cekmece = (function(){
 const EPS = 1e-6;

 function fmt(n){
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))).replace('.', ',');
 }

 function createSession(row, levelIdx){
  const [name, w, r, t, n] = row;
  const tier = tierRules[levelIdx];
  const boxW = w - 2 * r;
  const frontW = boxW - 2 * t;
  return {
   trackId: 'cekmece',
   levelIdx,
   tier,
   name,
   w, r, t, n,
   targetBoxW: boxW,
   targetFrontW: frontW,
   // Ayarlar
   leftGap: levelIdx === 0 ? r : r - 1.5,
   rightGap: levelIdx === 0 ? r : r + 1.5,
   frontWidth: levelIdx === 0 ? frontW : frontW + 4,
   parallelSkew: levelIdx === 0 ? 1 : 2.5,
   // Tam hareket testi (0..100%)
   slidePos: 0,
   reachedOpen: false,
   reachedClosedAfterOpen: false,
   jammedReason: '',
   hardwareNoteAck: false,
   safetyAck: false,
   proReportConfirmed: false,
   // Zor kademe (L3): dengesiz ray acikligi ornegi
   faultySample: tier.faultySample ? {
    resolved: false,
    diagnosis: '',
    decision: ''
   } : null,
   attempts: 0,
   lastMsg: '',
   lastMsgType: 'info'
  };
 }

 function inspectFit(state){
  const lg = Number(state.leftGap);
  const rg = Number(state.rightGap);
  const fw = Number(state.frontWidth);
  const sk = Number(state.parallelSkew);
  const actualBox = fw + 2 * state.t;
  const usedTotal = lg + rg + actualBox;
  const clearanceDiff = Number((state.w - usedTotal).toFixed(2));

  if(!Number.isFinite(lg) || !Number.isFinite(rg) || !Number.isFinite(fw)){
   return { smooth: false, maxSlide: 15, reason: 'Sol ray, sağ ray ve ön parça ölçülerine geçerli sayı gir.' };
  }
  if(Math.abs(lg - state.r) > EPS || Math.abs(rg - state.r) > EPS){
   return {
    smooth: false,
    maxSlide: 30,
    reason: 'Sağ ve sol ray açıklığı örnek ray payına ('+fmt(state.r)+' mm) eşit olmalı (mevcut: sol '+fmt(lg)+', sağ '+fmt(rg)+' mm).'
   };
  }
  if(Math.abs(fw - state.targetFrontW) > EPS){
   const rel = fw > state.targetFrontW ? 'sıkışma (kutu geniş)' : 'boşluk/raydan kurtulma (kutu dar)';
   return {
    smooth: false,
    maxSlide: 28,
    reason: 'Ön parça boyu ('+fmt(fw)+' mm) hedeften ('+fmt(state.targetFrontW)+' mm) sapıyor → '+rel+'.'
   };
  }
  if(Math.abs(sk) > EPS){
   return {
    smooth: false,
    maxSlide: 42,
    reason: 'Raylar paralel değil (sapma '+fmt(sk)+' mm). Çekmece yarı yolda kasılarak sıkışır.'
   };
  }
  return { smooth: true, maxSlide: 100, clearanceDiff, reason: '' };
 }

 function testSlide(state, targetPercent){
  if(state.faultySample && !state.faultySample.resolved){
   state.attempts++;
   return { ok: false, error: 'Önce hatalı ray örneğini teşhis et.' };
  }
  const fit = inspectFit(state);
  const clamped = Math.max(0, Math.min(100, Number(targetPercent) || 0));
  if(!fit.smooth && clamped > fit.maxSlide){
   state.slidePos = fit.maxSlide;
   state.jammedReason = fit.reason;
   state.reachedOpen = false;
   state.reachedClosedAfterOpen = false;
   state.attempts++;
   return { ok: false, jammed: true, error: 'Hareket testi %'+fit.maxSlide+' noktasında takıldı: ' + fit.reason };
  }
  state.slidePos = clamped;
  state.jammedReason = fit.smooth ? '' : fit.reason;
  if(fit.smooth){
   if(clamped >= 95) state.reachedOpen = true;
   if(state.reachedOpen && clamped <= 5) state.reachedClosedAfterOpen = true;
  }
  return {
   ok: true,
   smooth: fit.smooth,
   message: state.reachedClosedAfterOpen
    ? 'Tam açılma ve kapanma hareket testi sürtünmesiz tamamlandı!'
    : (state.reachedOpen ? 'Çekmece tam açıldı (%'+clamped+'). Şimdi tam kapatarak (%0) testi tamamla.' : 'Hareket konumu: %'+clamped+'.')
  };
 }

 function resolveFaultySample(state, diagnosis, decision){
  if(!state.faultySample) return { ok: true };
  state.faultySample.diagnosis = diagnosis;
  state.faultySample.decision = decision;
  if(diagnosis !== 'paralel_bosluk'){
   state.attempts++;
   return { ok: false, error: 'Örnek çekmece ilk 10 cm açılıp yarıda kilitleniyor: sağ/sol ray boşluğu dengesiz ve raylar paralel değil.' };
  }
  if(decision !== 'esitle'){
   state.attempts++;
   return { ok: false, error: 'Doğru karar: Ön parçayı '+fmt(state.targetFrontW)+' mm net boyda hazırlayıp sağ/sol rayları '+fmt(state.r)+' mm paralel hizalamaktır.' };
  }
  state.faultySample.resolved = true;
  return { ok: true, message: 'Ray sıkışma hatası teşhis edildi. Şimdi çekmece boşluklarını ve tam hareket testini tamamla.' };
 }

 function canComplete(state){
  if(state.faultySample && !state.faultySample.resolved) return false;
  if(!state.hardwareNoteAck || !state.safetyAck) return false;
  const fit = inspectFit(state);
  if(!fit.smooth) return false;
  if(!state.reachedOpen || !state.reachedClosedAfterOpen) return false;
  if(state.levelIdx === 4 && !state.proReportConfirmed) return false;
  return true;
 }

 function getCameraPreset(){
  return { x: 0, y: 102, z: 14, dist: 195, angle: 0.42, elev: 0.44 };
 }

 function getStatusLine(state){
  const fit = inspectFit(state);
  return 'Ray '+fmt(state.leftGap)+' / '+fmt(state.rightGap)+' mm · Paralellik '+fmt(state.parallelSkew)+' mm · Hareket %'+state.slidePos+' '+(state.reachedClosedAfterOpen?'(Tam test ✓)':fit.smooth?'(Serbest)':'(Sıkışma!)');
 }

 function render3D(sceneApi, state, ctx){
  sceneApi.clearStage();
  const stage = sceneApi.stage;
  const benchY = 80;

  if(!sceneApi.webgl){
   sceneApi.setFallbackInfo(
    'Çekmece · '+state.name+' ('+levels[state.levelIdx]+')\n'+
    'İç açıklık: '+state.w+' mm | Örnek ray: '+fmt(state.r)+' mm | Hedef ön: '+fmt(state.targetFrontW)+' mm\n'+
    'Hareket: %'+state.slidePos+' | Tam test: '+(state.reachedClosedAfterOpen ? '✓' : 'Bekliyor')
   );
   return;
  }

  const S = Math.min(0.16, 98 / state.w);
  const cabW = state.w * S;
  const cabD = 64;
  const rowsVis = Math.min(state.n, 3);
  const drawerH = 16;
  const cabH = rowsVis * (drawerH + 3) + 6;
  const wallT = 2.4;

  // Govde (sol, sag, arka, alt, ust)
  sceneApi.box(-cabW / 2 - wallT / 2, benchY + cabH / 2, 0, wallT, cabH, cabD, sceneApi.mats.dark, stage);
  sceneApi.box(cabW / 2 + wallT / 2, benchY + cabH / 2, 0, wallT, cabH, cabD, sceneApi.mats.dark, stage);
  sceneApi.box(0, benchY + cabH / 2, -cabD / 2, cabW + wallT * 2, cabH, 1.8, sceneApi.mats.dark, stage);
  sceneApi.box(0, benchY + 1.2, 0, cabW + wallT * 2, 2.4, cabD, sceneApi.mats.dark, stage);

  const fit = inspectFit(state);
  const sideT = Math.max(1.4, state.t * S);
  const fW = Math.max(10, (Number(state.frontWidth) || state.targetFrontW) * S);
  const boxW = fW + sideT * 2;
  const lGap = Math.max(0.5, (Number(state.leftGap) || state.r) * S);
  const rGap = Math.max(0.5, (Number(state.rightGap) || state.r) * S);
  const xOffset = (lGap - rGap) / 2;
  const skewRad = (Number(state.parallelSkew) || 0) * 0.012;

  for(let idx = 0; idx < rowsVis; idx++){
   const yCenter = benchY + 4 + drawerH / 2 + idx * (drawerH + 3);
   const isActive = idx === rowsVis - 1;
   const slideZ = isActive ? (state.slidePos / 100) * 44 : 0;

   // Sol ve sag teleskopik raylar
   const railMat = (!fit.smooth && isActive) ? sceneApi.mats.bad : sceneApi.mats.steel;
   sceneApi.box(-cabW / 2 + lGap / 2, yCenter, slideZ * 0.4, Math.max(1.1, lGap * 0.85), 3.6, cabD - 6, railMat, stage);
   const rRail = sceneApi.box(cabW / 2 - rGap / 2, yCenter, slideZ * 0.4, Math.max(1.1, rGap * 0.85), 3.6, cabD - 6, railMat, stage);
   if(isActive) rRail.rotation.y = skewRad;

   // Cekmece kutusu grubu
   const grp = new THREE.Group();
   grp.position.set(xOffset, yCenter, slideZ);
   if(isActive) grp.rotation.y = skewRad * 0.5;
   const ov = sceneApi.getWoodOverride && sceneApi.getWoodOverride();
   const wood = ov ? sceneApi.mats[ov] : (isActive ? sceneApi.mats.birch : sceneApi.mats.pine);
   // Sol ve sag yanlar
   sceneApi.box(-boxW / 2 + sideT / 2, 0, 0, sideT, drawerH - 2, cabD - 10, wood, grp);
   sceneApi.box(boxW / 2 - sideT / 2, 0, 0, sideT, drawerH - 2, cabD - 10, wood, grp);
   // Araya giren on ve arka parcalar
   sceneApi.box(0, 0, (cabD - 10) / 2 - sideT / 2, fW, drawerH - 2, sideT, ov ? sceneApi.mats[ov] : sceneApi.mats.oak, grp);
   sceneApi.box(0, 0, -(cabD - 10) / 2 + sideT / 2, fW, drawerH - 2, sideT, wood, grp);
   // Alt taban
   sceneApi.box(0, -(drawerH - 2) / 2 + 0.6, 0, fW + sideT, 1.0, cabD - 12, sceneApi.mats.pine, grp);
   // Kulp
   sceneApi.box(0, 0, (cabD - 10) / 2 + 1.2, Math.min(18, fW * 0.35), 2.2, 2, sceneApi.mats.darkMetal, grp);
   stage.add(grp);

   // Aktif cekmeceyi dogrudan 3D sahnede one cekip geri iterek tam hareket testi yap!
   if(isActive && sceneApi.makeDraggable){
    sceneApi.makeDraggable(grp, {
     id: 'cek-drawer-drag',
     plane: 'xz',
     planeConst: yCenter,
     cursor: 'ns-resize',
     onDrag: (worldPt, delta) => {
      const nextZ = THREE.MathUtils.clamp(grp.position.z + delta.z, 0, 44);
      const pct = Math.round((nextZ / 44) * 100);
      const res = testSlide(state, pct);
      grp.position.z = (state.slidePos / 100) * 44;
      if(!res.ok && ctx) ctx.message(res.error, 'err');
      sceneApi.render();
     },
     onDragEnd: () => {
      if(ctx){
       const res = testSlide(state, state.slidePos);
       if(res.ok && state.reachedClosedAfterOpen && ctx.fx){ ctx.fx.snap([0, yCenter, 16]); ctx.fx.play('snap'); }
       ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
       ctx.refresh();
      }
     }
    });
   }
  }

  const topY = benchY + 4 + drawerH / 2 + (rowsVis - 1) * (drawerH + 3);
  const topSlideZ = (state.slidePos / 100) * 44;
  const lgOk = Math.abs(Number(state.leftGap) - state.r) < EPS;
  const rgOk = Math.abs(Number(state.rightGap) - state.r) < EPS;
  const parOk = Math.abs(Number(state.parallelSkew)) < EPS;
  const fwOk = Math.abs(Number(state.frontWidth) - state.targetFrontW) < EPS;
  sceneApi.setCallouts([
   {
    pos: [-cabW / 2 + lGap / 2, topY + 11, 14],
    title: 'Sol ray ' + fmt(state.leftGap) + ' mm',
    sub: lgOk ? '✓ Örnek ray ' + fmt(state.r) + ' mm' : '⚠ Hedef ' + fmt(state.r) + ' mm',
    tone: lgOk ? 'ok' : 'err'
   },
   {
    pos: [cabW / 2 - rGap / 2, topY + 11, 14],
    title: 'Sağ ray ' + fmt(state.rightGap) + ' mm · ' + (parOk ? '0°' : '⚠ Eğri'),
    sub: parOk ? '✓ Paralellik 0 mm' : '⚠ Sapma ' + fmt(state.parallelSkew) + ' mm',
    tone: (rgOk && parOk) ? 'ok' : 'err'
   },
   {
    pos: [0, topY + 10, topSlideZ + (cabD - 10) / 2],
    title: 'Ön ' + fmt(state.frontWidth) + ' mm · 90°',
    sub: fit.smooth ? ('Hareket %' + state.slidePos + (state.reachedClosedAfterOpen ? ' ✓' : '')) : '⚠ Sıkışma riski',
    tone: (fwOk && fit.smooth) ? 'ok' : 'warn'
   }
  ]);

  sceneApi.render();
 }

 function renderPanel(state){
  const fit = inspectFit(state);
  let html = '<div class="tier-banner"><b>'+levels[state.levelIdx]+' · '+state.tier.help+'</b><span>Geçiş kanıtı: '+state.tier.proof+'</span></div>';

  html += '<div class="live-readout"><strong>Donanım Ayrımı:</strong> Tek ray <b>'+fmt(state.r)+' mm</b> değeri bu eğitim senaryosuna ait <em>örnek ray tanımıdır</em>. Gerçek üretimde seçilen rayın üretici teknik föyünü kullan.</div>';

  if(state.faultySample && !state.faultySample.resolved){
   html += '<div class="box-alert">' +
    '<b>Hatalı Çekmece İncelemesi (Zor Kademe)</b>' +
    '<p>Dar gövdede ('+state.w+' mm) sol ray '+fmt(state.r - 1.5)+' mm, sağ ray '+fmt(state.r + 1.5)+' mm bırakılmış ve raylar arka kısımda 2,5 mm daralıyor. Çekmece yarıda kilitleniyor.</p>' +
    '<label>Sıkışmanın nedeni nedir?<select id="cek-diag">' +
     '<option value="">Seç…</option>' +
     '<option value="kulp">Kulp ortalanmamış</option>' +
     '<option value="paralel_bosluk">Sağ/sol ray boşluğu dengesiz ve ray paralelliği bozuk</option>' +
    '</select></label>' +
    '<label>Yeniden işlem kararın:<select id="cek-dec">' +
     '<option value="">Seç…</option>' +
     '<option value="yagla">Rayı yağlayıp zorla kapat</option>' +
     '<option value="esitle">Ön parçayı '+fmt(state.targetFrontW)+' mm netle, sağ/sol '+fmt(state.r)+' mm eşit ve paralel ayarla</option>' +
    '</select></label>' +
    '<button type="button" class="btn-primary" id="cek-resolve">Teşhisi onayla</button>' +
   '</div>';
  }

  html += '<div class="metrics-grid">' +
   '<div><small>Gövde iç açıklık</small><strong>'+state.w+' mm</strong></div>' +
   '<div><small>Örnek ray (×2)</small><strong>'+fmt(state.r)+' mm</strong></div>' +
   '<div><small>Kutu dış / Ön parça</small><strong>'+fmt(state.targetBoxW)+' / '+fmt(state.targetFrontW)+' mm</strong></div>' +
   '<div><small>Modül adedi</small><strong>'+state.n+' çekmece</strong></div>' +
  '</div>';

  if(!state.faultySample || state.faultySample.resolved){
   html += '<div class="panel-block"><h3>1 · Sağ/Sol Ray Açıklığı ve Ön Parça</h3>' +
    '<div class="quick-preset-row">' +
     '<button type="button" class="quick-preset-btn'+(Math.abs(Number(state.leftGap)-state.r)<EPS && Math.abs(Number(state.rightGap)-state.r)<EPS?' is-active':'')+'" id="cek-snap-rays">🎯 Raylar: '+fmt(state.r)+' mm</button>' +
     '<button type="button" class="quick-preset-btn'+(Math.abs(Number(state.frontWidth)-state.targetFrontW)<EPS?' is-active':'')+'" id="cek-snap-fw">🎯 Ön: '+fmt(state.targetFrontW)+' mm</button>' +
     '<button type="button" class="quick-preset-btn'+(Math.abs(Number(state.parallelSkew))<EPS?' is-active':'')+'" id="cek-snap-par">🎯 Paralel: 0 mm</button>' +
    '</div>' +
    '<div class="pair">' +
     '<label>Sol ray açıklığı (mm)<input id="cek-lg" inputmode="decimal" value="'+fmt(state.leftGap)+'"></label>' +
     '<label>Sağ ray açıklığı (mm)<input id="cek-rg" inputmode="decimal" value="'+fmt(state.rightGap)+'"></label>' +
    '</div>' +
    '<label>Araya giren ön parça boyu (mm)<input id="cek-fw" inputmode="decimal" value="'+fmt(state.frontWidth)+'"></label>' +
    '<label>Ray paralellik sapması: <b>'+fmt(state.parallelSkew)+' mm</b> (Hedef: 0 mm)' +
     '<input type="range" id="cek-par" min="-4" max="4" step="0.5" value="'+state.parallelSkew+'">' +
    '</label>' +
   '</div>';

   html += '<div class="panel-block"><h3>2 · Tam Açılma–Kapanma Hareket Testi</h3>' +
    '<p class="muted">'+(fit.smooth ? 'Boşluk ve paralellik uygun. Çekmeceyi tam aç (%100) ve tekrar tam kapat (%0).' : '⚠ ' + fit.reason)+'</p>' +
    '<label>Hareket sürgüsü: <b>%'+state.slidePos+'</b>' +
     '<input type="range" id="cek-slide" min="0" max="100" step="5" value="'+state.slidePos+'">' +
    '</label>' +
    '<div class="line">' +
     '<button type="button" id="cek-open-btn">Tam aç (%100)</button>' +
     '<button type="button" id="cek-close-btn">Tam kapat (%0)</button>' +
    '</div>' +
    '<p class="balance-line">Test durumu: Tam açılış '+(state.reachedOpen?'✓':'○')+' · Tam kapanış '+(state.reachedClosedAfterOpen?'✓':'○')+'</p>' +
    '<label class="chk"><input type="checkbox" id="cek-hw"'+(state.hardwareNoteAck?' checked':'')+'> Örnek ray ölçüsünün gerçek donanım kataloğu yerine geçmediğini anladım</label>' +
    '<label class="chk"><input type="checkbox" id="cek-safe"'+(state.safetyAck?' checked':'')+'> Gövde gönyesi, kesim destekleri ve koruyucular kontrol edildi</label>' +
   '</div>';
  }

  if(state.levelIdx === 4 && state.reachedClosedAfterOpen){
   html += '<div class="panel-block"><h3>Profesyonel Seri Dolap Raporu</h3>' +
    '<label class="chk"><input type="checkbox" id="cek-pro"'+(state.proReportConfirmed?' checked':'')+'> '+state.n+' çekmecelik toplam ön parça boyunu ('+fmt(state.targetFrontW * state.n)+' mm) ve tam hareket testini raporladım</label>' +
   '</div>';
  }

  const ready = canComplete(state);
  html += '<div class="panel-finish"><button type="button" class="btn-primary btn-full" id="cek-complete"'+(ready?'':' disabled')+'>' +
   (ready ? '3D Çekmece ve Hareket Kanıtını Tamamla → Sonuç' : 'Açıklık, paralellik ve tam aç-kapa testi tamamlanmalı') +
  '</button></div>';

  return html;
 }

 function bindPanel(panelEl, state, ctx){
  const parseNum = s => {
   const c = String(s || '').trim().replace(',', '.');
   return /^\d+(\.\d+)?$/.test(c) ? Number(c) : NaN;
  };

  const resBtn = panelEl.querySelector('#cek-resolve');
  if(resBtn){
   resBtn.addEventListener('click', () => {
    const res = resolveFaultySample(state, panelEl.querySelector('#cek-diag').value, panelEl.querySelector('#cek-dec').value);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  const lgEl = panelEl.querySelector('#cek-lg');
  const rgEl = panelEl.querySelector('#cek-rg');
  const fwEl = panelEl.querySelector('#cek-fw');
  const parEl = panelEl.querySelector('#cek-par');
  const slideEl = panelEl.querySelector('#cek-slide');

  const onParamChange = () => {
   state.reachedOpen = false;
   state.reachedClosedAfterOpen = false;
   ctx.redraw3D();
  };

  if(lgEl) lgEl.addEventListener('change', () => { const v = parseNum(lgEl.value); if(Number.isFinite(v)){ state.leftGap = v; onParamChange(); ctx.refresh(); } });
  if(rgEl) rgEl.addEventListener('change', () => { const v = parseNum(rgEl.value); if(Number.isFinite(v)){ state.rightGap = v; onParamChange(); ctx.refresh(); } });
  if(fwEl) fwEl.addEventListener('change', () => { const v = parseNum(fwEl.value); if(Number.isFinite(v)){ state.frontWidth = v; onParamChange(); ctx.refresh(); } });
  if(parEl) parEl.addEventListener('input', () => { state.parallelSkew = Number(parEl.value); onParamChange(); ctx.refresh(); });

  const sRays = panelEl.querySelector('#cek-snap-rays');
  const sFw = panelEl.querySelector('#cek-snap-fw');
  const sPar = panelEl.querySelector('#cek-snap-par');
  if(sRays) sRays.addEventListener('click', () => { state.leftGap = state.r; state.rightGap = state.r; onParamChange(); ctx.refresh(); });
  if(sFw) sFw.addEventListener('click', () => { state.frontWidth = state.targetFrontW; onParamChange(); ctx.refresh(); });
  if(sPar) sPar.addEventListener('click', () => { state.parallelSkew = 0; onParamChange(); ctx.refresh(); });

  const applySlide = val => {
   if(lgEl){ const v = parseNum(lgEl.value); if(Number.isFinite(v)) state.leftGap = v; }
   if(rgEl){ const v = parseNum(rgEl.value); if(Number.isFinite(v)) state.rightGap = v; }
   if(fwEl){ const v = parseNum(fwEl.value); if(Number.isFinite(v)) state.frontWidth = v; }
   const res = testSlide(state, val);
   ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
   ctx.refresh();
  };

  if(slideEl) slideEl.addEventListener('change', () => applySlide(slideEl.value));
  const openBtn = panelEl.querySelector('#cek-open-btn');
  const closeBtn = panelEl.querySelector('#cek-close-btn');
  if(openBtn) openBtn.addEventListener('click', () => applySlide(100));
  if(closeBtn) closeBtn.addEventListener('click', () => applySlide(0));

  const hwEl = panelEl.querySelector('#cek-hw');
  const safeEl = panelEl.querySelector('#cek-safe');
  const proEl = panelEl.querySelector('#cek-pro');
  if(hwEl) hwEl.addEventListener('change', () => { state.hardwareNoteAck = hwEl.checked; ctx.refresh(); });
  if(safeEl) safeEl.addEventListener('change', () => { state.safetyAck = safeEl.checked; ctx.refresh(); });
  if(proEl) proEl.addEventListener('change', () => { state.proReportConfirmed = proEl.checked; ctx.refresh(); });

  const compBtn = panelEl.querySelector('#cek-complete');
  if(compBtn){
   compBtn.addEventListener('click', () => {
    if(!canComplete(state)) return;
    ctx.complete(state.n+' çekmece · Ray '+fmt(state.r)+' mm · Ön parça '+fmt(state.targetFrontW)+' mm · Tam hareket testi ✓ · Düzeltme '+state.attempts);
   });
  }
 }

 return {
  createSession,
  inspectFit,
  testSlide,
  resolveFaultySample,
  canComplete,
  getCameraPreset,
  getStatusLine,
  render3D,
  renderPanel,
  bindPanel
 };
})();
