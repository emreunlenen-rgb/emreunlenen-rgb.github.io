window.TALAS = window.TALAS || {};
window.TALAS.pdf = window.TALAS.pdf || {};

window.TALAS.pdf.studyo = (function(){
 const sentetik = window.TALAS.pdf.sentetik;
 const okuyucu = window.TALAS.pdf.okuyucu;
 const ayristirici = window.TALAS.pdf.ayristirici;
 const olcuM = window.TALAS.pdf.olcuMotoru;
 const sureM = window.TALAS.pdf.sureMotoru;
 const kayitP = window.TALAS.pdf.projeKayit;

 let hostEl = null;
 let sheetEl = null;
 let activeScene = null;
 let swTimer = null;

 // Aktif calisma durumu (her yeni belge yeni projectId uretir, oncekileri degistirmez)
 let project = null;
 let activeTab = 'yukle'; // yukle | incele | planla | prova | degerlendir
 let currentPageNo = 1;
 let highlightBox = null; // { page, bbox, label }
 let drawRegionMode = false;
 let drawStart = null;
 let queueStatus = '';
 let queueProgress = 0;
 let queueBusy = false;
 let showProvaGuide = false; // kisa kilavuz acik/kapali — durum korunur!
 let activeScenario = 'tipik';
 let selectedProvaPart = '';
 let statusMsg = '';
 let statusType = 'info';
 let photoScan = null; // { imgSrc, fileName, modelId, isDemo, analyzedAt }

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 }

 function fmt(n){
  if(n === null || n === undefined || !Number.isFinite(Number(n))) return 'Bilinmiyor';
  const v = Number(n);
  return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2))).replace('.', ',');
 }

 function destroyScene(){
  if(activeScene){
   activeScene.dispose();
   activeScene = null;
  }
 }

 function stopSwTimer(){
  if(swTimer){
   clearInterval(swTimer);
   swTimer = null;
  }
 }

 function setMsg(text, type){
  statusMsg = text || '';
  statusType = type || 'info';
  const el = document.getElementById('pdf-msg');
  if(el){
   el.textContent = statusMsg;
   el.className = 'pdf-msg' + (statusMsg ? ' is-' + statusType : '');
  }
 }

 function computeSchedules(){
  if(!project || !project.model) return null;
  const kmSteps = sureM.buildShelfSteps(project.model, 'kutu_montaji');
  const suSteps = sureM.buildShelfSteps(project.model, 'sifirdan_uretim');
  const wc = project.workerCount || 1;
  const eqFactor = window.TALAS.ekipman ? window.TALAS.ekipman.getTimeFactor() : 1;
  project.sureKarsilastirma = {
   kutuSteps: kmSteps,
   sifirdanSteps: suSteps,
   equipFactor: eqFactor,
   kutu: sureM.runAllScenarios(kmSteps, wc, 1),
   sifirdan: sureM.runAllScenarios(suSteps, wc, eqFactor)
  };
  return project.sureKarsilastirma;
 }

 function buildProvaSteps(){
  if(!project || !project.model) return [];
  const mode = project.activeMode || 'kutu_montaji';
  const m = project.model.measurements;
  const rafBoy = m.raf_net_en.value !== null ? fmt(m.raf_net_en.value) + ' mm' : 'belirsiz (soyut)';
  const kal = m.panel_kalinlik.value !== null ? fmt(m.panel_kalinlik.value) + ' mm' : 'belirsiz';

  if(mode === 'kutu_montaji'){
   return [
    { id: 'p-km-1', ad: 'Parça eşleştirme', targetPart: 'P01', origin: 'belge', tool: 'Kontrol listesi', ref: 'P01 iç yüzleri', caution: 'Tekrarlanan çizimleri yeni stok sanma.', success: '2× P01, ' + (m.raf_adet.value || 3) + '× P02 hazır.' },
    { id: 'p-km-2', ad: 'Kavelaları tak', targetPart: 'P02', origin: 'belge', tool: 'Lastik tokmak', ref: 'P02 uç yüzleri (' + rafBoy + ')', caution: 'Ø8 kavelayı dik oturt.', success: 'Kavelalar yarıya kadar oturdu.' },
    { id: 'p-km-3', ad: 'Rafları birleştir', targetPart: 'P02', origin: 'belge', tool: 'Alyan / tornavida', ref: 'Dış en ' + fmt(m.dis_en.value) + ' mm · ' + kal, caution: 'Gönye sonrası sık.', success: 'P02 raflar araya boşluksuz oturdu.' },
    { id: 'p-km-4', ad: 'Güvenlik: Duvara sabitle', targetPart: 'G01', origin: 'belge', tool: 'Su terazisi, L-braket', ref: 'Üst arka köşeler', caution: 'Duvar sabitleme atlanamaz!', success: 'G01 L-braketler sabitlendi.' }
   ];
  }

  return [
   { id: 'p-su-1', ad: 'Panel kesimi (kerf)', targetPart: 'P02', origin: 'simulasyon_onerisi', tool: 'Testere', ref: 'Sol 0 · P02 ' + rafBoy + ' · iz 3 mm', caution: 'İzi fire tarafında bırak.', success: 'P01 ve P02 net boyda kesildi.' },
   { id: 'p-su-2', ad: 'Kenar bandı & zımpara', targetPart: 'P01', origin: 'simulasyon_onerisi', tool: 'Kenar bandı, zımpara', ref: 'Ön görünür kenarlar', caution: 'Taşmayı temizle.', success: 'Ön kenarlar pürüzsüz.' },
   { id: 'p-su-3', ad: 'Kör delik delme', targetPart: 'P01', origin: 'simulasyon_onerisi', tool: 'Dik kılavuz, stoper', ref: 'İç yüz / ' + (m.delik_derinligi.value ? fmt(m.delik_derinligi.value) + ' mm' : 'soyut prova'), caution: 'Doğrulanmamış derinlikte kesim yapma.', success: 'İki yüz eş merkezli delindi.', needsUnknownFallback: m.delik_derinligi.sourceType === 'bilinmiyor' },
   { id: 'p-su-4', ad: 'Kuru prova & gönye', targetPart: 'P02', origin: 'simulasyon_onerisi', tool: 'Gönye, metre', ref: 'AC = BD · 90°', caution: 'Tutkal öncesi omuzları gör.', success: 'Çaprazlar eşit, düzlem 0 mm.' },
   { id: 'p-su-5', ad: 'Montaj, kür & duvar sabitleme', targetPart: 'G01', origin: 'belge', tool: 'Mengene, L-braket', ref: 'Föydeki kür süresi', caution: 'Kür süresini kısaltma, G01’i atlama!', success: 'Gövde sabitlendi.' }
  ];
 }

 async function loadSynthetic(synthId, autoAdvanceTab){
  const doc = sentetik.createSyntheticDoc(synthId);
  return ingestDocument(doc, autoAdvanceTab);
 }

 async function loadUserFile(file){
  queueBusy = true;
  queueStatus = 'Belge açılıyor…';
  queueProgress = 0.1;
  render();
  try{
   const doc = await okuyucu.loadFile(file, (p, msg) => {
    queueProgress = p * 0.5;
    queueStatus = msg;
    updateQueueBar();
   });
   return await ingestDocument(doc, 'incele');
  }catch(err){
   queueBusy = false;
   if(String(err && err.message) === 'PDF_CANCELLED'){
    setMsg('Belge yükleme iptal edildi.', 'info');
   }else{
    setMsg('Belge açılamadı: ' + (err && err.message ? err.message : 'Bilinmeyen hata'), 'err');
   }
   render();
   return null;
  }
 }

 async function ingestDocument(doc, targetTab){
  queueBusy = true;
  queueStatus = 'Sayfa kuyruğu işleniyor…';
  queueProgress = 0.2;
  if(hostEl) render();

  const qRes = await okuyucu.runPageQueue(doc, (msg, p) => {
   queueStatus = msg;
   queueProgress = p;
   updateQueueBar();
  });
  queueBusy = false;
  if(qRes.cancelled){
   setMsg('Tarama kullanıcı tarafından iptal edildi.', 'info');
   if(hostEl) render();
   return null;
  }

  const analysis = ayristirici.analyzeDocument(doc);
  const model = olcuM.createFromAnalysis(doc, analysis);

  // Yeni belge YENI benzersiz kimlik ile yeni proje olusturur; onceki projeleri degistirmez!
  project = {
   projectId: 'proj-' + Date.now() + '-' + Math.floor(Math.random() * 900 + 100),
   createdAt: new Date().toISOString(),
   doc,
   analysis,
   model,
   activeMode: 'kutu_montaji',
   workerCount: 1,
   provaState: { stepIdx: 0, completedSteps: [], exploded: 0.35, attempts: 0, abstractUsed: [] },
   stopwatch: sureM.createStopwatch()
  };
  computeSchedules();
  kayitP.saveProject(project);

  currentPageNo = 1;
  highlightBox = null;
  showProvaGuide = false;
  if(targetTab) activeTab = targetTab;
  setMsg('Belge incelendi: "' + model.title + '" yeni proje olarak kaydedildi (' + project.projectId + ').', 'ok');
  if(hostEl) render();
  return project;
 }

 function openSavedProject(projectId){
  const saved = kayitP.getProject(projectId);
  if(!saved) return false;
  hydrateSavedProject(saved);
  activeTab = 'planla';
  setMsg('Kayıtlı proje yüklendi: ' + project.model.title + ' (tüm düzeltmeler ve ölçü kaynakları korundu).', 'ok');
  if(hostEl) render();
  return true;
 }

 function hydrateSavedProject(saved){
  // Kaydedilmis projede kanvaslari metin/kanit verisinden yeniden olustur
  if(saved.doc && Array.isArray(saved.doc.pages)){
   saved.doc.pages.forEach(pg => {
    if(!pg.canvas){
     const c = document.createElement('canvas');
     c.width = pg.width || 720; c.height = pg.height || 520;
     const g = c.getContext('2d');
     g.fillStyle = '#fffdf7'; g.fillRect(0, 0, c.width, c.height);
     g.strokeStyle = '#c2c8b9'; g.strokeRect(10, 10, c.width - 20, c.height - 20);
     g.fillStyle = '#193830'; g.fillRect(10, 10, c.width - 20, 42);
     g.fillStyle = '#fff'; g.font = 'bold 15px Georgia';
     g.fillText((saved.doc.title || 'Proje') + ' · Sayfa ' + pg.pageNumber, 22, 36);
     g.fillStyle = '#193830'; g.font = '13px monospace';
     const allB = (pg.textBlocks || []).concat(pg.ocrBlocks || []);
     allB.slice(0, 16).forEach((b, idx) => g.fillText(String(b.text || '').slice(0, 78), 24, 78 + idx * 24));
     pg.canvas = c;
    }
   });
  }
  const sw = sureM.createStopwatch();
  sw.logs = Array.isArray(saved.stopwatchLogs) ? saved.stopwatchLogs.slice() : [];
  project = {
   projectId: saved.projectId,
   createdAt: saved.createdAt,
   doc: saved.doc,
   analysis: saved.analysis || { findings: [], parts: [], hardware: [], conflicts: [], bomChecks: [], steps: [], safetyItems: [], visualRelations: [], unreadableRegions: [] },
   model: olcuM.recalculate(saved.model),
   activeMode: saved.activeMode || 'kutu_montaji',
   workerCount: saved.workerCount || 1,
   provaState: Object.assign({ stepIdx: 0, completedSteps: [], exploded: 0.35, attempts: 0, abstractUsed: [] }, saved.provaState || {}),
   stopwatch: sw
  };
  computeSchedules();
  currentPageNo = 1;
  highlightBox = null;
  showProvaGuide = false;
 }

 function updateQueueBar(){
  const txt = document.getElementById('pdf-queue-txt');
  const prg = document.getElementById('pdf-queue-prg');
  if(txt) txt.textContent = queueStatus;
  if(prg) prg.value = Math.round(queueProgress * 100);
 }

 // Sol sayfa kanvasini (vurgulanan kutular + kullanici cizimli bolgelerle) ciz
 function drawEvidenceCanvas(){
  const canvas = document.getElementById('pdf-page-canvas');
  if(!canvas || !project || !project.doc) return;
  const pg = project.doc.pages.find(p => p.pageNumber === currentPageNo) || project.doc.pages[0];
  if(!pg) return;
  const W = pg.width || 720, H = pg.height || 520;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  if(pg.canvas) g.drawImage(pg.canvas, 0, 0, W, H);

  // Okunamayan alanlar
  (pg.unreadableRegions || []).forEach(r => {
   const [x, y, w, h] = r.bbox || [0.08, 0.12, 0.84, 0.72];
   g.strokeStyle = '#c94a27'; g.setLineDash([6, 4]); g.lineWidth = 2;
   g.strokeRect(x * W, y * H, w * W, h * H);
   g.setLineDash([]);
  });

  // Gorsel iliski ve kullanici bolgeleri
  (pg.visualElements || []).forEach(ve => {
   const [x, y, w, h] = ve.bbox || [0.1, 0.1, 0.2, 0.2];
   g.strokeStyle = ve.type === 'guvenlik' ? '#a32c19' : '#32735e';
   g.lineWidth = 2;
   g.strokeRect(x * W, y * H, w * W, h * H);
  });

  (project.model.userRegions || []).filter(r => r.page === pg.pageNumber).forEach(r => {
   const [x, y, w, h] = r.bbox;
   g.fillStyle = 'rgba(50,115,94,0.16)';
   g.fillRect(x * W, y * H, w * W, h * H);
   g.strokeStyle = '#1f6f4f'; g.lineWidth = 2.5;
   g.strokeRect(x * W, y * H, w * W, h * H);
   g.fillStyle = '#193830'; g.font = 'bold 12px monospace';
   g.fillText(r.label, x * W + 4, Math.max(14, y * H - 4));
  });

  // Secilen parca veya adimin vurgusu
  if(highlightBox && highlightBox.page === pg.pageNumber && highlightBox.bbox){
   const [x, y, w, h] = highlightBox.bbox;
   g.fillStyle = 'rgba(245, 188, 85, 0.34)';
   g.fillRect(x * W, y * H, w * W, h * H);
   g.strokeStyle = '#d94826'; g.lineWidth = 3.5;
   g.strokeRect(x * W, y * H, w * W, h * H);
   if(highlightBox.label){
    g.fillStyle = '#d94826';
    g.fillRect(x * W, Math.max(0, y * H - 20), Math.min(W - x * W, 220), 20);
    g.fillStyle = '#fff'; g.font = 'bold 11px monospace';
    g.fillText(highlightBox.label.slice(0, 32), x * W + 5, Math.max(14, y * H - 6));
   }
  }
 }

 // 3D Surukle-Birlestir iki yan panelli raf provasi sahnesi
 function renderProva3D(){
  if(!activeScene || !project || !project.model) return;
  activeScene.clearStage();
  const m = project.model.measurements;
  const disEn = m.dis_en.value || 800;
  const disBoy = m.dis_boy.value || 900;
  const der = m.derinlik.value || 280;
  const kal = m.panel_kalinlik.value || 18;
  const rafAdet = Math.max(1, m.raf_adet.value || 3);
  const rafBoy = m.raf_net_en.value || Math.max(200, disEn - 2 * kal - 2);
  const isDimensionless = m.dis_en.value === null || m.panel_kalinlik.value === null;

  if(!activeScene.webgl){
   activeScene.setFallbackInfo(
    '3D Raf Provası (' + (isDimensionless ? 'Boyutsuz Eğitim Modeli' : fmt(disEn) + '×' + fmt(disBoy) + '×' + fmt(der) + ' mm') + ')\n' +
    'Panel kalınlığı: ' + fmt(kal) + ' mm | Raf net boyu: ' + fmt(rafBoy) + ' mm | Adet: ' + rafAdet
   );
   return;
  }

  const stage = activeScene.stage;
  const S = 0.1; // 10 mm = 1 birim
  const benchY = 80;
  const W = disEn * S;
  const H = disBoy * S;
  const D = der * S;
  const T = Math.max(1.2, kal * S);
  const shelfW = Math.max(10, rafBoy * S);
  const exp = (project.provaState.exploded || 0) * 24;
  const steps = buildProvaSteps();
  const ps = project.provaState;
  const curIdx = Math.min(ps.stepIdx, steps.length - 1);
  const curStep = steps[curIdx];
  const targetCode = curStep ? curStep.targetPart : '';

  const placedCodes = new Set(
   steps.filter(st => ps.completedSteps.includes(st.id)).map(st => st.targetPart)
  );
  const sidePlaced = placedCodes.has('P01');
  const shelfPlaced = placedCodes.has('P02');
  const guvPlaced = placedCodes.has('G01');

  // Merkezde yari saydam hedef hayalet plan (nereye suruklenecegini gosterir!)
  if(!sidePlaced){
   activeScene.box(-W / 2 + T / 2, benchY + H / 2, 0, T, H, D, targetCode === 'P01' ? activeScene.mats.ghostTarget : activeScene.mats.ghost, stage);
   activeScene.box(W / 2 - T / 2, benchY + H / 2, 0, T, H, D, targetCode === 'P01' ? activeScene.mats.ghostTarget : activeScene.mats.ghost, stage);
  }
  if(!shelfPlaced){
   for(let i = 0; i < rafAdet; i++){
    const frac = rafAdet === 1 ? 0.5 : (0.14 + (i / (rafAdet - 1)) * 0.72);
    activeScene.box(0, benchY + H * frac, 0, shelfW, T, D - 0.6, targetCode === 'P02' ? activeScene.mats.ghostTarget : activeScene.mats.ghost, stage);
   }
  }
  if(!guvPlaced){
   for(const sx of [-1, 1]){
    activeScene.box(sx * (W / 2 - T - 2), benchY + H - 4, -D / 2, 4, 6, 5, targetCode === 'G01' ? activeScene.mats.ghostTarget : activeScene.mats.ghost, stage);
   }
  }

  function completeByDrag(partCode){
   if(!curStep) return;
   if(curStep.targetPart !== partCode){
    ps.attempts++;
    if(window.TALAS.ses) window.TALAS.ses.play('err');
    setMsg('Önce sıradaki parça (' + curStep.targetPart + ') yerine sürüklenmeli! Sen ' + partCode + ' parçasını sürükledin.', 'err');
    render();
    return;
   }
   if(!ps.completedSteps.includes(curStep.id)) ps.completedSteps.push(curStep.id);
   if(ps.stepIdx < steps.length - 1) ps.stepIdx++;
   selectedProvaPart = '';
   kayitP.saveProject(project);
   if(window.TALAS.ses) window.TALAS.ses.play('snap');
   if(activeScene) activeScene.pulseSnap([0, benchY + 2, 0]);
   setMsg('✓ ' + partCode + ' yerine oturdu — "' + curStep.ad + '" tamamlandı!', 'ok');
   render();
  }

  // 1) YP-01 Yan Paneller grubu (yerlesmediyse sol tarafta suruklenebilir bekler!)
  const sideGrp = new THREE.Group();
  const sideStartX = sidePlaced ? 0 : -(W * 0.65 + 24);
  sideGrp.position.set(sideStartX, 0, 0);
  const matSide = isDimensionless ? activeScene.mats.ghost : activeScene.mats.oak;
  activeScene.box(-W / 2 + T / 2 - (sidePlaced ? exp : 0), benchY + H / 2, 0, T, H, D, matSide, sideGrp);
  activeScene.box(W / 2 - T / 2 + (sidePlaced ? exp : 0), benchY + H / 2, 0, T, H, D, matSide, sideGrp);
  stage.add(sideGrp);

  if(!sidePlaced && activeScene.makeDraggable){
   activeScene.makeDraggable(sideGrp, {
    id: 'pdf-drag-P01',
    plane: 'xz',
    planeConst: benchY + H / 2,
    cursor: 'grab',
    onDrag: (worldPt, delta) => {
     sideGrp.position.x = THREE.MathUtils.clamp(sideGrp.position.x + delta.x, -110, 40);
     sideGrp.position.z = THREE.MathUtils.clamp(sideGrp.position.z + delta.z, -35, 45);
     activeScene.render();
    },
    onDragEnd: () => {
     const dist = Math.hypot(sideGrp.position.x, sideGrp.position.z);
     if(dist < 38) completeByDrag('P01');
     else{
      sideGrp.position.set(sideStartX, 0, 0);
      setMsg('P01 Yan Panelleri hayalet hedefe sürükle.', 'info');
      activeScene.render();
     }
    }
   });
  }

  // 2) RF-01 Raflar + Kavelalar grubu (yerlesmediyse on tarafta suruklenebilir bekler!)
  const shelfGrp = new THREE.Group();
  const shelfStartZ = shelfPlaced ? 0 : (D * 1.15 + 26);
  shelfGrp.position.set(0, 0, shelfStartZ);
  const matShelf = isDimensionless ? activeScene.mats.ghost : activeScene.mats.pine;
  for(let i = 0; i < rafAdet; i++){
   const frac = rafAdet === 1 ? 0.5 : (0.14 + (i / (rafAdet - 1)) * 0.72);
   const y = benchY + H * frac;
   const zOff = shelfPlaced ? (exp * 0.35 * (i % 2 === 0 ? 1 : -0.4)) : 0;
   activeScene.box(0, y, zOff, shelfW, T, D - 0.6, matShelf, shelfGrp);
   for(const sx of [-1, 1]){
    for(const sz of [-D * 0.28, D * 0.28]){
     const pin = activeScene.cyl(sx * (shelfW / 2 + (shelfPlaced ? exp * 0.3 : 1.5)), y, zOff + sz, 0.45, 0.45, 4.0, activeScene.mats.birch, shelfGrp, 12);
     pin.rotation.z = Math.PI / 2;
    }
   }
  }
  stage.add(shelfGrp);

  if(!shelfPlaced && activeScene.makeDraggable){
   activeScene.makeDraggable(shelfGrp, {
    id: 'pdf-drag-P02',
    plane: 'xz',
    planeConst: benchY + H * 0.5,
    cursor: 'grab',
    onDrag: (worldPt, delta) => {
     shelfGrp.position.x = THREE.MathUtils.clamp(shelfGrp.position.x + delta.x, -60, 60);
     shelfGrp.position.z = THREE.MathUtils.clamp(shelfGrp.position.z + delta.z, -25, 75);
     activeScene.render();
    },
    onDragEnd: () => {
     const dist = Math.hypot(shelfGrp.position.x, shelfGrp.position.z);
     if(dist < 38) completeByDrag('P02');
     else{
      shelfGrp.position.set(0, 0, shelfStartZ);
      setMsg('P02 Rafları araya sürükle.', 'info');
      activeScene.render();
     }
    }
   });
  }

  // 3) GUV-01 Duvar Sabitleme L-Braketleri grubu (yerlesmediyse sag tarafta suruklenebilir bekler!)
  const guvGrp = new THREE.Group();
  const guvStartX = guvPlaced ? 0 : (W * 0.6 + 26);
  guvGrp.position.set(guvStartX, 0, 0);
  const matGuv = guvPlaced ? activeScene.mats.ok : activeScene.mats.bad;
  for(const sx of [-1, 1]){
   const bx = sx * (W / 2 - T - 2 + (guvPlaced ? exp * 0.4 : 0));
   activeScene.box(bx, benchY + H - 5, -D / 2 - 1.5, 3.6, 6.2, 1.5, matGuv, guvGrp);
   activeScene.box(bx, benchY + H - 2.0, -D / 2 + 2.0, 3.6, 1.5, 6.2, matGuv, guvGrp);
  }
  stage.add(guvGrp);

  if(!guvPlaced && activeScene.makeDraggable){
   activeScene.makeDraggable(guvGrp, {
    id: 'pdf-drag-G01',
    plane: 'xz',
    planeConst: benchY + H - 4,
    cursor: 'grab',
    onDrag: (worldPt, delta) => {
     guvGrp.position.x = THREE.MathUtils.clamp(guvGrp.position.x + delta.x, -30, 115);
     guvGrp.position.z = THREE.MathUtils.clamp(guvGrp.position.z + delta.z, -35, 35);
     activeScene.render();
    },
    onDragEnd: () => {
     const dist = Math.hypot(guvGrp.position.x, guvGrp.position.z);
     if(dist < 40) completeByDrag('G01');
     else{
      guvGrp.position.set(guvStartX, 0, 0);
      setMsg('G01 Duvar L-braketlerini köşeye sürükle.', 'info');
      activeScene.render();
     }
    }
   });
  }

  // Kesim ve birlesim noktalarinda canli 3D mm + aci popup'lari (kaynak etiketiyle!)
  const srcLbl = olcuM.SOURCE_LABELS;
  const pdfCallouts = isDimensionless ? [
   { pos: [0, benchY + H + 6, 0], title: 'Ölçü bilinmiyor · 90°', sub: 'Boyutsuz model', tone: 'warn' }
  ] : [
   {
    pos: [sideStartX - W / 2 + T / 2, benchY + H + 5, 0],
    title: 'P01 · ' + fmt(kal) + ' mm · 90°',
    sub: (sidePlaced ? '✓ Yerleşti · ' : '⇕ Sürükle · ') + fmt(disBoy) + ' mm · ' + (srcLbl[m.panel_kalinlik.sourceType] || ''),
    tone: sidePlaced ? 'ok' : (targetCode === 'P01' ? 'warn' : 'info')
   },
   {
    pos: [0, benchY + H * 0.5 + 8, shelfStartZ],
    title: 'P02 · ' + fmt(m.raf_net_en.value) + ' mm · 90°',
    sub: (shelfPlaced ? '✓ Yerleşti · ' : '⇕ Araya sürükle · ') + (project.model.shelfMount === 'gecmeli' ? 'Geçmeli' : 'Dış ' + fmt(disEn) + ' mm'),
    tone: shelfPlaced ? 'ok' : (m.raf_net_en.value !== null ? 'warn' : 'err')
   },
   {
    pos: [guvStartX + W / 2 - T, benchY + H + 2, -D / 2],
    title: 'G01 · Duvar Sabitleme · 90°',
    sub: guvPlaced ? '✓ Sabitlendi' : '⇕ Köşeye sürükle',
    tone: guvPlaced ? 'ok' : 'warn'
   }
  ];
  // 3D teknik olcu oku (Dis en ve raf net boyu)
  if(!isDimensionless && activeScene.dimArrow){
   activeScene.dimArrow([-W / 2, benchY + 1.2, D / 2 + 12], [W / 2, benchY + 1.2, D / 2 + 12], 0xf6ce52, stage);
  }
  activeScene.setCallouts(pdfCallouts);
  activeScene.render();
 }

 function shortGuideHtml(step){
  const m = project.model.measurements;
  const extraTools = project.model.shelfMount === 'gecmeli' ? ['freze', 'gonye', 'matkap'] : ['gonye', 'matkap'];
  return '<div class="paper pdf-guide">' +
   '<div class="line"><button type="button" id="pdf-back-prova">← 3D Provaya dön (durum korundu)</button>' +
   '<span class="tag '+(step.origin === 'simulasyon_onerisi' ? 'tag-sim' : 'tag-doc')+'">'+(step.origin === 'simulasyon_onerisi' ? 'Simülasyon önerisi' : 'Belge adımı')+'</span></div>' +
   '<h2>Kısa İşlem Kılavuzu · ' + esc(step.ad) + '</h2>' +
   '<section class="manual-grid">' +
    '<article><b>01 · Parça ve Referans</b><svg class="tech-svg" viewBox="0 0 220 140" stroke="currentColor" fill="none" stroke-width="2"><rect x="24" y="20" width="22" height="100" fill="#f5e6c4"/><rect x="174" y="20" width="22" height="100" fill="#f5e6c4"/><rect x="48" y="60" width="124" height="18" fill="#d9eadc"/><text x="110" y="132" stroke="none" fill="#193830" text-anchor="middle" font-size="10" font-family="monospace">Raf: '+esc(fmt(m.raf_net_en.value))+' mm · Kalınlık: '+esc(fmt(m.panel_kalinlik.value))+' mm</text></svg><p><strong>Hedef parça:</strong> '+esc(step.targetPart)+' · <strong>Referans:</strong> '+esc(step.ref)+'</p></article>' +
    '<article><b>02 · Alet ve Dikkat Noktası</b><svg class="tech-svg" viewBox="0 0 220 140" stroke="currentColor" fill="none" stroke-width="2"><circle cx="110" cy="64" r="36" fill="#fffdf5" stroke="#c94a27"/><path d="M90 64h40 M110 44v40" stroke="#c94a27"/><text x="110" y="128" stroke="none" fill="#9b371b" text-anchor="middle" font-size="10" font-family="monospace">Çizimler ölçekli değildir</text></svg><p><strong>Alet:</strong> '+esc(step.tool)+' · <strong>Dikkat:</strong> '+esc(step.caution)+'</p></article>' +
    '<article><b>03 · Başarı Ölçütü</b><svg class="tech-svg" viewBox="0 0 220 140" stroke="currentColor" fill="none" stroke-width="2.5"><rect x="34" y="24" width="152" height="84" rx="8" fill="#e4f2ea" stroke="#32735e"/><path d="M84 68l18 18 36-38" stroke="#1f6f4f" stroke-width="4"/></svg><p>'+esc(step.success)+'</p></article>' +
   '</section>' +
   (window.TALAS.araclar ? window.TALAS.araclar.renderManualSection('raf', extraTools) : '') +
   '<p class="safety-note">Güvenlik: Koruyucu ekipman ve belgede belirtilen duvara sabitleme adımları her modda geçerlidir.</p>' +
   '<button type="button" class="go" id="pdf-resume-prova">Kılavuzu okudum · 3D Provaya dön →</button>' +
  '</div>';
 }

 function renderTabs(){
  const tabs = [
   ['yukle', '1 · Fotoğraf & PDF Yükle'],
   ['incele', '2 · Kanıt Paneli'],
   ['planla', '3 · Planlama & Ölçüler'],
   ['prova', '4 · 3D Prova'],
   ['degerlendir', '5 · Süre & Rapor']
  ];
  return '<div class="pdf-tabs" role="tablist">' +
   tabs.map(([id, label]) => {
    const dis = id !== 'yukle' && !project;
    return '<button type="button" role="tab" class="pdf-tab'+(activeTab === id ? ' active' : '')+'" data-tab="'+id+'"'+(dis ? ' disabled' : '')+'>'+label+'</button>';
   }).join('') +
  '</div>';
 }

 function drawPhotoScanCanvas(){
  const c = hostEl && hostEl.querySelector('#photo-scan-canvas');
  if(!c || !photoScan || !photoScan.imgSrc) return;
  const ctx = c.getContext('2d');
  const img = new Image();
  img.onload = () => {
   const maxW = 540;
   const ratio = img.width > 0 ? (img.height / img.width) : 1.2;
   const w = maxW;
   const h = Math.round(maxW * Math.min(1.38, Math.max(0.65, ratio)));
   c.width = w;
   c.height = h;
   ctx.drawImage(img, 0, 0, w, h);

   // Hafif teknik izgara & mimari tarama cerceveleri
   ctx.save();
   ctx.fillStyle = 'rgba(14, 24, 21, 0.14)';
   ctx.fillRect(0, 0, w, h);

   const boxes = photoScan.isDemo ? [
    { x: 0.08, y: 0.25, bw: 0.16, bh: 0.19, color: '#6bf0a8', lbl: 'A01 · Konik Ceviz Ayak & K03 Çıkıntılı Kolçak' },
    { x: 0.24, y: 0.20, bw: 0.64, bh: 0.21, color: '#ffd166', lbl: 'K01 · 2240 mm Alt Ceviz Kiriş & Keten Minder' },
    { x: 0.36, y: 0.67, bw: 0.54, bh: 0.16, color: '#58d5ff', lbl: 'P01 · 2× Arka Ceviz Panel + A02 Orta Dikme' }
   ] : [
    { x: 0.10, y: 0.18, bw: 0.80, bh: 0.64, color: '#6bf0a8', lbl: 'Algılanan Ana Ahşap Gövde · Oran Analizi' },
    { x: 0.14, y: 0.56, bw: 0.72, bh: 0.22, color: '#ffd166', lbl: 'Taşıyıcı Ayak / Alt Kiriş Hattı' }
   ];

   boxes.forEach(b => {
    const rx = Math.round(b.x * w), ry = Math.round(b.y * h);
    const rw = Math.round(b.bw * w), rh = Math.round(b.bh * h);
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(rx, ry, rw, rh);
    // Kose nisanlari
    ctx.fillStyle = 'rgba(13, 25, 22, 0.88)';
    ctx.font = 'bold 11.5px "Segoe UI", system-ui, sans-serif';
    const tw = Math.min(w - rx - 8, ctx.measureText(b.lbl).width + 14);
    const ly = Math.max(4, ry - 22);
    ctx.fillRect(rx, ly, tw, 20);
    ctx.fillStyle = b.color;
    ctx.fillText(b.lbl, rx + 7, ly + 14, tw - 10);
   });

   // Alt olcek & varsayim uyari bandi
   ctx.fillStyle = 'rgba(13, 25, 22, 0.86)';
   ctx.fillRect(0, h - 26, w, 26);
   ctx.fillStyle = '#e7efe9';
   ctx.font = '600 11px monospace';
   ctx.fillText('TALAŞ GÖRSEL ANALİZ · Ön tasarım varsayımı (gerçek kesim öncesi net ölçü doğrulanmalı)', 10, h - 9, w - 20);
   ctx.restore();
  };
  img.src = photoScan.imgSrc;
 }

 function renderPhotoAnalyzerSection(){
  const lib = window.TALAS.kutuphane;
  const matched = (lib && photoScan && photoScan.modelId) ? lib.getById(photoScan.modelId) : null;
  const cost = (matched && window.TALAS.maliyet)
   ? window.TALAS.maliyet.calculate(matched.parts, { woodMat: matched.woodMat, hardware: matched.hardware })
   : null;
  const templates = lib ? ['ceviz_kanepe', 'iskandinav_masa', 'citali_sandalye', 'basamakli_tabure'].map(id => lib.getById(id)).filter(Boolean) : [];

  return '<section class="card" style="margin-bottom:14px;border:2px solid #2d6f5a;background:linear-gradient(180deg,#f7fbf8,#ffffff)">' +
   '<div class="line" style="justify-content:space-between;align-items:center">' +
    '<div>' +
     '<span class="tag tag-doc">GÖRSEL ANALİZ · DEMO &amp; YEREL TARAYICI</span>' +
     '<h2 style="margin:6px 0 4px">📷 Fotoğraftan Adım Adım 3D Mobilya Planı Çıkar</h2>' +
     '<p class="muted" style="margin:0">Bir mobilya fotoğrafı yükle ya da açık <strong>Ceviz Kanepe (Demo)</strong> örneğini tara. Dosya adından tahmin yapılmaz; ölçeksiz fotoğraflarda şablon ve ölçüler kullanıcı onayıyla belirlenir.</p>' +
    '</div>' +
   '</div>' +
   '<div class="line" style="margin-top:12px;gap:10px;align-items:center">' +
    '<button type="button" class="go" id="btn-photo-demo">📷 Örnek Fotoğrafı Tara: Ceviz Kanepe (Demo) →</button>' +
    '<label style="margin:0;flex:1;min-width:220px"><span class="muted" style="font-size:12px">veya kendi fotoğrafını yükle (.jpg, .png, .webp)</span><input type="file" id="photo-scan-input" accept="image/*" style="margin-top:3px"></label>' +
   '</div>' +
   (photoScan ? (
    '<div class="pdf-panel-grid" style="margin-top:14px;align-items:start">' +
     '<div>' +
      '<canvas id="photo-scan-canvas" style="width:100%;height:auto;border-radius:10px;border:1px solid #c9d8cf;display:block;background:#16201d"></canvas>' +
      '<p class="muted" style="margin:6px 0 0;font-size:12px">Kaynak: <strong>' + esc(photoScan.fileName) + '</strong> · Perspektif fotoğraftan mutlak fabrika ölçüsü uydurulmaz; oranlar ön tasarım varsayımıdır.</p>' +
     '</div>' +
     '<div style="display:grid;gap:10px">' +
      '<div class="line" style="justify-content:space-between">' +
       '<span class="tag tag-sim">' + (matched ? ('Eşleşen Mimari Plan · ' + esc(matched.code)) : 'Şablon Seçilmedi · Ölçü Bilinmiyor') + '</span>' +
       '<span class="tag tag-doc">' + (photoScan.isDemo ? 'Kayıtlı Demo' : 'Yerel Görsel') + '</span>' +
      '</div>' +
      '<label style="margin:0;font-size:12.5px">Eşleştirilen konstrüksiyon şablonu' +
       '<select id="photo-template-sel" style="margin-top:4px">' +
        '<option value=""' + (!matched ? ' selected' : '') + '>Şablon seç (dosya adından tahmin edilmez)…</option>' +
        templates.map(t => '<option value="'+esc(t.id)+'"'+(matched && t.id === matched.id ? ' selected' : '')+'>'+esc(t.code + ' · ' + t.name + ' (' + t.dims.w + '×' + t.dims.d + '×' + t.dims.h + ' mm)')+'</option>').join('') +
       '</select>' +
      '</label>' +
      (matched ? (
       '<h3 style="margin:0">' + esc(matched.name) + '</h3>' +
       '<p class="muted" style="margin:0;font-size:13px">' + esc(matched.subtitle) + '</p>' +
       '<div style="background:#eef5f0;border:1px solid #cde0d5;border-radius:8px;padding:10px 12px;font-size:13px">' +
        '<div><strong>Tahmini Dış Ölçüler:</strong> ' + matched.dims.w + ' × ' + matched.dims.d + ' × ' + matched.dims.h + ' mm <small class="muted">(ön varsayım)</small></div>' +
        '<div><strong>Ahşap &amp; İskelet:</strong> ' + esc(matched.wood) + ' · <strong>' + matched.parts.reduce((s, p) => s + p.adet, 0) + ' ahşap parça</strong> (' + matched.parts.length + ' grup)</div>' +
        (cost ? '<div><strong>Tahmini Kereste &amp; Maliyet:</strong> ' + window.TALAS.maliyet.fmtM3(cost.grossM3) + ' · <strong>' + window.TALAS.maliyet.fmtTL(cost.totalCost) + '</strong></div>' : '') +
       '</div>' +
       '<ul style="margin:0;padding-left:18px;font-size:12.5px;color:#274239">' +
        matched.parts.slice(0, 5).map(p => '<li><strong>' + esc(p.kod) + ' ' + esc(p.ad) + '</strong> (' + p.adet + '×) — ' + p.boy + '×' + p.en + '×' + p.kalinlik + ' mm · ' + esc(p.aciSol) + '</li>').join('') +
        (matched.parts.length > 5 ? '<li class="muted">+ ' + (matched.parts.length - 5) + ' parça grubu daha (3D kılavuzda hepsi cetvelde ölçülebilir)</li>' : '') +
       '</ul>' +
       '<div class="line">' +
        '<button type="button" class="go" id="btn-open-scanned-3d" style="flex:1">▶ 9 Aşamalı 3D Yapım Kılavuzunda Başlat →</button>' +
        '<button type="button" id="btn-open-scanned-pafta">📐 2D Pafta</button>' +
       '</div>'
      ) : '<p class="safety-note" style="margin:0">Görünmeyen bağlantılar ve ölçüler <strong>bilinmiyor</strong> olarak işaretlendi. Devam etmek için yukarıdan bir şablon seçebilir veya <strong>Ustanın Defteri</strong> stüdyosunda ölçeksiz kaynak incelemesini açabilirsin.</p>') +
     '</div>' +
    '</div>'
   ) : '') +
  '</section>';
 }

 function renderYukle(){
  const savedList = kayitP.loadAll();
  const cat = sentetik.catalog();
  return renderPhotoAnalyzerSection() +
   '<div class="pdf-panel-grid">' +
   '<section class="card">' +
    '<h2>PDF Kılavuz İçe Aktar (Yerel PDF.js &amp; OCR)</h2>' +
    '<p>Dosyalar açık izin olmadan hiçbir dış servise gönderilmez. Metin katmanı önce okunur; taranmış sayfalarda yerel OCR adaptörü (tur+eng) devreye girer.</p>' +
    '<label>PDF veya taranmış kılavuz sayfası seç (.pdf, .png, .jpg)<input type="file" id="pdf-file-input" accept=".pdf,application/pdf,image/*"></label>' +
    (queueBusy ? '<div class="queue-box"><p id="pdf-queue-txt">'+esc(queueStatus)+'</p><progress id="pdf-queue-prg" max="100" value="'+Math.round(queueProgress*100)+'"></progress><button type="button" id="pdf-cancel-btn">Taramayı iptal et</button></div>' : '') +
    '<hr>' +
    '<h3>Özgün Sentetik Test Kılavuzları (Örnek)</h3>' +
    '<p class="muted">Gerçek PDF yüklemeden metin katmanlı, taranmış (OCR), ölçüsüz ve çelişkili belge senaryolarını hemen test edebilirsin.</p>' +
    '<div class="synth-list">' +
     cat.map(item =>
      '<div class="synth-item"><div><span class="tag tag-doc">'+item.badge+'</span> <strong>'+esc(item.title)+'</strong><p class="muted">'+esc(item.desc)+'</p></div>' +
      '<button type="button" class="go" data-synth="'+item.id+'">Örneği yükle →</button></div>'
     ).join('') +
    '</div>' +
   '</section>' +
   '<section class="card">' +
    '<h2>Kayıtlı PDF Projeleri ('+savedList.length+')</h2>' +
    '<p class="muted">Her PDF projesi ayrı kimlikle saklanır; mevcut 5 model / 25 bölüm ilerleme kayıtlarını etkilemez.</p>' +
    (savedList.length
     ? '<div class="saved-list">' + savedList.map(p =>
        '<div class="synth-item"><div><strong>'+esc(p.title)+'</strong><br><small>'+esc(p.projectId)+' · '+esc(p.model && p.model.scenarioLabel || '')+'</small></div>' +
        '<div class="line"><button type="button" data-open-proj="'+esc(p.projectId)+'">Aç</button><button type="button" data-del-proj="'+esc(p.projectId)+'">Sil</button></div></div>'
       ).join('') + '</div>'
     : '<p class="muted">Henüz kayıtlı PDF projesi yok.</p>') +
    '<hr>' +
    '<h3>Proje JSON İçe Aktar</h3>' +
    '<label>Kaydedilmiş TALAŞ JSON dosyası seç<input type="file" id="pdf-json-import" accept=".json,application/json"></label>' +
   '</section>' +
  '</div>';
 }

 function renderIncele(){
  const doc = project.doc;
  const an = project.analysis;
  const m = project.model;
  const pg = doc.pages.find(p => p.pageNumber === currentPageNo) || doc.pages[0];
  const openConflicts = (an.conflicts || []).filter(c => !c.resolved);

  return '<div class="evidence-layout">' +
   // SOL: Ozgun sayfa kanvasi + sayfa secimi + bolge cizme
   '<div class="card ev-left">' +
    '<div class="line" style="justify-content:space-between">' +
     '<strong>' + esc(pg.title) + ' (Sayfa ' + pg.pageNumber + ' / ' + doc.pages.length + ')</strong>' +
     '<span class="tag '+(pg.mode === 'taranmis' ? 'tag-sim' : 'tag-doc')+'">' + (pg.mode === 'taranmis' ? 'TARANMIŞ · OCR' : 'METİN KATMANI') + '</span>' +
    '</div>' +
    (doc.syntheticLabel ? '<p class="muted"><em>'+esc(doc.syntheticLabel)+'</em></p>' : '') +
    '<div class="line" style="margin:8px 0">' +
     doc.pages.map(p => '<button type="button" class="'+(p.pageNumber === currentPageNo ? 'go' : '')+'" data-page="'+p.pageNumber+'">Sayfa '+p.pageNumber+'</button>').join('') +
     '<button type="button" id="pdf-toggle-draw" class="'+(drawRegionMode ? 'go' : '')+'">'+(drawRegionMode ? '✓ Bölge çizimi açık (sürükle)' : '+ Elle bölge çiz')+'</button>' +
     (pg.needsOcr ? '<button type="button" id="pdf-retry-ocr">OCR yeniden dene</button>' : '') +
    '</div>' +
    '<canvas id="pdf-page-canvas" class="ev-canvas"></canvas>' +
    (pg.unreadableRegions && pg.unreadableRegions.length
     ? '<div class="safety-note"><strong>Okunamayan / Belirsiz Alanlar:</strong> ' + pg.unreadableRegions.map(r => esc(r.reason)).join(' · ') + '</div>'
     : '') +
    '<div id="pdf-region-form" class="region-form" hidden>' +
     '<label>Çizilen bölge parça adı<input id="pdf-reg-label" placeholder="Örn: Sol yan panel yüzü"></label>' +
     '<label>Eşleştirilecek karşı yüz (isteğe bağlı)<input id="pdf-reg-pair" placeholder="Örn: Raf RF-01 sol ucu"></label>' +
     '<button type="button" class="go" id="pdf-reg-save">Bölgeyi ve eşleştirmeyi kaydet</button>' +
    '</div>' +
   '</div>' +

   // SAG: Duzenlenebilir bulgular, celiski kuyrugu, eksik bilgiler
   '<div class="card ev-right">' +
    '<h3>Parçalar ve Kaynak Kanıtları</h3>' +
    '<p class="muted">Bir parçaya tıkladığında solda kaynak sayfası ve kutusu vurgulanır. Tekrarlanan sayfa çizimleri yeni stok sayılmaz.</p>' +
    '<div class="ev-list">' +
     (an.parts || []).map((p, idx) =>
      '<button type="button" class="ev-item" data-hl-part="'+idx+'">' +
       '<strong>'+esc(p.kod)+' · '+esc(p.ad)+'</strong> — Adet: <b>'+esc(p.adet === null ? 'Bilinmiyor' : p.adet)+'</b><br>' +
       '<small>Kanıt: '+p.evidences.map(e => 'Sayfa ' + e.page).join(', ')+'</small>' +
      '</button>'
     ).join('') +
     (an.hardware || []).map((h, idx) =>
      '<button type="button" class="ev-item" data-hl-hw="'+idx+'">' +
       '<strong>'+esc(h.kod)+' · '+esc(h.ad)+'</strong> — Adet: <b>'+esc(h.bomAdet || h.kullanilanAdet || '?')+'</b>' +
       (h.cap ? ' · Çap: <b>'+esc(h.cap)+'</b>' : '') + (h.boy ? ' · Boy: <b>'+esc(h.boy)+' mm</b>' : '') + '<br>' +
       '<small>Kanıt: '+h.evidences.map(e => 'Sayfa ' + e.page).join(', ')+'</small>' +
      '</button>'
     ).join('') +
    '</div>' +

    (openConflicts.length ? '<div class="box-alert-light"><h3>⚠ Onay Kuyruğu ('+openConflicts.length+' çelişki)</h3>' +
     openConflicts.map(c =>
      '<div class="conflict-card"><strong>'+esc(c.label)+' çelişkisi:</strong><div class="line" style="margin-top:6px">' +
       c.options.map((o, oi) =>
        '<button type="button" data-resolve-conf="'+esc(c.id)+'" data-opt="'+oi+'">'+esc(o.value)+' (Sayfa '+o.page+')</button>'
       ).join('') +
      '</div></div>'
     ).join('') + '</div>' : '') +

    (m.missingCritical.length ? '<div class="tier-note"><strong>Eksik Kritik Bilgiler (Toplu Giriş):</strong>' +
     '<p class="muted">Belgede olmayan veya ölçüsüz çizimdeki değerleri kullanıcı ölçümü veya açık varsayım olarak girebilirsin.</p>' +
     '<div class="missing-grid">' +
      m.missingCritical.map(mc =>
       '<label>'+esc(mc.label)+'<input data-quick-m="'+esc(mc.id)+'" inputmode="decimal" placeholder="Örn: 800"></label>'
      ).join('') +
     '</div>' +
     '<div class="line"><button type="button" class="go" id="pdf-apply-missing">Girilenleri kullanıcı ölçümü olarak kaydet</button>' +
     '<button type="button" id="pdf-apply-edu-defaults">Varsayım olarak eğitim ölçülerini doldur</button></div>' +
    '</div>' : '') +

    '<h3>Ayrıştırılan Metin ve Tokenlar</h3>' +
    '<div class="token-scroll">' +
     (an.findings || []).map((f, idx) =>
      '<div class="token-row" data-hl-find="'+idx+'">' +
       '<small>S.'+f.page+' · '+esc(f.layer)+' (%'+Math.round(f.ocrConfidence*100)+')</small> ' +
       '<span>'+esc(f.text)+'</span>' +
       '<div class="chips">' +
        f.tokens.counts.map(c => '<span class="chip">Adet: '+c.value+'</span>').join('') +
        f.tokens.diameters.map(d => '<span class="chip">Çap: '+esc(d.raw)+'</span>').join('') +
        f.tokens.partCodes.map(k => '<span class="chip">Kod: '+esc(k)+'</span>').join('') +
        f.tokens.dimensions.map(d => '<span class="chip">Ölçü: '+d.mm+' mm</span>').join('') +
        (f.tokens.safety ? '<span class="chip chip-warn">Güvenlik</span>' : '') +
       '</div>' +
      '</div>'
     ).join('') +
    '</div>' +
    '<div class="line" style="margin-top:14px"><button type="button" class="go" data-tab="planla">Planlama ve Ölçülendirmeye geç →</button></div>' +
   '</div>' +
  '</div>' +

  // ALTTA: Zaman cizelgesi (PDF adimlari + guvenlik simgeleri)
  '<section class="card" style="margin-top:14px">' +
   '<h3>Belge Adım Zaman Çizelgesi ve Güvenlik Simgeleri</h3>' +
   '<div class="step-strip">' +
    (an.steps || []).map((st, idx) =>
     '<button type="button" class="step-pill'+(st.safety ? ' is-safety' : '')+'" data-hl-step="'+idx+'">' +
      '<strong>Adım '+st.stepNo+' (S.'+st.page+')</strong><br><small>'+esc(st.text.slice(0, 62))+'</small>' +
     '</button>'
    ).join('') +
    (an.safetyItems || []).map((si, idx) =>
     '<button type="button" class="step-pill is-safety" data-hl-safe="'+idx+'">' +
      '<strong>⚠ Güvenlik (S.'+si.page+')</strong><br><small>'+esc(si.text.slice(0, 62))+'</small>' +
     '</button>'
    ).join('') +
   '</div>' +
  '</section>';
 }

 function cuttingLayoutSvg(model){
  const M = model.measurements;
  const boy = M.dis_boy.value, raf = M.raf_net_en.value, rafAdet = M.raf_adet.value || 0, kerf = model.kerfMm || 3;
  if(!boy || !raf || !rafAdet){
   return '<p class="muted">1D kesim yerleşim şeması için dış yükseklik, raf net boyu ve raf adedi doğrulanmalıdır.</p>';
  }
  const boardLen = 2440; // standart 2440 mm panel/kereste boyu
  const pieces = [];
  for(let i = 0; i < 2; i++) pieces.push({ code: 'P01', len: boy, col: '#d99b52' });
  for(let i = 0; i < rafAdet; i++) pieces.push({ code: 'P02', len: raf, col: '#45a375' });

  // Basit ilk-uyan (First-Fit Decreasing) 1D serit optimizasyonu
  pieces.sort((a, b) => b.len - a.len);
  const strips = [];
  pieces.forEach(p => {
   let placed = false;
   for(const st of strips){
    if(st.used + p.len + kerf <= boardLen){
     st.items.push(p);
     st.used += p.len + kerf;
     placed = true;
     break;
    }
   }
   if(!placed){
    strips.push({ items: [p], used: p.len + kerf });
   }
  });

  const H = 26 + strips.length * 46;
  let body = '<text x="10" y="16" fill="#193830" font-size="11" font-family="monospace" font-weight="700">1D KESİM YERLEŞİMİ (Standart '+boardLen+' mm boy · İz '+kerf+' mm · '+strips.length+' boy stok)</text>';
  strips.forEach((st, idx) => {
   const y = 26 + idx * 46;
   const scale = 520 / boardLen;
   const rem = Math.max(0, boardLen - st.used);
   const eff = Math.round((st.items.reduce((s, x) => s + x.len, 0) / boardLen) * 100);
   body += '<rect x="10" y="'+y+'" width="520" height="24" fill="#eceae0" stroke="#97a89e"/>';
   let x = 10;
   st.items.forEach(it => {
    const w = it.len * scale;
    body += '<rect x="'+x.toFixed(1)+'" y="'+y+'" width="'+w.toFixed(1)+'" height="24" fill="'+it.col+'" stroke="#193830"/>';
    if(w > 46) body += '<text x="'+(x + w/2).toFixed(1)+'" y="'+(y + 16)+'" text-anchor="middle" fill="#fffdf5" font-size="9.5" font-family="monospace" font-weight="700">'+it.code+' '+fmt(it.len)+'</text>';
    x += w;
    const kw = Math.max(1.5, kerf * scale);
    body += '<rect x="'+x.toFixed(1)+'" y="'+y+'" width="'+kw.toFixed(1)+'" height="24" fill="#c94a27"/>';
    x += kw;
   });
   body += '<text x="10" y="'+(y + 38)+'" fill="#3d574f" font-size="10" font-family="monospace">Stok #'+(idx+1)+': Verim %'+eff+' · Kalan fire '+fmt(rem)+' mm</text>';
  });
  return '<svg class="cut-strip-svg" viewBox="0 0 540 '+H+'" aria-label="1D kesim yerleşim şeması">'+body+'</svg>';
 }

 function renderPlanla(){
  const m = project.model;
  const M = m.measurements;
  const srcLabels = olcuM.SOURCE_LABELS;
  const sched = computeSchedules();
  const km = sched.kutu.tipik;
  const su = sched.sifirdan.tipik;

  const editableKeys = ['dis_en', 'dis_boy', 'derinlik', 'panel_kalinlik', 'toplam_bosluk', 'raf_adet', 'kanal_derinligi', 'delik_capi', 'delik_derinligi', 'delik_merkezleri'];

  const bomTop = window.TALAS.ekipman
   ? window.TALAS.ekipman.renderBomAndEquipBlock('pdf_raf', null, { model: m, shelfMount: m.shelfMount })
   : '';

  return bomTop + '<div class="pdf-panel-grid">' +
   '<section class="card">' +
    '<div class="line" style="justify-content:space-between">' +
     '<h2>Parametrik Ölçüler ve Belirsizlik</h2>' +
     '<span class="tag '+(m.machineReady ? 'tag-doc' : 'tag-warn')+'">'+esc(m.scenarioLabel)+'</span>' +
    '</div>' +
    '<label>Raf yerleşim biçimi<select id="pdf-mount-select">' +
     '<option value="arada"'+(m.shelfMount==='arada'?' selected':'')+'>Yan panellerin arasında (800 − 2×kalınlık − boşluk)</option>' +
     '<option value="gecmeli"'+(m.shelfMount==='gecmeli'?' selected':'')+'>Geçmeli / kanallı (arada formülü otomatik uygulanmaz)</option>' +
    '</select></label>' +
    '<div class="measure-table">' +
     editableKeys.map(k => {
      const it = M[k];
      return '<div class="m-row">' +
       '<div><strong>'+esc(it.label)+'</strong><br>' +
        '<span class="src-badge src-'+it.sourceType+'">'+esc(srcLabels[it.sourceType])+(it.page ? ' · S.'+it.page : '')+'</span>' +
        (it.ocrConfidence !== null ? ' <small>OCR %'+Math.round(it.ocrConfidence*100)+'</small>' : '') +
        (it.formula ? '<br><small>Formül: '+esc(it.formula)+'</small>' : '') +
       '</div>' +
       '<div class="m-inputs">' +
        '<input data-edit-m="'+k+'" inputmode="decimal" value="'+(it.value === null ? '' : fmt(it.value))+'" placeholder="Bilinmiyor">' +
        '<select data-edit-src="'+k+'">' +
         '<option value="kullanici_olcumu"'+(it.sourceType==='kullanici_olcumu'?' selected':'')+'>Kullanıcı ölçümü</option>' +
         '<option value="varsayim"'+(it.sourceType==='varsayim'?' selected':'')+'>Varsayım</option>' +
         (it.sourceType==='belge' ? '<option value="belge" selected>Belge</option>' : '') +
        '</select>' +
        (it.sourceType === 'varsayim' && !it.approved ? '<button type="button" class="btn-sm" data-approve-m="'+k+'">Varsayımı onayla</button>' : '') +
       '</div>' +
      '</div>';
     }).join('') +
    '</div>' +
    '<div class="spec" style="margin-top:12px">' +
     'Türetilen Raf Net Boyu: <strong>'+esc(fmt(M.raf_net_en.value))+(M.raf_net_en.value !== null ? ' mm' : '')+'</strong>' +
     ' <small>('+esc(M.raf_net_en.formula)+' · Kaynak: '+esc(srcLabels[M.raf_net_en.sourceType])+')</small>' +
    '</div>' +
    (m.warnings.length ? '<div class="warn-list">' + m.warnings.map(w => '<p class="warn-'+w.severity+'">'+esc(w.text)+'</p>').join('') + '</div>' : '') +
   '</section>' +

   '<section class="card">' +
    '<h2>Parça Ağacı ve İki Üretim Modu</h2>' +
    '<div class="mode-compare">' +
     '<button type="button" class="mode-card'+(project.activeMode==='kutu_montaji'?' active':'')+'" data-set-mode="kutu_montaji">' +
      '<small>MOD 1 · HAZIR PARÇA</small><strong>Kutu Montajı</strong>' +
      '<span>İşçilik: '+km.iscilikKisiDk+' kişi-dk · Süre: '+km.gecenSureDk+' dk</span>' +
     '</button>' +
     '<button type="button" class="mode-card'+(project.activeMode==='sifirdan_uretim'?' active':'')+'" data-set-mode="sifirdan_uretim">' +
      '<small>MOD 2 · KAVRAMSAL İMALAT</small><strong>Sıfırdan Üretim</strong>' +
      '<span>İşçilik: '+su.iscilikKisiDk+' kişi-dk · Süre: '+su.gecenSureDk+' dk</span>' +
     '</button>' +
    '</div>' +
    '<p class="muted">İki mod aynı proje üzerinde canlı karşılaştırılır. Panel kalınlığını 18 → 16 mm yapınca raf net boyu (762 → 766 mm), kesim listesi ve 3D önizleme anında güncellenir.</p>' +
    '<table class="data-tbl"><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Boy × En × Kal. (mm)</th><th>Referans / Delik</th></tr>' +
     m.parts.map(p =>
      '<tr><td><strong>'+esc(p.kod)+'</strong></td><td>'+esc(p.ad)+'</td><td>'+p.adet+'</td>' +
      '<td>'+esc(fmt(p.boy))+' × '+esc(fmt(p.en))+' × '+esc(fmt(p.kalinlik))+'</td>' +
      '<td><small>'+esc(p.referansYuz)+'<br>'+esc(p.delikler)+'</small></td></tr>'
     ).join('') +
    '</table>' +
    '<div style="margin-top:14px">' + cuttingLayoutSvg(m) + '</div>' +
    '<div class="line" style="margin-top:16px">' +
     '<button type="button" class="go" data-tab="prova">3D Üretim Provasını Aç →</button>' +
     '<button type="button" data-tab="degerlendir">Süre & Karşılaştırma →</button>' +
    '</div>' +
   '</section>' +
  '</div>';
 }

 function renderProva(){
  const steps = buildProvaSteps();
  const ps = project.provaState;
  const curIdx = Math.min(ps.stepIdx, steps.length - 1);
  const step = steps[curIdx];
  if(showProvaGuide && step){
   return shortGuideHtml(step);
  }
  const allDone = ps.completedSteps.length >= steps.length;
  const m = project.model.measurements;

  return '<div class="workshop-shell pdf-ws">' +
   '<div class="ws-topbar">' +
    '<div class="ws-title">' +
     '<button type="button" class="btn-dark" id="pdf-open-guide">Kısa Kılavuzu Gör (durumu koru)</button>' +
     '<span><strong>'+esc(project.model.title)+'</strong> · '+(project.activeMode==='kutu_montaji'?'Kutu Montajı':'Sıfırdan Üretim')+'</span>' +
    '</div>' +
    '<div class="ws-cams">' +
     '<button type="button" class="cam-btn'+(project.activeMode==='kutu_montaji'?' active':'')+'" data-set-mode="kutu_montaji">Kutu Montajı</button>' +
     '<button type="button" class="cam-btn'+(project.activeMode==='sifirdan_uretim'?' active':'')+'" data-set-mode="sifirdan_uretim">Sıfırdan Üretim</button>' +
     '<button type="button" class="cam-btn active" id="pdf-labels" aria-pressed="true">Ölçü/Açı: Açık</button>' +
     '<button type="button" class="cam-btn" id="pdf-measure" aria-pressed="false">📏 Metre: Kapalı</button>' +
     '<button type="button" class="cam-btn" id="pdf-xray" aria-pressed="false" title="İç kavelaları gör">🔍 Röntgen</button>' +
     '<button type="button" class="cam-btn'+(window.TALAS.ses && window.TALAS.ses.isEnabled()?' active':'')+'" id="pdf-sound">'+(window.TALAS.ses && window.TALAS.ses.isEnabled()?'🔊 Ses':'🔇 Sessiz')+'</button>' +
     '<button type="button" class="cam-btn" id="pdf-cam-reset" title="Kamerayı sıfırla (R)">↺</button>' +
     '<button type="button" class="cam-btn" id="pdf-zin">+</button>' +
     '<button type="button" class="cam-btn" id="pdf-zout">−</button>' +
    '</div>' +
   '</div>' +
   '<div class="ws-main">' +
    '<div class="ws-view" id="pdf-3d-view">' +
     '<div class="ws-hud">Dış en '+esc(fmt(m.dis_en.value))+' mm · Kalınlık '+esc(fmt(m.panel_kalinlik.value))+' mm · Net Raf '+esc(fmt(m.raf_net_en.value))+' mm · Adım '+(curIdx+1)+'/'+steps.length+'</div>' +
     '<div class="ws-tip">Parçaları 3D sahnede tutup parlak hayalet hedefe sürükleyerek birleştir · Boş alanda kamerayı döndür</div>' +
    '</div>' +
    '<aside class="ws-aside">' +
     '<div id="pdf-msg" class="ws-msg"></div>' +
     '<div class="panel-block">' +
      '<label>Patlatılmış 3D görünüm: <b>%'+Math.round((ps.exploded||0)*100)+'</b>' +
       '<input type="range" id="pdf-explode" min="0" max="1" step="0.05" value="'+(ps.exploded||0)+'">' +
      '</label>' +
      '<p class="muted">Durum: '+esc(project.model.scenarioLabel)+'</p>' +
     '</div>' +
     '<div class="panel-block">' +
      '<div class="line" style="justify-content:space-between"><h3>Adım '+(curIdx+1)+' / '+steps.length+'</h3>' +
       '<span class="tag '+(step.origin==='simulasyon_onerisi'?'tag-sim':'tag-doc')+'">'+(step.origin==='simulasyon_onerisi'?'Simülasyon önerisi':'Belge adımı')+'</span>' +
      '</div>' +
      '<p><strong>'+esc(step.ad)+'</strong></p>' +
      '<p class="muted">Alet: '+esc(step.tool)+' · Referans: '+esc(step.ref)+'</p>' +
      '<p class="balance-line">⚠ '+esc(step.caution)+'</p>' +
      '<label>Parça seç<select id="pdf-part-select">' +
       '<option value="">Seç…</option>' +
       '<option value="P01"'+(selectedProvaPart==='P01'?' selected':'')+'>P01 · Yan paneller (2)</option>' +
       '<option value="P02"'+(selectedProvaPart==='P02'?' selected':'')+'>P02 · Raflar ('+esc(fmt(m.raf_net_en.value))+' mm)</option>' +
       '<option value="G01"'+(selectedProvaPart==='G01'?' selected':'')+'>G01 · Duvar L-braketi</option>' +
      '</select></label>' +
      '<div class="line">' +
       '<button type="button" class="btn-primary" id="pdf-exec-step">Adımı uygula ve doğrula</button>' +
       (step.needsUnknownFallback ? '<button type="button" id="pdf-abstract-step">Bilinmeyen ayrıntı: Soyut prova ile geç</button>' : '') +
      '</div>' +
     '</div>' +
     '<div class="panel-block"><h3>İlerleme ('+ps.completedSteps.length+' / '+steps.length+')</h3>' +
      '<div class="piece-list">' +
       steps.map((st, idx) => {
        const done = ps.completedSteps.includes(st.id);
        return '<div class="piece-row'+(idx===curIdx?' is-selected':'')+'"><div><strong>'+(done?'✓ ':'○ ')+esc(st.ad)+'</strong><br><small>'+(st.origin==='simulasyon_onerisi'?'Simülasyon önerisi':'Belge')+'</small></div></div>';
       }).join('') +
      '</div>' +
     '</div>' +
     (allDone ? '<button type="button" class="btn-ok btn-full" data-tab="degerlendir">Prova tamamlandı · Değerlendirme ve Rapor →</button>' : '') +
    '</aside>' +
   '</div>' +
  '</div>';
 }

 function renderDegerlendir(){
  const sched = computeSchedules();
  const km = sched.kutu[activeScenario];
  const su = sched.sifirdan[activeScenario];
  const sw = project.stopwatch;
  const activeSteps = project.activeMode === 'kutu_montaji' ? sched.kutu[activeScenario].timeline : sched.sifirdan[activeScenario].timeline;
  const firstStep = activeSteps[0];

  const renderBars = res => {
   const maxT = Math.max(1, res.gecenSureDk);
   return '<div class="gantt">' +
    res.timeline.map(it => {
     const leftPct = (it.start / maxT) * 100;
     const widthPct = Math.max(2, (it.toplamDk / maxT) * 100);
     const cls = it.missing ? 'bar-miss' : (it.pasifDk > 0 && it.aktifDk === 0 ? 'bar-wait' : (it.origin === 'simulasyon_onerisi' ? 'bar-sim' : 'bar-doc'));
     return '<div class="g-row">' +
      '<div class="g-lbl"><span class="dur-tag dur-'+it.durum+'">'+it.durum+'</span> '+esc(it.ad)+'</div>' +
      '<div class="g-track"><div class="g-bar '+cls+'" style="left:'+leftPct.toFixed(1)+'%;width:'+Math.min(100-leftPct,widthPct).toFixed(1)+'%">'+
       (it.missing ? 'Eksik' : Math.round(it.start)+'–'+Math.round(it.end)+' dk')+'</div></div>' +
     '</div>';
    }).join('') +
   '</div>';
  };

  return '<div class="paper" style="max-width:1080px">' +
   '<div class="line" style="justify-content:space-between">' +
    '<h2>Değerlendirme, Süre Karşılaştırması ve Çıktılar</h2>' +
    '<div class="line">' +
     '<label style="margin:0">İşçi sayısı <input id="pdf-workers" type="number" min="1" max="4" value="'+project.workerCount+'" style="width:74px;display:inline-block;margin:0 0 0 6px"></label>' +
     ['iyimser', 'tipik', 'temkinli'].map(sc =>
      '<button type="button" class="'+(activeScenario===sc?'go':'')+'" data-scen="'+sc+'">'+sureM.SCENARIOS[sc].label+'</button>'
     ).join('') +
    '</div>' +
   '</div>' +

   '<div class="pdf-panel-grid" style="margin-top:14px">' +
    '<section class="card">' +
     '<small>MOD 1 · HAZIR VE DELİNMİŞ PARÇA</small><h3>Kutu Montajı ('+sureM.SCENARIOS[activeScenario].label+')</h3>' +
     '<p><strong>İşçilik:</strong> '+km.iscilikKisiDk+' kişi-dk · <strong>Geçen süre:</strong> '+km.gecenSureDk+' dk</p>' +
     '<p class="muted"><strong>Darboğaz:</strong> '+esc(km.darbogaz)+'<br><strong>Kritik zincir:</strong> '+esc(km.kritikZincir.join(' → '))+'</p>' +
     renderBars(km) +
    '</section>' +
    '<section class="card">' +
     '<small>MOD 2 · KAVRAMSAL İMALAT (SİMÜLASYON ÖNERİSİ)</small><h3>Sıfırdan Üretim ('+sureM.SCENARIOS[activeScenario].label+')</h3>' +
     '<p><strong>İşçilik:</strong> '+su.iscilikKisiDk+' kişi-dk · <strong>Geçen süre:</strong> '+su.gecenSureDk+' dk · <strong>Pasif kür/bekleme:</strong> '+su.toplamPasifDk+' dk</p>' +
     '<p class="muted"><strong>Darboğaz:</strong> '+esc(su.darbogaz)+'<br><strong>Makine kullanımı:</strong> '+esc(Object.entries(su.makineKullanimi).map(([k,v])=>k+': '+v+' dk').join(', '))+'</p>' +
     (su.eksikAdimlar.length ? '<p class="warn-uyari">Eksik süreler sıfır sayılmadı: '+su.eksikAdimlar.map(e => esc(e.ad)).join(', ')+'</p>' : '') +
     renderBars(su) +
    '</section>' +
   '</div>' +

   '<section class="card" style="margin-top:14px">' +
    '<h3>Kronometre (Tahmin vs. Gerçekleşen Süre)</h3>' +
    '<div class="line">' +
     '<select id="pdf-sw-step" style="max-width:360px;margin:0">' +
      activeSteps.map(s => '<option value="'+esc(s.id)+'"'+(sw.stepId===s.id?' selected':'')+'>'+esc(s.ad)+' ('+Math.round(s.aktifDk)+' dk)</option>').join('') +
     '</select>' +
     '<strong id="pdf-sw-readout" style="font-family:monospace;font-size:18px">'+window.TALAS.kodlama.fmtClock(sureM.swElapsedSeconds(sw))+'</strong>' +
     (!sw.running ? '<button type="button" class="go" id="pdf-sw-start">Başlat</button>' :
      sw.paused ? '<button type="button" class="go" id="pdf-sw-resume">Devam</button>' :
      '<button type="button" id="pdf-sw-pause">Duraklat</button>') +
     (sw.running ? '<button type="button" class="btn-ok" id="pdf-sw-finish">Bitir</button>' : '') +
    '</div>' +
    (sw.logs.length ? '<table class="data-tbl" style="margin-top:10px"><tr><th>Adım</th><th>Tahmin</th><th>Gerçekleşen</th><th>Fark</th></tr>' +
     sw.logs.map(l => '<tr><td>'+esc(l.stepName)+'</td><td>'+Math.round(l.predictedMin)+' dk</td><td>'+window.TALAS.kodlama.fmtClock(l.actualSec || l.actualMin * 60)+'</td><td>'+(l.diffMin>=0?'+':'')+Math.round(l.diffMin)+' dk</td></tr>').join('') + '</table>' : '<p class="muted">Duraklatmalar hariç tutulur (dd:ss).</p>') +
   '</section>' +

   '<section class="card" style="margin-top:14px">' +
    '<h3>Dışa Aktarım ve İşleme Türü Raporu</h3>' +
    '<p class="muted"><strong>Ayrım:</strong> <span class="dur-tag dur-otomatik">otomatik</span> hesaplanan · <span class="dur-tag dur-elle">elle</span> tamamlanan · <span class="dur-tag dur-eksik">eksik</span> veri · <span class="dur-tag dur-gorsel">görsel</span> temsil. Durum: <strong>'+esc(project.model.scenarioLabel)+'</strong></p>' +
    '<div class="line">' +
     '<button type="button" class="go" id="pdf-save-local">Projeyi tarayıcıya kaydet</button>' +
     '<button type="button" id="pdf-exp-json">Proje JSON indir</button>' +
     '<button type="button" id="pdf-exp-csv">CSV parça listesi indir</button>' +
     '<button type="button" id="pdf-exp-rep">Kaynaklı ölçü raporu indir</button>' +
     '<button type="button" id="pdf-print-guide">Eğitim kılavuzunu yazdır</button>' +
    '</div>' +
   '</section>' +
  '</div>';
 }

 function bindEvents(){
  hostEl.querySelectorAll('[data-tab]').forEach(btn => {
   btn.addEventListener('click', () => {
    activeTab = btn.dataset.tab;
    showProvaGuide = false;
    render();
   });
  });

  // Yukle sekmesi — Fotograf Analizor & Demo
  const photoDemoBtn = hostEl.querySelector('#btn-photo-demo');
  if(photoDemoBtn){
   photoDemoBtn.addEventListener('click', () => {
    photoScan = {
     imgSrc: 'kutuphane/ornek_kanepe.jpg',
     fileName: 'Ceviz İskeletli Modern Kanepe (Örnek Fotoğraf)',
     modelId: 'ceviz_kanepe',
     isDemo: true
    };
    if(window.TALAS.profil) window.TALAS.profil.recordMilestone('photoScan', 'Fotoğraftan 3D mobilya taraması yapıldı');
    if(window.TALAS.ses) window.TALAS.ses.play('ok');
    setMsg('Fotoğraf tarandı! Ceviz iskelet, 5. orta ayak, çıkıntılı kolçak barları ve 2 arka ceviz paneli 9 aşamalı 3D plana aktarıldı.', 'ok');
    render();
   });
  }

  const photoInp = hostEl.querySelector('#photo-scan-input');
  if(photoInp){
   photoInp.addEventListener('change', e => {
    const f = e.target.files[0];
    if(!f) return;
    const reader = new FileReader();
    reader.onload = () => {
     // Dosya adindan mobilya tahmini YAPILMAZ; ilgisiz gorsel kanepeye baglanmaz. Kullanici sablonu kendisi secer.
     photoScan = { imgSrc: reader.result, fileName: f.name, modelId: null, isDemo: false };
     if(window.TALAS.ses) window.TALAS.ses.play('ok');
     setMsg('"' + f.name + '" yerel olarak açıldı (dış servise gönderilmedi). Görünmeyen ölçüler bilinmiyor kabul edilir; konstrüksiyon şablonunu kendin seç.', 'info');
     render();
    };
    reader.readAsDataURL(f);
   });
  }

  const tplSel = hostEl.querySelector('#photo-template-sel');
  if(tplSel){
   tplSel.addEventListener('change', () => {
    if(photoScan){ photoScan.modelId = tplSel.value; render(); }
   });
  }

  const open3dBtn = hostEl.querySelector('#btn-open-scanned-3d');
  if(open3dBtn){
   open3dBtn.addEventListener('click', () => {
    const targetId = photoScan && photoScan.modelId;
    if(!targetId){ setMsg('Önce konstrüksiyon şablonunu seç.', 'err'); return; }
    if(window.TALAS.ses) window.TALAS.ses.play('snap');
    if(window.TALAS.uygulama) window.TALAS.uygulama.openLibrary();
    if(window.TALAS.kutuphaneUI) window.TALAS.kutuphaneUI.openItem(targetId);
   });
  }

  const openPaftaBtn = hostEl.querySelector('#btn-open-scanned-pafta');
  if(openPaftaBtn){
   openPaftaBtn.addEventListener('click', () => {
    const targetId = photoScan && photoScan.modelId;
    if(!targetId){ setMsg('Önce konstrüksiyon şablonunu seç.', 'err'); return; }
    if(window.TALAS.pafta) window.TALAS.pafta.loadFromLibraryModel(targetId);
    if(window.TALAS.ses) window.TALAS.ses.play('ok');
    if(window.TALAS.uygulama) window.TALAS.uygulama.openHub('pafta');
   });
  }

  if(photoScan) drawPhotoScanCanvas();

  // Yukle sekmesi — PDF / Taranmis Belge
  const fileInp = hostEl.querySelector('#pdf-file-input');
  if(fileInp) fileInp.addEventListener('change', e => { if(e.target.files[0]) loadUserFile(e.target.files[0]); });

  const cancelBtn = hostEl.querySelector('#pdf-cancel-btn');
  if(cancelBtn) cancelBtn.addEventListener('click', () => okuyucu.cancel());

  hostEl.querySelectorAll('[data-synth]').forEach(btn => {
   btn.addEventListener('click', () => loadSynthetic(btn.dataset.synth, 'incele'));
  });

  hostEl.querySelectorAll('[data-open-proj]').forEach(btn => {
   btn.addEventListener('click', () => openSavedProject(btn.dataset.openProj));
  });

  hostEl.querySelectorAll('[data-del-proj]').forEach(btn => {
   btn.addEventListener('click', () => {
    kayitP.deleteProject(btn.dataset.delProj);
    setMsg('Proje listeden kaldırıldı.', 'info');
    render();
   });
  });

  const jsonInp = hostEl.querySelector('#pdf-json-import');
  if(jsonInp){
   jsonInp.addEventListener('change', async e => {
    const f = e.target.files[0];
    if(!f) return;
    try{
     const parsed = kayitP.importProjectJson(await f.text());
     hydrateSavedProject(parsed);
     kayitP.saveProject(project);
     activeTab = 'planla';
     setMsg('Proje JSON başarıyla içe aktarıldı (' + project.projectId + ').', 'ok');
     render();
    }catch(err){
     setMsg('JSON içe aktarma hatası: ' + err.message, 'err');
    }
   });
  }

  // Incele sekmesi
  hostEl.querySelectorAll('[data-page]').forEach(btn => {
   btn.addEventListener('click', () => {
    currentPageNo = Number(btn.dataset.page);
    render();
   });
  });

  const drawBtn = hostEl.querySelector('#pdf-toggle-draw');
  if(drawBtn) drawBtn.addEventListener('click', () => { drawRegionMode = !drawRegionMode; render(); });

  const retryBtn = hostEl.querySelector('#pdf-retry-ocr');
  if(retryBtn){
   retryBtn.addEventListener('click', async () => {
    await okuyucu.runPageQueue(project.doc);
    project.analysis = ayristirici.analyzeDocument(project.doc);
    project.model = olcuM.createFromAnalysis(project.doc, project.analysis);
    kayitP.saveProject(project);
    setMsg('OCR taraması yeniden çalıştırıldı.', 'ok');
    render();
   });
  }

  const evCanvas = hostEl.querySelector('#pdf-page-canvas');
  if(evCanvas){
   drawEvidenceCanvas();
   evCanvas.addEventListener('pointerdown', e => {
    if(!drawRegionMode) return;
    const r = evCanvas.getBoundingClientRect();
    drawStart = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
   });
   evCanvas.addEventListener('pointerup', e => {
    if(!drawRegionMode || !drawStart) return;
    const r = evCanvas.getBoundingClientRect();
    const x2 = (e.clientX - r.left) / r.width, y2 = (e.clientY - r.top) / r.height;
    const x = Math.min(drawStart[0], x2), y = Math.min(drawStart[1], y2);
    const w = Math.max(0.05, Math.abs(x2 - drawStart[0])), h = Math.max(0.04, Math.abs(y2 - drawStart[1]));
    drawStart = null;
    highlightBox = { page: currentPageNo, bbox: [x, y, w, h], label: 'Yeni kullanıcı bölgesi' };
    drawEvidenceCanvas();
    const rf = hostEl.querySelector('#pdf-region-form');
    if(rf) rf.hidden = false;
   });
  }

  const regSave = hostEl.querySelector('#pdf-reg-save');
  if(regSave){
   regSave.addEventListener('click', () => {
    const lbl = (hostEl.querySelector('#pdf-reg-label').value || '').trim() || 'Kullanıcı parçası';
    const pair = (hostEl.querySelector('#pdf-reg-pair').value || '').trim();
    if(highlightBox){
     project.model.userRegions.push({ page: highlightBox.page, bbox: highlightBox.bbox, label: lbl });
     if(pair) project.model.facePairs.push({ a: lbl, b: pair, page: highlightBox.page });
     kayitP.saveProject(project);
     drawRegionMode = false;
     setMsg('Bölge "' + lbl + '" kaydedildi' + (pair ? ' ve "' + pair + '" ile eşleştirildi.' : '.'), 'ok');
     render();
    }
   });
  }

  hostEl.querySelectorAll('[data-hl-part]').forEach(btn => {
   btn.addEventListener('click', () => {
    const p = project.analysis.parts[Number(btn.dataset.hlPart)];
    if(p && p.evidences[0]){
     currentPageNo = p.evidences[0].page;
     highlightBox = { page: p.evidences[0].page, bbox: p.evidences[0].bbox, label: p.kod + ' · ' + p.ad };
     render();
    }
   });
  });

  hostEl.querySelectorAll('[data-hl-hw]').forEach(btn => {
   btn.addEventListener('click', () => {
    const h = project.analysis.hardware[Number(btn.dataset.hlHw)];
    if(h && h.evidences[0]){
     currentPageNo = h.evidences[0].page;
     highlightBox = { page: h.evidences[0].page, bbox: h.evidences[0].bbox, label: h.kod + ' · ' + h.ad };
     render();
    }
   });
  });

  hostEl.querySelectorAll('[data-hl-find]').forEach(el => {
   el.addEventListener('click', () => {
    const f = project.analysis.findings[Number(el.dataset.hlFind)];
    if(f){
     currentPageNo = f.page;
     highlightBox = { page: f.page, bbox: f.bbox, label: 'Bulgu S.' + f.page };
     render();
    }
   });
  });

  hostEl.querySelectorAll('[data-hl-step]').forEach(btn => {
   btn.addEventListener('click', () => {
    const s = project.analysis.steps[Number(btn.dataset.hlStep)];
    if(s){ currentPageNo = s.page; highlightBox = { page: s.page, bbox: s.bbox, label: 'Adım ' + s.stepNo }; render(); }
   });
  });

  hostEl.querySelectorAll('[data-hl-safe]').forEach(btn => {
   btn.addEventListener('click', () => {
    const s = project.analysis.safetyItems[Number(btn.dataset.hlSafe)];
    if(s){ currentPageNo = s.page; highlightBox = { page: s.page, bbox: s.bbox, label: 'Güvenlik S.' + s.page }; render(); }
   });
  });

  hostEl.querySelectorAll('[data-resolve-conf]').forEach(btn => {
   btn.addEventListener('click', () => {
    const conf = project.analysis.conflicts.find(c => c.id === btn.dataset.resolveConf);
    if(!conf) return;
    const opt = conf.options[Number(btn.dataset.opt)];
    conf.resolved = true;
    conf.chosenValue = opt.value;
    if(conf.type === 'olcu'){
     olcuM.setMeasurement(project.model, conf.field, opt.value, 'belge');
     project.model.measurements[conf.field].page = opt.page;
     project.model.measurements[conf.field].rawExpr = opt.raw;
    }else if(conf.type === 'donanim_adet'){
     const hw = project.model.hardwareList.find(h => h.kod === conf.field);
     if(hw) hw.bomAdet = opt.value;
    }
    kayitP.saveProject(project);
    setMsg('Çelişki onaylandı: ' + conf.label + ' = ' + opt.value + ' (Sayfa ' + opt.page + ').', 'ok');
    render();
   });
  });

  const applyMissing = hostEl.querySelector('#pdf-apply-missing');
  if(applyMissing){
   applyMissing.addEventListener('click', () => {
    hostEl.querySelectorAll('[data-quick-m]').forEach(inp => {
     if(inp.value.trim() !== ''){
      olcuM.setMeasurement(project.model, inp.dataset.quickM, inp.value, 'kullanici_olcumu');
     }
    });
    kayitP.saveProject(project);
    setMsg('Girilen ölçüler kullanıcı ölçümü olarak kaydedildi.', 'ok');
    render();
   });
  }

  const applyEdu = hostEl.querySelector('#pdf-apply-edu-defaults');
  if(applyEdu){
   applyEdu.addEventListener('click', () => {
    olcuM.applyEducationDefaults(project.model);
    kayitP.saveProject(project);
    setMsg('Eğitim varsayımları açık "Varsayım" etiketiyle dolduruldu (belge kaynağına dönüştürülmedi).', 'info');
    render();
   });
  }

  // Planla sekmesi
  const mountSel = hostEl.querySelector('#pdf-mount-select');
  if(mountSel){
   mountSel.addEventListener('change', () => {
    olcuM.setShelfMount(project.model, mountSel.value);
    kayitP.saveProject(project);
    render();
   });
  }

  hostEl.querySelectorAll('[data-edit-m]').forEach(inp => {
   inp.addEventListener('change', () => {
    const k = inp.dataset.editM;
    const srcEl = hostEl.querySelector('[data-edit-src="' + k + '"]');
    const srcType = srcEl ? srcEl.value : 'kullanici_olcumu';
    olcuM.setMeasurement(project.model, k, inp.value, srcType === 'belge' ? 'kullanici_olcumu' : srcType);
    kayitP.saveProject(project);
    setMsg(project.model.measurements[k].label + ' güncellendi; bağımlı ölçüler ve süreler yeniden hesaplandı.', 'ok');
    render();
   });
  });

  hostEl.querySelectorAll('[data-edit-src]').forEach(sel => {
   sel.addEventListener('change', () => {
    const k = sel.dataset.editSrc;
    const m = project.model.measurements[k];
    if(m && m.value !== null){
     olcuM.setMeasurement(project.model, k, m.value, sel.value);
     kayitP.saveProject(project);
     render();
    }
   });
  });

  hostEl.querySelectorAll('[data-approve-m]').forEach(btn => {
   btn.addEventListener('click', () => {
    const k = btn.dataset.approveM;
    olcuM.approveMeasurement(project.model, k);
    kayitP.saveProject(project);
    setMsg('Varsayım onaylandı (kaynak türü "Varsayım" olarak korundu).', 'info');
    render();
   });
  });

  hostEl.querySelectorAll('[data-set-mode]').forEach(btn => {
   btn.addEventListener('click', () => {
    project.activeMode = btn.dataset.setMode;
    project.provaState.stepIdx = 0;
    project.provaState.completedSteps = [];
    selectedProvaPart = '';
    kayitP.saveProject(project);
    render();
   });
  });

  // 3D Prova sekmesi
  const view3d = hostEl.querySelector('#pdf-3d-view');
  if(view3d){
   destroyScene();
   activeScene = window.TALAS.sahne3d.create(view3d);
   activeScene.focus({ x: 0, y: 122, z: 0, dist: 215, angle: 0.45, elev: 0.36 });
   renderProva3D();
  }

  const pdfLbl = hostEl.querySelector('#pdf-labels');
  let pdfLabelsOn = true;
  if(pdfLbl){
   pdfLbl.addEventListener('click', () => {
    pdfLabelsOn = !pdfLabelsOn;
    if(activeScene) activeScene.setCalloutsVisible(pdfLabelsOn);
    pdfLbl.classList.toggle('active', pdfLabelsOn);
    pdfLbl.setAttribute('aria-pressed', String(pdfLabelsOn));
    pdfLbl.textContent = pdfLabelsOn ? 'Ölçü/Açı: Açık' : 'Ölçü/Açı: Kapalı';
   });
  }

  const pdfMeasure = hostEl.querySelector('#pdf-measure');
  if(pdfMeasure){
   pdfMeasure.addEventListener('click', () => {
    if(!activeScene) return;
    const next = !activeScene.isMeasureMode();
    activeScene.setMeasureMode(next);
    pdfMeasure.classList.toggle('active', next);
    pdfMeasure.setAttribute('aria-pressed', String(next));
    pdfMeasure.textContent = next ? '📏 Metre: Açık' : '📏 Metre: Kapalı';
   });
  }

  const pdfXray = hostEl.querySelector('#pdf-xray');
  if(pdfXray){
   pdfXray.addEventListener('click', () => {
    if(!activeScene) return;
    const next = !activeScene.isXRay();
    activeScene.setXRay(next);
    pdfXray.classList.toggle('active', next);
    pdfXray.setAttribute('aria-pressed', String(next));
    pdfXray.textContent = next ? '🔍 Röntgen: Açık' : '🔍 Röntgen';
   });
  }

  const pdfSound = hostEl.querySelector('#pdf-sound');
  if(pdfSound && window.TALAS.ses){
   pdfSound.addEventListener('click', () => {
    const on = window.TALAS.ses.toggle();
    pdfSound.classList.toggle('active', on);
    pdfSound.textContent = on ? '🔊 Ses' : '🔇 Sessiz';
   });
  }

  const pdfCamReset = hostEl.querySelector('#pdf-cam-reset');
  if(pdfCamReset) pdfCamReset.addEventListener('click', () => activeScene && activeScene.resetCamera());

  const zin = hostEl.querySelector('#pdf-zin');
  const zout = hostEl.querySelector('#pdf-zout');
  if(zin) zin.addEventListener('click', () => activeScene && activeScene.zoomBy(-26));
  if(zout) zout.addEventListener('click', () => activeScene && activeScene.zoomBy(26));

  const expSlider = hostEl.querySelector('#pdf-explode');
  if(expSlider){
   expSlider.addEventListener('input', () => {
    project.provaState.exploded = Number(expSlider.value);
    const lbl = expSlider.previousElementSibling;
    if(lbl) lbl.textContent = '%' + Math.round(project.provaState.exploded * 100);
    renderProva3D();
   });
  }

  const partSel = hostEl.querySelector('#pdf-part-select');
  if(partSel){
   partSel.addEventListener('change', () => {
    selectedProvaPart = partSel.value;
    renderProva3D();
   });
  }

  const openGuide = hostEl.querySelector('#pdf-open-guide');
  if(openGuide) openGuide.addEventListener('click', () => { showProvaGuide = true; render(); });
  const backProva = hostEl.querySelector('#pdf-back-prova');
  if(backProva) backProva.addEventListener('click', () => { showProvaGuide = false; render(); });
  const resumeProva = hostEl.querySelector('#pdf-resume-prova');
  if(resumeProva) resumeProva.addEventListener('click', () => { showProvaGuide = false; render(); });

  const execStep = hostEl.querySelector('#pdf-exec-step');
  if(execStep){
   execStep.addEventListener('click', () => {
    const steps = buildProvaSteps();
    const cur = steps[project.provaState.stepIdx];
    if(!cur) return;
    if(selectedProvaPart !== cur.targetPart){
     project.provaState.attempts++;
     setMsg('Yanlış parça seçildi! Bu adım için hedef bileşen: ' + cur.targetPart + '. Kılavuzdan kontrol edebilirsin.', 'err');
     return;
    }
    if(!project.provaState.completedSteps.includes(cur.id)){
     project.provaState.completedSteps.push(cur.id);
    }
    if(project.provaState.stepIdx < steps.length - 1){
     project.provaState.stepIdx++;
     project.provaState.exploded = Math.max(0, Number((project.provaState.exploded - 0.1).toFixed(2)));
    }
    selectedProvaPart = '';
    kayitP.saveProject(project);
    setMsg('✓ ' + cur.ad + ' tamamlandı.', 'ok');
    render();
   });
  }

  const absStep = hostEl.querySelector('#pdf-abstract-step');
  if(absStep){
   absStep.addEventListener('click', () => {
    const steps = buildProvaSteps();
    const cur = steps[project.provaState.stepIdx];
    if(!cur) return;
    if(!project.provaState.completedSteps.includes(cur.id)) project.provaState.completedSteps.push(cur.id);
    if(!project.provaState.abstractUsed.includes(cur.id)) project.provaState.abstractUsed.push(cur.id);
    if(project.provaState.stepIdx < steps.length - 1) project.provaState.stepIdx++;
    kayitP.saveProject(project);
    setMsg('Bilinmeyen delik derinliği için soyut prova kaydedildi (makineye hazır çıktı olarak işaretlenmedi).', 'info');
    render();
   });
  }

  // Degerlendir sekmesi
  hostEl.querySelectorAll('[data-scen]').forEach(btn => {
   btn.addEventListener('click', () => { activeScenario = btn.dataset.scen; render(); });
  });

  const wkInp = hostEl.querySelector('#pdf-workers');
  if(wkInp){
   wkInp.addEventListener('change', () => {
    project.workerCount = Math.max(1, Math.min(4, Number(wkInp.value) || 1));
    kayitP.saveProject(project);
    render();
   });
  }

  const swStartBtn = hostEl.querySelector('#pdf-sw-start');
  const swPauseBtn = hostEl.querySelector('#pdf-sw-pause');
  const swResumeBtn = hostEl.querySelector('#pdf-sw-resume');
  const swFinishBtn = hostEl.querySelector('#pdf-sw-finish');
  const swSelect = hostEl.querySelector('#pdf-sw-step');

  if(swStartBtn){
   swStartBtn.addEventListener('click', () => {
    sureM.swStart(project.stopwatch, swSelect ? swSelect.value : 'adim-1');
    render();
   });
  }
  if(swPauseBtn) swPauseBtn.addEventListener('click', () => { sureM.swPause(project.stopwatch); render(); });
  if(swResumeBtn) swResumeBtn.addEventListener('click', () => { sureM.swResume(project.stopwatch); render(); });
  if(swFinishBtn){
   swFinishBtn.addEventListener('click', () => {
    const sched = computeSchedules();
    const tl = (project.activeMode === 'kutu_montaji' ? sched.kutu : sched.sifirdan)[activeScenario].timeline;
    const st = tl.find(s => s.id === project.stopwatch.stepId) || tl[0];
    sureM.swFinish(project.stopwatch, st ? st.ad : 'Adım', st ? st.aktifDk : 0);
    kayitP.saveProject(project);
    setMsg('Kronometre ölçümü kaydedildi ve tahminle karşılaştırıldı.', 'ok');
    render();
   });
  }

  if(project && project.stopwatch.running && !project.stopwatch.paused && activeTab === 'degerlendir'){
   stopSwTimer();
   swTimer = setInterval(() => {
    const r = document.getElementById('pdf-sw-readout');
    if(r) r.textContent = window.TALAS.kodlama.fmtClock(sureM.swElapsedSeconds(project.stopwatch));
   }, 500);
  }else{
   stopSwTimer();
  }

  // Disa aktarimlar
  const saveLocal = hostEl.querySelector('#pdf-save-local');
  if(saveLocal){
   saveLocal.addEventListener('click', () => {
    const res = kayitP.saveProject(project);
    setMsg(res.ok ? 'Proje yerel olarak kaydedildi (' + project.projectId + ').' : res.error, res.ok ? 'ok' : 'err');
   });
  }
  const expJson = hostEl.querySelector('#pdf-exp-json');
  if(expJson){
   expJson.addEventListener('click', () => {
    kayitP.downloadText(project.projectId + '.json', kayitP.exportProjectJson(project), 'application/json;charset=utf-8');
    setMsg('Proje JSON indirildi.', 'ok');
   });
  }
  const expCsv = hostEl.querySelector('#pdf-exp-csv');
  if(expCsv){
   expCsv.addEventListener('click', () => {
    kayitP.downloadText(project.projectId + '-parcalar.csv', kayitP.exportPartsCsv(project.model), 'text/csv;charset=utf-8');
    setMsg('CSV parça listesi indirildi.', 'ok');
   });
  }
  const expRep = hostEl.querySelector('#pdf-exp-rep');
  if(expRep){
   expRep.addEventListener('click', () => {
    computeSchedules();
    kayitP.downloadText(project.projectId + '-olcu-raporu.txt', kayitP.exportMeasurementReport(project), 'text/plain;charset=utf-8');
    setMsg('Kaynaklı ölçü raporu indirildi.', 'ok');
   });
  }
  const printG = hostEl.querySelector('#pdf-print-guide');
  if(printG){
   printG.addEventListener('click', () => {
    if(sheetEl) sheetEl.innerHTML = kayitP.renderPrintableGuide(project);
    window.print();
   });
  }
 }

 function render(){
  if(!hostEl) return;
  const isProva3D = activeTab === 'prova' && !showProvaGuide && !!project;
  if(!isProva3D) destroyScene();
  document.body.classList.toggle('is-workshop', isProva3D);

  let bodyHtml = '';
  if(activeTab === 'yukle' || !project) bodyHtml = renderYukle();
  else if(activeTab === 'incele') bodyHtml = renderIncele();
  else if(activeTab === 'planla') bodyHtml = renderPlanla();
  else if(activeTab === 'prova') bodyHtml = renderProva();
  else bodyHtml = renderDegerlendir();

  hostEl.innerHTML =
   '<div class="pdf-studio-wrap">' +
    '<div class="pdf-studio-head">' +
     renderTabs() +
     (!isProva3D ? '<div id="pdf-msg" class="pdf-msg'+(statusMsg ? ' is-' + statusType : '')+'" role="status">'+esc(statusMsg)+'</div>' : '') +
    '</div>' +
    bodyHtml +
   '</div>';

  bindEvents();
  if(window.TALAS.araclar) window.TALAS.araclar.bindEffects(hostEl);
  if(window.TALAS.ekipman) window.TALAS.ekipman.bindBlock(hostEl, () => render());
  if(isProva3D && statusMsg) setMsg(statusMsg, statusType);
 }

 function mount(appElement, sheetElement){
  hostEl = appElement;
  sheetEl = sheetElement;
  render();
 }

 function unmount(){
  destroyScene();
  stopSwTimer();
  hostEl = null;
 }

 return {
  mount,
  unmount,
  loadSynthetic,
  loadUserFile,
  openSavedProject,
  hydrateSavedProject,
  setTab: t => { activeTab = t; showProvaGuide = false; render(); },
  toggleGuide: v => { showProvaGuide = !!v; render(); },
  getProject: () => project,
  getActiveTab: () => activeTab,
  isGuideOpen: () => showProvaGuide,
  buildProvaSteps
 };
})();
