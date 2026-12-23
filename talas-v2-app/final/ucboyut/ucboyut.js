window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 05: 3D Tasarım ve Dijital Montaj
// Mevcut TALAS.sahne3d sarmalayıcısı, 6 ürün şablonu (raf, kutu, cerceve, cekmece, masa, tezgah),
// veri güdümlü donanım işaretleme, 18 -> 16 mm raf boşluk yakın çekimi, görsel hata açıklamaları
// ve görsel temsilden ayrılmış matematiksel AABB çarpışma denetimi.
window.TALAS.final.ucboyut = (function(){
 const MM_TO_SCENE = 0.1; // sahne3d olcegi: 1 birim = 10 mm
 const BENCH_Y = 80; // sahne3d tezgah ust yuzeyi
 const COLLISION_EPS_MM = 0.05; // Yuzey temasi (0 mm) carpisma sayilmaz
 const UNVERIFIED_HW_LABEL = 'Temsili donanım — doğrulanmamış';
 const TEMPLATES = ['raf', 'kutu', 'cerceve', 'cekmece', 'masa', 'tezgah'];

 const HARDWARE_KEYWORDS = {
  kavela: { kind: 'kavela', title: 'Kavela pimi' },
  dowel: { kind: 'kavela', title: 'Kavela pimi' },
  civata: { kind: 'civata', title: 'Gövde cıvatası' },
  bolt: { kind: 'civata', title: 'Gövde cıvatası' },
  vida: { kind: 'vida', title: 'Montaj vidası' },
  screw: { kind: 'vida', title: 'Montaj vidası' },
  ray: { kind: 'ray', title: 'Çekmece rayı' },
  slide: { kind: 'ray', title: 'Çekmece rayı' },
  mentese: { kind: 'mentese', title: 'Kapak menteşesi' },
  hinge: { kind: 'mentese', title: 'Kapak menteşesi' },
  minifiks: { kind: 'minifiks', title: 'Minifiks bağlantı' },
  kanal: { kind: 'kanal', title: 'Geçme kanalı' },
  gecmeli: { kind: 'kanal', title: 'Geçme kanalı' },
  gonye_45: { kind: 'gonye', title: '45° gönye birleşimi' }
 };

 function round2(n){
  if(n === null || n === undefined || !Number.isFinite(Number(n))) return 0;
  const r = Number(Number(n).toFixed(2));
  return Object.is(r, -0) ? 0 : r;
 }

 function numOr(val, fallback){
  const n = Number(val);
  return (val !== null && val !== undefined && val !== '' && Number.isFinite(n)) ? n : fallback;
 }

 function clamp(v, lo, hi){
  return Math.max(lo, Math.min(hi, v));
 }

 function cloneJson(obj){
  return JSON.parse(JSON.stringify(obj));
 }

 function getMVal(project, key){
  const M = project && project.measurements;
  if(!M || !M[key]) return null;
  const m = M[key];
  if(m.valueMm === null || m.valueMm === undefined || m.source === 'bilinmiyor') return null;
  const n = Number(m.valueMm);
  return Number.isFinite(n) ? n : null;
 }

 function findPart(project, id){
  const parts = (project && Array.isArray(project.parts)) ? project.parts : [];
  return parts.find(p => p && p.id === id) || null;
 }

 function materialToSceneKey(mat){
  const s = String(mat || '').toLowerCase();
  if(s === 'belirsiz' || !s) return 'ghost';
  if(s.includes('hus') || s.includes('mdf') || s.includes('sunta') || s.includes('kontr')) return 'birch';
  if(s.includes('cam') || s.includes('ladin') || s.includes('pine')) return 'pine';
  if(s.includes('ceviz') || s.includes('koyu') || s.includes('walnut')) return 'dark';
  return 'oak';
 }

 function mmToScenePos(xMm, yMm, zMm){
  return [
   round2(xMm * MM_TO_SCENE),
   round2(BENCH_Y + yMm * MM_TO_SCENE),
   round2(zMm * MM_TO_SCENE)
  ];
 }

 function hasTemplateMeasurements(project){
  if(!project || !project.measurements || typeof project.measurements !== 'object') return false;
  return Object.keys(project.measurements).length > 0;
 }

 // ---------------------------------------------------------------------------
 // 1. 6 ÜRÜN ŞABLONU İÇİN PARAMETRİK 3D DİJİTAL MONTAJ YERLEŞİMİ (mm birimi)
 // ---------------------------------------------------------------------------
 function makeNode(cfg){
  const part = cfg.part || {};
  const t = part.transform || {};
  const lf = part.localFaces || { refFace: 'on', topFace: 'ust' };
  const basePos = { x: round2(cfg.x || 0), y: round2(cfg.y || 0), z: round2(cfg.z || 0) };
  const baseRot = { rx: round2(cfg.rx || 0), ry: round2(cfg.ry || 0), rz: round2(cfg.rz || 0) };
  const userOffset = {
   x: round2(numOr(t.x, 0)),
   y: round2(numOr(t.y, 0)),
   z: round2(numOr(t.z, 0))
  };
  const userRot = {
   rx: round2(numOr(t.rx, 0)),
   ry: round2(numOr(t.ry, 0)),
   rz: round2(numOr(t.rz, 0))
  };
  return {
   id: cfg.id,
   partId: part.id || cfg.partId || cfg.id,
   instanceIndex: cfg.instanceIndex || 1,
   name: cfg.name || part.name || cfg.id,
   material: part.material || cfg.material || 'belirsiz',
   sceneMatKey: materialToSceneKey(part.material || cfg.material),
   sizeMm: {
    w: round2(cfg.w),
    h: round2(cfg.h),
    d: round2(cfg.d)
   },
   basePos,
   baseRot,
   userOffset,
   userRot,
   explodeDir: cfg.explodeDir || [0, 1, 0],
   explodeDistMm: numOr(cfg.explodeDistMm, 120),
   assemblyOrder: numOr(cfg.assemblyOrder, 0),
   refFace: cfg.refFace || lf.refFace || 'on',
   topFace: lf.topFace || 'ust',
   representative: !!(cfg.representative || part.representative),
   hasValidDims: cfg.hasValidDims !== false && cfg.w > 0 && cfg.h > 0 && cfg.d > 0,
   holes: Array.isArray(part.holes) ? cloneJson(part.holes) : [],
   angleLeftDeg: numOr(part.angleLeftDeg, 90),
   angleRightDeg: numOr(part.angleRightDeg, 90),
   meta: cfg.meta || {}
  };
 }

 function buildRawNodes(project){
  const parts = (project && Array.isArray(project.parts)) ? project.parts : [];
  const nodes = [];
  parts.forEach((p, idx) => {
   if(!p) return;
   const sz = p.netSizeMm || {};
   const len = sz.length;
   const wid = sz.width;
   const thk = sz.thickness;
   const valid = len !== null && wid !== null && thk !== null && Number(len) > 0 && Number(wid) > 0 && Number(thk) > 0;
   const w = valid ? Number(len) : 100;
   const h = valid ? Number(thk) : 18;
   const d = valid ? Number(wid) : 100;
   const qty = Math.max(1, Math.round(numOr(p.quantity, 1)));
   for(let q = 0; q < qty; q++){
    nodes.push(makeNode({
     id: qty > 1 ? (p.id + '#' + (q + 1)) : p.id,
     part: p,
     instanceIndex: q + 1,
     name: qty > 1 ? (p.name + ' #' + (q + 1)) : p.name,
     x: 0,
     y: valid ? (h / 2) : (idx * 30 + h / 2),
     z: 0,
     w, h, d,
     explodeDir: [idx % 2 ? 1 : -1, 0.5, q * 0.4],
     explodeDistMm: 100,
     assemblyOrder: nodes.length,
     representative: !valid || !!p.representative,
     hasValidDims: valid
    }));
   }
  });
  return nodes;
 }

 function buildAssemblyLayout(project, opts){
  const o = opts || {};
  if(!project || typeof project !== 'object'){
   return { templateId: 'serbest', nodes: [], boundsMm: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }, representative: true, rawMode: true };
  }

  const tpl = project.templateId || 'serbest';
  const useRaw = !!o.useRawTransforms || !TEMPLATES.includes(tpl) || !hasTemplateMeasurements(project) || (project.meta && project.meta.customTransforms === true);

  let nodes = [];
  let representative = false;

  if(useRaw){
   nodes = buildRawNodes(project);
   representative = nodes.some(n => n.representative);
  }else if(tpl === 'raf'){
   const pYan = findPart(project, 'P01');
   const pRaf = findPart(project, 'P02');
   const disEnVal = getMVal(project, 'dis_en');
   const disBoyVal = getMVal(project, 'dis_boy');
   const derVal = getMVal(project, 'derinlik');
   const kalVal = getMVal(project, 'yan_kalinlik') !== null ? getMVal(project, 'yan_kalinlik') : getMVal(project, 'panel_kalinlik');
   const boslukVal = getMVal(project, 'toplam_bosluk');
   const rafAdetVal = getMVal(project, 'raf_adet');
   const rafNetVal = getMVal(project, 'raf_net_en');

   const missingDims = disEnVal === null || disBoyVal === null || derVal === null || kalVal === null;
   if(missingDims) representative = true;

   const disEn = numOr(disEnVal, 800);
   const disBoy = numOr(disBoyVal, pYan && pYan.netSizeMm ? pYan.netSizeMm.length : 900);
   const der = numOr(derVal, pYan && pYan.netSizeMm ? pYan.netSizeMm.width : 280);
   const kal = numOr(kalVal, pYan && pYan.netSizeMm ? pYan.netSizeMm.thickness : 18);
   const bosluk = numOr(boslukVal, 2);
   const rafAdet = Math.max(1, Math.round(numOr(rafAdetVal, pRaf ? pRaf.quantity : 3)));
   const rafLen = numOr(
    pRaf && pRaf.netSizeMm && pRaf.netSizeMm.length !== null ? pRaf.netSizeMm.length : rafNetVal,
    Math.max(40, disEn - 2 * kal - bosluk)
   );
   const rafDer = numOr(pRaf && pRaf.netSizeMm ? pRaf.netSizeMm.width : null, Math.max(40, der - 2));
   const rafKal = numOr(pRaf && pRaf.netSizeMm ? pRaf.netSizeMm.thickness : null, kal);
   const hasValid = !missingDims && disEn > 0 && disBoy > 0 && der > 0 && kal > 0 && rafLen > 0;

   nodes.push(makeNode({
    id: 'P01#1', part: pYan || { id: 'P01', name: 'Sol Yan Panel', material: 'mdf_lam' },
    instanceIndex: 1, name: 'Sol Yan Panel',
    x: -(disEn / 2 - kal / 2), y: disBoy / 2, z: 0,
    w: kal, h: disBoy, d: der,
    explodeDir: [-1, 0, 0], explodeDistMm: 140, assemblyOrder: 0,
    refFace: (pYan && pYan.localFaces && pYan.localFaces.refFace) || 'ic',
    representative: missingDims || !!(pYan && pYan.representative),
    hasValidDims: hasValid
   }));
   nodes.push(makeNode({
    id: 'P01#2', part: pYan || { id: 'P01', name: 'Sağ Yan Panel', material: 'mdf_lam' },
    instanceIndex: 2, name: 'Sağ Yan Panel',
    x: +(disEn / 2 - kal / 2), y: disBoy / 2, z: 0,
    w: kal, h: disBoy, d: der,
    explodeDir: [1, 0, 0], explodeDistMm: 140, assemblyOrder: 1,
    refFace: (pYan && pYan.localFaces && pYan.localFaces.refFace) || 'ic',
    representative: missingDims || !!(pYan && pYan.representative),
    hasValidDims: hasValid
   }));

   const yMin = rafKal / 2 + 40;
   const yMax = Math.max(yMin + rafKal, disBoy - rafKal / 2 - 40);
   for(let i = 0; i < rafAdet; i++){
    const frac = rafAdet === 1 ? 0.5 : (i / (rafAdet - 1));
    const sy = yMin + (yMax - yMin) * frac;
    nodes.push(makeNode({
     id: 'P02#' + (i + 1), part: pRaf || { id: 'P02', name: 'Ara Raf', material: 'mdf_lam' },
     instanceIndex: i + 1, name: (pRaf ? pRaf.name : 'Ara Raf') + ' #' + (i + 1),
     x: 0, y: sy, z: 0,
     w: rafLen, h: rafKal, d: rafDer,
     explodeDir: [0, (frac - 0.5) * 0.4, 1], explodeDistMm: 150, assemblyOrder: 2 + i,
     refFace: (pRaf && pRaf.localFaces && pRaf.localFaces.refFace) || 'on',
     representative: missingDims || !!(pRaf && pRaf.representative),
     hasValidDims: hasValid,
     meta: { shelfIndex: i, shelfMount: (project.meta && project.meta.shelfMount) || 'arada' }
    }));
   }
  }else if(tpl === 'kutu'){
   const p01 = findPart(project, 'P01');
   const p02 = findPart(project, 'P02');
   const p03 = findPart(project, 'P03');
   const disEn = numOr(getMVal(project, 'dis_en'), 260);
   const der = numOr(getMVal(project, 'derinlik'), 160);
   const disBoy = numOr(getMVal(project, 'dis_boy'), 120);
   const t = numOr(getMVal(project, 't'), 18);
   const icEn = Math.max(10, disEn - 2 * t);
   const icDer = Math.max(10, der - 2 * t);
   const tabanKal = numOr(p03 && p03.netSizeMm ? p03.netSizeMm.thickness : 6, 6);

   nodes.push(makeNode({
    id: 'P03#1', part: p03 || { id: 'P03', name: 'Alt Taban', material: 'hus_kontrplak' },
    instanceIndex: 1, name: 'Alt Taban',
    x: 0, y: tabanKal / 2, z: 0,
    w: icEn, h: tabanKal, d: icDer,
    explodeDir: [0, -1, 0], explodeDistMm: 90, assemblyOrder: 0, refFace: 'ust'
   }));
   nodes.push(makeNode({
    id: 'P02#1', part: p02 || { id: 'P02', name: 'Sol İç Yan Duvar', material: 'kayin_masif' },
    instanceIndex: 1, name: 'Sol İç Yan Duvar',
    x: -(disEn / 2 - t / 2), y: disBoy / 2, z: 0,
    w: t, h: disBoy, d: icDer,
    explodeDir: [-1, 0, 0], explodeDistMm: 100, assemblyOrder: 1, refFace: 'ic'
   }));
   nodes.push(makeNode({
    id: 'P02#2', part: p02 || { id: 'P02', name: 'Sağ İç Yan Duvar', material: 'kayin_masif' },
    instanceIndex: 2, name: 'Sağ İç Yan Duvar',
    x: +(disEn / 2 - t / 2), y: disBoy / 2, z: 0,
    w: t, h: disBoy, d: icDer,
    explodeDir: [1, 0, 0], explodeDistMm: 100, assemblyOrder: 2, refFace: 'ic'
   }));
   nodes.push(makeNode({
    id: 'P01#1', part: p01 || { id: 'P01', name: 'Ön Kutu Duvarı', material: 'kayin_masif' },
    instanceIndex: 1, name: 'Ön Kutu Duvarı',
    x: 0, y: disBoy / 2, z: +(der / 2 - t / 2),
    w: disEn, h: disBoy, d: t,
    explodeDir: [0, 0, 1], explodeDistMm: 110, assemblyOrder: 3, refFace: 'on'
   }));
   nodes.push(makeNode({
    id: 'P01#2', part: p01 || { id: 'P01', name: 'Arka Kutu Duvarı', material: 'kayin_masif' },
    instanceIndex: 2, name: 'Arka Kutu Duvarı',
    x: 0, y: disBoy / 2, z: -(der / 2 - t / 2),
    w: disEn, h: disBoy, d: t,
    explodeDir: [0, 0, -1], explodeDistMm: 110, assemblyOrder: 4, refFace: 'arka'
   }));
  }else if(tpl === 'cerceve'){
   const p01 = findPart(project, 'P01');
   const p02 = findPart(project, 'P02');
   const w = numOr(getMVal(project, 'w'), 400);
   const h = numOr(getMVal(project, 'h'), 300);
   const t = numOr(getMVal(project, 't'), 25);
   const kal = numOr(getMVal(project, 'kalinlik'), 18);
   const innerH = h - 2 * t;
   // 45° gonye kesimlerinde dikey cita govdesi ust/alt cita ile ust uste binmez; gecersiz (innerH <= 0) durumda cakisma olusur
   const sideEffH = innerH > 0 ? innerH : Math.max(t, h);

   nodes.push(makeNode({
    id: 'P01#1', part: p01 || { id: 'P01', name: 'Alt Yatay Çıta', material: 'mese_masif' },
    instanceIndex: 1, name: 'Alt Yatay Çıta (45°)',
    x: 0, y: t / 2, z: 0,
    w: w, h: t, d: kal,
    explodeDir: [0, -1, 0], explodeDistMm: 90, assemblyOrder: 0, refFace: 'on',
    meta: { miterDeg: 45, nominalLengthMm: w }
   }));
   nodes.push(makeNode({
    id: 'P02#1', part: p02 || { id: 'P02', name: 'Sol Dikey Çıta', material: 'mese_masif' },
    instanceIndex: 1, name: 'Sol Dikey Çıta (45°)',
    x: -(w / 2 - t / 2), y: h / 2, z: 0,
    w: t, h: sideEffH, d: kal,
    explodeDir: [-1, 0, 0], explodeDistMm: 90, assemblyOrder: 1, refFace: 'on',
    meta: { miterDeg: 45, nominalLengthMm: h }
   }));
   nodes.push(makeNode({
    id: 'P02#2', part: p02 || { id: 'P02', name: 'Sağ Dikey Çıta', material: 'mese_masif' },
    instanceIndex: 2, name: 'Sağ Dikey Çıta (45°)',
    x: +(w / 2 - t / 2), y: h / 2, z: 0,
    w: t, h: sideEffH, d: kal,
    explodeDir: [1, 0, 0], explodeDistMm: 90, assemblyOrder: 2, refFace: 'on',
    meta: { miterDeg: 45, nominalLengthMm: h }
   }));
   nodes.push(makeNode({
    id: 'P01#2', part: p01 || { id: 'P01', name: 'Üst Yatay Çıta', material: 'mese_masif' },
    instanceIndex: 2, name: 'Üst Yatay Çıta (45°)',
    x: 0, y: h - t / 2, z: 0,
    w: w, h: t, d: kal,
    explodeDir: [0, 1, 0], explodeDistMm: 90, assemblyOrder: 3, refFace: 'on',
    meta: { miterDeg: 45, nominalLengthMm: w }
   }));
  }else if(tpl === 'cekmece'){
   const p01 = findPart(project, 'P01');
   const p02 = findPart(project, 'P02');
   const p03 = findPart(project, 'P03');
   const w = numOr(getMVal(project, 'w'), 615);
   const r = numOr(getMVal(project, 'r'), 12.5);
   const t = numOr(getMVal(project, 't'), 18);
   const der = numOr(getMVal(project, 'derinlik'), 450);
   const yuk = numOr(getMVal(project, 'yukseklik'), 140);
   const boxW = numOr(getMVal(project, 'boxW'), w - 2 * r);
   const frontW = numOr(getMVal(project, 'frontW'), boxW - 2 * t);
   const tabanKal = numOr(p03 && p03.netSizeMm ? p03.netSizeMm.thickness : 6, 6);
   const adet = clamp(Math.round(numOr(getMVal(project, 'cekmece_adet'), 1)), 1, 6);
   const wallFrontW = frontW > 0 ? frontW : Math.max(10, boxW);
   const wallBoxW = boxW > 0 ? boxW : Math.max(20, w);

   let order = 0;
   for(let c = 0; c < adet; c++){
    const baseY = c * (yuk + tabanKal + 24);
    const sfx = adet > 1 ? (' [Ç' + (c + 1) + ']') : '';
    nodes.push(makeNode({
     id: 'P03#' + (c + 1), part: p03 || { id: 'P03', name: 'Alt Taban', material: 'hus_kontrplak' },
     instanceIndex: c + 1, name: 'Çekmece Alt Tabanı' + sfx,
     x: 0, y: baseY + tabanKal / 2, z: 0,
     w: wallBoxW, h: tabanKal, d: der,
     explodeDir: [0, -0.8, c * 0.25], explodeDistMm: 100, assemblyOrder: order++, refFace: 'ust'
    }));
    nodes.push(makeNode({
     id: 'P01#' + (c * 2 + 1), part: p01 || { id: 'P01', name: 'Yan Panel', material: 'hus_kontrplak' },
     instanceIndex: c * 2 + 1, name: 'Sol Yan Panel' + sfx,
     x: -(wallBoxW / 2 - t / 2), y: baseY + tabanKal + yuk / 2, z: 0,
     w: t, h: yuk, d: der,
     explodeDir: [-1, 0, 0], explodeDistMm: 120, assemblyOrder: order++, refFace: 'dis'
    }));
    nodes.push(makeNode({
     id: 'P01#' + (c * 2 + 2), part: p01 || { id: 'P01', name: 'Yan Panel', material: 'hus_kontrplak' },
     instanceIndex: c * 2 + 2, name: 'Sağ Yan Panel' + sfx,
     x: +(wallBoxW / 2 - t / 2), y: baseY + tabanKal + yuk / 2, z: 0,
     w: t, h: yuk, d: der,
     explodeDir: [1, 0, 0], explodeDistMm: 120, assemblyOrder: order++, refFace: 'dis'
    }));
    nodes.push(makeNode({
     id: 'P02#' + (c * 2 + 1), part: p02 || { id: 'P02', name: 'Ön Ara Parça', material: 'hus_kontrplak' },
     instanceIndex: c * 2 + 1, name: 'Ön Ara Parça' + sfx,
     x: 0, y: baseY + tabanKal + yuk / 2, z: +(der / 2 - t / 2),
     w: wallFrontW, h: yuk, d: t,
     explodeDir: [0, 0, 1], explodeDistMm: 120, assemblyOrder: order++, refFace: 'on'
    }));
    nodes.push(makeNode({
     id: 'P02#' + (c * 2 + 2), part: p02 || { id: 'P02', name: 'Arka Ara Parça', material: 'hus_kontrplak' },
     instanceIndex: c * 2 + 2, name: 'Arka Ara Parça' + sfx,
     x: 0, y: baseY + tabanKal + yuk / 2, z: -(der / 2 - t / 2),
     w: wallFrontW, h: yuk, d: t,
     explodeDir: [0, 0, -1], explodeDistMm: 120, assemblyOrder: order++, refFace: 'arka'
    }));
   }
  }else if(tpl === 'masa'){
   const pTop = findPart(project, 'P01');
   const pLeg = findPart(project, 'A01');
   const pLong = findPart(project, 'K01');
   const pShort = findPart(project, 'K02');
   const w = numOr(getMVal(project, 'w'), 1420);
   const d = numOr(getMVal(project, 'd'), 735);
   const h = numOr(getMVal(project, 'h'), 762);
   const t = numOr(getMVal(project, 't'), 32);
   const b = numOr(getMVal(project, 'b'), 65);
   const e = numOr(getMVal(project, 'e'), 45);
   const kayitEn = numOr(getMVal(project, 'kayit_en'), 90);
   const kayitKal = numOr(getMVal(project, 'kayit_kalinlik'), 18);
   const legLen = Math.max(40, numOr(getMVal(project, 'legLen'), h - t));
   const longRail = numOr(getMVal(project, 'longRail'), w - 2 * (e + b));
   const shortRail = numOr(getMVal(project, 'shortRail'), d - 2 * (e + b));

   const lx = w / 2 - e - b / 2;
   const lz = d / 2 - e - b / 2;
   const legCoords = [
    [-lx, +lz, 'Ön Sol Ayak'],
    [+lx, +lz, 'Ön Sağ Ayak'],
    [-lx, -lz, 'Arka Sol Ayak'],
    [+lx, -lz, 'Arka Sağ Ayak']
   ];
   legCoords.forEach((lc, idx) => {
    nodes.push(makeNode({
     id: 'A01#' + (idx + 1), part: pLeg || { id: 'A01', name: 'Taşıyıcı Ayak', material: 'mese_masif' },
     instanceIndex: idx + 1, name: lc[2],
     x: lc[0], y: legLen / 2, z: lc[1],
     w: b, h: legLen, d: b,
     explodeDir: [Math.sign(lc[0]) || 1, -0.35, Math.sign(lc[1]) || 1], explodeDistMm: 140,
     assemblyOrder: idx, refFace: 'on'
    }));
   });
   nodes.push(makeNode({
    id: 'K01#1', part: pLong || { id: 'K01', name: 'Ön Uzun Kayıt', material: 'mese_masif' },
    instanceIndex: 1, name: 'Ön Uzun Kayıt',
    x: 0, y: legLen - kayitEn / 2, z: +lz,
    w: Math.max(10, longRail), h: kayitEn, d: kayitKal,
    explodeDir: [0, 0, 1], explodeDistMm: 140, assemblyOrder: 4, refFace: 'on'
   }));
   nodes.push(makeNode({
    id: 'K01#2', part: pLong || { id: 'K01', name: 'Arka Uzun Kayıt', material: 'mese_masif' },
    instanceIndex: 2, name: 'Arka Uzun Kayıt',
    x: 0, y: legLen - kayitEn / 2, z: -lz,
    w: Math.max(10, longRail), h: kayitEn, d: kayitKal,
    explodeDir: [0, 0, -1], explodeDistMm: 140, assemblyOrder: 5, refFace: 'arka'
   }));
   nodes.push(makeNode({
    id: 'K02#1', part: pShort || { id: 'K02', name: 'Sol Kısa Kayıt', material: 'mese_masif' },
    instanceIndex: 1, name: 'Sol Kısa Kayıt',
    x: -lx, y: legLen - kayitEn / 2, z: 0,
    w: kayitKal, h: kayitEn, d: Math.max(10, shortRail),
    explodeDir: [-1, 0, 0], explodeDistMm: 140, assemblyOrder: 6, refFace: 'sol'
   }));
   nodes.push(makeNode({
    id: 'K02#2', part: pShort || { id: 'K02', name: 'Sağ Kısa Kayıt', material: 'mese_masif' },
    instanceIndex: 2, name: 'Sağ Kısa Kayıt',
    x: +lx, y: legLen - kayitEn / 2, z: 0,
    w: kayitKal, h: kayitEn, d: Math.max(10, shortRail),
    explodeDir: [1, 0, 0], explodeDistMm: 140, assemblyOrder: 7, refFace: 'sag'
   }));
   nodes.push(makeNode({
    id: 'P01#1', part: pTop || { id: 'P01', name: 'Masa Tablası', material: 'mese_masif' },
    instanceIndex: 1, name: 'Masa Tablası',
    x: 0, y: legLen + t / 2, z: 0,
    w: w, h: t, d: d,
    explodeDir: [0, 1.2, 0], explodeDistMm: 160, assemblyOrder: 8, refFace: 'ust'
   }));
  }else if(tpl === 'tezgah'){
   const pTop = findPart(project, 'P01');
   const pLeg = findPart(project, 'A01');
   const pLong = findPart(project, 'K01');
   const pShort = findPart(project, 'K02');
   const pShelf = findPart(project, 'P02');
   const disEn = numOr(getMVal(project, 'dis_en'), 1500);
   const der = numOr(getMVal(project, 'derinlik'), 700);
   const disBoy = numOr(getMVal(project, 'dis_boy'), 850);
   const tablaKal = numOr(getMVal(project, 'tabla_kalinlik'), 36);
   const ayakKesit = numOr(getMVal(project, 'ayak_kesit'), 70);
   const tasma = numOr(getMVal(project, 'tasma'), 50);
   const ayakBoyu = Math.max(80, numOr(getMVal(project, 'ayak_boyu'), disBoy - tablaKal));
   const uzunKayit = numOr(getMVal(project, 'uzun_kayit'), disEn - 2 * (tasma + ayakKesit));
   const kisaKayit = numOr(getMVal(project, 'kisa_kayit'), der - 2 * (tasma + ayakKesit));
   const altRafEn = numOr(getMVal(project, 'alt_raf_en'), uzunKayit);
   const layerThk = round2(tablaKal / 2);
   const railH = numOr(pLong && pLong.netSizeMm ? pLong.netSizeMm.width : 90, 90);
   const railT = numOr(pLong && pLong.netSizeMm ? pLong.netSizeMm.thickness : 35, 35);
   const shelfT = numOr(pShelf && pShelf.netSizeMm ? pShelf.netSizeMm.thickness : 18, 18);

   const lx = disEn / 2 - tasma - ayakKesit / 2;
   const lz = der / 2 - tasma - ayakKesit / 2;
   const lowRailBottom = Math.min(180, Math.max(80, ayakBoyu * 0.22));
   const legCoords = [
    [-lx, +lz, 'Ön Sol Tezgâh Ayağı'],
    [+lx, +lz, 'Ön Sağ Tezgâh Ayağı'],
    [-lx, -lz, 'Arka Sol Tezgâh Ayağı'],
    [+lx, -lz, 'Arka Sağ Tezgâh Ayağı']
   ];
   let ord = 0;
   legCoords.forEach((lc, idx) => {
    nodes.push(makeNode({
     id: 'A01#' + (idx + 1), part: pLeg || { id: 'A01', name: 'Tezgâh Taşıyıcı Ayak', material: 'cam_masif' },
     instanceIndex: idx + 1, name: lc[2],
     x: lc[0], y: ayakBoyu / 2, z: lc[1],
     w: ayakKesit, h: ayakBoyu, d: ayakKesit,
     explodeDir: [Math.sign(lc[0]) || 1, -0.25, Math.sign(lc[1]) || 1], explodeDistMm: 160,
     assemblyOrder: ord++, refFace: 'on'
    }));
   });
   // Ust uzun ve kisa kayitlar
   nodes.push(makeNode({
    id: 'K01#1', part: pLong || { id: 'K01', name: 'Üst Ön Uzun Kayıt', material: 'cam_masif' },
    instanceIndex: 1, name: 'Üst Ön Uzun Kayıt',
    x: 0, y: ayakBoyu - railH / 2, z: +lz,
    w: Math.max(10, uzunKayit), h: railH, d: railT,
    explodeDir: [0, 0.2, 1], explodeDistMm: 150, assemblyOrder: ord++, refFace: 'on'
   }));
   nodes.push(makeNode({
    id: 'K01#2', part: pLong || { id: 'K01', name: 'Üst Arka Uzun Kayıt', material: 'cam_masif' },
    instanceIndex: 2, name: 'Üst Arka Uzun Kayıt',
    x: 0, y: ayakBoyu - railH / 2, z: -lz,
    w: Math.max(10, uzunKayit), h: railH, d: railT,
    explodeDir: [0, 0.2, -1], explodeDistMm: 150, assemblyOrder: ord++, refFace: 'arka'
   }));
   nodes.push(makeNode({
    id: 'K02#1', part: pShort || { id: 'K02', name: 'Üst Sol Kısa Kayıt', material: 'cam_masif' },
    instanceIndex: 1, name: 'Üst Sol Kısa Kayıt',
    x: -lx, y: ayakBoyu - railH / 2, z: 0,
    w: railT, h: railH, d: Math.max(10, kisaKayit),
    explodeDir: [-1, 0.2, 0], explodeDistMm: 150, assemblyOrder: ord++, refFace: 'sol'
   }));
   nodes.push(makeNode({
    id: 'K02#2', part: pShort || { id: 'K02', name: 'Üst Sağ Kısa Kayıt', material: 'cam_masif' },
    instanceIndex: 2, name: 'Üst Sağ Kısa Kayıt',
    x: +lx, y: ayakBoyu - railH / 2, z: 0,
    w: railT, h: railH, d: Math.max(10, kisaKayit),
    explodeDir: [1, 0.2, 0], explodeDistMm: 150, assemblyOrder: ord++, refFace: 'sag'
   }));
   // Alt uzun ve kisa kayitlar
   nodes.push(makeNode({
    id: 'K01#3', part: pLong || { id: 'K01', name: 'Alt Ön Uzun Kayıt', material: 'cam_masif' },
    instanceIndex: 3, name: 'Alt Ön Uzun Kayıt',
    x: 0, y: lowRailBottom + railH / 2, z: +lz,
    w: Math.max(10, uzunKayit), h: railH, d: railT,
    explodeDir: [0, -0.2, 1], explodeDistMm: 150, assemblyOrder: ord++, refFace: 'on'
   }));
   nodes.push(makeNode({
    id: 'K01#4', part: pLong || { id: 'K01', name: 'Alt Arka Uzun Kayıt', material: 'cam_masif' },
    instanceIndex: 4, name: 'Alt Arka Uzun Kayıt',
    x: 0, y: lowRailBottom + railH / 2, z: -lz,
    w: Math.max(10, uzunKayit), h: railH, d: railT,
    explodeDir: [0, -0.2, -1], explodeDistMm: 150, assemblyOrder: ord++, refFace: 'arka'
   }));
   nodes.push(makeNode({
    id: 'K02#3', part: pShort || { id: 'K02', name: 'Alt Sol Kısa Kayıt', material: 'cam_masif' },
    instanceIndex: 3, name: 'Alt Sol Kısa Kayıt',
    x: -lx, y: lowRailBottom + railH / 2, z: 0,
    w: railT, h: railH, d: Math.max(10, kisaKayit),
    explodeDir: [-1, -0.2, 0], explodeDistMm: 150, assemblyOrder: ord++, refFace: 'sol'
   }));
   nodes.push(makeNode({
    id: 'K02#4', part: pShort || { id: 'K02', name: 'Alt Sağ Kısa Kayıt', material: 'cam_masif' },
    instanceIndex: 4, name: 'Alt Sağ Kısa Kayıt',
    x: +lx, y: lowRailBottom + railH / 2, z: 0,
    w: railT, h: railH, d: Math.max(10, kisaKayit),
    explodeDir: [1, -0.2, 0], explodeDistMm: 150, assemblyOrder: ord++, refFace: 'sag'
   }));
   // Alt alet rafi (alt kayitlarin ustune oturur)
   nodes.push(makeNode({
    id: 'P02#1', part: pShelf || { id: 'P02', name: 'Alt Alet Rafı', material: 'hus_kontrplak' },
    instanceIndex: 1, name: 'Alt Alet Rafı',
    x: 0, y: lowRailBottom + railH + shelfT / 2, z: 0,
    w: Math.max(10, altRafEn), h: shelfT, d: Math.max(10, kisaKayit),
    explodeDir: [0, 0.35, 0.7], explodeDistMm: 140, assemblyOrder: ord++, refFace: 'ust'
   }));
   // 2 kat lamine ust tabla
   nodes.push(makeNode({
    id: 'P01#1', part: pTop || { id: 'P01', name: 'Tezgâh Üst Tablası (Alt Kat)', material: 'hus_kontrplak' },
    instanceIndex: 1, name: 'Tezgâh Üst Tablası · 1. Kat',
    x: 0, y: ayakBoyu + layerThk / 2, z: 0,
    w: disEn, h: layerThk, d: der,
    explodeDir: [0, 1.0, 0], explodeDistMm: 160, assemblyOrder: ord++, refFace: 'ust'
   }));
   nodes.push(makeNode({
    id: 'P01#2', part: pTop || { id: 'P01', name: 'Tezgâh Üst Tablası (Üst Kat)', material: 'hus_kontrplak' },
    instanceIndex: 2, name: 'Tezgâh Üst Tablası · 2. Kat',
    x: 0, y: ayakBoyu + layerThk * 1.5, z: 0,
    w: disEn, h: layerThk, d: der,
    explodeDir: [0, 1.5, 0], explodeDistMm: 180, assemblyOrder: ord++, refFace: 'ust'
   }));
  }

  // Sinir kutusu hesabi (mm)
  const boundsMm = computeLayoutBounds(nodes);
  return {
   templateId: tpl,
   nodes,
   boundsMm,
   representative,
   rawMode: useRaw
  };
 }

 function getNodeEffectivePos(node, explodedFactor){
  const ex = clamp(numOr(explodedFactor, 0), 0, 1);
  const dir = node.explodeDir || [0, 0, 0];
  const dist = numOr(node.explodeDistMm, 120) * ex;
  return {
   x: round2(node.basePos.x + node.userOffset.x + dir[0] * dist),
   y: round2(node.basePos.y + node.userOffset.y + dir[1] * dist),
   z: round2(node.basePos.z + node.userOffset.z + dir[2] * dist)
  };
 }

 function getNodeEffectiveRot(node){
  return {
   rx: round2(node.baseRot.rx + node.userRot.rx),
   ry: round2(node.baseRot.ry + node.userRot.ry),
   rz: round2(node.baseRot.rz + node.userRot.rz)
  };
 }

 function computeNodeAABB(node, explodedFactor){
  const pos = getNodeEffectivePos(node, explodedFactor || 0);
  const rot = getNodeEffectiveRot(node);
  const hw = node.sizeMm.w / 2;
  const hh = node.sizeMm.h / 2;
  const hd = node.sizeMm.d / 2;

  if(rot.rx === 0 && rot.ry === 0 && rot.rz === 0){
   return {
    min: { x: pos.x - hw, y: pos.y - hh, z: pos.z - hd },
    max: { x: pos.x + hw, y: pos.y + hh, z: pos.z + hd }
   };
  }

  const radX = rot.rx * Math.PI / 180;
  const radY = rot.ry * Math.PI / 180;
  const radZ = rot.rz * Math.PI / 180;
  const cx = Math.cos(radX), sx = Math.sin(radX);
  const cy = Math.cos(radY), sy = Math.sin(radY);
  const cz = Math.cos(radZ), sz = Math.sin(radZ);

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for(const dx of [-hw, hw]){
   for(const dy of [-hh, hh]){
    for(const dz of [-hd, hd]){
     // XYZ Euler donusumu
     const y1 = dy * cx - dz * sx;
     const z1 = dy * sx + dz * cx;
     const x2 = dx * cy + z1 * sy;
     const z2 = -dx * sy + z1 * cy;
     const x3 = x2 * cz - y1 * sz + pos.x;
     const y3 = x2 * sz + y1 * cz + pos.y;
     const z3 = z2 + pos.z;
     if(x3 < minX) minX = x3;
     if(y3 < minY) minY = y3;
     if(z3 < minZ) minZ = z3;
     if(x3 > maxX) maxX = x3;
     if(y3 > maxY) maxY = y3;
     if(z3 > maxZ) maxZ = z3;
    }
   }
  }
  return {
   min: { x: round2(minX), y: round2(minY), z: round2(minZ) },
   max: { x: round2(maxX), y: round2(maxY), z: round2(maxZ) }
  };
 }

 function computeLayoutBounds(nodes){
  if(!nodes || !nodes.length){
   return { minX: -200, maxX: 200, minY: 0, maxY: 400, minZ: -150, maxZ: 150, widthMm: 400, heightMm: 400, depthMm: 300 };
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  nodes.forEach(n => {
   const bb = computeNodeAABB(n, 0);
   if(bb.min.x < minX) minX = bb.min.x;
   if(bb.max.x > maxX) maxX = bb.max.x;
   if(bb.min.y < minY) minY = bb.min.y;
   if(bb.max.y > maxY) maxY = bb.max.y;
   if(bb.min.z < minZ) minZ = bb.min.z;
   if(bb.max.z > maxZ) maxZ = bb.max.z;
  });
  return {
   minX: round2(minX), maxX: round2(maxX),
   minY: round2(minY), maxY: round2(maxY),
   minZ: round2(minZ), maxZ: round2(maxZ),
   widthMm: round2(maxX - minX),
   heightMm: round2(maxY - minY),
   depthMm: round2(maxZ - minZ)
  };
 }

 // ---------------------------------------------------------------------------
 // 2. MATEMATİKSEL AABB ÇARPIŞMA DENETİMİ (Görsel Temsilden Bağımsız!)
 // ---------------------------------------------------------------------------
 function checkNodesCollisions(nodes, opts){
  const o = opts || {};
  const eps = typeof o.toleranceMm === 'number' ? o.toleranceMm : COLLISION_EPS_MM;
  const exploded = numOr(o.exploded, 0);
  const validNodes = [];
  const skippedParts = [];

  (nodes || []).forEach(n => {
   if(!n || !n.hasValidDims || n.sizeMm.w <= 0 || n.sizeMm.h <= 0 || n.sizeMm.d <= 0){
    if(n) skippedParts.push(n.id);
    return;
   }
   validNodes.push({ node: n, aabb: computeNodeAABB(n, exploded) });
  });

  const pairs = [];
  for(let i = 0; i < validNodes.length; i++){
   for(let j = i + 1; j < validNodes.length; j++){
    const a = validNodes[i];
    const b = validNodes[j];
    const ox = Math.min(a.aabb.max.x, b.aabb.max.x) - Math.max(a.aabb.min.x, b.aabb.min.x);
    const oy = Math.min(a.aabb.max.y, b.aabb.max.y) - Math.max(a.aabb.min.y, b.aabb.min.y);
    const oz = Math.min(a.aabb.max.z, b.aabb.max.z) - Math.max(a.aabb.min.z, b.aabb.min.z);

    if(ox > eps && oy > eps && oz > eps){
     const cx = (Math.max(a.aabb.min.x, b.aabb.min.x) + Math.min(a.aabb.max.x, b.aabb.max.x)) / 2;
     const cy = (Math.max(a.aabb.min.y, b.aabb.min.y) + Math.min(a.aabb.max.y, b.aabb.max.y)) / 2;
     const cz = (Math.max(a.aabb.min.z, b.aabb.min.z) + Math.min(a.aabb.max.z, b.aabb.max.z)) / 2;
     pairs.push({
      partA: a.node.partId,
      partB: b.node.partId,
      instanceA: a.node.id,
      instanceB: b.node.id,
      nameA: a.node.name,
      nameB: b.node.name,
      overlapMm: { x: round2(ox), y: round2(oy), z: round2(oz) },
      penetrationDepthMm: round2(Math.min(ox, oy, oz)),
      overlapVolumeMm3: round2(ox * oy * oz),
      centerMm: [round2(cx), round2(cy), round2(cz)]
     });
    }
   }
  }

  return {
   hasCollision: pairs.length > 0,
   collisionCount: pairs.length,
   pairs,
   checkedPartCount: validNodes.length,
   skippedParts,
   method: 'matematiksel_aabb',
   visualOnly: false,
   toleranceMm: eps
  };
 }

 function checkCollisions(project, opts){
  const layout = buildAssemblyLayout(project, opts);
  return checkNodesCollisions(layout.nodes, opts);
 }

 // ---------------------------------------------------------------------------
 // 3. VERİ GÜDÜMLÜ DONANIM VE BAĞLANTI İŞARETLERİ (Asla Donanım Uydurmaz!)
 // ---------------------------------------------------------------------------
 function classifyHardware(rawType){
  const s = String(rawType || '').toLowerCase();
  const keys = Object.keys(HARDWARE_KEYWORDS);
  for(let i = 0; i < keys.length; i++){
   if(s.includes(keys[i])) return HARDWARE_KEYWORDS[keys[i]];
  }
  return null;
 }

 function buildHardwareMarkers(project, layoutOverride){
  if(!project || typeof project !== 'object') return [];
  const layout = layoutOverride || buildAssemblyLayout(project);
  const nodes = layout.nodes || [];
  const markers = [];

  function findAnchorForPartIds(partIds){
   const ids = Array.isArray(partIds) ? partIds : [];
   const matched = nodes.filter(n => ids.includes(n.partId) || ids.includes(n.id));
   if(!matched.length){
    const b = layout.boundsMm;
    return [round2((b.minX + b.maxX) / 2), round2((b.minY + b.maxY) / 2), round2((b.minZ + b.maxZ) / 2)];
   }
   if(matched.length >= 2){
    const a = getNodeEffectivePos(matched[0], 0);
    const b = getNodeEffectivePos(matched[matched.length - 1], 0);
    return [round2((a.x + b.x) / 2), round2((a.y + b.y) / 2), round2((a.z + b.z) / 2)];
   }
   const p = getNodeEffectivePos(matched[0], 0);
   return [p.x, p.y, p.z];
  }

  // A. project.joints[] uzerindeki acik baglantilar
  const joints = Array.isArray(project.joints) ? project.joints : [];
  joints.forEach((j, idx) => {
   if(!j || typeof j !== 'object') return;
   const typeStr = String(j.type || 'bilinmiyor');
   const cls = classifyHardware(typeStr) || { kind: typeStr === 'bilinmiyor' ? 'bilinmiyor' : 'baglanti', title: 'Bağlantı elemanı' };
   const verified = j.verified === true && j.representative !== true && typeStr !== 'bilinmiyor';
   const representative = !verified;
   const anchorMm = Array.isArray(j.posMm) ? j.posMm.slice(0, 3) : findAnchorForPartIds(j.parts);
   markers.push({
    id: j.id || ('hw-joint-' + (idx + 1)),
    source: 'joints',
    kind: cls.kind,
    jointType: typeStr,
    parts: Array.isArray(j.parts) ? j.parts.slice() : [],
    verified,
    representative,
    label: representative ? UNVERIFIED_HW_LABEL : (cls.title + ' (doğrulanmış)'),
    detail: j.note || (cls.title + ' · ' + typeStr),
    posMm: anchorMm,
    scenePos: mmToScenePos(anchorMm[0], anchorMm[1], anchorMm[2]),
    diameterMm: numOr(j.diameterMm, cls.kind === 'kavela' ? 8 : 6),
    lengthMm: numOr(j.dowelLengthMm || j.lengthMm, 30)
   });
  });

  // B. project.parts[].holes[] uzerindeki delik / donanim yuvalari
  const parts = Array.isArray(project.parts) ? project.parts : [];
  parts.forEach(part => {
   if(!part || !Array.isArray(part.holes) || !part.holes.length) return;
   const partNode = nodes.find(n => n.partId === part.id);
   const basePos = partNode ? getNodeEffectivePos(partNode, 0) : { x: 0, y: 50, z: 0 };
   part.holes.forEach((h, hIdx) => {
    if(!h || typeof h !== 'object') return;
    const verified = h.verified === true && h.representative !== true;
    const representative = !verified;
    const hx = round2(basePos.x + numOr(h.x, 0));
    const hy = round2(basePos.y + numOr(h.y, 0));
    const hz = round2(basePos.z + numOr(h.z, 0));
    const hwCls = classifyHardware(h.hardwareType || h.kind || 'kavela') || { kind: 'delik', title: 'Bağlantı deliği' };
    markers.push({
     id: h.id || ('hw-hole-' + part.id + '-' + (hIdx + 1)),
     source: 'parts.holes',
     kind: hwCls.kind,
     partId: part.id,
     face: h.face || 'ic',
     verified,
     representative,
     label: representative ? UNVERIFIED_HW_LABEL : (hwCls.title + ' (Ø' + numOr(h.diameter, 8) + ' × ' + numOr(h.depth, 12) + ' mm)'),
     detail: part.id + ' (' + (h.face || 'ic') + ' yüz) · Ø' + numOr(h.diameter, 8) + ' mm, derinlik ' + numOr(h.depth, 0) + ' mm',
     posMm: [hx, hy, hz],
     scenePos: mmToScenePos(hx, hy, hz),
     diameterMm: numOr(h.diameter, 8),
     depthMm: numOr(h.depth, 12)
    });
   });
  });

  // C. project.tools[] icinde yalniz acik donanim ogeleri (ray, mentese, vida, kavela, civata, minifiks)
  const tools = Array.isArray(project.tools) ? project.tools : [];
  tools.forEach((tool, tIdx) => {
   if(!tool) return;
   const isObj = typeof tool === 'object';
   const nameStr = isObj ? String(tool.type || tool.kind || tool.name || tool.id || '') : String(tool);
   const catStr = isObj ? String(tool.category || '').toLowerCase() : '';
   const cls = classifyHardware(nameStr);
   const isExplicitHw = !!cls || catStr === 'donanim' || catStr === 'hardware' || catStr === 'baglanti';
   if(!isExplicitHw) return; // Genel atolye el aletlerini (metre, testere vb.) donanim olarak uydurma!

   const verified = isObj && tool.verified === true && tool.representative !== true;
   const representative = !verified;
   const anchorMm = (isObj && Array.isArray(tool.posMm)) ? tool.posMm.slice(0, 3) : findAnchorForPartIds(isObj ? tool.parts : []);
   markers.push({
    id: (isObj && tool.id) ? tool.id : ('hw-tool-' + (tIdx + 1)),
    source: 'tools',
    kind: cls ? cls.kind : 'donanim',
    verified,
    representative,
    label: representative ? UNVERIFIED_HW_LABEL : ((isObj && tool.name) || (cls && cls.title) || 'Doğrulanmış donanım'),
    detail: (isObj && (tool.note || tool.name)) || nameStr,
    posMm: anchorMm,
    scenePos: mmToScenePos(anchorMm[0], anchorMm[1], anchorMm[2])
   });
  });

  return markers;
 }

 // ---------------------------------------------------------------------------
 // 4. ÖZEL 18 -> 16 MM RAF BOŞLUK YAKIN ÇEKİM HESABI
 // ---------------------------------------------------------------------------
 function inspectThicknessChangeGap(project, oldShelfLenMm, opts){
  const o = opts || {};
  const oldShelf = round2(numOr(oldShelfLenMm, 762));
  const disEn = round2(numOr(o.outerWidthMm !== undefined ? o.outerWidthMm : getMVal(project, 'dis_en'), 800));
  const newSideThk = round2(numOr(
   o.newThicknessMm !== undefined ? o.newThicknessMm : (getMVal(project, 'yan_kalinlik') !== null ? getMVal(project, 'yan_kalinlik') : getMVal(project, 'panel_kalinlik')),
   16
  ));
  const nominalClearance = round2(numOr(
   o.nominalClearanceMm !== undefined ? o.nominalClearanceMm : getMVal(project, 'toplam_bosluk'),
   2
  ));

  const innerOpening = round2(disEn - 2 * newSideThk);
  const newShelf = round2(innerOpening - nominalClearance);
  const totalGapWithOldShelfMm = round2(innerOpening - oldShelf);
  const extraGapMm = round2(newShelf - oldShelf); // 766 - 762 = +4 mm!
  const extraGapPerSideMm = round2(extraGapMm / 2); // +2 mm per side!
  const totalGapPerSideMm = round2(totalGapWithOldShelfMm / 2); // 3 mm per side!
  const impliedOldSideThk = round2((disEn - oldShelf - nominalClearance) / 2);

  // 3D yakin cekim odak noktasi (sag yan panel - orta raf birlesimi)
  const disBoy = numOr(getMVal(project, 'dis_boy'), 900);
  const focusY = round2(disBoy * 0.5);
  const rightInnerFaceX = round2(disEn / 2 - newSideThk);
  const leftInnerFaceX = round2(-(disEn / 2 - newSideThk));
  const rightGapCenterX = round2(rightInnerFaceX - totalGapPerSideMm / 2);
  const leftGapCenterX = round2(leftInnerFaceX + totalGapPerSideMm / 2);

  const focusTargetMm = [rightGapCenterX, focusY, 0];
  const focusTargetScene = mmToScenePos(focusTargetMm[0], focusTargetMm[1], focusTargetMm[2]);

  const signStr = extraGapMm > 0 ? ('+' + extraGapMm) : String(extraGapMm);
  const sideSignStr = extraGapPerSideMm > 0 ? ('+' + extraGapPerSideMm) : String(extraGapPerSideMm);

  const callouts = [
   {
    id: 'gap-right',
    code: 'aciklik_hatasi',
    pos: mmToScenePos(rightGapCenterX, focusY + 26, 20),
    anchorMm: [rightGapCenterX, focusY, 0],
    title: signStr + ' mm ekstra boşluk (tek yanda ' + sideSignStr + ' mm)',
    sub: 'İç açıklık ' + innerOpening + ' mm · Eski raf ' + oldShelf + ' mm · Yeni raf ' + newShelf + ' mm',
    tone: extraGapMm !== 0 ? 'warn' : 'ok'
   },
   {
    id: 'gap-left',
    code: 'aciklik_hatasi',
    pos: mmToScenePos(leftGapCenterX, focusY + 26, 20),
    anchorMm: [leftGapCenterX, focusY, 0],
    title: 'Toplam ' + totalGapWithOldShelfMm + ' mm boşluk (tek yanda ' + totalGapPerSideMm + ' mm)',
    sub: impliedOldSideThk + ' → ' + newSideThk + ' mm yan panel değişimi · nominal boşluk ' + nominalClearance + ' mm',
    tone: extraGapMm !== 0 ? 'warn' : 'info'
   }
  ];

  const gapBoxesMm = extraGapMm > 0 ? [
   { side: 'sag', centerMm: [rightGapCenterX, focusY, 0], sizeMm: [totalGapPerSideMm, 22, numOr(getMVal(project, 'derinlik'), 280) - 4] },
   { side: 'sol', centerMm: [leftGapCenterX, focusY, 0], sizeMm: [totalGapPerSideMm, 22, numOr(getMVal(project, 'derinlik'), 280) - 4] }
  ] : [];

  return {
   ok: true,
   outerWidthMm: disEn,
   oldSideThicknessMm: impliedOldSideThk,
   newSideThicknessMm: newSideThk,
   innerOpening,
   innerOpeningMm: innerOpening,
   newShelf,
   newShelfLenMm: newShelf,
   oldShelf,
   oldShelfLenMm: oldShelf,
   nominalClearanceMm: nominalClearance,
   totalGapWithOldShelfMm,
   totalGapPerSideMm,
   extraGapMm,
   extraGapPerSideMm,
   hasExtraGap: Math.abs(extraGapMm) > COLLISION_EPS_MM,
   cameraPreset: 'yakin_bosluk',
   focusTargetMm,
   focusTargetScene,
   gapBoxesMm,
   callouts,
   explanation: 'Yan panel kalınlığı ' + impliedOldSideThk + ' mm yerine ' + newSideThk + ' mm seçildiğinde ' + disEn + ' mm dış genişlikte iç açıklık ' + innerOpening + ' mm olur. Nominal ' + nominalClearance + ' mm boşlukla yeni raf boyu ' + newShelf + ' mm olmalıdır; eski ' + oldShelf + ' mm raf kullanılırsa toplam ' + totalGapWithOldShelfMm + ' mm boşluk (' + signStr + ' mm ekstra, her yanda ' + sideSignStr + ' mm fazla) oluşur.'
  };
 }

 // ---------------------------------------------------------------------------
 // 5. GÖRSEL HATA AÇIKLAMALARI VE 3D İŞARETÇİLERİ
 //    (delik_hiza, kesim_tarafi, kuru_prova, aciklik_hatasi)
 // ---------------------------------------------------------------------------
 function explainVisualErrors(project, opts){
  const o = opts || {};
  const layout = o.layout || buildAssemblyLayout(project);
  const nodes = layout.nodes || [];
  const bounds = layout.boundsMm;
  const col = o.collisionResult || checkNodesCollisions(nodes);
  const issues = (project && Array.isArray(project.issues)) ? project.issues : [];

  const midX = round2((bounds.minX + bounds.maxX) / 2);
  const midY = round2((bounds.minY + bounds.maxY) / 2);
  const midZ = round2((bounds.minZ + bounds.maxZ) / 2);
  const rightX = round2(bounds.maxX - 18);

  const holeIssue = issues.find(i => i && (i.code === 'delik_tasmasi' || i.code === 'uyumsuz_delik' || i.code === 'dipte_kalan_kavela' || i.code === 'delik_hiza'));
  const kerfIssue = issues.find(i => i && (i.code === 'kesim_tarafi' || i.code === 'kerf_net_taraf'));
  const dryFitIssue = issues.find(i => i && (i.code === 'parca_cakismasi' || i.code === 'kuru_prova' || i.code === 'oda_tasmasi'));
  const gapIssue = issues.find(i => i && (i.code === 'aciklik_hatasi' || i.code === 'gecmeli_formul_durdu'));

  const gapCheck = (project && project.templateId === 'raf' && getMVal(project, 'yan_kalinlik') === 16)
   ? inspectThicknessChangeGap(project, o.oldShelfLenMm || 762)
   : null;

  const delikAnchor = [rightX, round2(midY + 40), round2(bounds.maxZ * 0.4)];
  const kesimAnchor = [midX, round2(bounds.maxY - 25), round2(bounds.maxZ * 0.55)];
  const provaAnchor = col.hasCollision ? col.pairs[0].centerMm : [midX, midY, midZ];
  const aciklikAnchor = gapCheck ? gapCheck.focusTargetMm : [rightX, midY, 0];

  const byCode = {
   delik_hiza: {
    code: 'delik_hiza',
    title: 'Delik Hizalama / Derinlik Hatası',
    severity: holeIssue && holeIssue.severity === 'kritik' ? 'kritik' : 'uyari',
    detected: !!holeIssue || !!(o.simulate && o.simulate.includes('delik_hiza')),
    summary: holeIssue
     ? holeIssue.text
     : 'Karşılıklı kavela veya vida delik eksenleri aynı referans yüzden işaretlenmezse parça basamaklı (kademeli) oturur veya kör delik karşı yüzü deler.',
    fix: 'Her iki parçada aynı referans yüzü (refFace) dayayarak t/2 merkez eksenini tek mastarla işaretleyin ve delik derinliğine derinlik stoperi takın.',
    visualCue: 'Kırmızı eksen kayma çizgisi ve karşı delik merkez halkası',
    anchorMm: delikAnchor,
    callout: {
     code: 'delik_hiza',
     pos: mmToScenePos(delikAnchor[0], delikAnchor[1] + 24, delikAnchor[2]),
     title: 'Delik Hiza Sapması',
     sub: 'Referans yüz (refFace) eşleştirilmeli · t/2 eksen kontrolü',
     tone: holeIssue && holeIssue.severity === 'kritik' ? 'bad' : 'warn'
    }
   },
   kesim_tarafi: {
    code: 'kesim_tarafi',
    title: 'Kesim Tarafı (Kerf Net Parçayı Yiyor)',
    severity: 'kritik',
    detected: !!kerfIssue || !!(o.simulate && o.simulate.includes('kesim_tarafi')),
    summary: kerfIssue
     ? kerfIssue.text
     : 'Testere bıçağı kalınlığı (kerf ~2–3,2 mm) fire tarafı yerine net parça tarafına alındığında parça boyu bıçak kalınlığı kadar kısa çıkar.',
    fix: 'Kesim çizgisinin fire (atık) tarafına bıçak dişi yanaştırın; net parça çizgisi kesimden sonra tam görünür kalmalıdır.',
    visualCue: 'Net ölçü içine taşan kırmızı kerf şeridi ve kayıp mm vurgusu',
    anchorMm: kesimAnchor,
    callout: {
     code: 'kesim_tarafi',
     pos: mmToScenePos(kesimAnchor[0], kesimAnchor[1] + 28, kesimAnchor[2]),
     title: 'Kesim Tarafı Hatası (Kerf)',
     sub: 'Bıçak payı fire tarafında kalmalı; net ölçü kısalıyor',
     tone: 'bad'
    }
   },
   kuru_prova: {
    code: 'kuru_prova',
    title: 'Kuru Prova Çakışma / Sıkışma Hatası',
    severity: 'kritik',
    detected: col.hasCollision || !!dryFitIssue || !!(o.simulate && o.simulate.includes('kuru_prova')),
    summary: col.hasCollision
     ? ('Matematiksel AABB denetimi ' + col.collisionCount + ' parça çakışması tespit etti (' + col.pairs[0].partA + ' ↔ ' + col.pairs[0].partB + ', girişim ' + col.pairs[0].penetrationDepthMm + ' mm). Tutkalsız kuru provada parçalar zorlanmadan oturmaz.')
     : (dryFitIssue
      ? dryFitIssue.text
      : 'Tutkal sürmeden yapılan kuru provada parça bindirmesi, gönye kaçıklığı (AC ≠ BD) veya sıkışan geçme erken yakalanır.'),
    fix: 'Tutkallamadan önce tüm parçaları mengene ile kuru toplayın; AABB çakışması veya köşegen farkı varsa kesim/geçme ölçüsünü düzeltin.',
    visualCue: 'Çakışma bölgesinde kırmızı hacim kutusu ve girişim (mm) etiketi',
    anchorMm: provaAnchor,
    callout: {
     code: 'kuru_prova',
     pos: mmToScenePos(provaAnchor[0], provaAnchor[1] + 30, provaAnchor[2]),
     title: col.hasCollision ? ('Kuru Prova Çakışması (' + col.pairs[0].penetrationDepthMm + ' mm)') : 'Kuru Prova Kontrolü',
     sub: col.hasCollision ? (col.pairs[0].partA + ' ↔ ' + col.pairs[0].partB + ' girişim tespit edildi') : 'Tutkalsız montaj ve AC = BD gönye doğrulaması',
     tone: col.hasCollision || dryFitIssue ? 'bad' : 'warn'
    }
   },
   aciklik_hatasi: {
    code: 'aciklik_hatasi',
    title: 'Açıklık / Montaj Boşluğu Hatası',
    severity: 'uyari',
    detected: !!gapIssue || !!(gapCheck && gapCheck.hasExtraGap) || !!(o.simulate && o.simulate.includes('aciklik_hatasi')),
    summary: gapCheck && gapCheck.hasExtraGap
     ? gapCheck.explanation
     : (gapIssue
      ? gapIssue.text
      : 'Yan panel kalınlığı veya ray boşluğu güncellendiğinde eski raf/çekmece boyu kullanılırsa kenarlarda aşırı boşluk veya sıkışma oluşur.'),
    fix: 'Kalınlık (18 → 16 mm) veya ray boşluğu değiştiğinde iç açıklığı yeniden hesaplayıp raf/çekmece net boyunu güncelleyin.',
    visualCue: 'Yan panel iç yüzeyi ile raf ucu arasında sarı boşluk bloğu ve ölçü oku',
    anchorMm: aciklikAnchor,
    callout: {
     code: 'aciklik_hatasi',
     pos: mmToScenePos(aciklikAnchor[0], aciklikAnchor[1] + 24, aciklikAnchor[2]),
     title: gapCheck && gapCheck.hasExtraGap ? ('Açıklık Hatası (+' + gapCheck.extraGapMm + ' mm)') : 'Açıklık / Boşluk Hatası',
     sub: gapCheck && gapCheck.hasExtraGap
      ? ('İç açıklık ' + gapCheck.innerOpening + ' mm · Eski raf ' + gapCheck.oldShelf + ' mm')
      : 'Panel kalınlığı ve montaj boşluğu uyumunu kontrol edin',
     tone: 'warn'
    }
   }
  };

  const all = [byCode.delik_hiza, byCode.kesim_tarafi, byCode.kuru_prova, byCode.aciklik_hatasi];
  const active = all.filter(item => item.detected);
  let items = all;
  if(o.onlyActive){
   items = active;
  }else if(Array.isArray(o.types) && o.types.length){
   items = o.types.map(k => byCode[k]).filter(Boolean);
  }

  return {
   ok: true,
   items,
   active,
   all,
   byCode,
   callouts: items.map(it => it.callout)
  };
 }

 // ---------------------------------------------------------------------------
 // 6. DOKUNMATİK / MOBİL GÖRÜNÜM GÜVENLİĞİ YARDIMCISI
 // ---------------------------------------------------------------------------
 function getViewportSafety(viewport){
  const vp = viewport || {};
  const width = numOr(vp.width, (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1024);
  const height = numOr(vp.height, (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 768);
  const dpr = numOr(vp.devicePixelRatio, (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1);
  const isTouch = vp.isTouch !== undefined
   ? !!vp.isTouch
   : (vp.pointerType === 'touch' || (typeof window !== 'undefined' && ('ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0))));
  const isMobile = width < 768;
  const isPortrait = height > width;
  const aspect = width / Math.max(1, height);

  return {
   width,
   height,
   aspect: round2(aspect),
   isMobile,
   isPortrait,
   isTouch,
   minHitTargetPx: isTouch || isMobile ? 44 : 32,
   pixelRatioCap: isMobile ? Math.min(dpr, 1.5) : Math.min(dpr, 2),
   cameraDistMultiplier: isPortrait ? round2(clamp(1.25 / Math.max(0.45, aspect), 1.15, 2.2)) : 1.0,
   calloutMaxCount: isMobile ? 3 : 8,
   touchAction: 'none',
   gestureHints: isTouch || isMobile
    ? ['Tek parmak: döndür', 'İki parmak: yakınlaştır', 'Parçaya dokun: seç']
    : ['Sol sürükle: döndür', 'Tekerlek: yakınlaştır', 'Tıkla: parça seç']
  };
 }

 // ---------------------------------------------------------------------------
 // 7. DÜŞÜK DONANIM / WEBGL YOK YEDEK SAHNE ADAPTÖRÜ
 // ---------------------------------------------------------------------------
 function createFallbackSceneAdapter(){
  let callouts = [];
  let calloutsVisible = true;
  let fallbackInfo = '';
  const cameraState = { mode: 1, x: 0, y: 110, z: 0, dist: 240, angle: 0.55, elev: 0.45 };
  let disposed = false;

  return {
   ready: true,
   webgl: false,
   isHeadlessFallback: true,
   mode: 1,
   dist: 240,
   angle: 0.55,
   elev: 0.45,
   stage: null,
   mats: {},
   clearStage(){},
   render(){},
   setMode(m){ this.mode = m; cameraState.mode = m; },
   focus(cfg){
    if(cfg){
     Object.assign(cameraState, cfg);
     if(typeof cfg.dist === 'number') this.dist = cfg.dist;
     if(typeof cfg.angle === 'number') this.angle = cfg.angle;
     if(typeof cfg.elev === 'number') this.elev = cfg.elev;
    }
   },
   resetCamera(){
    this.mode = 1;
    Object.assign(cameraState, { mode: 1, x: 0, y: 110, z: 0, dist: 240, angle: 0.55, elev: 0.45 });
   },
   box(){ return null; },
   cyl(){ return null; },
   line(){ return null; },
   dimArrow(){ return null; },
   makeDraggable(){},
   setCallouts(list){ callouts = Array.isArray(list) ? list.slice() : []; },
   setCalloutsVisible(v){ calloutsVisible = !!v; },
   getCallouts(){ return callouts.slice(); },
   setFallbackInfo(text){ fallbackInfo = String(text || ''); },
   getFallbackInfo(){ return fallbackInfo; },
   getCameraState(){ return Object.assign({}, cameraState); },
   dispose(){ disposed = true; callouts = []; fallbackInfo = ''; },
   isDisposed(){ return disposed; }
  };
 }

 // ---------------------------------------------------------------------------
 // 8. DİJİTAL MONTAJ VE 3D KONTROLCÜSÜ (createController)
 // ---------------------------------------------------------------------------
 function createController(sceneApi, project, opts){
  const o = opts || {};
  const ownsFallback = !sceneApi;
  let scene = sceneApi || createFallbackSceneAdapter();
  let curProject = project || { id: 'bos-proje', title: 'Boş Proje', templateId: 'serbest', parts: [], measurements: {}, joints: [], operations: [] };
  let layout = buildAssemblyLayout(curProject, o);
  let nodes = layout.nodes;

  let selectedPartId = null;
  let isolatedPartId = null;
  let exploded = 0;
  let dimensionLinesOn = !!o.dimensionLines;
  let referenceFaceOn = !!o.referenceFace;
  let activeCameraPreset = 'izometrik';
  let activeGapInspection = null;
  let activeErrorCodes = Array.isArray(o.errorCodes) ? o.errorCodes.slice() : [];
  let isolateMode = o.isolateMode === 'hide' ? 'hide' : 'dim';
  let disposed = false;

  const undoStack = [];
  const ownedResources = [];
  let lastCameraFocus = null;
  let lastRenderSummary = null;

  // Montaj adimlari: parca montaj sirasi + varsa project.operations ile eslestirme
  function buildAssemblySteps(){
   const sorted = nodes.slice().sort((a, b) => a.assemblyOrder - b.assemblyOrder);
   const ops = (curProject && Array.isArray(curProject.operations)) ? curProject.operations : [];
   if(!sorted.length){
    return [{ index: 0, title: 'Boş sahne', nodeIds: [], operationId: null }];
   }
   return sorted.map((n, idx) => {
    const op = ops.length ? ops[Math.min(ops.length - 1, Math.floor((idx / sorted.length) * ops.length))] : null;
    return {
     index: idx,
     title: (idx + 1) + '. ' + n.name + (op ? (' · ' + op.title) : ''),
     partId: n.partId,
     nodeId: n.id,
     operationId: op ? op.id : null,
     visibleNodeIds: sorted.slice(0, idx + 1).map(x => x.id)
    };
   });
  }

  let assemblySteps = buildAssemblySteps();
  let assemblyStep = Math.max(0, assemblySteps.length - 1);

  function resolveNodes(partId){
   if(!partId) return [];
   const exact = nodes.filter(n => n.id === partId);
   if(exact.length) return exact;
   return nodes.filter(n => n.partId === partId);
  }

  function releaseOwnedResources(){
   let count = 0;
   while(ownedResources.length){
    const r = ownedResources.pop();
    try{
     if(r && typeof r.dispose === 'function'){
      r.dispose();
      count++;
     }
    }catch(_){}
   }
   return count;
  }

  function isWebGLActive(){
   return !!(scene && scene.webgl === true && scene.stage && typeof scene.box === 'function');
  }

  function syncPartTransformToProject(partId, offset, rot){
   const part = findPart(curProject, partId);
   if(!part) return;
   part.transform = {
    x: round2(offset.x),
    y: round2(offset.y),
    z: round2(offset.z),
    rx: round2(rot.rx),
    ry: round2(rot.ry),
    rz: round2(rot.rz)
   };
  }

  function getRefFaceOverlaySpec(node, pos){
   const f = String(node.refFace || 'on').toLowerCase();
   const w = node.sizeMm.w, h = node.sizeMm.h, d = node.sizeMm.d;
   const t = 1.6;
   if(f === 'arka') return { x: pos.x, y: pos.y, z: pos.z - d / 2 - t / 2, w, h, d: t };
   if(f === 'ust') return { x: pos.x, y: pos.y + h / 2 + t / 2, z: pos.z, w, h: t, d };
   if(f === 'alt') return { x: pos.x, y: pos.y - h / 2 - t / 2, z: pos.z, w, h: t, d };
   if(f === 'sol') return { x: pos.x - w / 2 - t / 2, y: pos.y, z: pos.z, w: t, h, d };
   if(f === 'sag') return { x: pos.x + w / 2 + t / 2, y: pos.y, z: pos.z, w: t, h, d };
   if(f === 'ic'){
    const dir = pos.x >= 0 ? -1 : 1;
    return { x: pos.x + dir * (w / 2 + t / 2), y: pos.y, z: pos.z, w: t, h, d };
   }
   if(f === 'dis'){
    const dir = pos.x >= 0 ? 1 : -1;
    return { x: pos.x + dir * (w / 2 + t / 2), y: pos.y, z: pos.z, w: t, h, d };
   }
   // Varsayilan 'on'
   return { x: pos.x, y: pos.y, z: pos.z + d / 2 + t / 2, w, h, d: t };
  }

  function buildDimensionLinesSpec(){
   const b = layout.boundsMm;
   const lines = [];
   const topY = b.maxY + 35;
   const frontZ = b.maxZ + 45;
   // Dis genislik (X)
   if(b.widthMm > 0){
    lines.push({
     id: 'dim-en',
     label: 'Dış genişlik: ' + round2(b.widthMm) + ' mm',
     p1Mm: [b.minX, topY, 0],
     p2Mm: [b.maxX, topY, 0],
     color: 0xf6ce52
    });
   }
   // Dis yukseklik (Y)
   if(b.heightMm > 0){
    lines.push({
     id: 'dim-boy',
     label: 'Yükseklik: ' + round2(b.heightMm) + ' mm',
     p1Mm: [b.maxX + 45, b.minY, 0],
     p2Mm: [b.maxX + 45, b.maxY, 0],
     color: 0x74d6a8
    });
   }
   // Derinlik (Z)
   if(b.depthMm > 0){
    lines.push({
     id: 'dim-derinlik',
     label: 'Derinlik: ' + round2(b.depthMm) + ' mm',
     p1Mm: [b.minX - 45, b.minY + 12, b.minZ],
     p2Mm: [b.minX - 45, b.minY + 12, b.maxZ],
     color: 0x7cc4fa
    });
   }
   // Raf ise ic aciklik olcusu
   if(layout.templateId === 'raf'){
    const disEn = getMVal(curProject, 'dis_en');
    const kal = getMVal(curProject, 'yan_kalinlik') !== null ? getMVal(curProject, 'yan_kalinlik') : getMVal(curProject, 'panel_kalinlik');
    if(disEn && kal){
     const inner = round2(disEn - 2 * kal);
     lines.push({
      id: 'dim-ic-aciklik',
      label: 'İç açıklık: ' + inner + ' mm',
      p1Mm: [-inner / 2, b.minY + 28, frontZ],
      p2Mm: [+inner / 2, b.minY + 28, frontZ],
      color: 0xffb347
     });
    }
   }
   return lines;
  }

  function renderScene(){
   if(disposed){
    return { ok: false, disposed: true, mode: 'disposed', renderedParts: [], hardwareMarkers: [], dimensionLines: [], referenceFaces: [], callouts: [] };
   }

   releaseOwnedResources();

   const activeStepObj = assemblySteps[clamp(assemblyStep, 0, Math.max(0, assemblySteps.length - 1))] || { visibleNodeIds: [] };
   const stepVisibleSet = new Set(activeStepObj.visibleNodeIds || []);
   const isolatedMatches = isolatedPartId ? new Set(resolveNodes(isolatedPartId).map(n => n.id)) : null;
   const selectedMatches = selectedPartId ? new Set(resolveNodes(selectedPartId).map(n => n.id)) : new Set();

   const renderedParts = [];
   const referenceFaces = [];
   const dimSpecs = dimensionLinesOn ? buildDimensionLinesSpec() : [];
   const hwMarkers = buildHardwareMarkers(curProject, layout);
   const colResult = checkNodesCollisions(nodes, { exploded });
   const callouts = [];

   const useWebGL = isWebGLActive();
   if(useWebGL && typeof scene.clearStage === 'function'){
    try{ scene.clearStage(); }catch(_){}
   }

   nodes.forEach(n => {
    const inStep = stepVisibleSet.has(n.id);
    const isSelected = selectedMatches.has(n.id);
    const isIsolatedMatch = !isolatedMatches || isolatedMatches.has(n.id);
    const dimmed = !!(isolatedMatches && !isIsolatedMatch && isolateMode === 'dim');
    const hidden = !inStep || !!(isolatedMatches && !isIsolatedMatch && isolateMode === 'hide');
    const pos = getNodeEffectivePos(n, exploded);
    const rot = getNodeEffectiveRot(n);

    const record = {
     id: n.id,
     partId: n.partId,
     name: n.name,
     posMm: pos,
     rotDeg: rot,
     sizeMm: n.sizeMm,
     selected: isSelected,
     isolated: !!(isolatedMatches && isIsolatedMatch),
     dimmed,
     hidden,
     visible: !hidden,
     refFace: n.refFace,
     representative: n.representative
    };
    renderedParts.push(record);

    if(hidden) return;

    const sp = mmToScenePos(pos.x, pos.y, pos.z);
    const sw = Math.max(0.2, n.sizeMm.w * MM_TO_SCENE);
    const sh = Math.max(0.2, n.sizeMm.h * MM_TO_SCENE);
    const sd = Math.max(0.2, n.sizeMm.d * MM_TO_SCENE);

    if(useWebGL){
     const matKey = dimmed ? 'ghost' : (isSelected ? 'warn' : n.sceneMatKey);
     const mesh = scene.box(sp[0], sp[1], sp[2], sw, sh, sd, matKey, scene.stage);
     if(mesh){
      mesh.rotation.set(rot.rx * Math.PI / 180, rot.ry * Math.PI / 180, rot.rz * Math.PI / 180);
      mesh.userData.partId = n.partId;
      mesh.userData.instanceId = n.id;
      if(typeof scene.makeDraggable === 'function'){
       scene.makeDraggable(mesh, {
        id: n.id,
        onClick: () => selectPart(n.id)
       });
      }
     }
    }

    if(referenceFaceOn && !dimmed){
     const rf = getRefFaceOverlaySpec(n, pos);
     const rfEntry = {
      id: n.id,
      partId: n.partId,
      refFace: n.refFace,
      overlayMm: rf
     };
     referenceFaces.push(rfEntry);
     if(useWebGL){
      const rp = mmToScenePos(rf.x, rf.y, rf.z);
      scene.box(rp[0], rp[1], rp[2], Math.max(0.15, rf.w * MM_TO_SCENE), Math.max(0.15, rf.h * MM_TO_SCENE), Math.max(0.15, rf.d * MM_TO_SCENE), 'datum', scene.stage);
     }
    }
   });

   // Veri gudumlu donanim isaretleri (asla uydurma yok!)
   hwMarkers.forEach(hw => {
    if(useWebGL && typeof scene.cyl === 'function'){
     const r = Math.max(0.25, (hw.diameterMm || 8) * 0.5 * MM_TO_SCENE);
     const len = Math.max(0.8, (hw.lengthMm || hw.depthMm || 24) * MM_TO_SCENE);
     const matKey = hw.representative ? 'ghostTarget' : 'steel';
     scene.cyl(hw.scenePos[0], hw.scenePos[1], hw.scenePos[2], r, r, len, matKey, scene.stage, 12);
    }
    if(hw.representative){
     callouts.push({
      pos: [hw.scenePos[0], hw.scenePos[1] + 4, hw.scenePos[2]],
      title: hw.label,
      sub: hw.detail,
      tone: 'warn'
     });
    }
   });

   // Olcu cizgileri
   if(dimensionLinesOn){
    dimSpecs.forEach(dl => {
     const p1 = mmToScenePos(dl.p1Mm[0], dl.p1Mm[1], dl.p1Mm[2]);
     const p2 = mmToScenePos(dl.p2Mm[0], dl.p2Mm[1], dl.p2Mm[2]);
     if(useWebGL && typeof scene.dimArrow === 'function'){
      scene.dimArrow(p1, p2, dl.color, scene.stage);
     }
     callouts.push({
      pos: [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 + 3, (p1[2] + p2[2]) / 2],
      title: dl.label,
      sub: '',
      tone: 'info'
     });
    });
   }

   // 18 -> 16 mm bosluk yakin cekim bloklari ve etiketleri
   if(activeGapInspection){
    (activeGapInspection.gapBoxesMm || []).forEach(gb => {
     if(useWebGL){
      const gp = mmToScenePos(gb.centerMm[0], gb.centerMm[1], gb.centerMm[2]);
      scene.box(gp[0], gp[1], gp[2], Math.max(0.2, gb.sizeMm[0] * MM_TO_SCENE), Math.max(0.4, gb.sizeMm[1] * MM_TO_SCENE), Math.max(0.4, gb.sizeMm[2] * MM_TO_SCENE), 'bad', scene.stage);
     }
    });
    (activeGapInspection.callouts || []).forEach(c => callouts.push(c));
   }

   // Gorsel hata aciklamalari (aktif veya secili)
   if(activeErrorCodes.length || colResult.hasCollision){
    const errExplain = explainVisualErrors(curProject, {
     layout,
     collisionResult: colResult,
     types: activeErrorCodes.length ? activeErrorCodes : undefined,
     onlyActive: !activeErrorCodes.length
    });
    errExplain.callouts.forEach(c => callouts.push(c));
   }

   // Tezgah oda sinir rehberi (sadece gorsel referans, carpisma kutusu degil)
   if(layout.templateId === 'tezgah' && useWebGL && typeof scene.line === 'function'){
    const alanEn = getMVal(curProject, 'alan_en');
    const alanDer = getMVal(curProject, 'alan_derinlik');
    if(alanEn && alanDer){
     const hx = (alanEn / 2) * MM_TO_SCENE;
     const hz = (alanDer / 2) * MM_TO_SCENE;
     const ry = BENCH_Y + 0.3;
     scene.line([-hx, ry, -hz], [hx, ry, -hz], 0x57d6a3, scene.stage);
     scene.line([hx, ry, -hz], [hx, ry, hz], 0x57d6a3, scene.stage);
     scene.line([hx, ry, hz], [-hx, ry, hz], 0x57d6a3, scene.stage);
     scene.line([-hx, ry, hz], [-hx, ry, -hz], 0x57d6a3, scene.stage);
    }
   }

   // Yedek 2D/dusuk donanim ozeti
   if(!useWebGL && typeof scene.setFallbackInfo === 'function'){
    const visCount = renderedParts.filter(p => p.visible && !p.dimmed).length;
    const lines = [
     'Model: ' + (curProject.title || layout.templateId) + ' (' + layout.templateId + ')',
     'Görünür parça: ' + visCount + '/' + renderedParts.length + ' · Patlatma: %' + Math.round(exploded * 100),
     'Montaj adımı: ' + (assemblyStep + 1) + '/' + assemblySteps.length + ' · Kamera: ' + activeCameraPreset,
     'Matematiksel AABB: ' + (colResult.hasCollision ? (colResult.collisionCount + ' çakışma!') : 'Çakışma yok'),
     'Donanım işareti: ' + hwMarkers.length + (activeGapInspection ? (' · Ekstra boşluk: +' + activeGapInspection.extraGapMm + ' mm') : '')
    ];
    try{ scene.setFallbackInfo(lines.join('\n')); }catch(_){}
   }

   if(typeof scene.setCallouts === 'function'){
    try{ scene.setCallouts(callouts); }catch(_){}
   }
   if(typeof scene.render === 'function'){
    try{ scene.render(); }catch(_){}
   }

   lastRenderSummary = {
    ok: true,
    mode: useWebGL ? 'webgl' : 'fallback',
    templateId: layout.templateId,
    renderedParts,
    visibleCount: renderedParts.filter(p => p.visible).length,
    activeVisibleCount: renderedParts.filter(p => p.visible && !p.dimmed).length,
    hardwareMarkers: hwMarkers,
    dimensionLines: dimSpecs,
    referenceFaces,
    collision: colResult,
    callouts
   };
   return lastRenderSummary;
  }

  function selectPart(partId){
   if(disposed) return { ok: false, disposed: true };
   if(!partId){
    selectedPartId = null;
    renderScene();
    return { ok: true, selectedPartId: null, instances: [] };
   }
   const matches = resolveNodes(partId);
   if(!matches.length){
    return { ok: false, error: 'Parça bulunamadı: ' + partId, selectedPartId };
   }
   selectedPartId = partId;
   renderScene();
   return { ok: true, selectedPartId, instances: matches.map(n => n.id) };
  }

  function isolatePart(partId){
   if(disposed) return { ok: false, disposed: true };
   if(partId === null || partId === undefined || partId === ''){
    isolatedPartId = null;
    const r = renderScene();
    return { ok: true, isolatedPartId: null, visibleIds: r.renderedParts.filter(p => p.visible && !p.dimmed).map(p => p.id), dimmedIds: [], hiddenIds: [] };
   }
   const matches = resolveNodes(partId);
   if(!matches.length){
    return { ok: false, error: 'İzole edilecek parça bulunamadı: ' + partId, isolatedPartId };
   }
   isolatedPartId = partId;
   const r = renderScene();
   return {
    ok: true,
    isolatedPartId,
    visibleIds: r.renderedParts.filter(p => p.visible && !p.dimmed).map(p => p.id),
    dimmedIds: r.renderedParts.filter(p => p.dimmed).map(p => p.id),
    hiddenIds: r.renderedParts.filter(p => p.hidden).map(p => p.id)
   };
  }

  function movePart(partId, dx, dy, dz){
   if(disposed) return { ok: false, disposed: true };
   const matches = resolveNodes(partId);
   if(!matches.length) return { ok: false, error: 'Parça bulunamadı: ' + partId };
   const mx = numOr(dx, 0), my = numOr(dy, 0), mz = numOr(dz, 0);
   const snapshot = matches.map(n => ({ id: n.id, partId: n.partId, userOffset: Object.assign({}, n.userOffset), userRot: Object.assign({}, n.userRot) }));
   undoStack.push({ type: 'move', partId, delta: { dx: mx, dy: my, dz: mz }, snapshot });

   matches.forEach(n => {
    n.userOffset.x = round2(n.userOffset.x + mx);
    n.userOffset.y = round2(n.userOffset.y + my);
    n.userOffset.z = round2(n.userOffset.z + mz);
    syncPartTransformToProject(n.partId, n.userOffset, n.userRot);
   });
   renderScene();
   return {
    ok: true,
    partId,
    affectedIds: matches.map(n => n.id),
    transform: Object.assign({}, matches[0].userOffset, matches[0].userRot),
    undoDepth: undoStack.length
   };
  }

  function rotatePart(partId, drx, dry, drz){
   if(disposed) return { ok: false, disposed: true };
   const matches = resolveNodes(partId);
   if(!matches.length) return { ok: false, error: 'Parça bulunamadı: ' + partId };
   const rx = numOr(drx, 0), ry = numOr(dry, 0), rz = numOr(drz, 0);
   const snapshot = matches.map(n => ({ id: n.id, partId: n.partId, userOffset: Object.assign({}, n.userOffset), userRot: Object.assign({}, n.userRot) }));
   undoStack.push({ type: 'rotate', partId, delta: { drx: rx, dry: ry, drz: rz }, snapshot });

   matches.forEach(n => {
    n.userRot.rx = round2(n.userRot.rx + rx);
    n.userRot.ry = round2(n.userRot.ry + ry);
    n.userRot.rz = round2(n.userRot.rz + rz);
    syncPartTransformToProject(n.partId, n.userOffset, n.userRot);
   });
   renderScene();
   return {
    ok: true,
    partId,
    affectedIds: matches.map(n => n.id),
    transform: Object.assign({}, matches[0].userOffset, matches[0].userRot),
    undoDepth: undoStack.length
   };
  }

  function undo(){
   if(disposed) return { ok: false, disposed: true };
   if(!undoStack.length){
    return { ok: false, undone: false, undoDepth: 0 };
   }
   const entry = undoStack.pop();
   entry.snapshot.forEach(snap => {
    const node = nodes.find(n => n.id === snap.id);
    if(node){
     node.userOffset = Object.assign({}, snap.userOffset);
     node.userRot = Object.assign({}, snap.userRot);
     syncPartTransformToProject(node.partId, node.userOffset, node.userRot);
    }
   });
   renderScene();
   return {
    ok: true,
    undone: true,
    action: entry.type,
    partId: entry.partId,
    undoDepth: undoStack.length
   };
  }

  function reset(){
   if(disposed) return { ok: false, disposed: true };
   undoStack.length = 0;
   selectedPartId = null;
   isolatedPartId = null;
   exploded = 0;
   activeGapInspection = null;
   activeErrorCodes = [];
   nodes.forEach(n => {
    n.userOffset = { x: 0, y: 0, z: 0 };
    n.userRot = { rx: 0, ry: 0, rz: 0 };
    syncPartTransformToProject(n.partId, n.userOffset, n.userRot);
   });
   assemblyStep = Math.max(0, assemblySteps.length - 1);
   setCameraPreset('izometrik');
   renderScene();
   return { ok: true, state: getState() };
  }

  function setExploded(factor0to1){
   if(disposed) return { ok: false, disposed: true };
   exploded = round2(clamp(numOr(factor0to1, 0), 0, 1));
   renderScene();
   return { ok: true, exploded };
  }

  function setAssemblyStep(idx){
   if(disposed) return { ok: false, disposed: true };
   const maxIdx = Math.max(0, assemblySteps.length - 1);
   const prev = assemblyStep;
   assemblyStep = clamp(Math.round(numOr(idx, maxIdx)), 0, maxIdx);
   renderScene();
   const cur = assemblySteps[assemblyStep];
   return {
    ok: true,
    changed: prev !== assemblyStep,
    step: assemblyStep,
    totalSteps: assemblySteps.length,
    stepInfo: cur,
    visibleCount: cur ? cur.visibleNodeIds.length : 0
   };
  }

  function stepForward(){
   return setAssemblyStep(assemblyStep + 1);
  }

  function stepBack(){
   return setAssemblyStep(assemblyStep - 1);
  }

  function toggleDimensionLines(on){
   if(disposed) return { ok: false, disposed: true };
   dimensionLinesOn = (on === undefined) ? !dimensionLinesOn : !!on;
   const r = renderScene();
   return { ok: true, dimensionLines: dimensionLinesOn, count: r.dimensionLines.length };
  }

  function toggleReferenceFace(on){
   if(disposed) return { ok: false, disposed: true };
   referenceFaceOn = (on === undefined) ? !referenceFaceOn : !!on;
   const r = renderScene();
   return { ok: true, referenceFace: referenceFaceOn, highlightedFaces: r.referenceFaces };
  }

  function setCameraPreset(preset, viewport){
   if(disposed) return { ok: false, disposed: true };
   const allowed = ['on', 'arka', 'ust', 'yakin_bosluk', 'izometrik'];
   const key = allowed.includes(preset) ? preset : 'izometrik';
   activeCameraPreset = key;

   const b = layout.boundsMm;
   const cx = round2(((b.minX + b.maxX) / 2) * MM_TO_SCENE);
   const cy = round2(BENCH_Y + ((b.minY + b.maxY) / 2) * MM_TO_SCENE);
   const cz = round2(((b.minZ + b.maxZ) / 2) * MM_TO_SCENE);
   const span = Math.max(b.widthMm, b.heightMm, b.depthMm, 300) * MM_TO_SCENE;
   const vpSafety = getViewportSafety(viewport);
   const baseDist = round2(clamp(span * 2.15 * vpSafety.cameraDistMultiplier, 110, 420));

   let focusCfg = { mode: 1, x: cx, y: cy, z: cz, dist: baseDist, angle: 0.58, elev: 0.44 };
   if(key === 'on'){
    focusCfg = { mode: 1, x: cx, y: cy, z: cz, dist: baseDist, angle: 0, elev: 0.16 };
   }else if(key === 'arka'){
    focusCfg = { mode: 1, x: cx, y: cy, z: cz, dist: baseDist, angle: Math.PI, elev: 0.16 };
   }else if(key === 'ust'){
    focusCfg = { mode: 2, x: cx, y: cy, z: cz, dist: baseDist, angle: 0, elev: 1.42 };
   }else if(key === 'yakin_bosluk'){
    const gapInfo = activeGapInspection || inspectThicknessChangeGap(curProject, 762);
    const ft = gapInfo.focusTargetScene;
    focusCfg = { mode: 1, x: ft[0], y: ft[1], z: ft[2], dist: round2(58 * vpSafety.cameraDistMultiplier), angle: 0.24, elev: 0.18 };
   }

   lastCameraFocus = Object.assign({ preset: key }, focusCfg);
   if(scene && typeof scene.setMode === 'function'){
    try{ scene.setMode(focusCfg.mode); }catch(_){}
   }
   if(scene && typeof scene.focus === 'function'){
    try{ scene.focus(focusCfg); }catch(_){}
   }
   return { ok: true, preset: key, camera: lastCameraFocus };
  }

  function focusCloseUpGap(optsFocus){
   if(disposed) return { ok: false, disposed: true };
   if(!activeGapInspection){
    activeGapInspection = inspectThicknessChangeGap(curProject, optsFocus && optsFocus.oldShelfLenMm !== undefined ? optsFocus.oldShelfLenMm : 762, optsFocus);
   }
   const camRes = setCameraPreset('yakin_bosluk', optsFocus && optsFocus.viewport);
   renderScene();
   return { ok: true, preset: 'yakin_bosluk', camera: camRes.camera, gap: activeGapInspection };
  }

  function inspectGap(oldShelfLenMm, optsGap){
   if(disposed) return { ok: false, disposed: true };
   activeGapInspection = inspectThicknessChangeGap(curProject, oldShelfLenMm !== undefined ? oldShelfLenMm : 762, optsGap);
   const camRes = focusCloseUpGap(optsGap);
   return Object.assign({}, activeGapInspection, { camera: camRes.camera });
  }

  function showVisualErrors(codes){
   if(disposed) return { ok: false, disposed: true };
   activeErrorCodes = Array.isArray(codes) ? codes.slice() : [];
   const res = explainVisualErrors(curProject, { layout, types: activeErrorCodes.length ? activeErrorCodes : undefined });
   renderScene();
   return res;
  }

  function setProject(nextProject){
   if(disposed) return { ok: false, disposed: true };
   curProject = nextProject;
   layout = buildAssemblyLayout(curProject, o);
   nodes = layout.nodes;
   undoStack.length = 0;
   selectedPartId = null;
   isolatedPartId = null;
   activeGapInspection = null;
   assemblySteps = buildAssemblySteps();
   assemblyStep = Math.max(0, assemblySteps.length - 1);
   return renderScene();
  }

  function getPartState(partId){
   const matches = resolveNodes(partId);
   if(!matches.length) return null;
   const n = matches[0];
   return {
    id: n.id,
    partId: n.partId,
    name: n.name,
    basePos: Object.assign({}, n.basePos),
    userOffset: Object.assign({}, n.userOffset),
    userRot: Object.assign({}, n.userRot),
    effectivePos: getNodeEffectivePos(n, exploded),
    effectiveRot: getNodeEffectiveRot(n),
    sizeMm: Object.assign({}, n.sizeMm),
    refFace: n.refFace
   };
  }

  function getState(){
   return {
    disposed,
    templateId: layout.templateId,
    mode: isWebGLActive() ? 'webgl' : 'fallback',
    partCount: nodes.length,
    selectedPartId,
    isolatedPartId,
    exploded,
    assemblyStep,
    totalAssemblySteps: assemblySteps.length,
    dimensionLines: dimensionLinesOn,
    referenceFace: referenceFaceOn,
    cameraPreset: activeCameraPreset,
    camera: lastCameraFocus,
    undoDepth: undoStack.length,
    hasGapInspection: !!activeGapInspection
   };
  }

  function dispose(disposeSceneArg){
   if(disposed) return { ok: true, disposed: true, alreadyDisposed: true, stageCleared: false, calloutsCleared: false, sceneDisposed: false, releasedCount: 0 };
   const releasedCount = releaseOwnedResources();
   let stageCleared = false;
   let calloutsCleared = false;
   let sceneDisposed = false;
   const shouldDisposeScene = disposeSceneArg !== undefined ? !!disposeSceneArg : (ownsFallback || o.disposeScene === true);
   if(scene){
    try{ if(typeof scene.clearStage === 'function'){ scene.clearStage(); stageCleared = true; } }catch(_){}
    try{ if(typeof scene.setCallouts === 'function'){ scene.setCallouts([]); calloutsCleared = true; } }catch(_){}
    if(shouldDisposeScene){
     try{ if(typeof scene.dispose === 'function'){ scene.dispose(); sceneDisposed = true; } }catch(_){}
    }
   }
   undoStack.length = 0;
   nodes = [];
   assemblySteps = [];
   activeGapInspection = null;
   activeErrorCodes = [];
   lastRenderSummary = null;
   scene = null;
   disposed = true;
   return { ok: true, disposed: true, alreadyDisposed: false, stageCleared, calloutsCleared, sceneDisposed, releasedCount };
  }

  // Ilk acilis kamera ve sahne cizimi
  setCameraPreset(o.cameraPreset || 'izometrik', o.viewport);
  renderScene();

  return {
   // Parca etkilesimi
   selectPart,
   isolatePart,
   movePart,
   rotatePart,
   undo,
   reset,
   // Gorunum ve montaj animasyonu
   setExploded,
   stepForward,
   stepBack,
   setAssemblyStep,
   getAssemblySteps: () => assemblySteps.slice(),
   toggleDimensionLines,
   toggleReferenceFace,
   // Donanim, bosluk yakin cekim, gorsel hatalar ve carpisma
   buildHardwareMarkers: () => buildHardwareMarkers(curProject, layout),
   inspectThicknessChangeGap: inspectGap,
   focusCloseUpGap,
   explainVisualErrors: errOpts => explainVisualErrors(curProject, Object.assign({ layout }, errOpts || {})),
   showVisualErrors,
   checkCollisions: colOpts => checkNodesCollisions(nodes, Object.assign({ exploded }, colOpts || {})),
   // Kamera ve viewport
   setCameraPreset,
   getViewportSafety,
   // Yasam dongusu
   setProject,
   renderScene,
   getPartState,
   getState,
   getLastRender: () => lastRenderSummary,
   isDisposed: () => disposed,
   dispose
  };
 }

 return {
  MM_TO_SCENE,
  BENCH_Y,
  COLLISION_EPS_MM,
  UNVERIFIED_HW_LABEL,
  TEMPLATES,
  buildAssemblyLayout,
  buildHardwareMarkers,
  inspectThicknessChangeGap,
  explainVisualErrors,
  checkCollisions,
  getViewportSafety,
  createFallbackSceneAdapter,
  createController
 };
})();
