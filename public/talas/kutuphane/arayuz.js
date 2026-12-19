window.TALAS = window.TALAS || {};

// TALAŞ Özgün Mimari Mobilya Kütüphanesi Arayüzü & Tam Strüktürel 3D Kurgu
window.TALAS.kutuphaneUI = (function(){
 let hostEl = null;
 let sheetEl = null;
 let activeScene = null;
 let activeCat = 'tumu';
 let searchQuery = '';
 let selectedId = null;
 let exploded = 0.0;

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 }

 function destroyScene(){
  if(activeScene){
   activeScene.dispose();
   activeScene = null;
  }
 }

 function silhouetteSvg(cat){
  if(cat === 'masa'){
   return '<svg class="icon-svg" aria-hidden="true" viewBox="0 0 200 130" stroke="currentColor" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="M22 44l106-22 50 22-106 24z M22 44v9l50 24 106-24v-9 M34 58v48h9V62 M76 75v48h10V73 M164 56v46h9V54 M43 72l33 16 M86 86l78-19"/></svg>';
  }
  if(cat === 'sandalye'){
   return '<svg class="icon-svg" aria-hidden="true" viewBox="0 0 200 130" stroke="currentColor" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="M68 18v52 M122 14v52 M68 26l54-4 M68 44l54-4 M62 68l66-6 22 14-66 8z M66 76v42 M84 84v38 M146 76v38 M126 68v38 M66 96l18 6 M84 102l62-8"/></svg>';
  }
  return '<svg class="icon-svg" aria-hidden="true" viewBox="0 0 200 130" stroke="currentColor" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="M56 46l48-12 40 14-48 12z M56 46v8l40 14 48-12v-8 M64 58l-8 56 M96 68v50 M136 58l8 54 M60 90l36 8 M96 98l44-8"/></svg>';
 }

 // 2D Mimari Yan Kesit & Verev Aci Semasi (SVG)
 function renderArchSvg(item){
  const d = item.dims;
  const ang = d.splayDeg || d.backTiltDeg || 0;
  const miterNote = item.keyAngle || '90° gönye';
  if(item.id === 'basamakli_tabure'){
   return '<svg class="arch-svg" viewBox="0 0 320 155" aria-label="Mimari yan kesit ve 7 derece verev şeması">' +
    '<g stroke="#5ea88d" stroke-width="1" stroke-dasharray="3 3"><line x1="25" y1="132" x2="295" y2="132"/><line x1="88" y1="26" x2="88" y2="132"/><line x1="176" y1="26" x2="176" y2="132"/></g>' +
    '<rect x="74" y="24" width="96" height="9" fill="#e8c284" stroke="#18221e"/>' +
    '<rect x="148" y="76" width="66" height="9" fill="#e8c284" stroke="#18221e"/>' +
    '<polygon points="84,33 94,33 80,132 70,132" fill="#d9a864" stroke="#18221e"/>' +
    '<polygon points="154,33 164,33 184,132 174,132" fill="#d9a864" stroke="#18221e"/>' +
    '<rect x="86" y="34" width="76" height="10" fill="#c7924f" stroke="#18221e"/>' +
    '<rect x="80" y="84" width="95" height="10" fill="#c7924f" stroke="#18221e"/>' +
    '<rect x="74" y="110" width="12" height="10" fill="#ffd166" stroke="#18221e"/>' +
    '<g fill="#ffd27d" font-size="11" font-family="monospace">' +
     '<text x="200" y="30">α = 7° paralel verev</text>' +
     '<text x="200" y="48">K01 üst yan kayıt (7°)</text>' +
     '<text x="200" y="66">K02 orta yan kayıt (7°)</text>' +
     '<text x="200" y="84">K04 alt kiriş kilidi</text>' +
     '<text x="200" y="106" fill="#9de8c2">H: 500 · D: 390 mm</text>' +
     '<text x="200" y="124" fill="#9de8c2">Taban yere tam düz!</text>' +
    '</g></svg>';
  }
  return '<svg class="arch-svg" viewBox="0 0 320 130" aria-label="Mimari kesit ve verev açı diyagramı">' +
   '<line x1="16" y1="110" x2="304" y2="110" stroke="#5ea88d" stroke-dasharray="3 3"/>' +
   '<rect x="28" y="22" width="110" height="12" fill="#e8c284" stroke="#18221e"/>' +
   (ang > 0
    ? '<polygon points="44,34 54,34 40,110 30,110" fill="#d9a864" stroke="#18221e"/><polygon points="112,34 122,34 136,110 126,110" fill="#d9a864" stroke="#18221e"/><rect x="44" y="36" width="78" height="10" fill="#c7924f" stroke="#18221e"/><rect x="36" y="82" width="94" height="8" fill="#c7924f" stroke="#18221e"/>'
    : '<rect x="38" y="34" width="11" height="76" fill="#d9a864" stroke="#18221e"/><rect x="117" y="34" width="11" height="76" fill="#d9a864" stroke="#18221e"/><rect x="49" y="36" width="68" height="11" fill="#c7924f" stroke="#18221e"/><rect x="49" y="82" width="68" height="8" fill="#c7924f" stroke="#18221e"/>') +
   '<g fill="#f5eedc" font-size="11" font-family="monospace">' +
    '<text x="155" y="28" fill="#ffd27d">MİMARİ KESİT &amp; AÇI</text>' +
    '<text x="155" y="48">Ölçü: ' + d.w + '×' + d.d + '×' + d.h + ' mm</text>' +
    '<text x="155" y="68" fill="#9de8c2">Eğim: ' + (ang > 0 ? ang + '° verev kesim' : '90° dik gönye') + '</text>' +
    '<text x="155" y="88" fill="#ffd27d">' + esc(miterNote.slice(0, 26)) + '</text>' +
    '<text x="155" y="106" fill="#b8cec4">Tam bağlı ayak &amp; kayıt</text>' +
   '</g></svg>';
 }

 // Yardimci: iki 3D nokta arasina gercek acili strüktürel cubuk/kayit yerlestir (asla havada kalmaz!)
 function addBeamBetween(p1, p2, w, h, mat, parent){
  const T = window.THREE;
  const a = new T.Vector3(p1[0], p1[1], p1[2]);
  const b = new T.Vector3(p2[0], p2[1], p2[2]);
  const dir = new T.Vector3().subVectors(b, a);
  const len = Math.max(0.5, dir.length());
  const mid = new T.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = activeScene.box(mid.x, mid.y, mid.z, w, len, h, mat, parent);
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  mesh.quaternion.copy(q);
  return mesh;
 }

 function renderFurniture3D(item){
  if(!activeScene || !item) return;
  activeScene.clearStage();
  const stage = activeScene.stage;
  const benchY = 80;
  const d = item.dims;
  const exp = exploded * 14;

  if(!activeScene.webgl){
   activeScene.setFallbackInfo(item.code + ' · ' + item.name + '\n' + d.w + ' × ' + d.d + ' × ' + d.h + ' mm\n' + item.keyAngle);
   return;
  }

  const ov = activeScene.getWoodOverride && activeScene.getWoodOverride();
  const wood = (ov && activeScene.mats[ov]) || activeScene.mats[item.woodMat] || activeScene.mats.pine;
  const braceWood = activeScene.mats.oak === wood ? activeScene.mats.dark : activeScene.mats.oak;
  const S = item.category === 'masa' ? (d.w > 1800 ? 0.082 : 0.098) : 0.138;
  const W = d.w * S, D = d.d * S, H = d.h * S;
  const callouts = [];

  if(item.category === 'masa'){
   const T = (d.topT || 28) * S;
   const B = (d.legB || 55) * S;
   const E = (d.overhang || 45) * S;
   const legH = H - T;
   const lx = W / 2 - E - B / 2;
   const lz = D / 2 - E - B / 2;
   const splayRad = (d.splayDeg || 0) * Math.PI / 180;
   const splayDx = Math.sin(splayRad) * legH;

   // Tabla (P01)
   activeScene.box(0, benchY + legH + T / 2 + exp, 0, W, T, D, wood, stage);

   if(item.id === 'banket_masa'){
    // TM-04: 12° A-cerceve ayaklar + ust/alt yan traversler + cift boyuna kiris
    const topZ = lz * 0.62;
    const botZ = lz + splayDx * 0.45;
    for(const sx of [-1, 1]){
     const x = sx * (lx + exp * 0.45);
     // 2 egimli A-ayak
     addBeamBetween([x, benchY, -botZ], [x, benchY + legH, -topZ], B * 0.85, B * 0.95, wood, stage);
     addBeamBetween([x, benchY, botZ], [x, benchY + legH, topZ], B * 0.85, B * 0.95, wood, stage);
     // Ust yan travers (K01) ve alt yan travers (K02)
     addBeamBetween([x, benchY + legH - 4, -topZ - 2], [x, benchY + legH - 4, topZ + 2], 3.2, 7.2, braceWood, stage);
     const lowY = benchY + 170 * S;
     const lowZ = topZ + (botZ - topZ) * (1 - 170 / (d.h - d.topT));
     addBeamBetween([x, lowY, -lowZ], [x, lowY, lowZ], 3.2, 6.2, braceWood, stage);
    }
    // Boyuna ust ve alt kiris (K03)
    activeScene.box(0, benchY + legH - 4, 0, lx * 2 + exp * 0.5, 7.0, 3.4, wood, stage);
    activeScene.box(0, benchY + 170 * S, 0, lx * 2 + exp * 0.5, 6.4, 3.4, wood, stage);
   }else{
    // TM-01, TM-02 (8° acili), TM-03 (H-kirisli)
    const railH = Math.max(4.5, 72 * S);
    for(const sx of [-1, 1]){
     for(const sz of [-1, 1]){
      const topX = sx * (lx - splayDx * 0.4 + exp * 0.4);
      const topZ = sz * (lz - splayDx * 0.4 + exp * 0.4);
      const botX = sx * (lx + splayDx * 0.5 + exp * 0.4);
      const botZ = sz * (lz + splayDx * 0.5 + exp * 0.4);
      addBeamBetween([botX, benchY, botZ], [topX, benchY + legH, topZ], B, B, wood, stage);
     }
    }
    const rx = lx - splayDx * 0.35 + exp * 0.3;
    const rz = lz - splayDx * 0.35 + exp * 0.3;
    // 4 Ust kayit (K01, K02)
    for(const sz of [-1, 1]) activeScene.box(0, benchY + legH - railH / 2, sz * rz, Math.max(4, rx * 2 - B * 0.6), railH, 2.2, wood, stage);
    for(const sx of [-1, 1]) activeScene.box(sx * rx, benchY + legH - railH / 2, 0, 2.2, railH, Math.max(4, rz * 2 - B * 0.6), wood, stage);
    // 45° kose takviye takozlari (K03)
    const brOff = Math.min(10, rx * 0.25);
    for(const sx of [-1, 1]){
     for(const sz of [-1, 1]){
      addBeamBetween([sx * (rx - brOff), benchY + legH - railH / 2, sz * (rz - 1.5)], [sx * (rx - 1.5), benchY + legH - railH / 2, sz * (rz - brOff)], 2.2, railH * 0.72, braceWood, stage);
     }
    }
    // TM-03 icin alt H-gergi kirisi (K03, K04)
    if(item.id === 'atolye_masa'){
     const lowY = benchY + 180 * S;
     for(const sx of [-1, 1]) activeScene.box(sx * lx, lowY, 0, 2.6, 5.2, Math.max(4, lz * 2 - B), braceWood, stage);
     activeScene.box(0, lowY, 0, Math.max(4, lx * 2 - B), 5.4, 2.6, wood, stage);
    }
   }

   callouts.push({ pos: [0, benchY + H + exp + 6, 0], title: item.code + ' · ' + d.w + '×' + d.d + '×' + d.h + ' mm', sub: item.keyAngle, tone: 'ok' });
   callouts.push({ pos: [-lx, benchY + legH * 0.5, lz], title: d.splayDeg ? ('Verev: ' + d.splayDeg + '°') : 'Köşe Takozu: 45°', sub: item.wood, tone: 'warn' });

  }else if(item.category === 'sandalye'){
   const seatH = (d.seatH || 450) * S;
   const seatD = (d.seatD || 385) * S;
   const legB = 36 * S;
   const lx = W / 2 - legB / 2;
   const lz = seatD / 2 - legB / 2;
   const tiltRad = (d.backTiltDeg || 6) * Math.PI / 180;
   const backShiftTop = Math.sin(tiltRad) * (H - seatH);
   const backShiftBot = Math.sin(tiltRad) * (seatH * 0.45);
   const lowY = benchY + 150 * S;

   // Oturma tablasi (P01)
   activeScene.box(0, benchY + seatH + exp * 0.7, 0, W, 2.6, seatD, wood, stage);

   for(const sx of [-1, 1]){
    const x = sx * (lx + exp * 0.35);
    // On dik ayak (A02)
    addBeamBetween([x, benchY, lz + exp * 0.3], [x, benchY + seatH, lz + exp * 0.3], legB, legB, wood, stage);
    // Arka egimli dikme (A01: tabandan oturaga + oturaktan sirta egimli)
    addBeamBetween([x, benchY, -lz - backShiftBot - exp * 0.3], [x, benchY + seatH, -lz - exp * 0.3], legB, legB * 0.9, wood, stage);
    addBeamBetween([x, benchY + seatH, -lz - exp * 0.3], [x, benchY + H, -lz - backShiftTop - exp * 0.3], legB, legB * 0.85, wood, stage);
    // Yan oturak kaydi (K02)
    addBeamBetween([x, benchY + seatH - 4.2, lz + exp * 0.3], [x, benchY + seatH - 4.2, -lz - exp * 0.3], 2.2, 5.4, wood, stage);
    // Alt yan gergi (K03 — on ve arka ayagi kilitler!)
    const backLowZ = -lz - backShiftBot * (1 - 150 / (d.seatH || 450)) - exp * 0.3;
    addBeamBetween([x, lowY, lz + exp * 0.3], [x, lowY, backLowZ], 2.0, 3.2, braceWood, stage);
   }
   // On ve arka oturak kaydi (K01)
   activeScene.box(0, benchY + seatH - 4.2, lz + exp * 0.3, lx * 2, 5.4, 2.2, wood, stage);
   activeScene.box(0, benchY + seatH - 4.2, -lz - exp * 0.3, lx * 2, 5.4, 2.2, wood, stage);
   // Alt enine gergiler (on/arka veya orta H-gergi)
   if(item.id === 'hafif_sandalye'){
    activeScene.box(0, lowY, 0, lx * 2, 3.0, 2.0, braceWood, stage);
   }else{
    activeScene.box(0, lowY, lz + exp * 0.3, lx * 2, 3.0, 2.0, braceWood, stage);
    const backLowZ = -lz - backShiftBot * (1 - 150 / (d.seatH || 450)) - exp * 0.3;
    activeScene.box(0, lowY, backLowZ, lx * 2, 3.0, 2.0, braceWood, stage);
   }

   // Sirt yapisi (modele ozgu!)
   const topZ = -lz - backShiftTop - exp * 0.3;
   const midZ = -lz - backShiftTop * 0.45 - exp * 0.3;
   const lowBackZ = -lz - backShiftTop * 0.15 - exp * 0.3;
   if(item.id === 'capraz_sandalye'){
    // X-capraz 32° sirt!
    activeScene.box(0, benchY + H - 4, topZ, lx * 2, 4.6, 2.0, wood, stage);
    activeScene.box(0, benchY + seatH + 9, lowBackZ, lx * 2, 4.2, 2.0, wood, stage);
    addBeamBetween([-lx + 1, benchY + seatH + 10, lowBackZ], [lx - 1, benchY + H - 5, topZ], 2.8, 1.8, braceWood, stage);
    addBeamBetween([lx - 1, benchY + seatH + 10, lowBackZ], [-lx + 1, benchY + H - 5, topZ], 2.8, 1.8, braceWood, stage);
   }else if(item.id === 'yuksek_sandalye'){
    // Ust/alt sirt basligi + 3 dikey cita
    activeScene.box(0, benchY + H - 5, topZ, lx * 2, 5.2, 2.0, wood, stage);
    activeScene.box(0, benchY + seatH + 10, lowBackZ, lx * 2, 4.2, 2.0, wood, stage);
    for(const fx of [-0.55, 0, 0.55]){
     addBeamBetween([fx * lx, benchY + seatH + 10, lowBackZ], [fx * lx, benchY + H - 5, topZ], 3.2, 1.8, braceWood, stage);
    }
   }else{
    // Yatay sirt citalari (2 veya 3 adet)
    const count = item.id === 'hafif_sandalye' ? 3 : 2;
    for(let i = 0; i < count; i++){
     const frac = count === 3 ? (0.28 + i * 0.31) : (0.42 + i * 0.44);
     const yy = benchY + seatH + (H - seatH) * frac;
     const zz = -lz - backShiftTop * frac - exp * 0.3;
     activeScene.box(0, yy, zz, lx * 2, 5.2, 2.0, wood, stage);
    }
   }

   callouts.push({ pos: [0, benchY + H + 5, topZ], title: item.code + ' · Sırt Eğimi ' + (d.backTiltDeg || 6) + '°', sub: item.keyAngle, tone: 'ok' });
   callouts.push({ pos: [lx + 4, lowY, 0], title: 'Alt Gergi Bağlantısı ✓', sub: '4 ayak kilitli · Oturak ' + (d.seatH || 450) + ' mm', tone: 'info' });

  }else if(item.id === 'basamakli_tabure'){
   // TT-01: Iki basamakli mutfak taburesi — 7° acili 4 ayak + 2 ust yan kayit + 2 orta yan tasiyici + 2 ust enine kayit + 2 alt arka/orta kiris!
   const topT = 3.0, legW = 3.4, legD = 5.4;
   const lx = W * 0.42 + exp * 0.3;
   const topFrontZ = D * 0.14, topBackZ = -D * 0.30;
   const splayZ = Math.tan(7 * Math.PI / 180) * (H - topT);
   const botFrontZ = topFrontZ + splayZ;
   const botBackZ = topBackZ - splayZ;
   const midFrac = 0.46; // Alt basamak yuksekligi orani (245 mm)
   const lowFrac = 0.22; // Alt arka gergi yuksekligi orani (115 mm)
   const midY = benchY + (H - topT) * midFrac;
   const lowY = benchY + (H - topT) * lowFrac;
   const midFrontZ = botFrontZ + (topFrontZ - botFrontZ) * midFrac;
   const midBackZ = botBackZ + (topBackZ - botBackZ) * midFrac;
   const lowBackZ = botBackZ + (topBackZ - botBackZ) * lowFrac;

   // Ust basamak (P01) ve Alt basamak (P02)
   activeScene.box(0, benchY + H - topT / 2 + exp * 0.9, (topFrontZ + topBackZ) / 2, W, topT, (topFrontZ - topBackZ) + 12, wood, stage);
   activeScene.box(0, midY + topT * 0.95 + exp * 0.5, midFrontZ + 5.5, W * 0.92, topT, 20, wood, stage);

   // Sol & sag A-cerceveleri (her yanda: on ayak + arka ayak + ust yan kayit K01 + orta yan tasiyici K02)
   for(const sx of [-1, 1]){
    const x = sx * lx;
    // On ve arka 7° egimli ayaklar (A01, A02)
    addBeamBetween([x, benchY, botFrontZ], [x, benchY + H - topT, topFrontZ], legW, legD, wood, stage);
    addBeamBetween([x, benchY, botBackZ], [x, benchY + H - topT, topBackZ], legW, legD, wood, stage);
    // Ust yan baglanti kaydi (K01: on ve arka ayagi ustten birbirine kilitler!)
    addBeamBetween([x, benchY + H - topT - 3.6, topBackZ], [x, benchY + H - topT - 3.6, topFrontZ], 2.8, 5.4, braceWood, stage);
    // Alt basamak yan tasiyici kaydi (K02: arka ayaktan on ayaga ve alt basamak cikintisina uzanir!)
    addBeamBetween([x, midY, midBackZ], [x, midY, midFrontZ + 12], 2.8, 5.4, braceWood, stage);
   }

   // Ust on ve arka yatay baglanti kayitlari (K03: iki yan cerceveyi ustten kilitler!)
   activeScene.box(0, benchY + H - topT - 3.6, topFrontZ, lx * 2, 5.2, 2.6, braceWood, stage);
   activeScene.box(0, benchY + H - topT - 3.6, topBackZ, lx * 2, 5.2, 2.6, braceWood, stage);
   // Alt arka ve orta yatay gergi kirisleri (K04: sol-sag ayak cercevelerini alttan kilitler!)
   activeScene.box(0, lowY, lowBackZ, lx * 2, 5.6, 2.6, braceWood, stage);
   activeScene.box(0, midY, midBackZ, lx * 2, 5.2, 2.6, braceWood, stage);

   callouts.push({ pos: [0, benchY + H + exp * 0.9 + 6, topBackZ], title: 'TT-01 · 7° Paralel Verev', sub: 'Üst/alt yan kayıt + arka kiriş tam bağlı ✓', tone: 'ok' });
   callouts.push({ pos: [lx + 4, midY, midFrontZ + 6], title: 'K02 Yan Taşıyıcı (7°)', sub: '430 × 390 × 500 mm', tone: 'warn' });

  }else if(item.id === 'ucgen_tabure'){
   // TT-02: 120° 3 ayak + 8° aci + UST 60° ucgen kilit + ALT 60° ucgen gergi!
   const r = (d.seatDia || 340) * S * 0.5;
   const topT = 3.0;
   const rTop = r * 0.62 + exp * 0.35;
   const rBot = rTop + Math.tan(8 * Math.PI / 180) * (H - topT);
   const lowFrac = 0.34;
   const topRailY = benchY + H - topT - 3.5;
   const lowRailY = benchY + (H - topT) * lowFrac;
   const rLow = rBot + (rTop - rBot) * lowFrac;

   activeScene.cyl(0, benchY + H - topT / 2 + exp * 0.85, 0, r, r, topT, wood, stage, 28);
   const topPts = [], lowPts = [];
   for(let i = 0; i < 3; i++){
    const a = (i * 120 - 90) * Math.PI / 180;
    const tx = Math.cos(a) * rTop, tz = Math.sin(a) * rTop;
    const bx = Math.cos(a) * rBot, bz = Math.sin(a) * rBot;
    addBeamBetween([bx, benchY, bz], [tx, benchY + H - topT, tz], 3.8, 3.2, wood, stage);
    topPts.push([tx, topRailY, tz]);
    lowPts.push([Math.cos(a) * rLow, lowRailY, Math.sin(a) * rLow]);
   }
   // Ust ve alt 60° ucgen kayit halkalari (K01, K02)
   for(let i = 0; i < 3; i++){
    const j = (i + 1) % 3;
    addBeamBetween(topPts[i], topPts[j], 2.4, 4.6, braceWood, stage);
    addBeamBetween(lowPts[i], lowPts[j], 2.4, 3.6, braceWood, stage);
   }
   callouts.push({ pos: [0, benchY + H + exp * 0.85 + 6, 0], title: 'TT-02 · 8° Ayak · 60° Üçgen Kilit', sub: 'Ø340 × 450 mm · 120° Simetri', tone: 'ok' });
   callouts.push({ pos: [lowPts[0][0], lowRailY, lowPts[0][2]], title: 'Alt Üçgen Gergi (30°/30°)', sub: '3 ayak tam bağlı ✓', tone: 'warn' });

  }else if(item.id === 'bar_tabure'){
   // TT-04: Yuksek bar taburesi — 5° egimli arka dikme + 4 ust kayit + 4 kademeli alt ayak dayamasi + 2 sirt citasi
   const seatH = (d.seatH || 630) * S;
   const seatD = (d.seatD || 360) * S;
   const legB = 38 * S;
   const lx = W / 2 - legB / 2, lz = seatD / 2 - legB / 2;
   const tiltRad = 5 * Math.PI / 180;
   const shiftTop = Math.sin(tiltRad) * (H - seatH);
   const shiftBot = Math.sin(tiltRad) * (seatH * 0.35);
   const lowFB = benchY + 210 * S;
   const lowLR = benchY + 245 * S;

   activeScene.box(0, benchY + seatH + exp * 0.7, 0, W, 2.8, seatD, wood, stage);
   for(const sx of [-1, 1]){
    const x = sx * (lx + exp * 0.35);
    addBeamBetween([x, benchY, lz + exp * 0.3], [x, benchY + seatH, lz + exp * 0.3], legB, legB, wood, stage);
    addBeamBetween([x, benchY, -lz - shiftBot - exp * 0.3], [x, benchY + seatH, -lz - exp * 0.3], legB, legB, wood, stage);
    addBeamBetween([x, benchY + seatH, -lz - exp * 0.3], [x, benchY + H, -lz - shiftTop - exp * 0.3], legB, legB * 0.85, wood, stage);
    // Ust yan kayit + Alt yan ayak dayamasi (245 mm)
    addBeamBetween([x, benchY + seatH - 4.4, lz + exp * 0.3], [x, benchY + seatH - 4.4, -lz - exp * 0.3], 2.4, 5.6, wood, stage);
    const bZ = -lz - shiftBot * (1 - 245 / 630) - exp * 0.3;
    addBeamBetween([x, lowLR, lz + exp * 0.3], [x, lowLR, bZ], 2.4, 3.8, braceWood, stage);
   }
   // Ust on/arka kayit + Alt on/arka ayak dayamasi (210 mm)
   activeScene.box(0, benchY + seatH - 4.4, lz + exp * 0.3, lx * 2, 5.6, 2.4, wood, stage);
   activeScene.box(0, benchY + seatH - 4.4, -lz - exp * 0.3, lx * 2, 5.6, 2.4, wood, stage);
   activeScene.box(0, lowFB, lz + exp * 0.3, lx * 2, 4.0, 2.6, braceWood, stage);
   activeScene.box(0, lowFB, -lz - shiftBot * (1 - 210 / 630) - exp * 0.3, lx * 2, 3.8, 2.4, braceWood, stage);
   // 2 sirt citasi
   for(const f of [0.42, 0.84]){
    activeScene.box(0, benchY + seatH + (H - seatH) * f, -lz - shiftTop * f - exp * 0.3, lx * 2, 5.4, 2.0, wood, stage);
   }
   callouts.push({ pos: [0, benchY + H + 5, -lz - shiftTop], title: 'TT-04 · 5° Sırt · 4 Ayak Dayaması', sub: 'Oturak 630 mm · Kademeli gergi', tone: 'ok' });

  }else{
   // TT-03: 4 ayakli atolye taburesi — 4° disa acili 4 ayak + 4 ust kayit + 4 alt ayak dayamasi!
   const T = (d.topT || 24) * S, B = (d.legB || 34) * S;
   const lxTop = W * 0.36 + exp * 0.3, lzTop = D * 0.36 + exp * 0.3;
   const sp = Math.tan((d.splayDeg || 4) * Math.PI / 180) * (H - T);
   const lxBot = lxTop + sp, lzBot = lzTop + sp;
   const lowFrac = 0.32;
   const lowY = benchY + (H - T) * lowFrac;
   const lxLow = lxBot + (lxTop - lxBot) * lowFrac;
   const lzLow = lzBot + (lzTop - lzBot) * lowFrac;

   activeScene.box(0, benchY + H - T / 2 + exp * 0.85, 0, W, T, D, wood, stage);
   for(const sx of [-1, 1]){
    for(const sz of [-1, 1]){
     addBeamBetween([sx * lxBot, benchY, sz * lzBot], [sx * lxTop, benchY + H - T, sz * lzTop], B, B, wood, stage);
    }
   }
   // 4 ust kayit + 4 alt ayak dayama gergisi (on/arka VE sol/sag!)
   for(const s of [-1, 1]){
    activeScene.box(0, benchY + H - T - 4.0, s * lzTop, lxTop * 2, 4.8, 2.2, wood, stage);
    activeScene.box(s * lxTop, benchY + H - T - 4.0, 0, 2.2, 4.8, lzTop * 2, wood, stage);
    activeScene.box(0, lowY, s * lzLow, lxLow * 2, 3.4, 2.2, braceWood, stage);
    activeScene.box(s * lxLow, lowY + 2.4, 0, 2.2, 3.4, lzLow * 2, braceWood, stage);
   }
   callouts.push({ pos: [0, benchY + H + exp * 0.85 + 6, 0], title: 'TT-03 · 4° Paralel Verev', sub: '4 üst kayıt + 4 alt gergi tam bağlı ✓', tone: 'ok' });
  }

  if(activeScene.dimArrow){
   activeScene.dimArrow([-W / 2, benchY + 1.2, D / 2 + 12], [W / 2, benchY + 1.2, D / 2 + 12], 0xf6ce52, stage);
  }
  activeScene.setCallouts(callouts);
  activeScene.render();
 }

 function renderPrintableManual(item){
  const cost = window.TALAS.maliyet ? window.TALAS.maliyet.calculate(item.parts, { woodMat: item.woodMat, hardware: item.hardware }) : null;
  return '<h1>TALAŞ Özgün Mimari Plan · ' + esc(item.code) + ' ' + esc(item.name) + '</h1>' +
   '<p><strong>Ölçüler:</strong> ' + item.dims.w + ' × ' + item.dims.d + ' × ' + item.dims.h + ' mm · <strong>Ahşap:</strong> ' + esc(cost ? cost.woodName : item.wood) + ' · <strong>Kritik Açılar:</strong> ' + esc(item.keyAngle) + '</p>' +
   (cost ? '<p><strong>Hacim &amp; Maliyet:</strong> Net ' + window.TALAS.maliyet.fmtM3(cost.netM3) + ' · %' + cost.wastePct + ' fireli ' + window.TALAS.maliyet.fmtM3(cost.grossM3) + ' · Birim ' + window.TALAS.maliyet.fmtTL(cost.unitPrice) + '/m³ · <strong>Tahmini Toplam: ' + window.TALAS.maliyet.fmtTL(cost.totalCost) + '</strong> (~' + cost.weightKg + ' kg)</p>' : '') +
   '<h3>Parça ve Verev Açı Kesim Çizelgesi</h3><table><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Boy×En×Kal (mm)</th><th>Sol Uç</th><th>Sağ Uç</th><th>Eğim / Bağlantı</th></tr>' +
   item.parts.map(p => '<tr><td>'+esc(p.kod)+'</td><td>'+esc(p.ad)+'</td><td>'+p.adet+'</td><td>'+p.boy+'×'+p.en+'×'+p.kalinlik+'</td><td>'+esc(p.aciSol)+'</td><td>'+esc(p.aciSag)+'</td><td>'+esc(p.egim+' · '+p.baglanti)+'</td></tr>').join('') +
   '</table><h3>Donanım</h3><ul>' + item.hardware.map(h => '<li>'+esc(h)+'</li>').join('') + '</ul>' +
   '<h3>Adım Adım Üretim Sırası</h3><ol>' + item.steps.map(s => '<li>'+esc(s)+'</li>').join('') + '</ol>' +
   '<p><strong>Güvenlik:</strong> ' + esc(item.safety) + '</p>';
 }

 function renderDetail(item){
  const eq = window.TALAS.ekipman;
  const g = eq ? eq.adaptGuidance(item.category === 'masa' ? 'masa' : 'kutu') : null;
  const bdg = kod => (window.TALAS.kodlama ? window.TALAS.kodlama.badge(kod) : '<strong>' + esc(kod) + '</strong>');
  const angleBadge = txt => '<span class="miter-pill' + (/^90°$/.test(txt) ? ' is-90' : '') + '">' + esc(txt) + '</span>';

  hostEl.innerHTML =
   '<div class="workshop-shell">' +
    '<div class="ws-topbar">' +
     '<div class="ws-title">' +
      '<button type="button" class="btn-dark" id="lib-back">← Kütüphane</button>' +
      '<span><strong>' + esc(item.code) + ' · ' + esc(item.name) + '</strong> <small>(' + item.dims.w + '×' + item.dims.d + '×' + item.dims.h + ' mm)</small></span>' +
     '</div>' +
     '<div class="ws-cams">' +
      '<button type="button" class="cam-btn active" id="lib-labels">Ölçü/Açı</button>' +
      '<button type="button" class="cam-btn" id="lib-measure">📏 Metre</button>' +
      '<button type="button" class="cam-btn" id="lib-xray">🔍 Röntgen</button>' +
      '<button type="button" class="cam-btn" id="lib-reset" title="Sıfırla (R)">↺</button>' +
      '<button type="button" class="cam-btn" id="lib-zin">+</button>' +
      '<button type="button" class="cam-btn" id="lib-zout">−</button>' +
     '</div>' +
    '</div>' +
    '<div class="ws-main">' +
     '<div class="ws-view" id="lib-3d-view">' +
      '<div class="ws-hud">' + esc(item.code) + ' · ' + esc(item.name) + ' · ' + esc(item.keyAngle) + '</div>' +
      '<div class="ws-tip">3D modeli 360° döndür · Röntgen ile birleşimleri incele · Patlatılmış görünümü kaydır</div>' +
     '</div>' +
     '<aside class="ws-aside">' +
      '<div class="tier-banner"><b>' + esc(item.code) + ' · ' + esc(item.name) + '</b><span>' + esc(item.subtitle) + '</span></div>' +
      (window.TALAS.maliyet ? window.TALAS.maliyet.renderCostCard(item.parts, { woodMat: item.woodMat, hardware: item.hardware, dark: true, uid: 'lib-cost' }) : '') +
      '<div class="panel-block">' +
       '<label>Patlatılmış 3D görünüm: <b>%' + Math.round(exploded * 100) + '</b><input type="range" id="lib-explode" min="0" max="1" step="0.05" value="' + exploded + '"></label>' +
       renderArchSvg(item) +
      '</div>' +
      '<div class="panel-block"><h3>Parça &amp; Verev Açı Çizelgesi</h3>' +
       '<table class="angle-tbl"><thead><tr><th>Parça</th><th>mm</th><th>Uç Açıları</th></tr></thead><tbody>' +
        item.parts.map(p =>
         '<tr><td>' + bdg(p.kod) + ' ' + esc(p.ad) + ' <small>(' + p.adet + '×)</small><br><small class="muted">' + esc(p.egim) + '</small></td>' +
         '<td>' + p.boy + '×' + p.en + '×' + p.kalinlik + '</td>' +
         '<td>' + angleBadge(p.aciSol) + (p.aciSag !== p.aciSol ? '<br>' + angleBadge(p.aciSag) : '') + '</td></tr>'
        ).join('') +
       '</tbody></table>' +
       '<p class="muted" style="margin-top:8px"><strong>Donanım:</strong> ' + item.hardware.map(esc).join(' · ') + '</p>' +
      '</div>' +
      '<div class="panel-block"><h3>Üretim &amp; Kurulum Sırası</h3>' +
       '<ol style="padding-left:18px;margin:0;font-size:13px;line-height:1.5">' +
        item.steps.map(s => '<li style="margin-bottom:5px">' + esc(s) + '</li>').join('') +
       '</ol>' +
       (g && g.notes.length ? '<p class="balance-line" style="margin-top:8px"><strong>Ekipman notu:</strong> ' + esc(g.notes[0].text) + '</p>' : '') +
       '<p class="box-alert" style="margin-top:10px"><strong>⚠ Güvenlik:</strong> ' + esc(item.safety) + '</p>' +
      '</div>' +
      '<div class="ws-footer-actions"><button type="button" id="lib-print">Mimari Kesim Föyünü Yazdır</button></div>' +
     '</aside>' +
    '</div>' +
   '</div>';

  destroyScene();
  const viewEl = document.getElementById('lib-3d-view');
  activeScene = window.TALAS.sahne3d.create(viewEl);
  activeScene.focus({ x: 0, y: item.category === 'masa' ? 112 : 110, z: 0, dist: item.category === 'masa' ? 235 : 175, angle: 0.56, elev: 0.36 });
  renderFurniture3D(item);

  if(window.TALAS.maliyet){
   window.TALAS.maliyet.bindCostCard(hostEl, item.parts, { woodMat: item.woodMat, hardware: item.hardware, uid: 'lib-cost' }, woodId => {
    activeScene.setWoodOverride(woodId);
    renderFurniture3D(item);
   });
  }

  document.getElementById('lib-back').addEventListener('click', () => { selectedId = null; render(); });
  document.getElementById('lib-print').addEventListener('click', () => {
   if(sheetEl) sheetEl.innerHTML = renderPrintableManual(item);
   window.print();
  });

  const expEl = document.getElementById('lib-explode');
  expEl.addEventListener('input', () => {
   exploded = Number(expEl.value);
   expEl.previousElementSibling.textContent = '%' + Math.round(exploded * 100);
   renderFurniture3D(item);
  });

  let lblOn = true;
  document.getElementById('lib-labels').addEventListener('click', e => {
   lblOn = !lblOn;
   activeScene.setCalloutsVisible(lblOn);
   e.target.classList.toggle('active', lblOn);
  });
  document.getElementById('lib-measure').addEventListener('click', e => {
   const n = !activeScene.isMeasureMode();
   activeScene.setMeasureMode(n);
   e.target.classList.toggle('active', n);
  });
  document.getElementById('lib-xray').addEventListener('click', e => {
   const n = !activeScene.isXRay();
   activeScene.setXRay(n);
   e.target.classList.toggle('active', n);
  });
  document.getElementById('lib-reset').addEventListener('click', () => activeScene.resetCamera());
  document.getElementById('lib-zin').addEventListener('click', () => activeScene.zoomBy(-24));
  document.getElementById('lib-zout').addEventListener('click', () => activeScene.zoomBy(24));
 }

 function renderCatalog(){
  const K = window.TALAS.kutuphane;
  const all = K.getAll();
  const q = searchQuery.trim().toLowerCase();
  const filtered = K.getByCategory(activeCat).filter(it =>
   !q || (it.code + ' ' + it.name + ' ' + it.subtitle + ' ' + it.wood + ' ' + it.keyAngle).toLowerCase().includes(q)
  );

  const cats = [
   ['tumu', 'Tümü (' + all.length + ')'],
   ['masa', 'Masalar (' + K.getByCategory('masa').length + ')'],
   ['sandalye', 'Sandalyeler (' + K.getByCategory('sandalye').length + ')'],
   ['tabure', 'Tabureler (' + K.getByCategory('tabure').length + ')']
  ];

  hostEl.innerHTML =
   '<div class="paper" style="max-width:1120px">' +
    '<h1>Mobilya Kütüphanesi</h1>' +
    '<p class="lead" style="margin:4px 0 12px">12 özgün mimari ahşap planı · Uzunluk, verev/gönye kesim açıları ve eksiksiz 3D ayak-kayıt kurgusu.</p>' +
    '<div class="line" style="justify-content:space-between;margin:10px 0">' +
     '<div class="line">' +
      cats.map(([cid, lbl]) => '<button type="button" class="'+(activeCat===cid?'go':'')+'" data-lib-cat="'+cid+'">'+lbl+'</button>').join('') +
     '</div>' +
     '<input id="lib-search" placeholder="Model, açı veya ahşap ara (örn. verev, tabure, meşe)…" value="'+esc(searchQuery)+'" style="max-width:340px;margin:0">' +
    '</div>' +
    '<section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">' +
     filtered.map(it =>
      '<div class="lib-card">' +
       '<div class="line" style="justify-content:space-between"><span class="tag tag-doc">'+esc(it.categoryLabel)+'</span><small>'+esc(it.code)+'</small></div>' +
       silhouetteSvg(it.category) +
       '<h2>'+esc(it.name)+'</h2>' +
       '<p style="margin:0;font:bold 12.5px monospace">'+it.dims.w+' × '+it.dims.d+' × '+it.dims.h+' mm</p>' +
       '<p class="muted" style="margin:4px 0">📐 '+esc(it.keyAngle)+'</p>' +
       '<p class="muted" style="margin:0 0 10px">🪵 '+esc(it.wood)+' · '+esc(it.difficulty)+'</p>' +
       '<button type="button" class="go btn-sm" style="margin-top:auto" data-lib-open="'+esc(it.id)+'">3D Model &amp; Kesim Planı →</button>' +
      '</div>'
     ).join('') +
    '</section>' +
   '</div>';

  hostEl.querySelectorAll('[data-lib-cat]').forEach(b => {
   b.addEventListener('click', () => { activeCat = b.dataset.libCat; render(); });
  });
  const sEl = hostEl.querySelector('#lib-search');
  if(sEl){
   sEl.addEventListener('input', () => { searchQuery = sEl.value; render(); });
  }
  hostEl.querySelectorAll('[data-lib-open]').forEach(b => {
   b.addEventListener('click', () => { selectedId = b.dataset.libOpen; exploded = 0; render(); });
  });
 }

 function render(){
  if(!hostEl) return;
  const item = selectedId ? window.TALAS.kutuphane.getById(selectedId) : null;
  document.body.classList.toggle('is-workshop', !!item);
  if(item) renderDetail(item);
  else{
   destroyScene();
   renderCatalog();
  }
 }

 function mount(appElement, sheetElement){
  hostEl = appElement;
  sheetEl = sheetElement;
  render();
 }

 function unmount(){
  destroyScene();
  hostEl = null;
 }

 return {
  mount,
  unmount,
  openItem: id => { selectedId = id; exploded = 0; render(); },
  backToCatalog: () => { selectedId = null; render(); },
  getSelectedId: () => selectedId
 };
})();
