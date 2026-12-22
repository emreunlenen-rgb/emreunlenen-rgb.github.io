window.TALAS = window.TALAS || {};
window.TALAS.atolyeler = window.TALAS.atolyeler || {};

window.TALAS.atolyeler.cerceve = (function(){
 const EPS = 1e-6;

 function fmt(n){
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(1))).replace('.', ',');
 }

 function createSession(row, levelIdx){
  const [name, w, h, t, a, b] = row;
  const tier = tierRules[levelIdx];
  const initSkew = Math.abs(a - b) > 0 ? (a > b ? Math.max(2, Math.round((a - b) / 2)) : -Math.max(2, Math.round((b - a) / 2))) : 3;
  // 4 cita yonu (0=dogru 45° gonye yonu, 1=ters donmus)
  const rails = [
   { id: 'ust', label: 'Üst çıta ('+w+' mm)', flipped: false },
   { id: 'alt', label: 'Alt çıta ('+w+' mm)', flipped: levelIdx >= 1 },
   { id: 'sol', label: 'Sol çıta ('+h+' mm)', flipped: levelIdx >= 0 },
   { id: 'sag', label: 'Sağ çıta ('+h+' mm)', flipped: levelIdx >= 2 }
  ];
  return {
   trackId: 'cerceve',
   levelIdx,
   tier,
   name,
   w, h, t, a, b,
   innerW: w - 2 * t,
   innerH: h - 2 * t,
   rails,
   skew: initSkew,
   miterErrorDeg: levelIdx === 0 ? 1 : (1 + (levelIdx % 3)), // 45° kose aci sapmasi
   twistMm: levelIdx === 0 ? 1 : (2 + levelIdx),              // duzlem burkulmasi (mm)
   clamped: false,
   cornersChecked: false,
   planeChecked: false,
   innerMeasured: false,
   proReportConfirmed: false,
   // Zor kademe (L3): esit caprazli ama burkulmus/kose acik hatali ornek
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

 function diagonals(state){
  const ac = Math.hypot(state.w + state.skew, state.h);
  const bd = Math.hypot(state.w - state.skew, state.h);
  return {
   ac: Number(ac.toFixed(1)),
   bd: Number(bd.toFixed(1)),
   diff: Number(Math.abs(ac - bd).toFixed(1))
  };
 }

 function flipRail(state, railId){
  const r = state.rails.find(x => x.id === railId);
  if(!r) return { ok: false, error: 'Çıta bulunamadı.' };
  r.flipped = !r.flipped;
  return { ok: true, message: r.label + (r.flipped ? ' ters yöne çevrildi.' : ' 45° gönye yönüne hizalandı.') };
 }

 function resolveFaultySample(state, diagnosis, decision){
  if(!state.faultySample) return { ok: true };
  state.faultySample.diagnosis = diagnosis;
  state.faultySample.decision = decision;
  if(diagnosis !== 'duzlem_kose'){
   state.attempts++;
   return { ok: false, error: 'Örnek çerçevede AC = BD eşit ama bir köşe havada (burkulma 3 mm) ve iç gönye açık. Eşit çapraz tek başına yeterli değildir!' };
  }
  if(decision !== 'gonye_duzlem'){
   state.attempts++;
   return { ok: false, error: 'Doğru karar: Çerçeveyi düz yüzeyde düzeltmek, 45° köşeleri gönyeyle sıfırlamak ve burkulmayı 0 mm yapmaktır.' };
  }
  state.faultySample.resolved = true;
  return { ok: true, message: 'Eşit çapraz yanılgısı doğru teşhis edildi. Şimdi dört çıtayı, çaprazları, köşe açılarını ve düzlemi doğrula.' };
 }

 function verifyFrame(state){
  if(state.faultySample && !state.faultySample.resolved){
   state.attempts++;
   return { ok: false, code: 'ornek', error: 'Önce hatalı çerçeve örneğini teşhis et.' };
  }
  if(!state.clamped){
   state.attempts++;
   return { ok: false, code: 'guvenlik', error: 'Köşe mengenesini ve güvenlik kontrollerini işaretle.' };
  }
  const wrongRail = state.rails.find(r => r.flipped);
  if(wrongRail){
   state.attempts++;
   return { ok: false, code: 'yon', error: wrongRail.label + ' ters yönde! Dört çıtanın 45° köşe yönleri dıştan içe tam oturmalı.' };
  }
  const d = diagonals(state);
  if(Math.abs(state.skew) > EPS || d.diff > 0.15){
   state.attempts++;
   return { ok: false, code: 'capraz', error: 'Dış çaprazlar eşit değil (AC '+fmt(d.ac)+' mm / BD '+fmt(d.bd)+' mm). Yana kaçıklığı 0 mm yap.' };
  }
  // Kritik kural: Esit capraz tek basina yeterli sayilmaz!
  if(Math.abs(state.miterErrorDeg) > EPS || !state.cornersChecked){
   state.attempts++;
   return { ok: false, code: 'kose', error: 'Eşit çaprazlar tek başına yeterli değildir! 45° gönye sapmasını 0° yap ve dört köşeyi 90° gönye ile ölç.' };
  }
  if(Math.abs(state.twistMm) > EPS || !state.planeChecked){
   state.attempts++;
   return { ok: false, code: 'duzlem', error: 'Eşit çaprazlar düzlemselliği garanti etmez! Düzlem burkulmasını 0 mm yap ve tüm köşelerin düz zemine oturduğunu onayla.' };
  }
  if(!state.innerMeasured){
   state.attempts++;
   return { ok: false, code: 'ic_olcu', error: 'İç açıklık ('+state.innerW+' × '+state.innerH+' mm) ve dış köşe ölçümünü onayla.' };
  }
  return { ok: true, message: 'Dört çıta yönü, çaprazlar (AC = BD = '+fmt(d.ac)+' mm), 90° köşe açıları ve düzlem (0 mm burkulma) doğrulandı.' };
 }

 function canComplete(state){
  if(state.faultySample && !state.faultySample.resolved) return false;
  if(!state.clamped || !state.cornersChecked || !state.planeChecked || !state.innerMeasured) return false;
  if(state.rails.some(r => r.flipped)) return false;
  if(Math.abs(state.skew) > EPS || Math.abs(state.miterErrorDeg) > EPS || Math.abs(state.twistMm) > EPS) return false;
  if(state.levelIdx === 4 && !state.proReportConfirmed) return false;
  return true;
 }

 function getCameraPreset(state){
  const maxDim = Math.max(state.w, state.h);
  return { x: 0, y: 92, z: 0, dist: Math.max(150, Math.min(280, maxDim * 0.25)), angle: 0.28, elev: 0.92 };
 }

 function getStatusLine(state){
  const d = diagonals(state);
  return 'AC '+fmt(d.ac)+' / BD '+fmt(d.bd)+' mm · Köşe sapma '+fmt(state.miterErrorDeg)+'° · Düzlem burkulma '+fmt(state.twistMm)+' mm';
 }

 function render3D(sceneApi, state, ctx){
  sceneApi.clearStage();
  const stage = sceneApi.stage;
  const benchY = 80;

  if(!sceneApi.webgl){
   const d = diagonals(state);
   sceneApi.setFallbackInfo(
    'Resim Çerçevesi · '+state.name+' ('+levels[state.levelIdx]+')\n'+
    'Dış: '+state.w+'×'+state.h+' mm | İç: '+state.innerW+'×'+state.innerH+' mm\n'+
    'AC: '+fmt(d.ac)+' mm | BD: '+fmt(d.bd)+' mm | Burkulma: '+fmt(state.twistMm)+' mm'
   );
   return;
  }

  const maxDim = Math.max(state.w, state.h);
  const S = Math.min(0.24, 150 / maxDim);
  const W = state.w * S;
  const H = state.h * S;
  const T = Math.max(2.6, state.t * S);
  const thick = 2.4;
  const sk = state.skew * S;
  const gap = Math.abs(state.miterErrorDeg) * 1.1;
  const lift = Math.abs(state.twistMm) * 1.4;

  // Duz referans plakasi
  sceneApi.box(0, benchY + 0.3, 0, W + 24, 0.6, H + 24, 0x2a352f, stage);

  const rMap = {};
  state.rails.forEach(r => rMap[r.id] = r);

  const ov = sceneApi.getWoodOverride && sceneApi.getWoodOverride();
  const railMat1 = ov ? sceneApi.mats[ov] : sceneApi.mats.oak;
  const railMat2 = ov ? sceneApi.mats[ov] : sceneApi.mats.pine;

  // Ust cita (yatay surukleyerek AC=BD caprazini esitle veya tiklayip cevir!)
  const topMesh = sceneApi.box(sk / 2, benchY + thick / 2 + 0.8 + lift * 0.5, -H / 2 + T / 2 - gap, W - (rMap.ust.flipped ? 6 : 0), thick, T, rMap.ust.flipped ? sceneApi.mats.bad : railMat1, stage);
  topMesh.rotation.z = lift * 0.015;
  // Alt cita
  const botMesh = sceneApi.box(-sk / 2, benchY + thick / 2 + 0.8, H / 2 - T / 2 + gap, W - (rMap.alt.flipped ? 6 : 0), thick, T, rMap.alt.flipped ? sceneApi.mats.bad : railMat1, stage);
  // Sol cita
  const leftMesh = sceneApi.box(-W / 2 + T / 2 - gap, benchY + thick / 2 + 0.8, 0, T, thick, H - T * 2 + (rMap.sol.flipped ? -5 : 1.2), rMap.sol.flipped ? sceneApi.mats.bad : railMat2, stage);
  leftMesh.rotation.y = -Math.atan2(sk, H);
  // Sag cita
  const rightMesh = sceneApi.box(W / 2 - T / 2 + gap, benchY + thick / 2 + 0.8 + lift * 0.45, 0, T, thick, H - T * 2 + (rMap.sag.flipped ? -5 : 1.2), rMap.sag.flipped ? sceneApi.mats.bad : railMat2, stage);
  rightMesh.rotation.y = -Math.atan2(sk, H);
  rightMesh.rotation.x = lift * 0.015;

  // Dogrudan 3D etkilesim: citalara tikla-cevir, ust citayi surukleyerek gonyeye getir!
  if(sceneApi.makeDraggable){
   [[topMesh, 'ust'], [botMesh, 'alt'], [leftMesh, 'sol'], [rightMesh, 'sag']].forEach(([mesh, rid]) => {
    sceneApi.makeDraggable(mesh, {
     id: 'cer-rail-' + rid,
     plane: 'xz',
     planeConst: benchY + thick / 2 + 0.8,
     cursor: rid === 'ust' ? 'ew-resize' : 'pointer',
     onClick: () => {
      const res = flipRail(state, rid);
      if(ctx){ ctx.message(res.message, 'info'); ctx.refresh(); }
     },
     onDrag: (worldPt, delta) => {
      if(rid === 'ust'){
       const nextSk = THREE.MathUtils.clamp(state.skew + delta.x / Math.max(0.08, S), -8, 8);
       state.skew = Math.abs(nextSk) < 0.6 ? 0 : Number((Math.round(nextSk * 2) / 2).toFixed(1));
       if(ctx) ctx.redraw3D();
      }
     },
     onDragEnd: () => {
      if(rid === 'ust' && ctx){
       if(state.skew === 0 && ctx.fx){ ctx.fx.snap([0, benchY + 2, 0]); ctx.fx.play('snap'); }
       ctx.message(state.skew === 0 ? '✓ Çaprazlar AC = BD eşitlendi!' : 'Yana kaçıklık: ' + fmt(state.skew) + ' mm', state.skew === 0 ? 'ok' : 'info');
       ctx.refresh();
      }
     }
    });
   });
  }

  // 4 kose gonye belirteci (45° birlesim — sag ust koseye tikla/surukle: duzlem & koseyi oturt!)
  const corners = [
   [-W / 2 + sk / 2, -H / 2],
   [W / 2 + sk / 2, -H / 2],
   [W / 2 - sk / 2, H / 2],
   [-W / 2 - sk / 2, H / 2]
  ];
  const cornerOk = Math.abs(state.miterErrorDeg) < EPS && !state.rails.some(r => r.flipped);
  corners.forEach(([cx, cz], idx) => {
   const cy = benchY + thick + 1.2 + (idx === 1 ? lift : 0);
   const cMesh = sceneApi.box(cx, cy, cz, 3.4, 1.4, 3.4, cornerOk ? sceneApi.mats.ok : sceneApi.mats.warn, stage);
   if(sceneApi.makeDraggable && (idx === 0 || idx === 1)){
    sceneApi.makeDraggable(cMesh, {
     id: 'cer-corner-' + idx,
     plane: 'xy',
     planeConst: cz,
     cursor: 'pointer',
     onClick: () => {
      if(idx === 0){
       state.miterErrorDeg = 0; state.cornersChecked = true;
       if(ctx){ ctx.message('✓ 45° + 45° = 90° köşe gönyesi sıfırlandı.', 'ok'); ctx.refresh(); }
      }else{
       state.twistMm = 0; state.planeChecked = true;
       if(ctx){ ctx.message('✓ Çerçeve düz referans yüzeyine oturtuldu (burkulma 0 mm).', 'ok'); ctx.refresh(); }
      }
     },
     onDragEnd: () => {
      state.twistMm = 0; state.miterErrorDeg = 0; state.planeChecked = true; state.cornersChecked = true;
      if(ctx){ ctx.message('✓ Köşe açısı (90°) ve düzlem (0 mm) hizalandı.', 'ok'); ctx.refresh(); }
     }
    });
   }
  });

  // Capraz olcum cizgileri (AC ve BD)
  const d = diagonals(state);
  const diagColor = d.diff < 0.15 ? 0x43a675 : 0xff6b47;
  sceneApi.line([corners[0][0], benchY + thick + 2, corners[0][1]], [corners[2][0], benchY + thick + 2, corners[2][1]], diagColor, stage);
  sceneApi.line([corners[1][0], benchY + thick + 2 + lift, corners[1][1]], [corners[3][0], benchY + thick + 2, corners[3][1]], diagColor, stage);

  // Canli 3D kose acisi, duzlem ve capraz popup'lari
  const miterActual = Number((45 + state.miterErrorDeg).toFixed(1));
  const callouts = [
   {
    pos: [corners[0][0], benchY + thick + 5, corners[0][1]],
    title: 'Gönye ' + fmt(miterActual) + '° / ' + fmt(90 + state.miterErrorDeg * 2) + '°',
    sub: Math.abs(state.miterErrorDeg) < EPS ? '✓ 45° + 45° = 90°' : '⚠ Köşe sapması ' + fmt(state.miterErrorDeg) + '°',
    tone: Math.abs(state.miterErrorDeg) < EPS ? 'ok' : 'err'
   },
   {
    pos: [corners[1][0], benchY + thick + 6 + lift, corners[1][1]],
    title: 'Düzlem +' + fmt(state.twistMm) + ' mm',
    sub: Math.abs(state.twistMm) < EPS ? '✓ Zemin tam düz' : '⚠ Köşe havada (burkulma)',
    tone: Math.abs(state.twistMm) < EPS ? 'ok' : 'err'
   },
   {
    pos: [0, benchY + thick + 5, 0],
    title: 'AC ' + fmt(d.ac) + ' · BD ' + fmt(d.bd) + ' mm',
    sub: 'Dış ' + state.w + '×' + state.h + ' · İç ' + state.innerW + '×' + state.innerH + ' mm',
    tone: d.diff < 0.15 ? 'ok' : 'warn'
   }
  ];
  const flippedRail = state.rails.find(r => r.flipped);
  if(flippedRail){
   const fPos = flippedRail.id === 'ust' ? [0, benchY + 6, -H / 2]
    : flippedRail.id === 'alt' ? [0, benchY + 6, H / 2]
    : flippedRail.id === 'sol' ? [-W / 2, benchY + 6, 0] : [W / 2, benchY + 6, 0];
   callouts.push({ pos: fPos, title: '⚠ Ters 45° çıta', sub: flippedRail.label, tone: 'err' });
  }
  sceneApi.setCallouts(callouts);
  sceneApi.render();
 }

 function renderPanel(state){
  const d = diagonals(state);
  let html = '<div class="tier-banner"><b>'+levels[state.levelIdx]+' · '+state.tier.help+'</b><span>Geçiş kanıtı: '+state.tier.proof+'</span></div>';

  if(state.faultySample && !state.faultySample.resolved){
   html += '<div class="box-alert">' +
    '<b>Hatalı Çerçeve İncelemesi (Zor Kademe)</b>' +
    '<p>Örnek çerçevede dış çaprazlar eşit (AC = BD = '+Math.hypot(state.w, state.h).toFixed(1)+' mm), ancak sağ üst köşe düz yüzeyden 3 mm kalkık ve iç gönye köşesinde açıklık var.</p>' +
    '<label>Bu çerçeve neden onaylanamaz?<select id="cer-diag">' +
     '<option value="">Seç…</option>' +
     '<option value="capraz">Çaprazlar eşit olduğu için sorun yok</option>' +
     '<option value="duzlem_kose">Eşit çapraz yeterli değil; düzlem burkulması ve gönye köşe açıklığı var</option>' +
    '</select></label>' +
    '<label>Doğru düzeltme adımı:<select id="cer-dec">' +
     '<option value="">Seç…</option>' +
     '<option value="tutkal">Boşluğu tutkalla doldur</option>' +
     '<option value="gonye_duzlem">Çıtaları düz yüzeyde hizala, 45° köşe açılarını gönye ile sıfırla ve düzlemi ölç</option>' +
    '</select></label>' +
    '<button type="button" class="btn-primary" id="cer-resolve">Teşhisi onayla</button>' +
   '</div>';
  }

  html += '<div class="metrics-grid">' +
   '<div><small>Dış / İç ölçü</small><strong>'+state.w+'×'+state.h+' / '+state.innerW+'×'+state.innerH+'</strong></div>' +
   '<div><small>Çapraz AC / BD</small><strong>'+fmt(d.ac)+' / '+fmt(d.bd)+' mm</strong></div>' +
   '<div><small>Köşe açı sapması</small><strong>'+fmt(state.miterErrorDeg)+'°</strong></div>' +
   '<div><small>Düzlem burkulma</small><strong>'+fmt(state.twistMm)+' mm</strong></div>' +
  '</div>';

  if(!state.faultySample || state.faultySample.resolved){
   html += '<div class="panel-block"><h3>1 · Dört Çıtanın 45° Gönye Yönü</h3><div class="piece-list">';
   state.rails.forEach(r => {
    html += '<div class="piece-row"><div><strong>'+r.label+'</strong><br><small>'+(r.flipped?'⚠ Ters yönde':'✓ Doğru 45° yönü')+'</small></div>' +
     '<button type="button" class="btn-sm" data-flip="'+r.id+'">Çevir</button></div>';
   });
   html += '</div></div>';

   html += '<div class="panel-block"><h3>2 · Çapraz, Gönye Açısı ve Düzlem Ayarı</h3>' +
    '<div class="quick-preset-row">' +
     '<button type="button" class="quick-preset-btn'+(Math.abs(state.skew)<EPS?' is-active':'')+'" id="cer-zero-skew">🎯 Çaprazı Eşitle (0 mm)</button>' +
     '<button type="button" class="quick-preset-btn'+(Math.abs(state.miterErrorDeg)<EPS?' is-active':'')+'" id="cer-zero-miter">🎯 90° Gönyeyi Sıfırla (0°)</button>' +
     '<button type="button" class="quick-preset-btn'+(Math.abs(state.twistMm)<EPS?' is-active':'')+'" id="cer-zero-twist">🎯 Düzlemi Oturt (0 mm)</button>' +
    '</div>' +
    '<label>Yana kaçıklık / çapraz ayarı: <b>'+fmt(state.skew)+' mm</b> (Hedef: 0 mm)' +
     '<input type="range" id="cer-skew" min="-8" max="8" step="0.5" value="'+state.skew+'">' +
    '</label>' +
    '<label>45° köşe gönye sapması: <b>'+fmt(state.miterErrorDeg)+'°</b> (Hedef: 0°)' +
     '<input type="range" id="cer-miter" min="-3" max="3" step="0.5" value="'+state.miterErrorDeg+'">' +
    '</label>' +
    '<label>Düzlem burkulması (köşe kalkıklığı): <b>'+fmt(state.twistMm)+' mm</b> (Hedef: 0 mm)' +
     '<input type="range" id="cer-twist" min="0" max="6" step="0.5" value="'+state.twistMm+'">' +
    '</label>' +
    '<label class="chk"><input type="checkbox" id="cer-inner"'+(state.innerMeasured?' checked':'')+'> Dış ('+state.w+'×'+state.h+' mm) ve iç açıklık ('+state.innerW+'×'+state.innerH+' mm) ölçüldü</label>' +
    '<label class="chk"><input type="checkbox" id="cer-corners"'+(state.cornersChecked?' checked':'')+'> Dört köşeyi 90° gönye ile ayrı ayrı doğruladım</label>' +
    '<label class="chk"><input type="checkbox" id="cer-plane"'+(state.planeChecked?' checked':'')+'> Çerçevenin düz referans yüzeyde burkulmasız (0 mm) oturduğunu ölçtüm</label>' +
    '<label class="chk"><input type="checkbox" id="cer-clamp"'+(state.clamped?' checked':'')+'> Köşe mengenesi, destek ve güvenlik koruyucuları hazır</label>' +
    '<button type="button" class="btn-ok" id="cer-check">Çerçeveyi ölç ve denetle</button>' +
   '</div>';
  }

  if(state.levelIdx === 4 && canComplete({ ...state, proReportConfirmed: true })){
   html += '<div class="panel-block"><h3>Profesyonel Galeri Raporu</h3>' +
    '<label class="chk"><input type="checkbox" id="cer-pro"'+(state.proReportConfirmed?' checked':'')+'> Galeri çerçevesinin kuru prova, çapraz, gönye ve düzlem raporunu onayladım</label>' +
   '</div>';
  }

  const ready = canComplete(state);
  html += '<div class="panel-finish"><button type="button" class="btn-primary btn-full" id="cer-complete"'+(ready?'':' disabled')+'>' +
   (ready ? '3D Çerçeve ve Düzlem Kanıtını Tamamla → Sonuç' : 'Çıtalar, çaprazlar, köşe açıları ve düzlem doğrulanmalı') +
  '</button></div>';

  return html;
 }

 function bindPanel(panelEl, state, ctx){
  const resBtn = panelEl.querySelector('#cer-resolve');
  if(resBtn){
   resBtn.addEventListener('click', () => {
    const res = resolveFaultySample(state, panelEl.querySelector('#cer-diag').value, panelEl.querySelector('#cer-dec').value);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  panelEl.querySelectorAll('[data-flip]').forEach(btn => {
   btn.addEventListener('click', () => {
    const res = flipRail(state, btn.dataset.flip);
    ctx.message(res.message, 'info');
    ctx.refresh();
   });
  });

  const skewEl = panelEl.querySelector('#cer-skew');
  const miterEl = panelEl.querySelector('#cer-miter');
  const twistEl = panelEl.querySelector('#cer-twist');
  if(skewEl) skewEl.addEventListener('input', () => { state.skew = Number(skewEl.value); ctx.refresh(); });
  if(miterEl) miterEl.addEventListener('input', () => { state.miterErrorDeg = Number(miterEl.value); ctx.refresh(); });
  if(twistEl) twistEl.addEventListener('input', () => { state.twistMm = Number(twistEl.value); ctx.refresh(); });

  const zSkew = panelEl.querySelector('#cer-zero-skew');
  const zMiter = panelEl.querySelector('#cer-zero-miter');
  const zTwist = panelEl.querySelector('#cer-zero-twist');
  if(zSkew) zSkew.addEventListener('click', () => { state.skew = 0; ctx.message('✓ Çaprazlar AC = BD eşitlendi (0 mm).', 'ok'); ctx.refresh(); });
  if(zMiter) zMiter.addEventListener('click', () => { state.miterErrorDeg = 0; ctx.message('✓ 45° + 45° = 90° köşe gönyesi sıfırlandı (0°).', 'ok'); ctx.refresh(); });
  if(zTwist) zTwist.addEventListener('click', () => { state.twistMm = 0; ctx.message('✓ Düzlem burkulması sıfırlandı (0 mm).', 'ok'); ctx.refresh(); });

  const innerEl = panelEl.querySelector('#cer-inner');
  const cornEl = panelEl.querySelector('#cer-corners');
  const planeEl = panelEl.querySelector('#cer-plane');
  const clampEl = panelEl.querySelector('#cer-clamp');
  const proEl = panelEl.querySelector('#cer-pro');

  if(innerEl) innerEl.addEventListener('change', () => { state.innerMeasured = innerEl.checked; ctx.refresh(); });
  if(cornEl) cornEl.addEventListener('change', () => { state.cornersChecked = cornEl.checked; ctx.refresh(); });
  if(planeEl) planeEl.addEventListener('change', () => { state.planeChecked = planeEl.checked; ctx.refresh(); });
  if(clampEl) clampEl.addEventListener('change', () => { state.clamped = clampEl.checked; ctx.refresh(); });
  if(proEl) proEl.addEventListener('change', () => { state.proReportConfirmed = proEl.checked; ctx.refresh(); });

  const checkBtn = panelEl.querySelector('#cer-check');
  if(checkBtn){
   checkBtn.addEventListener('click', () => {
    const res = verifyFrame(state);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  const compBtn = panelEl.querySelector('#cer-complete');
  if(compBtn){
   compBtn.addEventListener('click', () => {
    const v = verifyFrame(state);
    if(!v.ok){ ctx.message(v.error, 'err'); return; }
    if(!canComplete(state)) return;
    const d = diagonals(state);
    ctx.complete('Dış '+state.w+'×'+state.h+' mm · İç '+state.innerW+'×'+state.innerH+' mm · AC=BD='+fmt(d.ac)+' mm · Köşe 90° · Düzlem 0 mm · Düzeltme '+state.attempts);
   });
  }
 }

 return {
  createSession,
  diagonals,
  flipRail,
  resolveFaultySample,
  verifyFrame,
  canComplete,
  getCameraPreset,
  getStatusLine,
  render3D,
  renderPanel,
  bindPanel
 };
})();
