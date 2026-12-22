window.TALAS = window.TALAS || {};
window.TALAS.atolyeler = window.TALAS.atolyeler || {};

window.TALAS.atolyeler.kutu = (function(){
 const EPS = 1e-6;

 function fmt(n){
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))).replace('.', ',');
 }

 function buildTargets(row){
  const [name, t, l, a, p, n] = row;
  const d2 = l - a + p;
  const list = [];
  for(let i = 0; i < n; i++){
   const yRef = 20 + (i % 2) * 50; // ust kenardan 20 mm ve 70 mm es merkez hizalari
   const pairLabel = (i + 1) + '. kavela çifti';
   list.push({
    pairIdx: i,
    pairLabel,
    face: 'uc',
    faceLabel: '1. Yüz (Uç yüz)',
    targetX: t / 2,
    targetY: yRef,
    targetDepth: a,
    wallLimit: a + 10,
    done: false
   });
   list.push({
    pairIdx: i,
    pairLabel,
    face: 'yan',
    faceLabel: '2. Yüz (Karşı yüz + pay)',
    targetX: t / 2,
    targetY: yRef,
    targetDepth: d2,
    wallLimit: d2 + 4, // bundan fazla derinlik parcadan tasar!
    done: false
   });
  }
  return list;
 }

 function createSession(row, levelIdx){
  const [name, t, l, a, p, n] = row;
  const tier = tierRules[levelIdx];
  const holes = buildTargets(row);
  return {
   trackId: 'kutu',
   levelIdx,
   tier,
   name,
   t, l, a, p, n,
   d2: l - a + p,
   holes,
   currentHoleIdx: 0,
   // Form girdileri
   face: levelIdx === 0 ? 'uc' : '',
   x: levelIdx === 0 ? t / 2 : 0,
   y: levelIdx === 0 ? 20 : 0,
   bit: levelIdx === 0 ? 8 : 0,
   depth: levelIdx === 0 ? a : 0,
   clamped: false,
   // Kuru prova & es merkez kontrolu
   dryFitGapInput: '',
   concentricChecked: false,
   proReportConfirmed: false,
   // Zor kademe (L3): hatali ornek teshisi
   faultySample: tier.faultySample ? {
    face1Depth: a,
    face2Depth: l - a - 2, // dipte kalan kavela hatasi (toplam 48 < 50)
    resolved: false,
    diagnosis: '',
    decision: ''
   } : null,
   attempts: 0,
   lastMsg: '',
   lastMsgType: 'info'
  };
 }

 function getCurrentHole(state){
  return state.holes[state.currentHoleIdx] || null;
 }

 function drillHole(state){
  if(state.faultySample && !state.faultySample.resolved){
   state.attempts++;
   return { ok: false, code: 'ornek', error: 'Önce hatalı delik örneğini teşhis edip kararını onayla.' };
  }
  const hole = getCurrentHole(state);
  if(!hole) return { ok: false, code: 'tamam', error: 'Tüm delikler açıldı; kuru prova ve eş merkez kontrolüne geç.' };
  if(!state.clamped){
   state.attempts++;
   return { ok: false, code: 'guvenlik', error: 'Delmeye başlamadan parçayı ve dik delme kılavuzunu sabitle.' };
  }
  // 1. Yanlis yuz geri bildirimi
  if(state.face !== hole.face){
   state.attempts++;
   return {
    ok: false,
    code: 'yanlis_yuz',
    error: 'Yanlış yüz seçildi! Sıradaki işlem '+hole.faceLabel+' üzerinde olmalı. Referans okuna bakarak doğru yüzü seç.'
   };
  }
  // 2. Matkap ucu capi
  if(Number(state.bit) !== 8){
   state.attempts++;
   return {
    ok: false,
    code: 'cap',
    error: 'Matkap ucu çapı Ø8 olmalı. Ø6 kavelayı sıkıştırır, Ø10 boşluk bırakır.'
   };
  }
  const x = Number(state.x);
  const y = Number(state.y);
  const depth = Number(state.depth);
  if(!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(depth) || depth <= 0){
   state.attempts++;
   return { ok: false, code: 'gecersiz', error: 'Geçerli yerel yüz koordinatları (x, y) ve stoper derinliği gir.' };
  }
  // 3. Yandan merkez kontrolu
  if(Math.abs(x - hole.targetX) > EPS){
   state.attempts++;
   return {
    ok: false,
    code: 'merkez',
    error: 'Yandan merkez hatalı (girilen '+fmt(x)+' mm, hedef '+fmt(hole.targetX)+' mm). Uç yüz eni ('+fmt(state.t)+' mm) ikiye bölünmeli.'
   };
  }
  // 4. Iki yuzde es merkez kontrolu
  if(Math.abs(y - hole.targetY) > EPS){
   state.attempts++;
   return {
    ok: false,
    code: 'es_merkez',
    error: 'İki yüzde eş merkez hatası! Üst referans kenardan mesafe '+fmt(hole.targetY)+' mm olmalı; aksi hâlde karşı yüzdeki delikle eksen çakışmaz.'
   };
  }
  // 5. Tasan delik (parca et kalinligini asan stoper)
  if(depth >= hole.wallLimit){
   state.attempts++;
   return {
    ok: false,
    code: 'tasan_delik',
    error: 'Taşan delik! Stoper derinliği ('+fmt(depth)+' mm) parça et kalınlığını ('+fmt(hole.wallLimit)+' mm) aşıyor ve arka yüzden delip çıkar.'
   };
  }
  // 6. Dipte kalan kavela / tutkal payi eksikligi
  if(hole.face === 'yan'){
   const totalDepth = state.a + depth;
   if(totalDepth < state.l){
    state.attempts++;
    return {
     ok: false,
     code: 'dipte_kalan_kavela',
     error: 'Dipte kalan kavela! İki deliğin toplamı ('+fmt(totalDepth)+' mm) kavela boyundan ('+fmt(state.l)+' mm) kısa; omuzlar kapanmaz.'
    };
   }
   if(Math.abs(totalDepth - state.l) < EPS){
    state.attempts++;
    return {
     ok: false,
     code: 'dipte_kalan_kavela',
     error: 'Dipte kalan kavela / tutkal payı yok! Kavela dibe dayanır. İkinci deliğe +'+fmt(state.p)+' mm pay ekle (hedef '+fmt(hole.targetDepth)+' mm).'
    };
   }
  }
  if(Math.abs(depth - hole.targetDepth) > EPS){
   state.attempts++;
   return {
    ok: false,
    code: 'derinlik',
    error: 'Stoper derinliği hatalı. '+hole.faceLabel+' için hedef '+fmt(hole.targetDepth)+' mm.'
   };
  }

  hole.done = true;
  state.currentHoleIdx++;
  const next = getCurrentHole(state);
  if(next && state.levelIdx === 0){
   state.face = next.face;
   state.x = next.targetX;
   state.y = next.targetY;
   state.depth = next.targetDepth;
  }else if(next){
   state.face = '';
   state.depth = 0;
  }
  return {
   ok: true,
   message: hole.pairLabel+' · '+hole.faceLabel+' delindi ('+state.currentHoleIdx+' / '+state.holes.length+').'
  };
 }

 function repeatPairTemplate(state){
  // En az 1 tam cift (2 delik) manuel kanitlanmadan sablon aktarimi acilmaz
  if(state.currentHoleIdx < 2 || state.currentHoleIdx % 2 !== 0 || state.currentHoleIdx >= state.holes.length){
   state.attempts++;
   return { ok: false, error: 'Önce en az bir tam kavela çiftini (iki yüz) elle doğrula.' };
  }
  state.holes[state.currentHoleIdx].done = true;
  state.holes[state.currentHoleIdx + 1].done = true;
  state.currentHoleIdx += 2;
  return {
   ok: true,
   message: 'İlk çiftin eş merkezli delik şablonu sıradaki kavela çiftine aktarıldı ('+state.currentHoleIdx+' / '+state.holes.length+').'
  };
 }

 function resolveFaultySample(state, diagnosis, decision){
  if(!state.faultySample) return { ok: true };
  state.faultySample.diagnosis = diagnosis;
  state.faultySample.decision = decision;
  if(diagnosis !== 'dipte'){
   state.attempts++;
   return { ok: false, error: 'Örneği kontrol et: '+state.a+' + '+state.faultySample.face2Depth+' = '+(state.a + state.faultySample.face2Depth)+' mm < '+state.l+' mm kavela boyu. Kavela dipte kalır ve birleşim kapanmaz.' };
  }
  if(decision !== 'derinlestir'){
   state.attempts++;
   return { ok: false, error: 'Doğru karar: İkinci deliği stoperle '+fmt(state.d2)+' mm hedef derinliğe kadar dikkatlice derinleştirip kuru provayı tekrarlamaktır.' };
  }
  state.faultySample.resolved = true;
  return { ok: true, message: 'Dipte kalan kavela hatası teşhis edildi. Şimdi delik serisini doğru stoperle tamamla.' };
 }

 function verifyDryFit(state, gapRaw, concentricOk){
  if(state.currentHoleIdx < state.holes.length){
   return { ok: false, error: 'Önce tüm kör delikleri tamamla.' };
  }
  const cleaned = String(gapRaw || '').trim().replace(',', '.');
  const val = /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : NaN;
  if(!Number.isFinite(val) || Math.abs(val - state.p) > EPS){
   state.attempts++;
   return { ok: false, error: 'Dip boşluğunu kontrol et: ('+fmt(state.a)+' + '+fmt(state.d2)+') − '+fmt(state.l)+' = '+fmt(state.p)+' mm olmalı.' };
  }
  if(!concentricOk){
   state.attempts++;
   return { ok: false, error: 'Kuru provada iki yüzün eş merkez hizasını ve omuzların tam kapandığını onayla.' };
  }
  state.dryFitGapInput = String(state.p);
  state.concentricChecked = true;
  return { ok: true, message: 'Kuru prova ve iki yüz eş merkez kontrolü doğrulandı (dip tutkal payı '+fmt(state.p)+' mm).' };
 }

 function canComplete(state){
  if(state.faultySample && !state.faultySample.resolved) return false;
  if(state.currentHoleIdx < state.holes.length) return false;
  if(!state.concentricChecked) return false;
  if(state.levelIdx === 4 && !state.proReportConfirmed) return false;
  return true;
 }

 function getCameraPreset(){
  return { x: 0, y: 102, z: 0, dist: 155, angle: 0.45, elev: 0.45 };
 }

 function getStatusLine(state){
  return 'Delikler: '+state.currentHoleIdx+' / '+state.holes.length+' · Kavela Ø8×'+state.l+' · Merkez '+fmt(state.t/2)+' mm · 2. Derinlik '+fmt(state.d2)+' mm';
 }

 function render3D(sceneApi, state, ctx){
  sceneApi.clearStage();
  const stage = sceneApi.stage;
  const benchY = 80;

  if(!sceneApi.webgl){
   sceneApi.setFallbackInfo(
    'Kalem Kutusu · '+state.name+' ('+levels[state.levelIdx]+')\n'+
    'Delik: '+state.currentHoleIdx+' / '+state.holes.length+' | Uç en: '+state.t+' mm | Kavela: Ø8×'+state.l+' mm'
   );
   return;
  }

  const S = 0.55; // detayli yakin olcek
  const w3 = state.t * S;
  const h3 = 90 * S;
  const boardLen = 58 * S;
  const gap = state.concentricChecked ? 0.4 : 26;

  // Sol parca (1. Yuz — Uc yuz)
  const ov = sceneApi.getWoodOverride && sceneApi.getWoodOverride();
  const mat1 = ov ? sceneApi.mats[ov] : sceneApi.mats.oak;
  const mat2 = ov ? sceneApi.mats[ov] : sceneApi.mats.birch;
  sceneApi.box(-gap / 2 - boardLen / 2, benchY + h3 / 2, 0, boardLen, h3, w3, mat1, stage);
  // Sag parca (2. Yuz — Karsi yuz; delikler bitince sola surukleyip kuru prova yap!)
  const rightBoard = sceneApi.box(gap / 2 + boardLen / 2, benchY + h3 / 2, 0, boardLen, h3, w3, mat2, stage);
  if(sceneApi.makeDraggable && state.currentHoleIdx >= state.holes.length && !state.concentricChecked){
   sceneApi.makeDraggable(rightBoard, {
    id: 'kutu-dryfit-drag',
    plane: 'xz',
    planeConst: benchY + h3 / 2,
    cursor: 'ew-resize',
    onDrag: (worldPt, delta) => {
     rightBoard.position.x = THREE.MathUtils.clamp(rightBoard.position.x + delta.x, boardLen / 2 + 0.4, gap / 2 + boardLen / 2 + 6);
     sceneApi.render();
    },
    onDragEnd: () => {
     if(rightBoard.position.x <= boardLen / 2 + 6){
      const res = verifyDryFit(state, String(state.p), true);
      if(res.ok && ctx && ctx.fx){ ctx.fx.snap([0, benchY + 2, 0]); ctx.fx.play('snap'); }
      if(ctx){ ctx.message(res.ok ? '✓ İki yüz sürüklenerek kuru provada birleştirildi! (' + res.message + ')' : res.error, res.ok ? 'ok' : 'err'); ctx.refresh(); }
     }else{
      rightBoard.position.x = gap / 2 + boardLen / 2;
      if(ctx) ctx.message('Kuru prova için sağ parçayı sola, kavelaların üzerine kadar sürükle.', 'info');
      sceneApi.render();
     }
    }
   });
  }

  // Ust referans oku (yesil cizgi)
  sceneApi.box(0, benchY + h3 + 1.2, 0, gap + boardLen * 2, 0.9, 1.4, sceneApi.mats.datum, stage);

  // Acilan delikler ve kavelalar
  const shownPairs = Math.min(state.n, 4);
  for(let i = 0; i < shownPairs; i++){
   const yMm = 20 + (i % 2) * 50;
   const y3 = benchY + h3 - yMm * S;
   const zOff = shownPairs > 2 ? (i < 2 ? -w3 * 0.22 : w3 * 0.22) : 0;
   const h1 = state.holes[i * 2];
   const h2 = state.holes[i * 2 + 1];
   if(h1 && h1.done){
    const d1 = sceneApi.cyl(-gap / 2 - 2, y3, zOff, 2.2, 2.2, 4.5, sceneApi.mats.darkMetal, stage, 16);
    d1.rotation.z = Math.PI / 2;
   }
   if(h2 && h2.done){
    const d2 = sceneApi.cyl(gap / 2 + 2, y3, zOff, 2.2, 2.2, 4.5, sceneApi.mats.darkMetal, stage, 16);
    d2.rotation.z = Math.PI / 2;
    // Kavela pimi
    const pinLen = state.concentricChecked ? state.l * S * 0.55 : gap + 12;
    const pin = sceneApi.cyl(0, y3, zOff, 1.9, 1.9, pinLen, sceneApi.mats.pine, stage, 16);
    pin.rotation.z = Math.PI / 2;
   }
  }

  // Aktif matkap ucu + stoper bilezigi + 3D koordinat/stoper popup'lari
  const callouts = [
   { pos: [0, benchY + h3 + 4, 0], title: '0 mm Üst Referans', sub: 'Uç en ' + state.t + ' mm · Merkez ' + fmt(state.t / 2) + ' mm', tone: 'ref' }
  ];
  const hole = getCurrentHole(state);
  if(hole){
   const isUc = (state.face || hole.face) === 'uc';
   const dir = isUc ? -1 : 1;
   const yPos = benchY + h3 - (Number(state.y) || hole.targetY) * S;
   const zPos = ((Number(state.x) || hole.targetX) - state.t / 2) * S;
   const bx = dir * (gap / 2 - 7);
   const drillGrp = new THREE.Group();
   drillGrp.position.set(bx, yPos, zPos);
   const drill = sceneApi.cyl(0, 0, 0, 1.8, 1.8, 14, sceneApi.mats.steel, drillGrp, 16);
   drill.rotation.z = Math.PI / 2;
   const stop = sceneApi.cyl(-dir * 3, 0, 0, 3.4, 3.4, 2.6, sceneApi.mats.cutLine, drillGrp, 16);
   stop.rotation.z = Math.PI / 2;
   stage.add(drillGrp);

   // Matkap ucunu yuz uzerinde dogrudan surukleyerek (x, y) koordinatini ayarla!
   if(sceneApi.makeDraggable){
    sceneApi.makeDraggable(drillGrp, {
     id: 'kutu-drill-drag',
     plane: 'yz',
     planeConst: bx,
     cursor: 'move',
     onDrag: worldPt => {
      const nextY = THREE.MathUtils.clamp(Math.round((benchY + h3 - worldPt.y) / S), 5, 85);
      const nextX = THREE.MathUtils.clamp(Math.round((worldPt.z / S + state.t / 2) * 2) / 2, 1, state.t - 1);
      state.y = Math.abs(nextY - hole.targetY) <= 3 ? hole.targetY : nextY;
      state.x = Math.abs(nextX - hole.targetX) <= 1.5 ? hole.targetX : nextX;
      if(ctx) ctx.redraw3D();
     },
     onDragEnd: () => {
      if(ctx) ctx.refresh();
     }
    });
   }

   const dVal = Number(state.depth) || 0;
   const wrongFace = state.face && state.face !== hole.face;
   const breakthrough = dVal >= hole.wallLimit;
   const tone = (wrongFace || breakthrough) ? 'err' : (Math.abs(dVal - hole.targetDepth) < EPS && Number(state.bit) === 8 ? 'ok' : 'warn');
   const subTxt = wrongFace ? '⚠ Yanlış yüz seçili'
    : breakthrough ? '⚠ TAŞAN DELİK! (Et sınırı ' + fmt(hole.wallLimit) + ' mm)'
    : 'Ø' + (state.bit || '?') + ' · Stoper ' + fmt(dVal) + ' mm';
   callouts.push({
    pos: [bx, yPos + 5, zPos],
    title: 'x=' + fmt(Number(state.x) || 0) + ' · y=' + fmt(Number(state.y) || 0) + ' mm · 90°',
    sub: subTxt,
    tone
   });
  }else{
   callouts.push({
    pos: [0, benchY + h3 * 0.5, 0],
    title: 'Kavela Ø8×' + state.l + ' mm',
    sub: state.concentricChecked ? '✓ Eş merkez + ' + state.p + ' mm dip payı' : 'Kuru prova bekleniyor',
    tone: state.concentricChecked ? 'ok' : 'info'
   });
  }

  sceneApi.setCallouts(callouts);
  sceneApi.render();
 }

 function sectionSvg(state){
  const hole = getCurrentHole(state);
  const dVal = Math.max(0, Math.min(55, Number(state.depth) || 0));
  const isFace2 = state.face === 'yan' || (!state.face && hole && hole.face === 'yan');
  const wallLimit = hole ? hole.wallLimit : (state.d2 + 4);
  const breakthrough = dVal >= wallLimit;
  const xPos = Number(state.x) || 0;
  const yPos = Number(state.y) || 0;
  const wPx = Math.min(64, Math.max(28, state.t * 2.2));
  const left = 54 - wPx / 2;
  const dotX = left + Math.max(0, Math.min(state.t, xPos)) * (wPx / state.t);
  const dotY = 12 + Math.max(0, Math.min(90, yPos)) * 0.9;

  return '<svg viewBox="0 0 320 112" aria-label="Yüz koordinatı ve kesit görünümü">' +
   '<rect x="'+left+'" y="12" width="'+wPx+'" height="81" fill="#be8753" stroke="#f5eedc" stroke-width="1"/>' +
   '<line x1="54" y1="6" x2="54" y2="100" stroke="#44b17b" stroke-dasharray="3 2"/>' +
   '<circle cx="54" cy="'+(12+20*0.9)+'" r="4" fill="none" stroke="#fff" stroke-dasharray="2 1"/>' +
   '<circle cx="54" cy="'+(12+70*0.9)+'" r="4" fill="none" stroke="#fff" stroke-dasharray="2 1"/>' +
   '<circle cx="'+dotX+'" cy="'+dotY+'" r="4" fill="#ff4e2a"/>' +
   '<text x="54" y="108" fill="#cfe0d4" font-size="9" text-anchor="middle">Yüz eni '+state.t+' mm</text>' +
   '<text x="128" y="20" fill="#f5eedc" font-size="10.5" font-family="monospace">KESİT · '+(isFace2?'2. YÜZ (STOPER + PAY)':'1. YÜZ (İLK GİRİŞ)')+'</text>' +
   '<rect x="128" y="32" width="'+(wallLimit*3.2)+'" height="44" fill="#be8753" stroke="#f5eedc"/>' +
   '<rect x="128" y="46" width="'+Math.min(182, dVal*3.2)+'" height="16" fill="'+(breakthrough?'#e05231':'#141c1c')+'"/>' +
   '<line x1="'+(128 + wallLimit*3.2)+'" y1="26" x2="'+(128 + wallLimit*3.2)+'" y2="82" stroke="#e05231" stroke-dasharray="3 2"/>' +
   '<text x="128" y="96" fill="'+(breakthrough?'#ff9d87':'#f5e2ba')+'" font-size="10" font-family="monospace">' +
   'Stoper: '+fmt(dVal)+' mm · Et sınırı: '+fmt(wallLimit)+' mm'+(breakthrough?' (TAŞAN DELİK!)':'')+'</text></svg>';
 }

 function renderPanel(state){
  const hole = getCurrentHole(state);
  let html = '<div class="tier-banner"><b>'+levels[state.levelIdx]+' · '+state.tier.help+'</b><span>Geçiş kanıtı: '+state.tier.proof+'</span></div>';

  if(state.faultySample && !state.faultySample.resolved){
   html += '<div class="box-alert">' +
    '<b>Hatalı Birleşim İncelemesi (Zor Kademe)</b>' +
    '<p>Örnek kutu kenarında 1. delik <strong>'+state.a+' mm</strong>, 2. delik <strong>'+state.faultySample.face2Depth+' mm</strong> açılmış. Kavela boyu <strong>'+state.l+' mm</strong>; kuru provada omuz kapanmıyor.</p>' +
    '<label>Hatanın nedeni nedir?<select id="kutu-diag">' +
     '<option value="">Seç…</option>' +
     '<option value="cap">Matkap ucu büyük seçilmiş</option>' +
     '<option value="dipte">Dipte kalan kavela (toplam derinlik kavela boyundan kısa)</option>' +
     '<option value="tasan">Delik karşı yüzden taşmış</option>' +
    '</select></label>' +
    '<label>Yeniden işlem kararı:<select id="kutu-dec">' +
     '<option value="">Seç…</option>' +
     '<option value="zorla">Mengene ile zorla sık</option>' +
     '<option value="derinlestir">İkinci deliği stoperle '+fmt(state.d2)+' mm derinliğe tamamla</option>' +
    '</select></label>' +
    '<button type="button" class="btn-primary" id="kutu-resolve">Teşhisi onayla</button>' +
   '</div>';
  }

  html += '<div class="metrics-grid">' +
   '<div><small>Açılan delik</small><strong>'+state.currentHoleIdx+' / '+state.holes.length+'</strong></div>' +
   '<div><small>Kavela</small><strong>Ø8 × '+state.l+' mm</strong></div>' +
   '<div><small>Uç en / Merkez</small><strong>'+state.t+' / '+fmt(state.t/2)+' mm</strong></div>' +
   '<div><small>Giriş / 2. Derinlik</small><strong>'+state.a+' / '+fmt(state.d2)+' mm</strong></div>' +
  '</div>';

  if((!state.faultySample || state.faultySample.resolved) && hole){
   const showGuide = state.levelIdx === 0 || (state.levelIdx === 1 && state.currentHoleIdx < 2);
   html += '<div class="panel-block"><h3>'+hole.pairLabel+' · '+hole.faceLabel+'</h3>' +
    (showGuide ? '<p class="muted">Referans: Üst kenardan '+hole.targetY+' mm, yüz ortası '+fmt(hole.targetX)+' mm, stoper '+fmt(hole.targetDepth)+' mm.</p>' : '<p class="muted">Üst referans kenardan '+hole.targetY+' mm hizasında eş merkezli delik aç.</p>') +
    '<div class="quick-preset-row">' +
     '<button type="button" class="quick-preset-btn" id="kutu-snap-hole" style="width:100%">🎯 Bu Deliği Hizala (Ø8 · x='+fmt(hole.targetX)+' · y='+hole.targetY+' · stoper '+fmt(hole.targetDepth)+' mm)</button>' +
    '</div>' +
    '<div class="diagram-box">'+sectionSvg(state)+'</div>' +
    '<label>Hedef yüz seçimi<select id="kutu-face">' +
     '<option value="">Seç…</option>' +
     '<option value="uc"'+(state.face==='uc'?' selected':'')+'>1. Yüz (Uç yüz — ilk giriş)</option>' +
     '<option value="yan"'+(state.face==='yan'?' selected':'')+'>2. Yüz (Karşı yüz — kalan + pay)</option>' +
    '</select></label>' +
    '<div class="pair">' +
     '<label>Yandan (x mm)<input id="kutu-x" inputmode="decimal" value="'+fmt(state.x)+'"></label>' +
     '<label>Üst referanstan (y mm)<input id="kutu-y" inputmode="decimal" value="'+fmt(state.y)+'"></label>' +
    '</div>' +
    '<div class="pair">' +
     '<label>Matkap ucu<select id="kutu-bit">' +
      '<option value="0">Seç…</option>' +
      '<option value="6"'+(Number(state.bit)===6?' selected':'')+'>Ø6</option>' +
      '<option value="8"'+(Number(state.bit)===8?' selected':'')+'>Ø8</option>' +
      '<option value="10"'+(Number(state.bit)===10?' selected':'')+'>Ø10</option>' +
     '</select></label>' +
     '<label>Derinlik stoperi (mm)<input id="kutu-depth" inputmode="decimal" value="'+fmt(state.depth)+'"></label>' +
    '</div>' +
    '<label class="chk"><input type="checkbox" id="kutu-clamp"'+(state.clamped?' checked':'')+'> Parça ve dik delme kılavuzu sabitlendi, koruma ekipmanı hazır</label>' +
    '<div class="line">' +
     '<button type="button" class="btn-primary" id="kutu-drill">Deliği aç</button>' +
     (state.currentHoleIdx >= 2 && state.currentHoleIdx % 2 === 0 ? '<button type="button" id="kutu-repeat">Şablonu sıradaki çifte aktar</button>' : '') +
    '</div></div>';
  }

  if(state.currentHoleIdx >= state.holes.length){
   html += '<div class="panel-block"><h3>Kuru Prova ve Eş Merkez Kontrolü</h3>' +
    '<p>Tüm '+state.holes.length+' kör delik açıldı. İki yüzü tutkalsız birleştir; kavela '+state.l+' mm iken deliğin dibinde kalan toplam boşluğu seç:</p>' +
    '<div class="quick-preset-row">' +
     [1, 2, 3, 4].map(v => '<button type="button" class="quick-preset-btn'+(String(state.dryFitGapInput)===String(v)?' is-active':'')+'" data-kgap="'+v+'">'+(v===state.p?'🎯 ':'')+v+' mm</button>').join('') +
    '</div>' +
    '<label>Dip tutkal boşluğu (mm)<input id="kutu-gap" inputmode="decimal" value="'+state.dryFitGapInput+'"></label>' +
    '<label class="chk"><input type="checkbox" id="kutu-conc"'+(state.concentricChecked?' checked':'')+'> İki yüzde eş merkez hizasını ve omuzların tam kapandığını doğruladım</label>' +
    '<button type="button" class="btn-ok" id="kutu-verify-dry">Kuru provayı doğrula</button>' +
   '</div>';
  }

  if(state.levelIdx === 4 && state.concentricChecked){
   html += '<div class="panel-block"><h3>Profesyonel Üretim Raporu</h3>' +
    '<label class="chk"><input type="checkbox" id="kutu-pro-rep"'+(state.proReportConfirmed?' checked':'')+'> '+state.n+' kavela / '+state.holes.length+' delik takımının stoper, eş merkez ve kuru prova raporunu onayladım</label>' +
   '</div>';
  }

  const ready = canComplete(state);
  html += '<div class="panel-finish"><button type="button" class="btn-primary btn-full" id="kutu-complete"'+(ready?'':' disabled')+'>' +
   (ready ? '3D Delme ve Eş Merkez Kanıtını Tamamla → Sonuç' : 'Tüm delikler ve kuru prova doğrulanmalı') +
  '</button></div>';

  return html;
 }

 function bindPanel(panelEl, state, ctx){
  const parseNum = s => {
   const c = String(s || '').trim().replace(',', '.');
   return /^\d+(\.\d+)?$/.test(c) ? Number(c) : NaN;
  };
  const updateDiagram = () => {
   const box = panelEl.querySelector('.diagram-box');
   if(box) box.innerHTML = sectionSvg(state);
   ctx.redraw3D();
  };

  const faceEl = panelEl.querySelector('#kutu-face');
  const xEl = panelEl.querySelector('#kutu-x');
  const yEl = panelEl.querySelector('#kutu-y');
  const bitEl = panelEl.querySelector('#kutu-bit');
  const depthEl = panelEl.querySelector('#kutu-depth');
  const clampEl = panelEl.querySelector('#kutu-clamp');

  if(faceEl) faceEl.addEventListener('change', () => { state.face = faceEl.value; updateDiagram(); });
  if(xEl) xEl.addEventListener('input', () => { const v = parseNum(xEl.value); if(Number.isFinite(v)){ state.x = v; updateDiagram(); } });
  if(yEl) yEl.addEventListener('input', () => { const v = parseNum(yEl.value); if(Number.isFinite(v)){ state.y = v; updateDiagram(); } });
  if(bitEl) bitEl.addEventListener('change', () => { state.bit = Number(bitEl.value); });
  if(depthEl) depthEl.addEventListener('input', () => { const v = parseNum(depthEl.value); if(Number.isFinite(v)){ state.depth = v; updateDiagram(); } });
  if(clampEl) clampEl.addEventListener('change', () => { state.clamped = clampEl.checked; ctx.refresh(); });

  const snapHole = panelEl.querySelector('#kutu-snap-hole');
  if(snapHole){
   snapHole.addEventListener('click', () => {
    const h = getCurrentHole(state);
    if(!h) return;
    state.face = h.face; state.bit = 8; state.x = h.targetX; state.y = h.targetY; state.depth = h.targetDepth; state.clamped = true;
    ctx.refresh();
   });
  }
  panelEl.querySelectorAll('[data-kgap]').forEach(btn => {
   btn.addEventListener('click', () => { state.dryFitGapInput = btn.dataset.kgap; ctx.refresh(); });
  });

  const resolveBtn = panelEl.querySelector('#kutu-resolve');
  if(resolveBtn){
   resolveBtn.addEventListener('click', () => {
    const res = resolveFaultySample(state, panelEl.querySelector('#kutu-diag').value, panelEl.querySelector('#kutu-dec').value);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  const drillBtn = panelEl.querySelector('#kutu-drill');
  if(drillBtn){
   drillBtn.addEventListener('click', () => {
    if(xEl) state.x = parseNum(xEl.value);
    if(yEl) state.y = parseNum(yEl.value);
    if(depthEl) state.depth = parseNum(depthEl.value);
    const res = drillHole(state);
    if(res.ok && ctx.fx){
     ctx.fx.play('drill');
     ctx.fx.sawdust([0, 102, 0], 14);
    }
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  const repBtn = panelEl.querySelector('#kutu-repeat');
  if(repBtn){
   repBtn.addEventListener('click', () => {
    const res = repeatPairTemplate(state);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  const verifyBtn = panelEl.querySelector('#kutu-verify-dry');
  if(verifyBtn){
   verifyBtn.addEventListener('click', () => {
    const res = verifyDryFit(state, panelEl.querySelector('#kutu-gap').value, panelEl.querySelector('#kutu-conc').checked);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  const proRep = panelEl.querySelector('#kutu-pro-rep');
  if(proRep) proRep.addEventListener('change', () => { state.proReportConfirmed = proRep.checked; ctx.refresh(); });

  const compBtn = panelEl.querySelector('#kutu-complete');
  if(compBtn){
   compBtn.addEventListener('click', () => {
    if(!canComplete(state)) return;
    ctx.complete(state.n+' kavela ('+state.holes.length+' kör delik) · Merkez '+fmt(state.t/2)+' mm · Derinlikler '+state.a+'/'+fmt(state.d2)+' mm · Düzeltme '+state.attempts);
   });
  }
 }

 return {
  createSession,
  drillHole,
  repeatPairTemplate,
  resolveFaultySample,
  verifyDryFit,
  canComplete,
  getCameraPreset,
  getStatusLine,
  render3D,
  renderPanel,
  bindPanel
 };
})();
