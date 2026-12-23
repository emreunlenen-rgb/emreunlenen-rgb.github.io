window.TALAS = window.TALAS || {};
window.TALAS.atolyeler = window.TALAS.atolyeler || {};

window.TALAS.atolyeler.raf = (function(){
 const S = 0.1; // 10 mm = 1 3D birim
 const EPS = 1e-6;

 function fmt(n){
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))).replace('.', ',');
 }

 function createSession(row, levelIdx){
  const [name, stock, targetLen, kerf, count] = row;
  const tier = tierRules[levelIdx];
  return {
   trackId: 'raf',
   levelIdx,
   tier,
   name,
   initialStock: stock,
   mainStock: stock,
   targetLen,
   kerf,
   targetCount: count,
   activeMode: 'main', // 'main' | 'recut'
   recutPieceId: null,
   nextPieceId: 1,
   pieces: [],
   kerfLoss: 0,
   trimWaste: 0,
   cuts: [],
   lastCutFlash: null,
   // Kesim kontrolleri
   markPos: levelIdx === 0 ? targetLen : Math.max(50, targetLen - 15),
   kerfSide: levelIdx === 0 ? 'sag' : '',
   angle: levelIdx === 0 ? 90 : 90,
   clamped: false,
   // Olcum secimi
   selectedPieceId: null,
   measureInput: '',
   // Zor kademe (L3): stok disi hatali ornek teshisi
   faultySample: tier.faultySample ? {
    len: targetLen - kerf / 2,
    kerf,
    targetLen,
    diagnosis: '',
    decision: '',
    resolved: false
   } : null,
   // Profesyonel kademe (L4): kuru prova & rapor onayi
   proDryFit: false,
   proReportConfirmed: false,
   history: [],
   attempts: 0,
   lastMsg: '',
   lastMsgType: 'info'
  };
 }

 function pushHistory(state){
  if(!Array.isArray(state.history)) state.history = [];
  state.history.push(JSON.stringify({
   mainStock: state.mainStock,
   activeMode: state.activeMode,
   recutPieceId: state.recutPieceId,
   nextPieceId: state.nextPieceId,
   pieces: state.pieces,
   kerfLoss: state.kerfLoss,
   trimWaste: state.trimWaste,
   cuts: state.cuts,
   selectedPieceId: state.selectedPieceId
  }));
  if(state.history.length > 10) state.history.shift();
 }

 function undoLast(state){
  if(!state.history || !state.history.length){
   return { ok: false, error: 'Geri alınacak kesim veya işlem yok.' };
  }
  const snap = JSON.parse(state.history.pop());
  Object.assign(state, snap);
  return { ok: true, message: 'Son işlem geri alındı. Kalan stok: ' + fmt(state.mainStock) + ' mm.' };
 }

 function getActiveStockLength(state){
  if(state.activeMode === 'recut'){
   const p = state.pieces.find(x => x.id === state.recutPieceId);
   return p ? p.len : 0;
  }
  return state.mainStock;
 }

 function getCutPreview(state){
  const activeLen = getActiveStockLength(state);
  const pos = Number(state.markPos);
  const k = state.kerf;
  if(!Number.isFinite(pos) || !state.kerfSide) return null;
  let net = pos;
  if(state.kerfSide === 'orta') net = pos - k / 2;
  else if(state.kerfSide === 'sol') net = pos - k;
  const after = activeLen - net - k;
  return {
   before: activeLen,
   net: Number(net.toFixed(4)),
   kerf: k,
   after: Number(after.toFixed(4))
  };
 }

 function checkBalance(state){
  let piecesSum = 0;
  for(const p of state.pieces) piecesSum += p.len;
  const total = state.mainStock + piecesSum + state.kerfLoss + state.trimWaste;
  const diff = Math.abs(state.initialStock - total);
  return {
   ok: diff < 1e-4,
   initialStock: state.initialStock,
   mainStock: state.mainStock,
   piecesSum: Number(piecesSum.toFixed(4)),
   kerfLoss: Number(state.kerfLoss.toFixed(4)),
   trimWaste: Number(state.trimWaste.toFixed(4)),
   total: Number(total.toFixed(4)),
   diff
  };
 }

 function executeCut(state){
  if(state.faultySample && !state.faultySample.resolved){
   state.attempts++;
   return { ok: false, error: 'Önce inceleme rafındaki hatalı örneği teşhis edip yeniden işlem kararını ver.' };
  }
  if(!state.clamped){
   state.attempts++;
   return { ok: false, error: 'Kesime başlamadan parçayı sol 0 dayamasına yasla, destekle ve güvenlik onayını işaretle.' };
  }
  if(Number(state.angle) !== 90){
   state.attempts++;
   return { ok: false, error: 'Kesim açısı 90° olmalı. Eğik kesim rafın gönyesini bozar.' };
  }
  if(!state.kerfSide){
   state.attempts++;
   return { ok: false, error: 'Testere izinin (kerf) konumunu seç: Sol, Çizgi ortası veya Sağ.' };
  }
  const pos = Number(state.markPos);
  if(!Number.isFinite(pos) || pos <= 0){
   state.attempts++;
   return { ok: false, error: 'Geçerli bir kesim işareti (mm) gir.' };
  }

  const prev = getCutPreview(state);
  if(!prev || prev.net <= 0){
   state.attempts++;
   return { ok: false, error: 'Geçersiz kesim: net parça boyu sıfırdan büyük olmalıdır.' };
  }
  if(prev.after < -EPS){
   state.attempts++;
   return { ok: false, error: 'Negatif stok engellendi! Mevcut boy ('+fmt(prev.before)+' mm), '+fmt(prev.net)+' mm parça + '+fmt(prev.kerf)+' mm iz için yetersiz.' };
  }

  const afterClean = Math.abs(prev.after) < EPS ? 0 : prev.after;
  // Matematiksel degismez: baslangic = urun + iz + kalan
  if(Math.abs(prev.before - (prev.net + prev.kerf + afterClean)) > 1e-4){
   return { ok: false, error: 'Stok denge doğrulaması başarısız oldu.' };
  }

  if(state.activeMode === 'recut'){
   const piece = state.pieces.find(p => p.id === state.recutPieceId);
   if(!piece) return { ok: false, error: 'Yeniden kesilecek parça bulunamadı.' };
   pushHistory(state);
   piece.len = prev.net;
   piece.status = 'bekliyor';
   piece.measured = false;
   piece.sourceMark = pos;
   piece.kerfSide = state.kerfSide;
   state.kerfLoss = Number((state.kerfLoss + prev.kerf).toFixed(4));
   state.trimWaste = Number((state.trimWaste + afterClean).toFixed(4));
   state.cuts.push({ before: prev.before, net: prev.net, kerf: prev.kerf, after: afterClean, kerfSide: state.kerfSide, isRecut: true });
   state.activeMode = 'main';
   state.recutPieceId = null;
   state.selectedPieceId = piece.id;
   state.lastCutFlash = { net: prev.net, kerf: prev.kerf, after: afterClean, isRecut: true };
   const bal = checkBalance(state);
   if(!bal.ok) return { ok: false, error: 'Stok toplam dengesi bozuldu.' };
   return {
    ok: true,
    piece,
    message: 'Parça #'+piece.id+' yeniden kesildi: yeni boy '+fmt(prev.net)+' mm (iz '+fmt(prev.kerf)+' mm, kırpıntı '+fmt(afterClean)+' mm). Şimdi ölçümle doğrula.'
   };
  }

  pushHistory(state);
  state.mainStock = afterClean;
  state.kerfLoss = Number((state.kerfLoss + prev.kerf).toFixed(4));
  const piece = {
   id: state.nextPieceId++,
   len: prev.net,
   status: 'bekliyor',
   sourceMark: pos,
   kerfSide: state.kerfSide,
   measured: false,
   cutIndex: state.cuts.length + 1
  };
  state.pieces.push(piece);
  state.cuts.push({ before: prev.before, net: prev.net, kerf: prev.kerf, after: afterClean, kerfSide: state.kerfSide, isRecut: false });
  state.selectedPieceId = piece.id;
  state.lastCutFlash = { net: prev.net, kerf: prev.kerf, after: afterClean, isRecut: false };

  const bal = checkBalance(state);
  if(!bal.ok) return { ok: false, error: 'Stok toplam dengesi bozuldu.' };

  let hint = '';
  if(state.kerfSide === 'orta'){
   hint = ' Uyarı: Bıçak çizgiyi ortaladığı için net boydan '+fmt(state.kerf / 2)+' mm eksildi!';
  }else if(state.kerfSide === 'sol'){
   hint = ' Uyarı: Bıçak sol (net) tarafta kaldığı için tam '+fmt(state.kerf)+' mm eksildi!';
  }
  return {
   ok: true,
   piece,
   message: 'Kesim #'+piece.cutIndex+' tamamlandı: '+fmt(prev.before)+' = '+fmt(prev.net)+' (parça) + '+fmt(prev.kerf)+' (iz) + '+fmt(afterClean)+' (kalan).'+hint
  };
 }

 function verifyPiece(state, pieceId, userJudgment){
  const piece = state.pieces.find(p => p.id === pieceId);
  if(!piece) return { ok: false, error: 'Doğrulanacak parça seçilmedi.' };
  if(piece.status === 'dogrulandi'){
   state.attempts++;
   return { ok: false, error: 'Parça #'+piece.id+' zaten doğrulandı. Çift teslimat engellendi.' };
  }
  if(piece.status === 'ayrildi'){
   return { ok: false, error: 'Bu kısa parça başka iş için ayrılmış durumda.' };
  }

  const diff = Number((piece.len - state.targetLen).toFixed(4));
  const actualKind = Math.abs(diff) < 1e-4 ? 'uygun' : (diff > 0 ? 'uzun' : 'kisa');

  if(userJudgment && userJudgment !== actualKind){
   state.attempts++;
   if(actualKind === 'kisa'){
    const extra = Math.abs(diff + state.kerf / 2) < 1e-4
     ? ' Çizgi ortalandığı için '+fmt(state.kerf / 2)+' mm eksik çıktı.'
     : '';
    return { ok: false, error: 'Ölçüm sonucu '+fmt(piece.len)+' mm (hedef '+fmt(state.targetLen)+' mm). Parça kısa; hedef raf olarak onaylanamaz.'+extra };
   }
   if(actualKind === 'uzun'){
    return { ok: false, error: 'Ölçüm sonucu '+fmt(piece.len)+' mm (hedef '+fmt(state.targetLen)+' mm). Parça '+fmt(diff)+' mm fazla uzun; yeniden kesim gerekli.' };
   }
   return { ok: false, error: 'Ölçüm sonucu tam '+fmt(piece.len)+' mm — parça hedef ölçüye uygun.' };
  }

  piece.measured = true;
  if(actualKind === 'uygun'){
   const verifiedNow = state.pieces.filter(p => p.status === 'dogrulandi').length;
   if(verifiedNow >= state.targetCount){
    state.attempts++;
    return { ok: false, error: 'Gerekli '+state.targetCount+' adet raf zaten teslim edildi; fazladan teslimat engellendi.' };
   }
   piece.status = 'dogrulandi';
   return { ok: true, status: 'dogrulandi', message: 'Parça #'+piece.id+' ('+fmt(piece.len)+' mm) doğrulandı ve teslimat listesine eklendi.' };
  }
  if(actualKind === 'uzun'){
   piece.status = 'uzun';
   return { ok: true, status: 'uzun', message: 'Parça #'+piece.id+' ('+fmt(piece.len)+' mm) '+fmt(diff)+' mm fazla uzun. Tezgâha geri alıp yeniden kesebilirsin.' };
  }
  piece.status = 'kisa';
  const kerfMsg = Math.abs(diff + state.kerf / 2) < 1e-4
   ? ' Çizgi ortalandığı için '+fmt(state.kerf / 2)+' mm eksik.'
   : '';
  return { ok: true, status: 'kisa', message: 'Parça #'+piece.id+' ('+fmt(piece.len)+' mm) '+fmt(Math.abs(diff))+' mm kısa.'+kerfMsg+' Uygun başka iş için ayır.' };
 }

 function startRecut(state, pieceId){
  const piece = state.pieces.find(p => p.id === pieceId);
  if(!piece || piece.len <= state.targetLen + EPS){
   state.attempts++;
   return { ok: false, error: 'Yalnızca hedef boydan uzun parçalar yeniden kesilebilir.' };
  }
  if(piece.len < state.targetLen + state.kerf - EPS){
   state.attempts++;
   return { ok: false, error: 'Fazlalık ('+fmt(piece.len - state.targetLen)+' mm) testere izinden ('+fmt(state.kerf)+' mm) dar olduğu için standart kesimle düzeltilemez; bu parçayı ayır.' };
  }
  state.activeMode = 'recut';
  state.recutPieceId = piece.id;
  state.markPos = state.targetLen;
  state.kerfSide = state.levelIdx === 0 ? 'sag' : state.kerfSide;
  return { ok: true, message: 'Parça #'+piece.id+' ('+fmt(piece.len)+' mm) yeniden kesim için tezgâha alındı. Ana stok ('+fmt(state.mainStock)+' mm) rafta bekliyor.' };
 }

 function reclaimShort(state, pieceId){
  const piece = state.pieces.find(p => p.id === pieceId);
  if(!piece || piece.status === 'dogrulandi'){
   return { ok: false, error: 'Bu parça ayrılacak durumda değil.' };
  }
  piece.status = 'ayrildi';
  if(state.recutPieceId === piece.id){
   state.activeMode = 'main';
   state.recutPieceId = null;
  }
  return { ok: true, message: 'Parça #'+piece.id+' ('+fmt(piece.len)+' mm) uygun başka iş için artık rafına ayrıldı.' };
 }

 function resolveFaultySample(state, diagnosis, decision){
  if(!state.faultySample) return { ok: true };
  state.faultySample.diagnosis = diagnosis;
  state.faultySample.decision = decision;
  if(diagnosis !== 'orta'){
   state.attempts++;
   return { ok: false, error: 'Örneği tekrar ölç: '+fmt(state.faultySample.len)+' mm, hedeften ('+fmt(state.targetLen)+' mm) tam '+fmt(state.kerf / 2)+' mm kısa. Bu fark testere çizgi ortalandığında oluşur.' };
  }
  if(decision !== 'ayir'){
   state.attempts++;
   return { ok: false, error: 'Kısa kesilen parça uzatılamaz ve yeniden kesilemez. Doğru karar uygun başka iş için ayırmaktır.' };
  }
  state.faultySample.resolved = true;
  return { ok: true, message: 'Hata doğru teşhis edildi ve kısa örnek ayrıldı. Şimdi '+fmt(state.mainStock)+' mm sınırlı stokla '+state.targetCount+' adet rafı üret.' };
 }

 function canComplete(state){
  if(state.faultySample && !state.faultySample.resolved) return false;
  if(state.activeMode === 'recut') return false;
  const verified = state.pieces.filter(p => p.status === 'dogrulandi').length;
  if(verified !== state.targetCount) return false;
  if(!checkBalance(state).ok) return false;
  if(state.levelIdx === 4 && (!state.proDryFit || !state.proReportConfirmed)) return false;
  return true;
 }

 function showGhost(state){
  if(state.levelIdx === 0) return true;
  if(state.levelIdx === 1) return state.cuts.length === 0;
  return false;
 }

 function showArrows(state){
  if(state.levelIdx === 0) return true;
  if(state.levelIdx === 1) return state.cuts.length === 0;
  return false;
 }

 function getCameraPreset(state){
  const len = Math.max(800, state.initialStock);
  return { x: 0, y: 92, z: 0, dist: Math.min(350, Math.max(185, len * 0.135)), angle: 0.34, elev: 0.56 };
 }

 function getStatusLine(state){
  const v = state.pieces.filter(p => p.status === 'dogrulandi').length;
  const bal = checkBalance(state);
  return 'Doğrulanan: '+v+' / '+state.targetCount+' · Kalan stok: '+fmt(state.mainStock)+' mm · Toplam iz: '+fmt(state.kerfLoss)+' mm · Denge: '+(bal.ok ? '✓' : '!');
 }

 function render3D(sceneApi, state, ctx){
  sceneApi.clearStage();
  const stage = sceneApi.stage;
  const activeLen = getActiveStockLength(state);
  const w = 22; // 220 mm raf eni
  const h = 2;  // 20 mm raf kalinligi
  const benchY = 80;

  if(!sceneApi.webgl){
   const bal = checkBalance(state);
   sceneApi.setFallbackInfo(
    'Duvar Rafı · '+state.name+' ('+levels[state.levelIdx]+')\n'+
    'Aktif stok: '+fmt(activeLen)+' mm | Hedef: '+state.targetCount+' × '+fmt(state.targetLen)+' mm | İz: '+fmt(state.kerf)+' mm\n'+
    'Kesilen parça: '+state.pieces.length+' | Doğrulanan: '+state.pieces.filter(p=>p.status==='dogrulandi').length+'\n'+
    'Denge: '+fmt(bal.total)+' / '+fmt(bal.initialStock)+' mm'
   );
   return;
  }

  const callouts = [];
  const x0 = -Math.min(132, (Math.max(activeLen, state.targetLen) * S) / 2);

  // Sol 0 mm referans dayamasi (yesil blok)
  sceneApi.box(x0 - 1.4, benchY + 2.2, 16, 2.8, 4.4, w + 8, sceneApi.mats.datum, stage);
  callouts.push({ pos: [x0 - 1.4, benchY + 6, 16], title: '0 mm REF', sub: 'Sol dayama', tone: 'ref' });

  // Aktif stok tahtasi
  if(activeLen > 0){
   const len3d = activeLen * S;
   const ov = sceneApi.getWoodOverride && sceneApi.getWoodOverride();
   const woodMat = ov ? sceneApi.mats[ov] : (state.activeMode === 'recut' ? sceneApi.mats.oak : sceneApi.mats.pine);
   sceneApi.box(x0 + len3d / 2, benchY + h / 2, 16, len3d, h, w, woodMat, stage);

   // Hayalet parca (Baslangic ve Orta ilk kesim)
   if(showGhost(state) && activeLen >= state.targetLen){
    const gLen = state.targetLen * S;
    sceneApi.box(x0 + gLen / 2, benchY + h + 1.2, 16, gLen, h, w + 0.6, sceneApi.mats.ghost, stage);
   }

   // Kesim duzlemi, testere bicagi ve kerf bandi
   const pos = Number(state.markPos);
   if(Number.isFinite(pos) && pos > 0 && pos <= activeLen){
    const markX = x0 + pos * S;
    // Isaret cizgisi (kalem cizgisi — surukleme sirasinda sawGroup ile birlikte akar!)
    const prev = getCutPreview(state);
    const k3d = Math.max(0.35, state.kerf * S);
    const bladeCenterX = prev ? x0 + (prev.net + state.kerf / 2) * S : markX;
    const ang = Number(state.angle) || 90;
    const sawGroup = new THREE.Group();
    sawGroup.position.set(bladeCenterX, benchY + h / 2, 16);
    sawGroup.rotation.y = (ang - 90) * Math.PI / 180;
    // Kirmizi kesim isareti + kerf bandi
    sceneApi.box(markX - bladeCenterX, h / 2 + 0.14, 0, 0.45, 0.35, w + 3.0, sceneApi.mats.cutLine, sawGroup);
    sceneApi.box(0, 0.2, 0, k3d, h + 0.6, w + 1.4, sceneApi.mats.kerf, sawGroup);
    // Testere diski (celik) + ust pirinc tutamac + genis gorunmez yakalama alani (14 birim)
    const disc = sceneApi.cyl(0, 5.2, 0, 6.5, 6.5, Math.max(0.22, k3d * 0.7), sceneApi.mats.steel, sawGroup, 24);
    disc.rotation.z = Math.PI / 2;
    sceneApi.box(0, 8.8, 0, 1.4, 4.2, 14, sceneApi.mats.darkMetal, sawGroup);
    sceneApi.box(0, 11.4, 0, 3.6, 1.6, 8.0, sceneApi.mats.ruler, sawGroup);
    sceneApi.box(0, 4.5, 0, 14, 15, w + 12, sceneApi.mats.grabZone || sceneApi.mats.ghost, sawGroup);
    stage.add(sawGroup);

    // Kesim noktasinda canli aci + mm + kerf popup'i
    const angleBad = ang !== 90;
    let kerfSub = 'İz yönü seçilmedi';
    let cutTone = 'warn';
    if(angleBad){
     kerfSub = '⚠ Eğik kesim (' + ang + '° ≠ 90°)';
     cutTone = 'err';
    }else if(state.kerfSide === 'sag'){
     kerfSub = 'İz ' + fmt(state.kerf) + ' mm → Fire tarafı';
     cutTone = 'ok';
    }else if(state.kerfSide === 'orta'){
     kerfSub = '⚠ Çizgi ortası (−' + fmt(state.kerf / 2) + ' mm)';
     cutTone = 'err';
    }else if(state.kerfSide === 'sol'){
     kerfSub = '⚠ Sol iz (−' + fmt(state.kerf) + ' mm netten)';
     cutTone = 'err';
    }
    const rafCutCallout = {
     pos: [bladeCenterX, benchY + 14.5, 16],
     title: '↔ Kesim ' + fmt(pos) + ' mm · ' + ang + '°',
     sub: kerfSub,
     tone: cutTone
    };
    callouts.push(rafCutCallout);

    // Oyuncu gibi dogrudan testereyi tahta uzerinde 60 FPS akici saga-sola surukle!
    if(sceneApi.makeDraggable){
     let dragOffsetX = 0;
     sceneApi.makeDraggable(sawGroup, {
      id: 'raf-saw',
      plane: 'xz',
      planeConst: benchY + h / 2,
      cursor: 'ew-resize',
      onDragStart: worldPt => {
       dragOffsetX = sawGroup.position.x - worldPt.x;
      },
      onDrag: worldPt => {
       const nextX = worldPt.x + dragOffsetX;
       const rawMm = (nextX - x0) / S;
       const clamped = Math.max(10, Math.min(activeLen, Math.round(rawMm)));
       // Hedefe +-4 mm yaklasinca yumusak manyetik tutunma
       const snapped = Math.abs(clamped - state.targetLen) <= 4 ? state.targetLen : clamped;
       state.markPos = snapped;
       const nextPrev = getCutPreview(state);
       const dispX = nextPrev ? x0 + (nextPrev.net + state.kerf / 2) * S : (x0 + snapped * S);
       sawGroup.position.x = dispX;
       rafCutCallout.pos[0] = dispX;
       rafCutCallout.title = '↔ Kesim ' + fmt(snapped) + ' mm · ' + ang + '°';
       sceneApi.setCallouts(callouts);
       const posEl = document.getElementById('raf-pos');
       const rngEl = document.getElementById('raf-range');
       if(posEl) posEl.value = fmt(snapped);
       if(rngEl) rngEl.value = String(snapped);
       sceneApi.render();
      },
      onDragEnd: () => {
       if(Math.abs(state.markPos - state.targetLen) < 1e-4 && ctx && ctx.fx){
        ctx.fx.play('snap');
       }
       if(ctx) ctx.refresh();
      }
     });
    }

    // Baslangic & Orta: net parca ve kalan stok uzerinde canli mm popup'lari
    if(state.tier.liveMeasure && prev){
     callouts.push({
      pos: [x0 + (prev.net * S) / 2, benchY + h + 4.5, 22],
      title: 'Net ' + fmt(prev.net) + ' mm',
      sub: 'Hedef ' + fmt(state.targetLen) + ' mm',
      tone: Math.abs(prev.net - state.targetLen) < 1e-4 ? 'ok' : 'warn'
     });
     if(prev.after >= 0){
      const remCenter = x0 + (prev.net + state.kerf + prev.after / 2) * S;
      callouts.push({
       pos: [remCenter, benchY + h + 4.5, 22],
       title: 'Kalan ' + fmt(prev.after) + ' mm',
       sub: 'Fire / sonraki stok',
       tone: 'info'
      });
     }
    }

    // Yon oku (Baslangic ve Orta 1. kesimde fire tarafini gosterir)
    if(showArrows(state)){
     sceneApi.box(markX + 5.5, benchY + h + 6.5, 16, 7.5, 0.7, 1.2, sceneApi.mats.warn, stage);
     sceneApi.box(markX + 9.2, benchY + h + 6.5, 16, 2.2, 0.7, 3.6, sceneApi.mats.warn, stage);
    }
   }

   // Canli olcu cetveli + 3D teknik olcu oku (|◄────►|)
   if(state.tier.liveMeasure){
    sceneApi.box(x0 + (activeLen * S) / 2, benchY + 0.35, 31, activeLen * S, 0.5, 2.2, sceneApi.mats.ruler, stage);
    if(sceneApi.dimArrow){
     sceneApi.dimArrow([x0, benchY + 1.2, 34], [x0 + activeLen * S, benchY + 1.2, 34], 0xf6ce52, stage);
    }
   }
  }

  // Inceleme / biten parcalar rafi + yesil teslimat hedef bolgesi (arka z = -26)
  sceneApi.box(-22, benchY + 0.4, -26, 180, 0.8, 34, 0x1b262c, stage);
  // Yesil 3D Teslimat / Dogrulama Bolgesi (sag arka)
  sceneApi.box(98, benchY + 0.5, -24, 54, 0.9, 32, sceneApi.mats.ghost, stage);
  callouts.push({ pos: [98, benchY + 4, -24], title: 'Teslimat Alanı', sub: 'Parçayı buraya sürükle', tone: 'ok' });

  let cursorX = -104;
  state.pieces.forEach(p => {
   const pLen3d = Math.max(4, p.len * S);
   const px = p.status === 'dogrulandi' ? 98 : (cursorX + pLen3d / 2);
   const py = benchY + 0.8 + h / 2 + (p.status === 'dogrulandi' ? (p.id * 0.4) : 0);
   const pz = p.status === 'ayrildi' ? -42 : (p.status === 'dogrulandi' ? -24 : -22);
   const mat = p.status === 'dogrulandi' ? sceneApi.mats.oak : (p.status === 'ayrildi' ? sceneApi.mats.dark : sceneApi.mats.pine);
   const pGrp = new THREE.Group();
   pGrp.position.set(px, py, pz);
   sceneApi.box(0, 0, 0, pLen3d, h, 14, mat, pGrp);

   // Durum seridi
   const badgeMat = p.status === 'dogrulandi' ? sceneApi.mats.ok
    : (p.status === 'kisa' ? sceneApi.mats.bad
    : (p.status === 'uzun' ? sceneApi.mats.warn
    : (p.status === 'ayrildi' ? sceneApi.mats.darkMetal : sceneApi.mats.cutLine)));
   sceneApi.box(0, h / 2 + 0.25, 0, pLen3d, 0.35, 2.4, badgeMat, pGrp);
   stage.add(pGrp);

   // Kesilen parcayi tikla (olc) veya surukle (teslimat alanina / yeniden kesim tezgahina / artik rafina!)
   if(sceneApi.makeDraggable && p.status !== 'dogrulandi' && p.status !== 'ayrildi'){
    sceneApi.makeDraggable(pGrp, {
     id: 'raf-piece-' + p.id,
     plane: 'xz',
     planeConst: py,
     cursor: 'grab',
     onClick: () => {
      state.selectedPieceId = p.id;
      if(ctx){
       ctx.message('Parça #' + p.id + ' (' + fmt(p.len) + ' mm) ölçüm kumpasına alındı.', 'info');
       ctx.refresh();
      }
     },
     onDrag: worldPt => {
      pGrp.position.x = THREE.MathUtils.clamp(worldPt.x, -125, 125);
      pGrp.position.z = THREE.MathUtils.clamp(worldPt.z, -48, 36);
      sceneApi.render();
     },
     onDragEnd: worldPt => {
      state.selectedPieceId = p.id;
      if(!ctx) return;
      if(worldPt.x > 66 && worldPt.z < 0){
       // Yesil teslimat alanina suruklendi -> dogrula!
       const res = verifyPiece(state, p.id, 'uygun');
       if(res.ok && ctx.fx){ ctx.fx.snap([98, benchY + 1, -24]); ctx.fx.play('snap'); }
       ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
      }else if(worldPt.z > 2 && p.len > state.targetLen + EPS){
       // Uzun parca kesim tezgahina geri suruklendi -> yeniden kes!
       const res = startRecut(state, p.id);
       ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
      }else if(worldPt.z < -34 && p.len < state.targetLen - EPS){
       // Kisa parca arka artik rafina suruklendi -> ayir!
       const res = reclaimShort(state, p.id);
       ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
      }else{
       ctx.message('Parça #' + p.id + ': Doğrulamak için sağdaki yeşil Teslimat Alanına, uzunsa ön kesim tezgâhına sürükle.', 'info');
      }
      ctx.refresh();
     }
    });
   }

   // Secili parcada 3D olcum kumpasi/cetveli + olculen mm popup'i
   if(p.id === state.selectedPieceId){
    sceneApi.box(px, py + h / 2 + 1.1, pz + 8.5, pLen3d, 0.5, 1.8, sceneApi.mats.ruler, stage);
    sceneApi.box(px - pLen3d / 2, py + h / 2 + 1.1, pz + 4.5, 0.6, 2.2, 10, sceneApi.mats.ruler, stage);
    sceneApi.box(px + pLen3d / 2, py + h / 2 + 1.1, pz + 4.5, 0.6, 2.2, 10, sceneApi.mats.ruler, stage);
    const diff = Number((p.len - state.targetLen).toFixed(2));
    callouts.push({
     pos: [px, py + 5.5, pz],
     title: 'Parça #' + p.id + ' · ' + fmt(p.len) + ' mm · 90°',
     sub: Math.abs(diff) < 1e-4 ? '✓ Yeşil alana sürükle / Onayla' : (diff > 0 ? '⚠ +' + fmt(diff) + ' mm · Tezgâha sürükle' : '⚠ ' + fmt(diff) + ' mm kısa · Arkaya ayır'),
     tone: Math.abs(diff) < 1e-4 ? 'ok' : (diff > 0 ? 'warn' : 'err')
    });
   }
   if(p.status !== 'dogrulandi'){
    cursorX += pLen3d + 4;
    if(cursorX > 50) cursorX = -104;
   }
  });

  // Zor kademe (L3): stok disi hatali ornek parcasi sol on kosede
  if(state.faultySample && !state.faultySample.resolved){
   const fl = state.faultySample.len * S;
   sceneApi.box(-80, benchY + h / 2, -26, fl, h, 14, sceneApi.mats.bad, stage);
   sceneApi.box(-80, benchY + h + 0.9, -18, fl, 0.5, 1.8, sceneApi.mats.ruler, stage);
   callouts.push({
    pos: [-80, benchY + 6, -26],
    title: 'Örnek · ' + fmt(state.faultySample.len) + ' mm',
    sub: '⚠ Hedeften −' + fmt(state.kerf / 2) + ' mm kısa',
    tone: 'err'
   });
  }

  // Profesyonel kademe (L4): kuru prova onizlemesi (duvar raf dizilimi)
  if(state.levelIdx === 4 && state.proDryFit){
   const verified = state.pieces.filter(p => p.status === 'dogrulandi');
   verified.forEach((p, idx) => {
    sceneApi.box(-95 + idx * 48, benchY + 18 + (idx % 2) * 14, -46, 42, 1.6, 10, sceneApi.mats.ok, stage);
   });
  }

  sceneApi.setCallouts(callouts);
  sceneApi.render();
 }

 function renderPanel(state){
  const activeLen = getActiveStockLength(state);
  const prev = getCutPreview(state);
  const bal = checkBalance(state);
  const verifiedCount = state.pieces.filter(p => p.status === 'dogrulandi').length;
  const remainingNeed = Math.max(0, state.targetCount - verifiedCount);
  const maxPossibleFromMain = Math.floor(state.mainStock / (state.targetLen + state.kerf));
  const pendingPiece = state.pieces.find(p => p.status === 'bekliyor') || null;
  const pendingMatchingCount = state.pieces.filter(p => p.status === 'bekliyor' && Math.abs(p.len - state.targetLen) < EPS).length;
  const oversizedCount = state.pieces.filter(p => p.status === 'uzun' || (p.status === 'bekliyor' && p.len > state.targetLen + EPS)).length;
  const stockExhausted = remainingNeed > 0 && state.activeMode === 'main' && (maxPossibleFromMain + oversizedCount + pendingMatchingCount) < remainingNeed;

  let html = '<div class="tier-banner"><b>'+levels[state.levelIdx]+' · '+state.tier.help+'</b><span>Geçiş kanıtı: '+state.tier.proof+'</span></div>';

  // Zor kademe hatali ornek teshis bolumu
  if(state.faultySample && !state.faultySample.resolved){
   html += '<div class="box-alert">' +
    '<b>Hatalı Örnek İncelemesi (Stok Dışı)</b>' +
    '<p>Önceki operatörden kalan bir raf ölçüldü: <strong>'+fmt(state.faultySample.len)+' mm</strong> (Hedef: '+fmt(state.targetLen)+' mm, Testere izi: '+fmt(state.kerf)+' mm).</p>' +
    '<label>Hatanın kaynağı nedir?<select id="raf-diag">' +
     '<option value="">Seç…</option>' +
     '<option value="uzun">İşaret fazla ileride alınmış (parça uzun)</option>' +
     '<option value="orta">Testere çizgi ortasından geçmiş (−'+fmt(state.kerf/2)+' mm kısa)</option>' +
     '<option value="aci">Kesim açısı 60° bırakılmış</option>' +
    '</select></label>' +
    '<label>Yeniden işlem kararın:<select id="raf-dec">' +
     '<option value="">Seç…</option>' +
     '<option value="teslim">Fark küçük, raf olarak teslim et</option>' +
     '<option value="yeniden">Tezgâha alıp yeniden kes</option>' +
     '<option value="ayir">Kısa parça: uygun başka iş için ayır</option>' +
    '</select></label>' +
    '<button type="button" class="btn-primary" id="raf-resolve-sample">Teşhisi ve kararı onayla</button>' +
   '</div>';
  }

  // Stok ve denge gostergesi
  html += '<div class="metrics-grid">' +
   '<div><small>Aktif parça</small><strong>'+fmt(activeLen)+' mm</strong></div>' +
   '<div><small>Hedef raf</small><strong>'+verifiedCount+' / '+state.targetCount+' ('+fmt(state.targetLen)+' mm)</strong></div>' +
   '<div><small>Toplam iz</small><strong>'+fmt(state.kerfLoss)+' mm</strong></div>' +
   '<div><small>Kalan stok</small><strong>'+fmt(state.mainStock)+' mm</strong></div>' +
  '</div>';

  // Stok esitligi cubugu
  html += '<p class="balance-line">Denge: Başlangıç '+fmt(bal.initialStock)+' mm = Parçalar '+fmt(bal.piecesSum)+' + İz '+fmt(bal.kerfLoss) + (bal.trimWaste ? ' + Kırpıntı '+fmt(bal.trimWaste) : '') + ' + Kalan '+fmt(bal.mainStock)+' mm '+(bal.ok?'✓':'!')+'</p>';

  // Kesim formu (aktif stok varsa ve hala parca gerekiyorsa ya da yeniden kesimdeyse)
  if(!state.faultySample || state.faultySample.resolved){
   const modeTitle = state.activeMode === 'recut'
    ? 'Yeniden Kesim · Parça #'+state.recutPieceId+' ('+fmt(activeLen)+' mm)'
    : 'Kesim Tezgâhı · Sol Baş 0 mm · İz '+fmt(state.kerf)+' mm';

   html += '<div class="panel-block"><h3>'+modeTitle+'</h3>';
   if(state.activeMode === 'recut'){
    html += '<p class="muted">Fazla uzun parça tezgâhta. Net ölçüyü işaretleyip izi sağ (kırpıntı) tarafa yerleştir.</p>';
   }
   html += '<div class="quick-preset-row">' +
    '<button type="button" class="quick-preset-btn'+(Math.abs(Number(state.markPos)-state.targetLen)<EPS?' is-active':'')+'" id="raf-snap-target">🎯 Hedef: '+fmt(state.targetLen)+' mm</button>' +
    '<button type="button" class="quick-preset-btn'+(state.kerfSide==='sag'?' is-active':'')+'" id="raf-snap-sag">🎯 İz: Sağ (Fire)</button>' +
    '<button type="button" class="quick-preset-btn'+(Number(state.angle)===90?' is-active':'')+'" id="raf-snap-90">🎯 Açı: 90° Dik</button>' +
   '</div>' +
   '<div class="pair">' +
    '<label>Kesim işareti (mm)<input id="raf-pos" inputmode="decimal" value="'+fmt(state.markPos)+'"></label>' +
    '<label>İz konumu (kerf)<select id="raf-side">' +
     '<option value="">Seç…</option>' +
     '<option value="sol"'+(state.kerfSide==='sol'?' selected':'')+'>Sol (netten −'+fmt(state.kerf)+' mm)</option>' +
     '<option value="orta"'+(state.kerfSide==='orta'?' selected':'')+'>Çizgi ortası (−'+fmt(state.kerf/2)+' mm)</option>' +
     '<option value="sag"'+(state.kerfSide==='sag'?' selected':'')+'>Sağ (fire tarafı)</option>' +
    '</select></label>' +
   '</div>';

   const sliderMax = Math.max(10, Math.floor(activeLen));
   const sliderVal = Math.min(sliderMax, Math.max(10, Number(state.markPos) || 10));
   html += '<input type="range" id="raf-range" min="10" max="'+sliderMax+'" step="0.5" value="'+sliderVal+'">' +
    '<div class="nudge-row">' +
     '<button type="button" data-nudge="-5">−5 mm</button>' +
     '<button type="button" data-nudge="-1">−1 mm</button>' +
     '<button type="button" data-nudge="1">+1 mm</button>' +
     '<button type="button" data-nudge="5">+5 mm</button>' +
    '</div>';

   if(pendingPiece){
    html += '<div class="live-readout" style="border-color:#45b87d;background:#13261d;color:#d8fae7">✓ Kesilen <strong>Parça #' + pendingPiece.id + ' (' + fmt(pendingPiece.len) + ' mm)</strong> hazır. Sıradaki tek adım: aşağıdan <strong>Ölçümü onayla</strong>.</div>';
   }else if(state.tier.liveMeasure && prev){
    html += '<div class="live-readout">Önizleme: Net <b>'+fmt(prev.net)+' mm</b> · İz <b>'+fmt(prev.kerf)+' mm</b> · Kalan <b>'+fmt(prev.after)+' mm</b></div>';
   }else if(!state.tier.liveMeasure){
    html += '<div class="live-readout muted">Bu kademede canlı önizleme kapalı. İşareti ve iz yönünü teknik plandan belirle, kesim sonrası ölçüm aracıyla doğrula.</div>';
   }

   html += '<label>Kesim açısı<select id="raf-angle">' +
     '<option value="45"'+(Number(state.angle)===45?' selected':'')+'>45°</option>' +
     '<option value="90"'+(Number(state.angle)===90?' selected':'')+'>90° (Dik kesim)</option>' +
     '<option value="60"'+(Number(state.angle)===60?' selected':'')+'>60°</option>' +
    '</select></label>' +
    '<label class="chk"><input type="checkbox" id="raf-clamp"'+(state.clamped?' checked':'')+'> Parça destekli, referans ucu sol 0 dayamasında ve koruyucular hazır</label>' +
    '<div class="line">' +
     '<button type="button" class="btn-primary" id="raf-cut">'+(state.activeMode==='recut'?'Yeniden kesimi uygula':'Kesimi uygula')+'</button>' +
     (state.history && state.history.length ? '<button type="button" id="raf-undo">↩ Son kesimi geri al</button>' : '') +
     (state.activeMode==='recut'?'<button type="button" id="raf-cancel-recut">Ana stoğa dön</button>':'') +
    '</div></div>';
  }

  // Kesilen parcalar ve 3D olcum kontrolu
  html += '<div class="panel-block"><h3>Ölçüm ve Parça Listesi ('+state.pieces.length+')</h3>';
  if(!state.pieces.length){
   html += '<p class="muted">Henüz kesilen parça yok. İlk kesimi yaptıktan sonra her parçayı ölçüm aracıyla doğrula.</p>';
  }else{
   html += '<div class="piece-list">';
   state.pieces.forEach(p => {
    const sel = p.id === state.selectedPieceId ? ' is-selected' : '';
    const statusLabel = p.status === 'dogrulandi' ? '✓ Doğrulandı'
     : p.status === 'uzun' ? 'Fazla uzun'
     : p.status === 'kisa' ? 'Kısa'
     : p.status === 'ayrildi' ? 'Başka iş için ayrıldı'
     : 'Ölçüm bekliyor';
    html += '<div class="piece-row'+sel+'" data-piece-id="'+p.id+'">' +
     '<div><strong>Parça #'+p.id+'</strong> · <span>Ölçülen: '+fmt(p.len)+' mm</span><br><small>'+statusLabel+'</small></div>' +
     '<div class="piece-actions">';
    if(p.status === 'bekliyor'){
     html += '<button type="button" class="btn-sm" data-inspect="'+p.id+'">Ölç</button>';
    }else if(p.status === 'uzun'){
     html += '<button type="button" class="btn-sm" data-recut="'+p.id+'">Yeniden kes</button>';
     html += '<button type="button" class="btn-sm" data-reclaim="'+p.id+'">Ayır</button>';
    }else if(p.status === 'kisa'){
     html += '<button type="button" class="btn-sm" data-reclaim="'+p.id+'">Başka iş için ayır</button>';
    }
    html += '</div></div>';
   });
   html += '</div>';

   const selected = state.pieces.find(p => p.id === state.selectedPieceId);
   if(selected && selected.status === 'bekliyor'){
    html += '<div class="measure-box">' +
     '<b>3D Ölçüm Aracı · Parça #'+selected.id+'</b>' +
     '<p>Cetvel okuması: <strong>'+fmt(selected.len)+' mm</strong> (Hedef: '+fmt(state.targetLen)+' mm)</p>' +
     '<div class="line">' +
      '<button type="button" class="btn-ok" data-judge="uygun">Hedefe uygun (Onayla)</button>' +
      '<button type="button" data-judge="uzun">Fazla uzun</button>' +
      '<button type="button" data-judge="kisa">Kısa</button>' +
     '</div></div>';
   }
  }
  html += '</div>';

  // Stok tukendiyse net bilgi ve yeni stok secenegi
  if(stockExhausted){
   html += '<div class="box-alert">' +
    '<b>Kalan Stok Yetersiz</b>' +
    '<p>Kalan '+fmt(state.mainStock)+' mm stokla eksik '+remainingNeed+' adet '+fmt(state.targetLen)+' mm raf çıkarılamaz (gereken: '+fmt(remainingNeed*(state.targetLen+state.kerf))+' mm). Fire yönetimini tekrarlamak için yeni stok al.</p>' +
    '<button type="button" id="raf-reset-stock">Yeni stok ile baştan başla</button>' +
   '</div>';
  }

  // Profesyonel kademe (L4): kuru prova ve rapor
  if(state.levelIdx === 4 && verifiedCount === state.targetCount){
   html += '<div class="panel-block"><h3>Profesyonel Rapor ve Kuru Prova</h3>' +
    '<label class="chk"><input type="checkbox" id="raf-pro-dry"'+(state.proDryFit?' checked':'')+'> 5 rafın boy eşleşmesini ve duvar konsol hizasını kuru provada doğruladım</label>' +
    '<label class="chk"><input type="checkbox" id="raf-pro-rep"'+(state.proReportConfirmed?' checked':'')+'> Sipariş föyü dengesini ('+fmt(state.targetCount*state.targetLen)+' net + '+fmt(state.kerfLoss)+' iz + '+fmt(state.mainStock)+' kalan = '+fmt(state.initialStock)+' mm) raporladım</label>' +
   '</div>';
  }

  // Tamamlama dugmesi
  const ready = canComplete(state);
  html += '<div class="panel-finish">' +
   '<button type="button" class="btn-primary btn-full" id="raf-complete"'+(ready?'':' disabled')+'>' +
   (ready ? '3D Ölçüm ve Üretimi Tamamla → Sonuç' : 'Tüm rafları ('+verifiedCount+'/'+state.targetCount+') doğrulamadan tamamlanamaz') +
   '</button></div>';

  return html;
 }

 function bindPanel(panelEl, state, ctx){
  const parseNum = str => {
   const cleaned = String(str || '').trim().replace(',', '.');
   return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : NaN;
  };

  const posInput = panelEl.querySelector('#raf-pos');
  const rangeInput = panelEl.querySelector('#raf-range');
  const sideSelect = panelEl.querySelector('#raf-side');
  const angleSelect = panelEl.querySelector('#raf-angle');
  const clampInput = panelEl.querySelector('#raf-clamp');

  if(posInput){
   posInput.addEventListener('input', () => {
    const v = parseNum(posInput.value);
    if(Number.isFinite(v)){
     state.markPos = v;
     if(rangeInput) rangeInput.value = String(Math.min(Number(rangeInput.max), Math.max(Number(rangeInput.min), v)));
     ctx.redraw3D();
     const live = panelEl.querySelector('.live-readout');
     const prev = getCutPreview(state);
     if(live && state.tier.liveMeasure && prev){
      live.innerHTML = 'Önizleme: Net <b>'+fmt(prev.net)+' mm</b> · İz <b>'+fmt(prev.kerf)+' mm</b> · Kalan <b>'+fmt(prev.after)+' mm</b>';
     }
    }
   });
  }
  if(rangeInput){
   rangeInput.addEventListener('input', () => {
    state.markPos = Number(rangeInput.value);
    if(posInput) posInput.value = fmt(state.markPos);
    ctx.redraw3D();
    const live = panelEl.querySelector('.live-readout');
    const prev = getCutPreview(state);
    if(live && state.tier.liveMeasure && prev){
     live.innerHTML = 'Önizleme: Net <b>'+fmt(prev.net)+' mm</b> · İz <b>'+fmt(prev.kerf)+' mm</b> · Kalan <b>'+fmt(prev.after)+' mm</b>';
    }
   });
  }
  panelEl.querySelectorAll('[data-nudge]').forEach(btn => {
   btn.addEventListener('click', () => {
    const d = Number(btn.dataset.nudge);
    const maxLen = Math.max(10, getActiveStockLength(state));
    state.markPos = Math.max(1, Math.min(maxLen, Number(((Number(state.markPos) || 0) + d).toFixed(2))));
    ctx.refresh();
   });
  });
  if(sideSelect){
   sideSelect.addEventListener('change', () => {
    state.kerfSide = sideSelect.value;
    ctx.refresh();
   });
  }
  if(angleSelect){
   angleSelect.addEventListener('change', () => {
    state.angle = Number(angleSelect.value);
    ctx.redraw3D();
   });
  }
  const snapT = panelEl.querySelector('#raf-snap-target');
  const snapS = panelEl.querySelector('#raf-snap-sag');
  const snap90 = panelEl.querySelector('#raf-snap-90');
  if(snapT) snapT.addEventListener('click', () => { state.markPos = state.targetLen; ctx.refresh(); });
  if(snapS) snapS.addEventListener('click', () => { state.kerfSide = 'sag'; ctx.refresh(); });
  if(snap90) snap90.addEventListener('click', () => { state.angle = 90; ctx.refresh(); });

  if(clampInput){
   clampInput.addEventListener('change', () => {
    state.clamped = clampInput.checked;
    ctx.refresh();
   });
  }

  const cutBtn = panelEl.querySelector('#raf-cut');
  if(cutBtn){
   cutBtn.addEventListener('click', () => {
    if(state.isCutting) return;
    if(posInput){
     const parsed = parseNum(posInput.value);
     state.markPos = Number.isFinite(parsed) ? parsed : NaN;
    }
    const activeLen = getActiveStockLength(state);
    const prev = getCutPreview(state);
    const isValid = !(state.faultySample && !state.faultySample.resolved) &&
     state.clamped && Number(state.angle) === 90 && !!state.kerfSide &&
     Number.isFinite(Number(state.markPos)) && Number(state.markPos) > 0 &&
     prev && prev.net > 0 && prev.after >= -EPS;

    if(!isValid || !ctx.fx || !ctx.fx.sawPass){
     const res = executeCut(state);
     if(res.ok && ctx.fx){
      ctx.fx.play('cut');
      ctx.fx.sawdust([0, 82, 16], 22);
     }
     ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
     ctx.refresh();
     return;
    }

    // Ortak kesim motoru (TALAS.kesimMotoru): temas-tabanlı kesim + azaltılmış harekette statik önizleme
    const x0 = -Math.min(132, (Math.max(activeLen, state.targetLen) * S) / 2);
    const bladeCenterX = x0 + (prev.net + state.kerf / 2) * S;
    state.isCutting = true;
    cutBtn.disabled = true;
    cutBtn.setAttribute('aria-busy', 'true');
    cutBtn.textContent = '🪚 Kesiliyor…';
    const finishCut = () => {
     state.isCutting = false;
     const res = executeCut(state);
     ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
     ctx.refresh();
    };
    if(window.TALAS && window.TALAS.kesimMotoru){
     window.TALAS.kesimMotoru.runCut({
      stockMm: activeLen,
      netMm: prev.net,
      kerfMm: prev.kerf,
      cutX: bladeCenterX,
      cutY: 81,
      z1: 2,
      z2: 30,
      woodZMin: 5,
      woodZMax: 27,
      angle: state.angle,
      fx: ctx.fx,
      durationMs: 560,
      onComplete: finishCut
     });
    }else{
     ctx.fx.play('cut');
     ctx.fx.sawPass(bladeCenterX, 81, 2, 30, state.angle, 5, 27);
     setTimeout(finishCut, 560);
    }
   });
  }

  const undoBtn = panelEl.querySelector('#raf-undo');
  if(undoBtn){
   undoBtn.addEventListener('click', () => {
    const res = undoLast(state);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'info' : 'err');
    ctx.refresh();
   });
  }

  const cancelRecut = panelEl.querySelector('#raf-cancel-recut');
  if(cancelRecut){
   cancelRecut.addEventListener('click', () => {
    state.activeMode = 'main';
    state.recutPieceId = null;
    ctx.message('Ana stoğa dönüldü.', 'info');
    ctx.refresh();
   });
  }

  const resolveBtn = panelEl.querySelector('#raf-resolve-sample');
  if(resolveBtn){
   resolveBtn.addEventListener('click', () => {
    const d = panelEl.querySelector('#raf-diag').value;
    const dec = panelEl.querySelector('#raf-dec').value;
    const res = resolveFaultySample(state, d, dec);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  }

  panelEl.querySelectorAll('[data-inspect]').forEach(btn => {
   btn.addEventListener('click', () => {
    state.selectedPieceId = Number(btn.dataset.inspect);
    ctx.message('Parça #'+state.selectedPieceId+' 3D ölçüm aracına alındı.', 'info');
    ctx.refresh();
   });
  });

  panelEl.querySelectorAll('[data-judge]').forEach(btn => {
   btn.addEventListener('click', () => {
    const res = verifyPiece(state, state.selectedPieceId, btn.dataset.judge);
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  });

  panelEl.querySelectorAll('[data-recut]').forEach(btn => {
   btn.addEventListener('click', () => {
    const res = startRecut(state, Number(btn.dataset.recut));
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  });

  panelEl.querySelectorAll('[data-reclaim]').forEach(btn => {
   btn.addEventListener('click', () => {
    const res = reclaimShort(state, Number(btn.dataset.reclaim));
    ctx.message(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
    ctx.refresh();
   });
  });

  const resetBtn = panelEl.querySelector('#raf-reset-stock');
  if(resetBtn){
   resetBtn.addEventListener('click', () => {
    ctx.resetSession();
   });
  }

  const proDry = panelEl.querySelector('#raf-pro-dry');
  if(proDry) proDry.addEventListener('change', () => { state.proDryFit = proDry.checked; ctx.refresh(); });
  const proRep = panelEl.querySelector('#raf-pro-rep');
  if(proRep) proRep.addEventListener('change', () => { state.proReportConfirmed = proRep.checked; ctx.refresh(); });

  const completeBtn = panelEl.querySelector('#raf-complete');
  if(completeBtn){
   completeBtn.addEventListener('click', () => {
    if(!canComplete(state)){
     ctx.message('Tüm raflar doğrulanmadan ve stok dengesi sağlanmadan bölüm tamamlanamaz.', 'err');
     return;
    }
    const bal = checkBalance(state);
    ctx.complete(
     state.targetCount+' adet '+fmt(state.targetLen)+' mm raf doğrulandı · Toplam iz '+fmt(bal.kerfLoss)+' mm · Kalan stok '+fmt(bal.mainStock)+' mm · Düzeltme '+state.attempts
    );
   });
  }
 }

 return {
  createSession,
  getActiveStockLength,
  getCutPreview,
  checkBalance,
  executeCut,
  undoLast,
  verifyPiece,
  startRecut,
  reclaimShort,
  resolveFaultySample,
  canComplete,
  getCameraPreset,
  getStatusLine,
  render3D,
  renderPanel,
  bindPanel
 };
})();
