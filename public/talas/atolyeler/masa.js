window.TALAS = window.TALAS || {};
window.TALAS.atolyeler = window.TALAS.atolyeler || {};

window.TALAS.atolyeler.masa = (function(){
 const EPS = 1e-6;
 const stages = ['Hazırlık','Kesim','Delik şablonu','Kuru prova','Gönye','Yapıştırma','Tabla bağlantısı','Teslimat'];
 const joints = ['Ön sol','Ön sağ','Arka sol','Arka sağ','Sol ön','Sol arka','Sağ ön','Sağ arka'];

 function fmt(n){
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(1))).replace('.', ',');
 }

 function money(n){
  return Math.round(n).toLocaleString('tr-TR') + ' ₺';
 }

 function buildItems(row){
  const [_, w, d, h, t, b, e] = row;
  const legLen = h - t;
  const longRail = w - 2 * (e + b);
  const shortRail = d - 2 * (e + b);
  const list = [['P01 · Tabla', w, d, t, w + 100]];
  for(let i = 0; i < 4; i++) list.push(['A0' + (i + 1) + ' · Ayak ' + (i + 1), legLen, b, b, legLen + 100]);
  list.push(['K01 · Ön kayıt', longRail, 90, 18, longRail + 100]);
  list.push(['K01 · Arka kayıt', longRail, 90, 18, longRail + 100]);
  list.push(['K02 · Sol kayıt', shortRail, 90, 18, shortRail + 100]);
  list.push(['K02 · Sağ kayıt', shortRail, 90, 18, shortRail + 100]);
  return list;
 }

 function createSession(row, levelIdx){
  const [name, w, d, h, t, b, e] = row;
  const tier = tierRules[levelIdx];
  const masaTrack = tracks.find(tr => tr.id === 'masa');
  const price = (masaTrack && masaTrack.prices && masaTrack.prices[levelIdx]) || 3200;
  const woodName = (masaTrack && masaTrack.woods && masaTrack.woods[levelIdx]) || 'pine';
  const items = buildItems(row);
  return {
   trackId: 'masa',
   levelIdx,
   tier,
   name,
   w, d, h, t, b, e,
   legLen: h - t,
   longRail: w - 2 * (e + b),
   shortRail: d - 2 * (e + b),
   legCenter: b / 2,
   price,
   woodName,
   items,
   phase: 0,
   cutIdx: 0,
   holeIdx: 0,
   pins: [],
   cost: 0,
   economyRecorded: false,
   kerf: 3,
   // Faz 0: guvenlik
   ppe: false, guard: false, ref: false,
   // Faz 1: kesim
   pos: items[0][1] - (levelIdx === 0 ? 0 : 10),
   side: levelIdx === 0 ? 'sag' : '',
   square: 90,
   secure: false,
   // Faz 2: delik
   hx: levelIdx === 0 ? 9 : 0,
   hy: levelIdx === 0 ? 20 : 0,
   hbit: levelIdx === 0 ? 8 : 0,
   hdepth: levelIdx === 0 ? 22 : 0,
   hclamp: false,
   // Faz 3: kuru prova
   gap: '',
   flush: false,
   // Faz 4: gonye
   skew: levelIdx === 0 ? 4 : 6,
   plane: false,
   // Faz 5: yapistirma
   glue: '',
   cure: false,
   // Faz 6: tabla baglantisi
   edge: levelIdx === 0 ? e : 0,
   fix: '',
   hardware: false,
   // Zor kademe (L3): sabit 80/50 hata ornegi
   faultySample: tier.faultySample ? {
    resolved: false,
    diagnosis: '',
    decision: ''
   } : null,
   proReportConfirmed: false,
   attempts: 0,
   lastMsg: '',
   lastMsgType: 'info'
  };
 }

 function diagonalTarget(state){
  return Math.hypot(state.w - 2 * state.e, state.d - 2 * state.e);
 }

 function resolveFaultySample(state, diagnosis, decision){
  if(!state.faultySample) return { ok: true };
  state.faultySample.diagnosis = diagnosis;
  state.faultySample.decision = decision;
  if(diagnosis !== 'sabit_deger'){
   state.attempts++;
   return { ok: false, error: 'Örnek kesim planı eski 80 mm ayak ve 50 mm taşma sabitleriyle hazırlanmış; oysa bu masada ayak '+state.b+' mm, taşma '+state.e+' mm!' };
  }
  if(decision !== 'satirdan_hesapla'){
   state.attempts++;
   return { ok: false, error: 'Doğru karar: Uzun kaydı '+state.w+' − 2×('+state.e+'+'+state.b+') = '+state.longRail+' mm ve ayak merkezini '+fmt(state.legCenter)+' mm olarak satırdan yeniden türetmektir.' };
  }
  state.faultySample.resolved = true;
  return { ok: true, message: 'Sabit ölçü hatası ayıklandı. Şimdi '+state.name+' satırının gerçek geometrisiyle üretime başla.' };
 }

 function stepAction(state){
  if(state.faultySample && !state.faultySample.resolved){
   state.attempts++;
   return { ok: false, error: 'Önce hatalı ölçü örneğini teşhis edip onayla.' };
  }

  if(state.phase === 0){
   if(!state.ppe || !state.guard || !state.ref){
    state.attempts++;
    return { ok: false, error: 'Koruma, makine ayarları ve düz referans yüzü kontrollerini tamamla.' };
   }
   state.phase = 1;
   state.pos = state.items[0][1] - (state.levelIdx === 0 ? 0 : 10);
   return { ok: true, message: 'Tezgâh hazırlandı. Şimdi 9 parçanın kesim aşamasına geç.' };
  }

  if(state.phase === 1){
   const item = state.items[state.cutIdx];
   const [partName, targetLen, _, __, stockLen] = item;
   const p = Number(state.pos);
   if(!state.secure || Number(state.square) !== 90){
    state.attempts++;
    return { ok: false, error: 'Dik bir uç için parçayı destekle ve kesim açısını 90° ayarla.' };
   }
   if(!Number.isFinite(p) || !state.side){
    state.attempts++;
    return { ok: false, error: 'Kesim işaretini (mm) ve testere izinin tarafını seç.' };
   }
   let net = p;
   if(state.side === 'orta') net = p - state.kerf / 2;
   else if(state.side === 'sol') net = p - state.kerf;
   const rem = stockLen - net - state.kerf;
   if(rem < -EPS || net <= 0){
    state.attempts++;
    return { ok: false, error: 'Geçersiz kesim: negatif stok engellendi.' };
   }
   if(Math.abs(p - targetLen) > EPS || state.side !== 'sag'){
    state.attempts++;
    return { ok: false, error: 'Kesim durduruldu. Net ölçüyü ('+targetLen+' mm) işaretle ve testere izinin tamamını sağdaki firede bırak. Çizgiyi ortalamak 1,5 mm eksiltir.' };
   }
   const baseFee = [200, 240, 350, 290, 400][state.levelIdx] || 240;
   const fee = Math.round(baseFee * (state.cutIdx === 0 ? 3 : state.cutIdx <= 4 ? 0.8 : 0.2));
   state.cost += fee;
   state.cutIdx++;
   if(state.cutIdx === 9){
    state.phase = 2;
    state.hx = state.levelIdx === 0 ? 9 : 0;
    state.hy = state.levelIdx === 0 ? 20 : 0;
    state.hdepth = state.levelIdx === 0 ? 22 : 0;
    return { ok: true, message: partName+' kesildi (stok '+stockLen+' = '+net+' + 3 + '+rem+' mm). Tüm 9 parça hazır — delik şablonuna geçildi.' };
   }
   state.pos = state.items[state.cutIdx][1] - (state.levelIdx === 0 ? 0 : 8);
   return { ok: true, message: partName+' doğrulandı ('+stockLen+' = '+net+' + 3 + '+rem+' mm).' };
  }

  if(state.phase === 2){
   const isLegFace = (state.holeIdx % 4) >= 2;
   const expectedX = isLegFace ? state.legCenter : 9;
   const expectedY = (state.holeIdx % 2) ? 70 : 20;
   const expectedD = isLegFace ? 20 : 22;
   const x = Number(state.hx), y = Number(state.hy), depth = Number(state.hdepth);
   if(!state.hclamp){
    state.attempts++;
    return { ok: false, error: 'Delmeye başlamadan parçayı ve dik delme kılavuzunu sabitle.' };
   }
   if(Number(state.hbit) !== 8){
    state.attempts++;
    return { ok: false, error: 'Uç çapını Ø8 kavela çapıyla eşleştir.' };
   }
   if(!Number.isFinite(x) || Math.abs(x - expectedX) > EPS){
    state.attempts++;
    return { ok: false, error: 'Eni ikiye böl! '+(isLegFace ? 'Bu masada ayak eni '+state.b+' mm → merkez '+fmt(expectedX)+' mm olmalı.' : 'Kayıt kalınlığı 18 mm → merkez 9 mm olmalı.') };
   }
   if(!Number.isFinite(y) || Math.abs(y - expectedY) > EPS){
    state.attempts++;
    return { ok: false, error: 'Üst yüzeyi 0 kabul et. Merkezler 20 mm ve 70 mm olmalı.' };
   }
   if(!Number.isFinite(depth) || Math.abs(depth - expectedD) > EPS){
    state.attempts++;
    return { ok: false, error: 'Stoper derinliği ayakta 20 mm, kayıtta 22 mm (40 − 20 + 2 mm) olmalı.' };
   }
   state.pins.push({ x, y, depth });
   state.holeIdx++;
   if(state.holeIdx === 32){
    state.phase = 3;
    return { ok: true, message: '32 kör delik tamamlandı. Kuru provaya geç.' };
   }
   if(state.levelIdx === 0){
    const nextLeg = (state.holeIdx % 4) >= 2;
    state.hx = nextLeg ? state.legCenter : 9;
    state.hy = (state.holeIdx % 2) ? 70 : 20;
    state.hdepth = nextLeg ? 20 : 22;
   }
   return { ok: true, message: 'Delik '+state.holeIdx+' / 32 tamamlandı.' };
  }

  if(state.phase === 3){
   const g = Number(String(state.gap || '').trim().replace(',', '.'));
   const expectedGap = (state.pins[0] ? state.pins[0].depth : 22) + (state.pins[2] ? state.pins[2].depth : 20) - 40;
   if(!Number.isFinite(g) || Math.abs(g - expectedGap) > EPS || !state.flush){
    state.attempts++;
    return { ok: false, error: '22 + 20 − 40 = 2 mm boşluk hesabını doğrula ve omuzların tam kapandığını işaretle.' };
   }
   state.phase = 4;
   return { ok: true, message: 'Kuru prova doğrulandı. Gönye ve düzlem kontrolüne geç.' };
  }

  if(state.phase === 4){
   if(Math.abs(Number(state.skew)) > EPS || !state.plane){
    state.attempts++;
    return { ok: false, error: 'Çaprazları eşitle (kaçıklık 0 mm) ve dört köşe gönye + zemin düzlemini onayla.' };
   }
   state.phase = 5;
   return { ok: true, message: 'Çerçeve gönyesi ve düzlemi doğrulandı.' };
  }

  if(state.phase === 5){
   if(state.glue !== 'dogru' || !state.cure){
    state.attempts++;
    return { ok: false, error: 'Önce kuru prova parçalarını ayır, yüzleri temizle, tutkalla, sık ve gönyeyi tekrar doğrula.' };
   }
   state.phase = 6;
   state.edge = state.levelIdx === 0 ? state.e : 0;
   return { ok: true, message: 'Alt çerçeve birleştirildi. Tabla bağlantısına geç.' };
  }

  if(state.phase === 6){
   const ed = Number(String(state.edge).trim().replace(',', '.'));
   if(!Number.isFinite(ed) || Math.abs(ed - state.e) > EPS){
    state.attempts++;
    return { ok: false, error: 'Bu masada dört kenar taşması '+state.e+' mm olmalı: ('+state.w+' − 2×'+state.b+' − '+state.longRail+') / 2.' };
   }
   if(state.fix !== 'sekiz' || !state.hardware){
    state.attempts++;
    return { ok: false, error: 'Masif tablayı enine kilitleme! Mevsimsel harekete izin veren sekiz biçimli bağlantıyı seç ve donanım çizimini onayla.' };
   }
   state.phase = 7;
   if(!state.economyRecorded){
    TALAS.kayit.recordEconomy(state.cost, state.price, true);
    state.economyRecorded = true;
   }
   return { ok: true, message: 'Tabla bağlandı ve sipariş teslim edildi! Satış: '+money(state.price)+' · Gider: '+money(state.cost)+' · Kâr: '+money(state.price - state.cost) };
  }

  return { ok: true, message: 'Sipariş teslim edildi.' };
 }

 function repeatJointTemplate(state){
  if(state.phase !== 2 || state.holeIdx < 4 || state.holeIdx % 4 !== 0 || state.holeIdx >= 32){
   state.attempts++;
   return { ok: false, error: 'Önce ilk birleşimin 4 deliğini elle doğrula.' };
  }
  state.pins.push(...state.pins.slice(0, 4));
  state.holeIdx += 4;
  if(state.holeIdx === 32) state.phase = 3;
  return { ok: true, message: 'İlk birleşim şablonu sıradaki birleşime aktarıldı ('+state.holeIdx+' / 32).' };
 }

 function canComplete(state){
  if(state.faultySample && !state.faultySample.resolved) return false;
  if(state.phase < 7) return false;
  if(state.levelIdx === 4 && !state.proReportConfirmed) return false;
  return true;
 }

 function getCameraPreset(state){
  return { x: 0, y: 114, z: 0, dist: Math.max(230, Math.min(340, state.w * 0.19)), angle: 0.56, elev: 0.44 };
 }

 function getStatusLine(state){
  const eco = TALAS.kayit.getEconomy();
  return stages[state.phase]+' · Ayak '+state.b+' mm · Taşma '+state.e+' mm · Kasa '+money(eco.kasa);
 }

 function render3D(sceneApi, state, ctx){
  sceneApi.clearStage();
  const stage = sceneApi.stage;
  const benchY = 80;

  if(!sceneApi.webgl){
   sceneApi.setFallbackInfo(
    'Çalışma Masası · '+state.name+' ('+levels[state.levelIdx]+')\n'+
    'Tabla: '+state.w+'×'+state.d+'×'+state.t+' mm | Ayak: '+state.legLen+'×'+state.b+' mm | Taşma: '+state.e+' mm\n'+
    'Aşama: '+stages[state.phase]
   );
   return;
  }

  const ov = sceneApi.getWoodOverride && sceneApi.getWoodOverride();
  const wood = (ov && sceneApi.mats[ov]) || sceneApi.mats[state.woodName] || sceneApi.mats.pine;
  const W = state.w / 10, D = state.d / 10, H = state.h / 10, T = state.t / 10, B = state.b / 10, E = state.e / 10;

  const callouts = [];
  if(state.phase < 2){
   const item = state.items[state.cutIdx] || state.items[0];
   const [pName, len, width, thick, stockLen] = item;
   const sLen3 = stockLen / 10;
   sceneApi.box(0, benchY + thick / 20, 0, sLen3, thick / 10, Math.min(90, width / 10), wood, stage);
   callouts.push({ pos: [-sLen3 / 2, benchY + thick / 10 + 4, 0], title: '0 mm REF', sub: pName + ' (' + len + ' mm)', tone: 'ref' });
    const p = Number(state.pos);
   if(state.phase === 1 && Number.isFinite(p) && p > 0 && p <= stockLen){
    const offset = state.side === 'sag' ? 1.5 : (state.side === 'sol' ? -1.5 : 0);
    const mx = ((p + offset) - stockLen / 2) / 10;
    const ang = Number(state.square) || 90;
    const boardD = Math.min(90, width / 10);
    const sawY = benchY + thick / 10;

    const sawGrp = new THREE.Group();
    sawGrp.position.set(mx, sawY, 0);
    sawGrp.rotation.y = (ang - 90) * Math.PI / 180;
    // Net kirmizi lazer kesim cizgisi + yari saydam 3 mm kerf izi
    sceneApi.box(0, 0.55, 0, 0.9, 1.2, boardD + 6, sceneApi.mats.cutLine, sawGrp);
    sceneApi.box(0, 0.35, 0, 2.2, 0.9, boardD + 4, sceneApi.mats.kerf, sawGrp);
    // Ustte rahat tutulan altin/pirinc surukleme tutamaci (↔)
    sceneApi.box(0, 3.6, boardD / 2 + 2.5, 4.6, 4.2, 4.6, sceneApi.mats.ruler, sawGrp);
    sceneApi.box(0, 3.6, -boardD / 2 - 2.5, 4.6, 4.2, 4.6, sceneApi.mats.ruler, sawGrp);
    sceneApi.box(0, 5.2, 0, 1.8, 1.4, boardD + 8, sceneApi.mats.ruler, sawGrp);
    // Genis gorunmez tutma alani (16 birim genisliginde — mouse ile tek seferde kusursuz yakalanir!)
    sceneApi.box(0, 3.2, 0, 16, 12, boardD + 16, sceneApi.mats.grabZone || sceneApi.mats.ghost, sawGrp);
    stage.add(sawGrp);

    const isOk = Math.abs(p - len) < EPS && state.side === 'sag' && ang === 90;
    const cutCallout = {
     pos: [mx, sawY + 10.5, 0],
     title: '↔ Kesim ' + fmt(p) + ' mm · ' + ang + '°',
     sub: ang !== 90 ? '⚠ 90° dik olmalı' : (state.side === 'sag' ? (Math.abs(p - len) < EPS ? '✓ Tam hedef (' + len + ' mm)' : 'Hedef: ' + len + ' mm · Sürükle') : (state.side === 'orta' ? '⚠ Çizgi ortası (−1,5 mm)' : 'İz tarafı seç')),
     tone: isOk ? 'ok' : (ang !== 90 || state.side === 'orta' || state.side === 'sol' ? 'err' : 'warn')
    };
    callouts.push(cutCallout);

    if(sceneApi.makeDraggable){
     let dragOffsetX = 0;
     sceneApi.makeDraggable(sawGrp, {
      id: 'masa-saw-drag',
      plane: 'xz',
      planeConst: sawY + 1.0,
      cursor: 'ew-resize',
      onDragStart: worldPt => {
       dragOffsetX = sawGrp.position.x - worldPt.x;
      },
      onDrag: worldPt => {
       const nextX = worldPt.x + dragOffsetX;
       const curOff = state.side === 'sag' ? 1.5 : (state.side === 'sol' ? -1.5 : 0);
       const rawMm = Math.round(nextX * 10 + stockLen / 2 - curOff);
       const cl = Math.max(20, Math.min(stockLen - 5, rawMm));
       // Hedefe +-5 mm yaklasinca yumusak manyetik tutunma!
       const snapped = Math.abs(cl - len) <= 5 ? len : cl;
       state.pos = snapped;
       const dispX = ((snapped + curOff) - stockLen / 2) / 10;
       // Sahneyi yikip yeniden kurmadan 60 FPS dogrudan tasi!
       sawGrp.position.x = dispX;
       cutCallout.pos[0] = dispX;
       cutCallout.title = '↔ Kesim ' + fmt(snapped) + ' mm · ' + ang + '°';
       cutCallout.sub = Math.abs(snapped - len) < EPS ? '✓ Tam hedef (' + len + ' mm)' : ('Hedef: ' + len + ' mm · Fark: ' + fmt(snapped - len) + ' mm');
       cutCallout.tone = (Math.abs(snapped - len) < EPS && state.side === 'sag' && ang === 90) ? 'ok' : 'warn';
       sceneApi.setCallouts(callouts);
       const posEl = document.getElementById('m-pos');
       const rngEl = document.getElementById('m-range');
       const lblEl = document.getElementById('m-pos-live');
       if(posEl) posEl.value = fmt(snapped);
       if(rngEl) rngEl.value = String(snapped);
       if(lblEl) lblEl.textContent = fmt(snapped) + ' mm';
       sceneApi.render();
      },
      onDragEnd: () => {
       if(Math.abs(state.pos - len) < EPS && ctx && ctx.fx){
        ctx.fx.play('snap');
       }
       if(ctx) ctx.refresh();
      }
     });
    }
   }
  }else{
   const explode = state.phase === 2 ? 5 : 0;
   const legH = H - T;
   const legX = (W - 2 * E - B) / 2;
   const legZ = (D - 2 * E - B) / 2;
   const longR = state.longRail / 10;
   const shortR = state.shortRail / 10;
   const skewOff = state.phase === 4 ? (Number(state.skew) || 0) / 10 : 0;

   for(const sx of [-1, 1]){
    for(const sz of [-1, 1]){
     sceneApi.box(sx * (legX + explode) + (sz < 0 ? skewOff : 0), benchY + legH / 2, sz * (legZ + explode), B, legH, B, wood, stage);
    }
    // Uzun kayitlar (on ve arka; Faz 4'te ust kaydi saga/sola surukleyerek AC=BD gonyesini esitle!)
    const lrMesh = sceneApi.box(sx < 0 ? skewOff : 0, benchY + legH - 4.5, sx * (legZ + explode), longR, 9, 1.8, wood, stage);
    if(state.phase === 4 && sx < 0 && sceneApi.makeDraggable){
     sceneApi.makeDraggable(lrMesh, {
      id: 'masa-skew-drag',
      plane: 'xz',
      planeConst: benchY + legH - 4.5,
      cursor: 'ew-resize',
      onDrag: (worldPt, delta) => {
       const nextSk = THREE.MathUtils.clamp((Number(state.skew) || 0) + delta.x * 10, -8, 8);
       state.skew = Math.abs(nextSk) < 0.7 ? 0 : Number((Math.round(nextSk * 2) / 2).toFixed(1));
       if(ctx) ctx.redraw3D();
      },
      onDragEnd: () => {
       if(ctx){
        ctx.message(state.skew === 0 ? '✓ Alt çerçeve çaprazları AC = BD eşitlendi!' : 'Kaçıklık: ' + fmt(state.skew) + ' mm', state.skew === 0 ? 'ok' : 'info');
        ctx.refresh();
       }
      }
     });
    }
    // Kisa kayitlar (sol ve sag)
    const sr = sceneApi.box(sx * (legX + explode) + skewOff / 2, benchY + legH - 4.5, 0, shortR, 9, 1.8, wood, stage);
    sr.rotation.y = Math.PI / 2;
   }

   if(state.phase === 2){
    const j = state.holeIdx >> 2;
    const isFrontBack = j < 4;
    const sx = isFrontBack ? (j % 2 ? 1 : -1) : (j >= 6 ? 1 : -1);
    const sz = isFrontBack ? (j >= 2 ? 1 : -1) : (j % 2 ? 1 : -1);
    const isLegFace = (state.holeIdx % 4) >= 2;
    let hx = sx * (legX + explode);
    let hz = sz * (legZ + explode);
    if(isFrontBack) hx -= sx * (isLegFace ? B / 2 : B / 2 + 5);
    else hz -= sz * (isLegFace ? B / 2 : B / 2 + 5);
    const hy3 = benchY + legH - ((state.holeIdx % 2) ? 7 : 2);
    sceneApi.box(hx, hy3, hz, 1.5, 1.5, 1.5, sceneApi.mats.cutLine, stage);
    callouts.push({
     pos: [hx, hy3 + 8, hz],
     title: 'x=' + fmt(Number(state.hx) || 0) + ' · y=' + fmt(Number(state.hy) || 0) + ' mm · 90°',
     sub: 'Ø' + (state.hbit || '?') + ' · Stoper ' + fmt(Number(state.hdepth) || 0) + ' mm · Ayak ' + state.b + ' mm',
     tone: 'warn'
    });
   }

   if(state.phase === 4){
    const diagCol = Math.abs(Number(state.skew)) < EPS ? 0x43a675 : 0xff6b47;
    sceneApi.line([-(legX + B / 2) + skewOff, benchY + legH + 1, -(legZ + B / 2)], [legX + B / 2, benchY + legH + 1, legZ + B / 2], diagCol, stage);
    sceneApi.line([legX + B / 2 + skewOff, benchY + legH + 1, -(legZ + B / 2)], [-(legX + B / 2), benchY + legH + 1, legZ + B / 2], diagCol, stage);
    const a = state.w - 2 * state.e, b = state.d - 2 * state.e, k = Number(state.skew) || 0;
    callouts.push({
     pos: [0, benchY + legH + 8, 0],
     title: 'AC ' + Math.hypot(a + k, b).toFixed(1) + ' · BD ' + Math.hypot(a - k, b).toFixed(1) + ' mm',
     sub: Math.abs(k) < EPS ? '✓ 90° Gönye eşit' : '⚠ Kaçıklık ' + fmt(k) + ' mm',
     tone: Math.abs(k) < EPS ? 'ok' : 'err'
    });
   }

   if(state.phase >= 6){
    const liftY = state.phase === 6 ? 12 : 0;
    const topMesh = sceneApi.box(0, benchY + legH + T / 2 + liftY, 0, W, T, D, state.phase === 6 ? sceneApi.mats.ghostTarget : wood, stage);
    if(state.phase === 6 && sceneApi.makeDraggable){
     sceneApi.makeDraggable(topMesh, {
      id: 'masa-top-drag',
      plane: 'xy',
      planeConst: 0,
      cursor: 'ns-resize',
      onDrag: (worldPt, delta) => {
       topMesh.position.y = THREE.MathUtils.clamp(topMesh.position.y + delta.y, benchY + legH + T / 2, benchY + legH + T / 2 + 16);
       sceneApi.render();
      },
      onDragEnd: () => {
       if(topMesh.position.y <= benchY + legH + T / 2 + 4){
        state.edge = state.e;
        if(ctx && ctx.fx){ ctx.fx.snap([0, benchY + legH + T, 0]); ctx.fx.play('snap'); }
        if(ctx){ ctx.message('✓ Tabla ayakların üzerine oturdu! Taşma ' + state.e + ' mm ayarlandı; sekiz bağlantıyı seçip teslim et.', 'ok'); ctx.refresh(); }
       }else{
        topMesh.position.y = benchY + legH + T / 2 + liftY;
        if(ctx) ctx.message('Tablayı ayakların üzerine kadar aşağı sürükleyip bırak.', 'info');
        sceneApi.render();
       }
      }
     });
    }
    const edOk = Math.abs(Number(state.edge) - state.e) < EPS;
    callouts.push({
     pos: [-W / 2 + E / 2, benchY + legH + T + liftY + 6, D / 2],
     title: 'Taşma ' + fmt(Number(state.edge) || 0) + ' mm · 90°',
     sub: edOk ? '✓ Hedef taşma ' + state.e + ' mm' : 'Hedef taşma: ' + state.e + ' mm',
     tone: edOk ? 'ok' : 'warn'
    });
    callouts.push({
     pos: [0, benchY + legH + T + liftY + 6, 0],
     title: 'Tabla ' + state.w + '×' + state.d + '×' + state.t + ' mm',
     sub: 'Ayak ' + state.b + ' mm · Kayıt ' + state.longRail + '/' + state.shortRail + ' mm',
     tone: 'info'
    });
   }
  }

  sceneApi.setCallouts(callouts);
  sceneApi.render();
 }

 function drillDiagramSvg(state){
  const isLegFace = (state.holeIdx % 4) >= 2;
  const width = isLegFace ? state.b : 18;
  const xVal = Number(state.hx) || 0;
  const yVal = Number(state.hy) || 0;
  const dVal = Math.max(0, Math.min(45, Number(state.hdepth) || 0));
  const left = 72 - width / 2;
  return '<svg viewBox="0 0 300 110">' +
   '<rect x="'+left+'" y="10" width="'+width+'" height="90" fill="#be8753"/>' +
   '<circle cx="72" cy="30" r="4" fill="none" stroke="#fff" stroke-dasharray="2 1"/>' +
   '<circle cx="72" cy="80" r="4" fill="none" stroke="#fff" stroke-dasharray="2 1"/>' +
   (xVal >= 0 && xVal <= width && yVal >= 0 && yVal <= 90 ? '<circle cx="'+(left+xVal)+'" cy="'+(10+yVal)+'" r="4" fill="#fc442e"/>' : '') +
   '<g fill="#f5eedc" font-size="10.5" font-family="monospace">' +
    '<text x="132" y="24">KESİT ('+(isLegFace?'Ayak '+state.b+' mm':'Kayıt 18 mm')+')</text>' +
    '<rect x="132" y="38" width="144" height="36" fill="#be8753"/>' +
    '<rect x="132" y="48" width="'+(dVal*3)+'" height="16" fill="#141c1c"/>' +
    '<text x="132" y="94">Stoper '+fmt(dVal)+' mm · Merkez '+fmt(width/2)+' mm</text>' +
   '</g></svg>';
 }

 function renderPanel(state){
  const eco = TALAS.kayit.getEconomy();
  let html = '<div class="tier-banner"><b>'+levels[state.levelIdx]+' · '+stages[state.phase]+' ('+(state.phase + 1)+'/8)</b><span>'+state.w+'×'+state.d+'×'+state.h+' mm · Ayak '+state.b+' mm · Taşma '+state.e+' mm</span></div>';

  html += '<div class="metrics-grid">' +
   '<div><small>İşletme Kasası</small><strong>'+money(eco.kasa)+'</strong></div>' +
   '<div><small>Sipariş Satış / Gider</small><strong>'+money(state.price)+' / '+money(state.cost)+'</strong></div>' +
  '</div>';

  if(state.faultySample && !state.faultySample.resolved){
   html += '<div class="box-alert">' +
    '<b>Hatalı Şablon İncelemesi (Zor Kademe · '+state.name+')</b>' +
    '<p>Önceki planda bu masa için eski sabit <strong>80 mm ayak / 50 mm taşma</strong> uygulanmış (kayıt 1160 mm yazılmış). Oysa bu satırda ayak <strong>'+state.b+' mm</strong>, taşma <strong>'+state.e+' mm</strong>!</p>' +
    '<label>Hatanın kaynağı nedir?<select id="masa-diag">' +
     '<option value="">Seç…</option>' +
     '<option value="kerf">Testere izi unutulmuş</option>' +
     '<option value="sabit_deger">Önceki modelin sabit 80/50 mm değerleri yeni satıra kopyalanmış</option>' +
    '</select></label>' +
    '<label>Doğru çözüm:<select id="masa-dec">' +
     '<option value="">Seç…</option>' +
     '<option value="eski">Eski kayıt ölçüsünü kullan</option>' +
     '<option value="satirdan_hesapla">Kayıt ('+state.longRail+'/'+state.shortRail+' mm) ve ayak merkezini ('+fmt(state.legCenter)+' mm) satırdan türet</option>' +
    '</select></label>' +
    '<button type="button" class="btn-primary" id="masa-resolve">Teşhisi onayla</button>' +
   '</div>';
  }

  if(!state.faultySample || state.faultySample.resolved){
   html += '<div class="panel-block">';
   if(state.phase === 0){
    html += '<h3>Hazırlık ve Güvenlik</h3>' +
     '<p>1 tabla ('+state.w+'×'+state.d+'×'+state.t+'), 4 ayak ('+state.legLen+'×'+state.b+'×'+state.b+'), 2 uzun kayıt ('+state.longRail+' mm), 2 kısa kayıt ('+state.shortRail+' mm).</p>' +
     '<label class="chk"><input type="checkbox" id="m-ppe"'+(state.ppe?' checked':'')+'> Göz ve işitme koruması, toz emişi hazır</label>' +
     '<label class="chk"><input type="checkbox" id="m-guard"'+(state.guard?' checked':'')+'> Koruyucular ve makine ayarları kontrol edildi</label>' +
     '<label class="chk"><input type="checkbox" id="m-ref"'+(state.ref?' checked':'')+'> Düz referans yüzü ve gönyeli baş işaretlendi</label>' +
     '<button type="button" class="btn-primary" id="m-step">Tezgâhı hazırla</button>';
   }else if(state.phase === 1){
    const [pName, len, bW, thk, stockLen] = state.items[state.cutIdx];
    const minSl = Math.max(20, len - 90);
    const maxSl = Math.max(minSl + 20, stockLen - 5);
    const curSl = Math.max(minSl, Math.min(maxSl, Math.round(Number(state.pos) || len)));
    const atTarget = Math.abs(Number(state.pos) - len) < EPS;
    html += '<h3>Kesim ('+(state.cutIdx + 1)+' / 9) · '+pName+'</h3>' +
     '<p>Hedef: <strong>'+len+' × '+bW+' × '+thk+' mm</strong> · Stok: '+stockLen+' mm · İz: 3 mm</p>' +
     '<div class="live-readout" style="margin:6px 0">Kesim Çizgisi: <strong id="m-pos-live" style="color:'+(atTarget?'#6bf0a8':'#ffd27d')+'">'+fmt(state.pos)+' mm</strong> · Fark: <b>'+fmt(Number(state.pos) - len)+' mm</b></div>' +
     '<input type="range" id="m-range" min="'+minSl+'" max="'+maxSl+'" step="1" value="'+curSl+'">' +
     '<div class="nudge-row">' +
      '<button type="button" data-mnudge="-10">−10</button>' +
      '<button type="button" data-mnudge="-1">−1</button>' +
      '<button type="button" class="quick-preset-btn'+(atTarget?' is-active':'')+'" id="m-snap-target" style="flex:2">🎯 '+len+' mm</button>' +
      '<button type="button" data-mnudge="1">+1</button>' +
      '<button type="button" data-mnudge="10">+10</button>' +
     '</div>' +
     '<div class="quick-preset-row">' +
      '<button type="button" class="quick-preset-btn'+(state.side==='sag'?' is-active':'')+'" id="m-snap-sag">🎯 İz: Sağ (Fire)</button>' +
      '<button type="button" class="quick-preset-btn'+(Number(state.square)===90?' is-active':'')+'" id="m-snap-90">🎯 Açı: 90° Dik</button>' +
     '</div>' +
     '<div class="pair">' +
      '<label>İşaret (mm)<input id="m-pos" inputmode="decimal" value="'+fmt(state.pos)+'"></label>' +
      '<label>İz konumu<select id="m-side">' +
       '<option value="">Seç…</option>' +
       '<option value="sol"'+(state.side==='sol'?' selected':'')+'>Sol</option>' +
       '<option value="orta"'+(state.side==='orta'?' selected':'')+'>Çizgi ortası</option>' +
       '<option value="sag"'+(state.side==='sag'?' selected':'')+'>Sağ (fire tarafı)</option>' +
      '</select></label>' +
     '</div>' +
     '<label>Kesim açısı<select id="m-sq">' +
      '<option value="45"'+(Number(state.square)===45?' selected':'')+'>45°</option>' +
      '<option value="90"'+(Number(state.square)===90?' selected':'')+'>90°</option>' +
      '<option value="60"'+(Number(state.square)===60?' selected':'')+'>60°</option>' +
     '</select></label>' +
     '<label class="chk"><input type="checkbox" id="m-sec"'+(state.secure?' checked':'')+'> Parça destekli, referans kenarı sol dayamada</label>' +
     '<button type="button" class="btn-primary" id="m-step">Kesimi uygula</button>';
   }else if(state.phase === 2){
    const isLeg = (state.holeIdx % 4) >= 2;
    const exX = isLeg ? state.legCenter : 9;
    const exY = (state.holeIdx % 2) ? 70 : 20;
    const exD = isLeg ? 20 : 22;
    html += '<h3>Delik Şablonu ('+(state.holeIdx + 1)+' / 32)</h3>' +
     '<p><strong>'+joints[state.holeIdx >> 2]+' · '+(isLeg ? 'Ayak iç yüzü ('+state.b+' mm)' : 'Kayıt ucu (18 mm)')+' · '+(1 + state.holeIdx % 2)+'. delik</strong></p>' +
     '<div class="quick-preset-row">' +
      '<button type="button" class="quick-preset-btn" id="m-snap-hole" style="width:100%">🎯 Bu Deliği Hizala (Ø8 · x='+fmt(exX)+' · y='+exY+' · stoper '+exD+' mm)</button>' +
     '</div>' +
     '<div class="diagram-box">'+drillDiagramSvg(state)+'</div>' +
     '<div class="pair">' +
      '<label>Soldan x (mm)<input id="m-hx" inputmode="decimal" value="'+fmt(state.hx)+'"></label>' +
      '<label>Üstten y (mm)<input id="m-hy" inputmode="decimal" value="'+fmt(state.hy)+'"></label>' +
     '</div>' +
     '<div class="pair">' +
      '<label>Ahşap ucu<select id="m-hbit">' +
       '<option value="0">Seç…</option>' +
       '<option value="6"'+(Number(state.hbit)===6?' selected':'')+'>Ø6</option>' +
       '<option value="8"'+(Number(state.hbit)===8?' selected':'')+'>Ø8</option>' +
       '<option value="10"'+(Number(state.hbit)===10?' selected':'')+'>Ø10</option>' +
      '</select></label>' +
      '<label>Stoper (mm)<input id="m-hd" inputmode="decimal" value="'+fmt(state.hdepth)+'"></label>' +
     '</div>' +
     '<label class="chk"><input type="checkbox" id="m-hcl"'+(state.hclamp?' checked':'')+'> Parça ve dik delme kılavuzu sabitlendi</label>' +
     '<div class="line">' +
      '<button type="button" class="btn-primary" id="m-step">Deliği aç</button>' +
      (state.holeIdx >= 4 && state.holeIdx % 4 === 0 ? '<button type="button" id="m-repeat">İlk şablonu bu birleşime aktar</button>' : '') +
     '</div>';
   }else if(state.phase === 3){
    html += '<h3>Kuru Prova</h3>' +
     '<p>8 çift yüzü tutkalsız birleştir. Kavela 40 mm, iki kör delik toplamı 22 + 20 mm. Dipte kalan toplam boşluk kaç mm?</p>' +
     '<div class="quick-preset-row">' +
      [1, 2, 3, 4].map(v => '<button type="button" class="quick-preset-btn'+(String(state.gap)===String(v)?' is-active':'')+'" data-mgap="'+v+'">'+(v===2?'🎯 ':'')+v+' mm</button>').join('') +
     '</div>' +
     '<label>Toplam dip boşluğu (mm)<input id="m-gap" inputmode="decimal" value="'+state.gap+'"></label>' +
     '<label class="chk"><input type="checkbox" id="m-flush"'+(state.flush?' checked':'')+'> Üst kenarlar aynı hizada, omuzlarda açıklık yok</label>' +
     '<button type="button" class="btn-primary" id="m-step">Geçmeyi denetle</button>';
   }else if(state.phase === 4){
    const a = state.w - 2 * state.e, b = state.d - 2 * state.e, k = Number(state.skew) || 0;
    const ac = Math.hypot(a + k, b).toFixed(1), bd = Math.hypot(a - k, b).toFixed(1);
    html += '<h3>Gönye ve Düzlem</h3>' +
     '<p>Hedef çapraz: <strong>'+diagonalTarget(state).toFixed(1)+' mm</strong> · Mevcut: AC <b>'+ac+'</b> / BD <b>'+bd+' mm</b></p>' +
     '<div class="quick-preset-row">' +
      '<button type="button" class="quick-preset-btn'+(Math.abs(k)<EPS?' is-active':'')+'" id="m-zero-skew">🎯 Çaprazı Eşitle (0 mm)</button>' +
     '</div>' +
     '<label>Üst kenar yana kaçıklığı: <b>'+fmt(k)+' mm</b> (Hedef: 0 mm)' +
      '<input type="range" id="m-skew" min="-8" max="8" step="0.5" value="'+k+'">' +
     '</label>' +
     '<label class="chk"><input type="checkbox" id="m-plane"'+(state.plane?' checked':'')+'> Dört köşeyi gönye ile ve dört ayağı düz zeminde kontrol ettim</label>' +
     '<button type="button" class="btn-primary" id="m-step">Gönye kontrolünü onayla</button>';
   }else if(state.phase === 5){
    html += '<h3>Yapıştırma Sırası</h3>' +
     '<label>Doğru tutkallama sırası<select id="m-glue">' +
      '<option value="">Seç…</option>' +
      '<option value="yanlis"'+(state.glue==='yanlis'?' selected':'')+'>Tutkalı sür, sonra kuru prova yap</option>' +
      '<option value="dogru"'+(state.glue==='dogru'?' selected':'')+'>Prova parçalarını ayır, yüzleri temizle, tutkalla, sık ve gönyeyi tekrar doğrula</option>' +
     '</select></label>' +
     '<label class="chk"><input type="checkbox" id="m-cure"'+(state.cure?' checked':'')+'> Tutkal açık zamanı, sıkma ve kür talimatlarını doğruladım</label>' +
     '<button type="button" class="btn-primary" id="m-step">Çerçeveyi birleştir</button>';
   }else if(state.phase === 6){
    html += '<h3>Tabla Bağlantısı (Mevsimsel Hareket)</h3>' +
     '<p>Masif tabla liflere dik yönde çalışır. Dört yanda eşit taşmayı (<strong>'+state.e+' mm</strong>) ve harekete izin veren bağlantıyı seç.</p>' +
     '<div class="quick-preset-row">' +
      '<button type="button" class="quick-preset-btn'+(Math.abs(Number(state.edge)-state.e)<EPS?' is-active':'')+'" id="m-snap-edge">🎯 Taşma: '+state.e+' mm</button>' +
      '<button type="button" class="quick-preset-btn'+(state.fix==='sekiz'?' is-active':'')+'" id="m-snap-fix">🎯 Sekiz (8) Klips</button>' +
     '</div>' +
     '<input type="range" id="m-edge-range" min="10" max="100" step="1" value="'+Math.max(10, Math.min(100, Number(state.edge) || state.e))+'">' +
     '<label>Tabla taşması (mm)<input id="m-edge" inputmode="decimal" value="'+fmt(state.edge)+'"></label>' +
     '<label>Bağlantı seçimi<select id="m-fix">' +
      '<option value="">Seç…</option>' +
      '<option value="tutkal"'+(state.fix==='tutkal'?' selected':'')+'>Kayıtların tüm üst yüzünü tutkalla</option>' +
      '<option value="sekiz"'+(state.fix==='sekiz'?' selected':'')+'>Harekete izin veren sekiz biçimli tabla bağlantısı</option>' +
      '<option value="vida"'+(state.fix==='vida'?' selected':'')+'>Her köşeye sabit vida</option>' +
     '</select></label>' +
     '<label class="chk"><input type="checkbox" id="m-hw"'+(state.hardware?' checked':'')+'> Bağlantı yerleşimi ve vida boyu için donanım çizimini kontrol ettim</label>' +
     '<button type="button" class="btn-primary" id="m-step">Tablayı bağla ve teslim et</button>';
   }else{
    html += '<h3>Teslimat ve İşletme Özeti</h3>' +
     '<p><strong>'+state.name+'</strong> tamamlandı · 9 parça · 16 kavela · 32 delik · Düzeltme: '+state.attempts+'</p>' +
     '<p class="balance-line">Satış '+money(state.price)+' · Gider '+money(state.cost)+' · Net Kâr '+money(state.price - state.cost)+'</p>';
    if(state.levelIdx === 4){
     html += '<label class="chk"><input type="checkbox" id="m-pro"'+(state.proReportConfirmed?' checked':'')+'> Özel üretim sipariş föyü, kuru prova, gönye ve işletme raporunu onayladım</label>';
    }
   }
   html += '</div>';
  }

  const ready = canComplete(state);
  html += '<div class="panel-finish"><button type="button" class="btn-primary btn-full" id="masa-complete"'+(ready?'':' disabled')+'>' +
   (ready ? '3D Masa Montajı ve Çıktıyı Tamamla → Sonuç' : 'Tüm montaj aşamaları (Teslimat dahil) tamamlanmalı') +
  '</button></div>';

  return html;
 }

 function bindPanel(panelEl, state, ctx){
  const parseNum = s => {
   const c = String(s || '').trim().replace(',', '.');
   return /^-?\d+(\.\d+)?$/.test(c) ? Number(c) : NaN;
  };

  const resBtn = panelEl.querySelector('#masa-resolve');
  if(resBtn){
   resBtn.addEventListener('click', () => {
    const res = resolveFaultySample(state, panelEl.querySelector('#masa-diag').value, panelEl.querySelector('#masa-dec').value);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  const bindChk = (sel, key, doRefresh) => {
   const el = panelEl.querySelector(sel);
   if(el) el.addEventListener('change', () => { state[key] = el.checked; if(doRefresh) ctx.refresh(); });
  };
  bindChk('#m-ppe', 'ppe');
  bindChk('#m-guard', 'guard');
  bindChk('#m-ref', 'ref');
  bindChk('#m-sec', 'secure');
  bindChk('#m-hcl', 'hclamp');
  bindChk('#m-flush', 'flush');
  bindChk('#m-plane', 'plane');
  bindChk('#m-cure', 'cure');
  bindChk('#m-hw', 'hardware');
  bindChk('#m-pro', 'proReportConfirmed', true);

  const posEl = panelEl.querySelector('#m-pos');
  const rngEl = panelEl.querySelector('#m-range');
  const sideEl = panelEl.querySelector('#m-side');
  const sqEl = panelEl.querySelector('#m-sq');
  const curCutItem = state.items[state.cutIdx] || state.items[0];
  const syncPosUI = v => {
   state.pos = v;
   if(posEl) posEl.value = fmt(v);
   if(rngEl) rngEl.value = String(v);
   const liveEl = panelEl.querySelector('#m-pos-live');
   if(liveEl) liveEl.textContent = fmt(v) + ' mm';
   ctx.redraw3D();
  };
  if(posEl) posEl.addEventListener('input', () => { const v = parseNum(posEl.value); if(Number.isFinite(v)) syncPosUI(v); });
  if(rngEl) rngEl.addEventListener('input', () => { syncPosUI(Number(rngEl.value)); });
  panelEl.querySelectorAll('[data-mnudge]').forEach(btn => {
   btn.addEventListener('click', () => {
    const d = Number(btn.dataset.mnudge);
    const stockLen = curCutItem[4];
    const nextV = Math.max(20, Math.min(stockLen - 5, Math.round((Number(state.pos) || curCutItem[1]) + d)));
    state.pos = nextV;
    ctx.refresh();
   });
  });
  const mSnapT = panelEl.querySelector('#m-snap-target');
  const mSnapS = panelEl.querySelector('#m-snap-sag');
  const mSnap90 = panelEl.querySelector('#m-snap-90');
  if(mSnapT) mSnapT.addEventListener('click', () => { state.pos = curCutItem[1]; ctx.refresh(); });
  if(mSnapS) mSnapS.addEventListener('click', () => { state.side = 'sag'; ctx.refresh(); });
  if(mSnap90) mSnap90.addEventListener('click', () => { state.square = 90; ctx.refresh(); });
  if(sideEl) sideEl.addEventListener('change', () => { state.side = sideEl.value; ctx.refresh(); });
  if(sqEl) sqEl.addEventListener('change', () => { state.square = Number(sqEl.value); ctx.refresh(); });

  const mSnapHole = panelEl.querySelector('#m-snap-hole');
  if(mSnapHole){
   mSnapHole.addEventListener('click', () => {
    const isLeg = (state.holeIdx % 4) >= 2;
    state.hx = isLeg ? state.legCenter : 9;
    state.hy = (state.holeIdx % 2) ? 70 : 20;
    state.hbit = 8;
    state.hdepth = isLeg ? 20 : 22;
    state.hclamp = true;
    ctx.refresh();
   });
  }

  panelEl.querySelectorAll('[data-mgap]').forEach(btn => {
   btn.addEventListener('click', () => { state.gap = btn.dataset.mgap; ctx.refresh(); });
  });

  const mZeroSkew = panelEl.querySelector('#m-zero-skew');
  if(mZeroSkew) mZeroSkew.addEventListener('click', () => { state.skew = 0; ctx.refresh(); });

  const mSnapEdge = panelEl.querySelector('#m-snap-edge');
  const mSnapFix = panelEl.querySelector('#m-snap-fix');
  const mEdgeRng = panelEl.querySelector('#m-edge-range');
  if(mSnapEdge) mSnapEdge.addEventListener('click', () => { state.edge = state.e; ctx.refresh(); });
  if(mSnapFix) mSnapFix.addEventListener('click', () => { state.fix = 'sekiz'; ctx.refresh(); });
  if(mEdgeRng) mEdgeRng.addEventListener('input', () => {
   state.edge = Number(mEdgeRng.value);
   const eInp = panelEl.querySelector('#m-edge');
   if(eInp) eInp.value = fmt(state.edge);
   ctx.redraw3D();
  });

  const hxEl = panelEl.querySelector('#m-hx');
  const hyEl = panelEl.querySelector('#m-hy');
  const hbEl = panelEl.querySelector('#m-hbit');
  const hdEl = panelEl.querySelector('#m-hd');
  const updDrill = () => {
   const box = panelEl.querySelector('.diagram-box');
   if(box) box.innerHTML = drillDiagramSvg(state);
   ctx.redraw3D();
  };
  if(hxEl) hxEl.addEventListener('input', () => { const v = parseNum(hxEl.value); if(Number.isFinite(v)){ state.hx = v; updDrill(); } });
  if(hyEl) hyEl.addEventListener('input', () => { const v = parseNum(hyEl.value); if(Number.isFinite(v)){ state.hy = v; updDrill(); } });
  if(hbEl) hbEl.addEventListener('change', () => { state.hbit = Number(hbEl.value); });
  if(hdEl) hdEl.addEventListener('input', () => { const v = parseNum(hdEl.value); if(Number.isFinite(v)){ state.hdepth = v; updDrill(); } });

  const gapEl = panelEl.querySelector('#m-gap');
  if(gapEl) gapEl.addEventListener('input', () => { state.gap = gapEl.value; });

  const skewEl = panelEl.querySelector('#m-skew');
  if(skewEl) skewEl.addEventListener('input', () => { state.skew = Number(skewEl.value); ctx.refresh(); });

  const glueEl = panelEl.querySelector('#m-glue');
  if(glueEl) glueEl.addEventListener('change', () => { state.glue = glueEl.value; });

  const edgeEl = panelEl.querySelector('#m-edge');
  const fixEl = panelEl.querySelector('#m-fix');
  if(edgeEl) edgeEl.addEventListener('input', () => { const v = parseNum(edgeEl.value); if(Number.isFinite(v)) state.edge = v; });
  if(fixEl) fixEl.addEventListener('change', () => { state.fix = fixEl.value; });

  const stepBtn = panelEl.querySelector('#m-step');
  if(stepBtn){
   stepBtn.addEventListener('click', () => {
    if(posEl) state.pos = parseNum(posEl.value);
    if(hxEl) state.hx = parseNum(hxEl.value);
    if(hyEl) state.hy = parseNum(hyEl.value);
    if(hdEl) state.hdepth = parseNum(hdEl.value);
    if(gapEl) state.gap = gapEl.value;
    if(edgeEl) state.edge = parseNum(edgeEl.value);
    const prevPhase = state.phase;
    const res = stepAction(state);
    if(res.ok && ctx.fx){
     if(prevPhase === 1){ ctx.fx.play('cut'); ctx.fx.sawdust([0, 84, 0], 20); }
     else if(prevPhase === 2){ ctx.fx.play('drill'); ctx.fx.sawdust([0, 112, 0], 14); }
     else if(prevPhase >= 3){ ctx.fx.play('snap'); ctx.fx.snap([0, 96, 0]); }
    }
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  const repBtn = panelEl.querySelector('#m-repeat');
  if(repBtn){
   repBtn.addEventListener('click', () => {
    const res = repeatJointTemplate(state);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  const compBtn = panelEl.querySelector('#masa-complete');
  if(compBtn){
   compBtn.addEventListener('click', () => {
    if(!canComplete(state)) return;
    ctx.complete(state.name+' ('+state.w+'×'+state.d+'×'+state.h+' mm · Ayak '+state.b+' · Taşma '+state.e+') · Kâr '+money(state.price - state.cost)+' · Düzeltme '+state.attempts);
   });
  }
 }

 return {
  createSession,
  diagonalTarget,
  resolveFaultySample,
  stepAction,
  repeatJointTemplate,
  canComplete,
  getCameraPreset,
  getStatusLine,
  render3D,
  renderPanel,
  bindPanel
 };
})();
