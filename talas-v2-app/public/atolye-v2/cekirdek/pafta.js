window.TALAS = window.TALAS || {};

// TALAŞ 2D Ham Ahşap Levha Pafta & Tezgâh Testere (Kerf) Kesim Hattı Motoru
// Gerçek tezgâh testere mantığı (Giyotin Şerit Kesimi): önce boyuna şerit kesimleri (rip),
// ardından her şeridin enine boy kesimleri (crosscut) + her kesimde tam bıçak izi (ör. 3 mm) düşülür.
window.TALAS.pafta = (function(){

 const SHEET_PRESETS = [
  { id: 'std_2440', name: 'Standart Plaka (2440 × 1220 mm)', w: 2440, h: 1220 },
  { id: 'big_2800', name: 'Büyük Plaka (2800 × 2100 mm)',    w: 2800, h: 2100 },
  { id: 'ply_2500', name: 'Huş Kontrplak (2500 × 1250 mm)',  w: 2500, h: 1250 },
  { id: 'masif_2000', name: 'Masif Panel (2000 × 600 mm)',   w: 2000, h: 600 }
 ];

 let cfg = {
  sheetW: 2440,
  sheetH: 1220,
  kerf: 3,       // Tezgâh testere bıçak kalınlığı (mm)
  trim: 10,      // Kenar gönyeleme tıraş payı (mm, her kenardan)
  lockGrain: true,
  sourceLabel: 'TT-01 · İki Basamaklı Mutfak Taburesi',
  parts: [
   { kod: 'P01', ad: 'Üst basamak', adet: 1, boy: 430, en: 225 },
   { kod: 'P02', ad: 'Alt basamak', adet: 1, boy: 395, en: 175 },
   { kod: 'A01', ad: 'Ön eğimli ayak (7°)', adet: 2, boy: 482, en: 46 },
   { kod: 'A02', ad: 'Arka eğimli ayak (7°)', adet: 2, boy: 482, en: 46 },
   { kod: 'K01', ad: 'Üst yan kayıt (7°)', adet: 2, boy: 225, en: 48 },
   { kod: 'K02', ad: 'Orta yan taşıyıcı (7°)', adet: 2, boy: 335, en: 48 },
   { kod: 'K03', ad: 'Üst ön/arka kayıt', adet: 2, boy: 356, en: 48 },
   { kod: 'K04', ad: 'Alt arka/orta kiriş', adet: 2, boy: 368, en: 52 }
  ]
 };

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 }

 const SEMANTIC_LEGEND = [
  { code: 'A', label: 'Ayak' },
  { code: 'B', label: 'Basamak' },
  { code: 'D', label: 'Dikme / Destek' },
  { code: 'K', label: 'Kiriş / Kayıt' },
  { code: 'T', label: 'Tabla / Üst' },
  { code: 'O', label: 'Oturak' },
  { code: 'S', label: 'Sırt / Kolçak' },
  { code: 'Y', label: 'Yan Panel' },
  { code: 'R', label: 'Raf' },
  { code: 'C', label: 'Çerçeve / Çekmece' },
  { code: 'P', label: 'Parça' }
 ];

 // Parca adindan anlamli harf kodu uretir (Tabure basamagi -> B, Ayak -> A, Kiris/Kayit -> K, Dikme -> D...)
 function getSemanticPrefix(ad, fallbackKod){
  const s = String(ad || '').toLocaleLowerCase('tr-TR');
  if(/basamak/.test(s)) return 'B';
  if(/ayak/.test(s)) return 'A';
  if(/dikme|destek|orta/.test(s)) return 'D';
  if(/tabla|üst\s*panel|üst\s*kapak/.test(s)) return 'T';
  if(/oturak|minder|koltuk/.test(s)) return 'O';
  if(/sırt|kolçak|yaslan/.test(s)) return 'S';
  if(/kiriş|kayıt|gergi|çapraz|çıta|travers|takoz/.test(s)) return 'K';
  if(/yan\s|yan$|kenar/.test(s)) return 'Y';
  if(/raf/.test(s)) return 'R';
  if(/çekmece|çerçeve|ön\s*panel|arka\s*panel/.test(s)) return 'C';
  const m = String(fallbackKod || '').match(/^([A-Z])/i);
  return m ? m[1].toUpperCase() : 'P';
 }

 // Tezgah testereye %100 uygun Giyotin Serit (Rip -> Crosscut) yerlestirme + kesin bicak izi (kerf) + 0-0 mm koordinat hesabi
 function computeLayout(partsList, options){
  const o = Object.assign({ sheetW: 2440, sheetH: 1220, kerf: 3, trim: 10, lockGrain: true }, options || {});
  const sheetW = Math.max(100, Number(o.sheetW) || 2440);
  const sheetH = Math.max(100, Number(o.sheetH) || 1220);
  const kerf = Math.max(0, Number(o.kerf) || 0);
  const trim = Math.max(0, Number(o.trim) || 0);
  const lockGrain = !!o.lockGrain;
  const usableW = Math.max(1, sheetW - 2 * trim);
  const usableH = Math.max(1, sheetH - 2 * trim);

  // Parcalari adet kadar ac, anlamli harf+numara (A1, A2, B1, K1, D1...) ata ve buyukten kucuge sirala
  const expanded = [];
  const prefixCount = {};
  (partsList || []).forEach(p => {
   const n = Math.max(0, Math.round(Number(p.adet) || 0));
   const boy = Math.max(1, Number(p.boy) || 0);
   const en = Math.max(1, Number(p.en) || 0);
   const kalinlik = Math.max(1, Number(p.kalinlik) || 18);
   const pref = getSemanticPrefix(p.ad, p.kod);
   for(let i = 0; i < n; i++){
    prefixCount[pref] = (prefixCount[pref] || 0) + 1;
    const tag = pref + prefixCount[pref];
    expanded.push({
     tag,
     prefix: pref,
     kod: p.kod || tag,
     ad: p.ad || 'Parça',
     boy,
     en,
     kalinlik,
     idx: i + 1,
     totalAdet: n,
     aci: p.aciSol && p.aciSol !== '90°' ? p.aciSol : ''
    });
   }
  });
  expanded.sort((a, b) => (b.en - a.en) || (b.boy - a.boy));

  const sheets = [];
  const unplaced = [];

  function makeSheet(){
   const s = {
    index: sheets.length + 1,
    sheetW, sheetH, trim, kerf,
    usableW, usableH,
    cursorY: 0,
    strips: [], // { y, h, cursorX, items: [], cuts: [] }
    ripCuts: [], // { y, len, fenceMm, label }
    crossCuts: [] // { x, y1, y2, stripIdx, fenceMm, label }
   };
   sheets.push(s);
   return s;
  }

  function tryPlaceOnSheet(sheet, item){
   const orientations = lockGrain
    ? [{ w: item.boy, h: item.en, rot: false }]
    : [
       { w: item.boy, h: item.en, rot: false },
       { w: item.en, h: item.boy, rot: true }
      ];

   // 1) Mevcut acik bir seride sigiyor mu? (En az bosluk birakan seridi sec)
   let bestStrip = null;
   let bestOri = null;
   let bestSlack = Infinity;
   for(const st of sheet.strips){
    for(const ori of orientations){
     if(ori.h <= st.h){
      const needX = (st.items.length > 0 ? kerf : 0) + ori.w;
      if(st.cursorX + needX <= usableW + 1e-6){
       const slack = st.h - ori.h;
       if(slack < bestSlack){
        bestSlack = slack;
        bestStrip = st;
        bestOri = ori;
       }
      }
     }
    }
   }

   if(bestStrip && bestOri){
    const xStart = bestStrip.cursorX + (bestStrip.items.length > 0 ? kerf : 0);
    if(bestStrip.items.length > 0){
     const cutX = trim + bestStrip.cursorX + kerf / 2;
     sheet.crossCuts.push({
      x: cutX,
      y1: trim + bestStrip.y,
      y2: trim + bestStrip.y + bestStrip.h,
      stripIdx: bestStrip.stripNo,
      fenceMm: Math.round(bestOri.w * 10) / 10,
      kerf
     });
    }
    bestStrip.items.push({
     tag: item.tag, prefix: item.prefix, kod: item.kod, ad: item.ad, aci: item.aci, kalinlik: item.kalinlik,
     x: trim + xStart,
     y: trim + bestStrip.y,
     x0: Math.round(xStart),
     x1: Math.round(xStart + bestOri.w),
     y0: Math.round(bestStrip.y),
     y1: Math.round(bestStrip.y + bestOri.h),
     stripNo: bestStrip.stripNo,
     kerfBeforeX: bestStrip.items.length > 0 ? kerf : 0,
     kerfBeforeY: bestStrip.stripNo > 1 ? kerf : 0,
     kerf,
     w: bestOri.w,
     h: bestOri.h,
     rot: bestOri.rot
    });
    bestStrip.cursorX = xStart + bestOri.w;
    return true;
   }

   // 2) Ayni levhada yeni bir boyuna serit (rip strip) acilabiliyor mu?
   for(const ori of orientations){
    const yStart = sheet.cursorY + (sheet.strips.length > 0 ? kerf : 0);
    if(ori.w <= usableW + 1e-6 && yStart + ori.h <= usableH + 1e-6){
     if(sheet.strips.length > 0){
      const cutY = trim + sheet.cursorY + kerf / 2;
      sheet.ripCuts.push({
       y: cutY,
       x1: trim,
       x2: sheetW - trim,
       fenceMm: Math.round(sheet.strips[sheet.strips.length - 1].h * 10) / 10,
       kerf
      });
     }
     const st = {
      stripNo: sheet.strips.length + 1,
      y: yStart,
      h: ori.h,
      cursorX: ori.w,
      items: [{
       tag: item.tag, prefix: item.prefix, kod: item.kod, ad: item.ad, aci: item.aci, kalinlik: item.kalinlik,
       x: trim,
       y: trim + yStart,
       x0: 0,
       x1: Math.round(ori.w),
       y0: Math.round(yStart),
       y1: Math.round(yStart + ori.h),
       stripNo: sheet.strips.length + 1,
       kerfBeforeX: 0,
       kerfBeforeY: sheet.strips.length > 0 ? kerf : 0,
       kerf,
       w: ori.w,
       h: ori.h,
       rot: ori.rot
      }]
     };
     sheet.strips.push(st);
     sheet.cursorY = yStart + ori.h;
     return true;
    }
   }
   return false;
  }

  for(const item of expanded){
   const fitsNormal = item.boy <= usableW && item.en <= usableH;
   const fitsRot = !lockGrain && item.en <= usableW && item.boy <= usableH;
   if(!fitsNormal && !fitsRot){
    unplaced.push(item);
    continue;
   }
   let placed = false;
   for(const sh of sheets){
    if(tryPlaceOnSheet(sh, item)){ placed = true; break; }
   }
   if(!placed){
    const sh = makeSheet();
    tryPlaceOnSheet(sh, item);
   }
  }

  // Her levhanin son serit ve son parca bitis kesim hatlarini ekle (artik parcayi ayiran tezgah testere kesimleri!)
  let totalPartArea = 0;
  let totalCutLenMm = 0;
  let totalKerfArea = 0;
  let totalCutsCount = 0;

  sheets.forEach(sh => {
   if(sh.strips.length > 0 && sh.cursorY + kerf <= usableH){
    sh.ripCuts.push({
     y: trim + sh.cursorY + kerf / 2,
     x1: trim,
     x2: sheetW - trim,
     fenceMm: Math.round(sh.strips[sh.strips.length - 1].h * 10) / 10,
     kerf,
     isFinalStrip: true
    });
   }
   sh.strips.forEach(st => {
    st.items.forEach(it => { totalPartArea += it.w * it.h; });
    if(st.cursorX + kerf <= usableW){
     sh.crossCuts.push({
      x: trim + st.cursorX + kerf / 2,
      y1: trim + st.y,
      y2: trim + st.y + st.h,
      stripIdx: st.stripNo,
      fenceMm: Math.round(st.items[st.items.length - 1].w * 10) / 10,
      kerf,
      isStripEnd: true
     });
    }
   });
   sh.ripCuts.forEach(c => { totalCutLenMm += (c.x2 - c.x1); totalKerfArea += (c.x2 - c.x1) * kerf; totalCutsCount++; });
   sh.crossCuts.forEach(c => { totalCutLenMm += (c.y2 - c.y1); totalKerfArea += (c.y2 - c.y1) * kerf; totalCutsCount++; });

   // Sirali tezgah testere kesim talimatlari
   const seq = [];
   if(trim > 0) seq.push('Kenar gönyeleme: Levhanın 4 kenarından ' + trim + ' mm tıraşla (net alan ' + usableW + ' × ' + usableH + ' mm).');
   sh.strips.forEach((st, idx) => {
    const y0 = Math.round(st.y), y1 = Math.round(st.y + st.h);
    seq.push('Şerit ' + (idx + 1) + ' (Boyuna Rip · Y: ' + y0 + '–' + y1 + ' mm): Dayamayı ' + st.h + ' mm ayarla ve boydan boya kes (' + kerf + ' mm bıçak izi).');
    const piecesTxt = st.items.map(it => it.tag + ' ' + it.ad + ' [X: ' + it.x0 + '–' + it.x1 + ' mm · ' + it.w + '×' + it.h + (it.rot ? ' ↻' : '') + ']').join(' → +' + kerf + 'mm → ');
    seq.push('Şerit ' + (idx + 1) + ' (Enine 0–0 mm İşaretleme): ' + piecesTxt);
   });
   sh.sequence = seq;
  });

  const totalSheetArea = Math.max(1, sheets.length * sheetW * sheetH);
  const efficiencyPct = sheets.length ? Math.round((totalPartArea / totalSheetArea) * 1000) / 10 : 0;
  const wastePct = sheets.length ? Math.round((100 - efficiencyPct) * 10) / 10 : 0;

  return {
   sheetW, sheetH, kerf, trim, lockGrain,
   sheets,
   unplaced,
   sheetCount: sheets.length,
   partCount: expanded.length - unplaced.length,
   efficiencyPct,
   wastePct,
   totalCutsCount,
   totalCutMeters: Math.round(totalCutLenMm / 100) / 10, // m (0.1 hassasiyet)
   kerfAreaCm2: Math.round(totalKerfArea / 100)
  };
 }

 function pieceColor(kod){
  if(/^P/i.test(kod)) return '#e2b574';
  if(/^A/i.test(kod)) return '#c99352';
  if(/^K/i.test(kod)) return '#d6a868';
  return '#caa36c';
 }

 // Her levha icin olcekli 2D Mimari Kesim Paftasi SVG (kirmizi 3 mm tezgah testere bicak hatlari dahil!)
 function renderSheetSvg(sheet){
  const padL = 42, padT = 28, padR = 18, padB = 26;
  const maxSvgW = 680;
  const sc = maxSvgW / Math.max(1, sheet.sheetW);
  const drawW = sheet.sheetW * sc;
  const drawH = sheet.sheetH * sc;
  const vbW = Math.round(drawW + padL + padR);
  const vbH = Math.round(drawH + padT + padB);

  const sx = x => (padL + x * sc).toFixed(1);
  const sy = y => (padT + y * sc).toFixed(1);
  const sw = w => Math.max(1, w * sc).toFixed(1);
  const kerfPx = Math.max(1.8, sheet.kerf * sc);

  let inner = '';
  // Ham levha zemini (artik/fire alanlari koyu ahşap gölgesi olarak belli olur)
  inner += '<rect x="' + padL + '" y="' + padT + '" width="' + drawW.toFixed(1) + '" height="' + drawH.toFixed(1) + '" fill="#2d3b38" stroke="#85a69b" stroke-width="1.5"/>';
  // Kenar tiraslama siniri
  if(sheet.trim > 0){
   inner += '<rect x="' + sx(sheet.trim) + '" y="' + sy(sheet.trim) + '" width="' + sw(sheet.usableW) + '" height="' + sw(sheet.usableH) + '" fill="#22302e" stroke="#5b7a70" stroke-dasharray="4 3" stroke-width="1"/>';
  }
  // 0,0 mm sifir referans kosesi ve X ekseni milimetre cetveli
  inner += '<circle cx="' + sx(sheet.trim) + '" cy="' + sy(sheet.trim) + '" r="4" fill="#e04a32" stroke="#fff" stroke-width="1.2"/>';
  inner += '<text x="' + (Number(sx(sheet.trim)) + 6).toFixed(1) + '" y="' + (padT - 3) + '" fill="#ff9f87" font-size="9" font-family="monospace" font-weight="bold">0,0 mm</text>';
  for(let mm = 500; mm < sheet.usableW; mm += 500){
   const tx = sx(sheet.trim + mm);
   inner += '<line x1="' + tx + '" y1="' + (padT - 4) + '" x2="' + tx + '" y2="' + padT + '" stroke="#9eb8ae" stroke-width="1"/>';
   inner += '<text x="' + tx + '" y="' + (padT - 5) + '" text-anchor="middle" fill="#9eb8ae" font-size="8" font-family="monospace">' + mm + '</text>';
  }
  // Yerlestirilen parcalar (anlamli harf kodu + 0-0 mm kerf koordinati + hover veri nitelikleri)
  sheet.strips.forEach(st => {
   st.items.forEach(it => {
    const px = Number(sx(it.x)), py = Number(sy(it.y)), pw = Number(sw(it.w)), ph = Number(sw(it.h));
    const tag = it.tag || it.kod;
    inner += '<g class="pf-part-g" style="cursor:pointer" data-tag="' + esc(tag) + '" data-ad="' + esc(it.ad) + '" data-w="' + it.w + '" data-h="' + it.h + '" data-kal="' + (it.kalinlik || 18) + '" data-x0="' + it.x0 + '" data-x1="' + it.x1 + '" data-y0="' + it.y0 + '" data-y1="' + it.y1 + '" data-kerf="' + sheet.kerf + '" data-strip="' + (it.stripNo || 1) + '" data-aci="' + esc(it.aci || '') + '">';
    inner += '<rect class="pf-part-rect" x="' + px + '" y="' + py + '" width="' + pw + '" height="' + ph + '" fill="' + pieceColor(tag) + '" stroke="#2c1a0a" stroke-width="1"/>';
    if(pw > 26 && ph > 12){
     const mainLbl = esc(tag) + (pw > 62 ? ' · ' + it.x0 + '–' + it.x1 : '');
     inner += '<text x="' + (px + pw / 2).toFixed(1) + '" y="' + (py + ph / 2 + (ph > 26 ? -1 : 3.2)).toFixed(1) + '" text-anchor="middle" fill="#1e1307" font-size="' + (ph < 18 ? 8 : 9.5) + '" font-family="monospace" font-weight="bold" pointer-events="none">' + mainLbl + '</text>';
     if(ph > 26 && pw > 56){
      inner += '<text x="' + (px + pw / 2).toFixed(1) + '" y="' + (py + ph / 2 + 10).toFixed(1) + '" text-anchor="middle" fill="#472c12" font-size="8" font-family="monospace" pointer-events="none">' + it.w + '×' + it.h + ' mm</text>';
     }
    }
    inner += '</g>';
   });
  });

  // Tezgah testere boyuna serit bicak kesim hatlari (kirmizi kerf hatti + R1, R2...)
  sheet.ripCuts.forEach((c, idx) => {
   const y = sy(c.y);
   inner += '<line x1="' + sx(c.x1) + '" y1="' + y + '" x2="' + sx(c.x2) + '" y2="' + y + '" stroke="#ff4b2b" stroke-width="' + kerfPx.toFixed(1) + '" stroke-opacity="0.92"/>';
   inner += '<text x="' + (padL + drawW - 4).toFixed(1) + '" y="' + (Number(y) - 3).toFixed(1) + '" text-anchor="end" fill="#ff9f87" font-size="9" font-family="monospace" font-weight="bold">R' + (idx + 1) + ' · ' + sheet.kerf + 'mm</text>';
  });

  // Tezgah testere enine bicak kesim hatlari (turuncu-kirmizi kerf hatti)
  sheet.crossCuts.forEach((c, idx) => {
   const x = sx(c.x);
   inner += '<line x1="' + x + '" y1="' + sy(c.y1) + '" x2="' + x + '" y2="' + sy(c.y2) + '" stroke="#ff823a" stroke-width="' + kerfPx.toFixed(1) + '" stroke-opacity="0.92"/>';
  });

  // Dis olcu yazilari
  inner += '<text x="' + (padL + drawW / 2).toFixed(1) + '" y="16" text-anchor="middle" fill="#f5eedc" font-size="11.5" font-family="monospace" font-weight="bold">LEVHA ' + sheet.index + ' · ' + sheet.sheetW + ' × ' + sheet.sheetH + ' mm · Bıçak İzi (Kerf): ' + sheet.kerf + ' mm</text>';
  inner += '<text x="14" y="' + (padT + drawH / 2).toFixed(1) + '" text-anchor="middle" fill="#b7cfc5" font-size="10.5" font-family="monospace" transform="rotate(-90 14 ' + (padT + drawH / 2).toFixed(1) + ')">' + sheet.sheetH + ' mm</text>';
  inner += '<text x="' + (padL + drawW / 2).toFixed(1) + '" y="' + (vbH - 7) + '" text-anchor="middle" fill="#b7cfc5" font-size="10" font-family="monospace">■ Ahşap Parçalar   ━ Boyuna Şerit (Rip · ' + sheet.kerf + ' mm)   ┃ Enine Kesim (Crosscut · ' + sheet.kerf + ' mm)   ■ Koyu: Artık/Fire</text>';

  return '<svg class="arch-svg" viewBox="0 0 ' + vbW + ' ' + vbH + '" aria-label="Levha ' + sheet.index + ' 2D kesim paftası">' + inner + '</svg>';
 }

 function loadFromLibraryModel(modelId){
  const K = window.TALAS.kutuphane;
  const it = K && K.getById(modelId);
  if(!it) return false;
  cfg.sourceLabel = it.code + ' · ' + it.name;
  cfg.parts = it.parts.map(p => ({
   kod: p.kod,
   ad: p.ad,
   adet: p.adet,
   boy: p.boy,
   en: p.en,
   aciSol:p.aciSol,aciSag:p.aciSag,kalinlik:p.kalinlik,egim:p.egim,baglanti:p.baglanti
  }));
  return true;
 }

 let initPlan=false;
 function renderHubPanel(){
  if(!initPlan && cfg.parts[0]?.kalinlik===undefined && cfg.sourceLabel.startsWith('TT-01'))loadFromLibraryModel('basamakli_tabure');
  initPlan=true;
  const layout = computeLayout(cfg.parts, cfg);
  const K = window.TALAS.kutuphane;
  const libOpts = K ? K.getAll().map(it =>
   '<option value="' + esc(it.id) + '">' + esc(it.code + ' · ' + it.name) + ' (' + it.parts.length + ' kalem)</option>'
  ).join('') : '';

  return '<div class="pafta-wrap">' +
   '<div class="pdf-panel-grid">' +
    '<section class="bom-card" style="margin:0">' +
     '<div class="bom-top"><div><small>HAM LEVHA &amp; TEZGÂH TESTERE AYARI</small><h3>Levha Boyutu ve Bıçak İzi (Kerf)</h3></div></div>' +
     '<div class="line" style="margin:10px 0">' +
      SHEET_PRESETS.map(p => '<button type="button" class="btn-sm' + (cfg.sheetW === p.w && cfg.sheetH === p.h ? ' go' : '') + '" data-sheet-preset="' + p.id + '">' + p.w + '×' + p.h + '</button>').join('') +
     '</div>' +
     '<div class="missing-grid">' +
      '<label style="margin:0">Levha Boyu (mm)<input type="number" id="pf-w" min="200" step="10" value="' + cfg.sheetW + '"></label>' +
      '<label style="margin:0">Levha Eni (mm)<input type="number" id="pf-h" min="200" step="10" value="' + cfg.sheetH + '"></label>' +
      '<label style="margin:0"><strong>Testere Bıçak İzi / Kerf (mm)</strong><input type="number" id="pf-kerf" min="0" max="12" step="0.2" value="' + cfg.kerf + '"></label>' +
      '<label style="margin:0">Kenar Tıraş Payı (mm)<input type="number" id="pf-trim" min="0" max="50" step="1" value="' + cfg.trim + '"></label>' +
     '</div>' +
     '<label class="chk" style="margin-top:10px"><input type="checkbox" id="pf-grain"' + (cfg.lockGrain ? ' checked' : '') + '> <span>Damar yönünü koru (parçaları 90° döndürme)</span></label>' +
     '<div class="line" style="margin-top:12px;padding-top:10px;border-top:1px solid #d5dbc9">' +
      '<select id="pf-model-sel" style="flex:1;margin:0"><option value="">Kütüphaneden model yükle…</option>' + libOpts + '</select>' +
      '<button type="button" class="go btn-sm" id="pf-load-model">Parçaları Aktar</button>' +
     '</div>' +
    '</section>' +

    '<section class="bom-card" style="margin:0">' +
     '<div class="bom-top"><div><small>KESİLECEK PARÇALAR · ' + esc(cfg.sourceLabel) + '</small><h3>Parça Listesi (' + layout.partCount + ' adet)</h3></div>' +
     '<button type="button" class="btn-sm" id="pf-add-row">+ Parça Ekle</button></div>' +
     '<div style="max-height:240px;overflow-y:auto;margin-top:8px">' +
      '<table class="data-tbl"><thead><tr><th>Kod</th><th>Parça</th><th>Boy</th><th>En</th><th>Adet</th><th></th></tr></thead><tbody>' +
       cfg.parts.map((p, i) =>
        '<tr>' +
         '<td><input type="text" data-pf-idx="' + i + '" data-pf-k="kod" value="' + esc(p.kod) + '" style="width:52px;padding:4px;margin:0"></td>' +
         '<td><input type="text" data-pf-idx="' + i + '" data-pf-k="ad" value="' + esc(p.ad) + '" style="padding:4px;margin:0"></td>' +
         '<td><input type="number" data-pf-idx="' + i + '" data-pf-k="boy" value="' + p.boy + '" min="10" style="width:68px;padding:4px;margin:0"></td>' +
         '<td><input type="number" data-pf-idx="' + i + '" data-pf-k="en" value="' + p.en + '" min="10" style="width:64px;padding:4px;margin:0"></td>' +
         '<td><input type="number" data-pf-idx="' + i + '" data-pf-k="adet" value="' + p.adet + '" min="1" style="width:52px;padding:4px;margin:0"></td>' +
         '<td><button type="button" class="btn-sm" data-pf-del="' + i + '" title="Sil">✕</button></td>' +
        '</tr>'
       ).join('') +
      '</tbody></table>' +
     '</div>' +
    '</section>' +
   '</div>' +

   '<div class="spec-pills" style="margin:14px 0">' +
    '<div class="spec-pill"><small>Gereken Ham Levha</small><strong>' + layout.sheetCount + ' levha</strong></div>' +
    '<div class="spec-pill"><small>Levha Verimliliği / Fire</small><strong>%' + layout.efficiencyPct + ' / %' + layout.wastePct + ' fire</strong></div>' +
    '<div class="spec-pill"><small>Tezgâh Testere Kesimi (' + cfg.kerf + ' mm)</small><strong>' + layout.totalCutsCount + ' kesim · ' + layout.totalCutMeters + ' m</strong></div>' +
    '<div class="spec-pill"><small>Bıçak İzi (Talaş) Kaybı</small><strong>' + layout.kerfAreaCm2 + ' cm²</strong></div>' +
   '</div>' +

   (layout.unplaced.length
    ? '<p class="safety-note">⚠ Levha boyutundan büyük olduğu için sığmayan parçalar: ' + layout.unplaced.map(u => esc(u.kod + ' (' + u.boy + '×' + u.en + ' mm)')).join(', ') + '</p>'
    : '') +

   layout.sheets.map(sh =>
    '<section class="bom-card" style="margin:12px 0">' +
     renderSheetSvg(sh) +
     '<details class="bom-details" open><summary>Levha ' + sh.index + ' — Sıralı Tezgâh Testere Kesim Planı (' + sh.sequence.length + ' adım)</summary>' +
      '<ol style="margin:8px 0 0;padding-left:20px;font-size:13.5px;line-height:1.55">' +
       sh.sequence.map(line => '<li>' + esc(line) + '</li>').join('') +
      '</ol>' +
     '</details>' +
    '</section>'
   ).join('') +

   '<div class="line" style="margin-top:10px">' +
    '<button type="button" class="go" id="pf-print">🖨 Kesim Paftasını Yazdır</button>' +
   '</div>' +
  '</div>';
 }

 function bindHubPanel(rootEl, onRefresh, sheetEl){
  if(!rootEl) return;
  const rerender = () => { if(typeof onRefresh === 'function') onRefresh(); };

  rootEl.querySelectorAll('[data-sheet-preset]').forEach(b => {
   b.addEventListener('click', () => {
    const p = SHEET_PRESETS.find(x => x.id === b.dataset.sheetPreset);
    if(p){ cfg.sheetW = p.w; cfg.sheetH = p.h; if(window.TALAS.ses) window.TALAS.ses.play('tick'); rerender(); }
   });
  });
  const bindNum = (sel, key) => {
   const el = rootEl.querySelector(sel);
   if(el) el.addEventListener('change', () => { cfg[key] = Math.max(0, Number(el.value) || 0); rerender(); });
  };
  bindNum('#pf-w', 'sheetW');
  bindNum('#pf-h', 'sheetH');
  bindNum('#pf-kerf', 'kerf');
  bindNum('#pf-trim', 'trim');

  const gChk = rootEl.querySelector('#pf-grain');
  if(gChk) gChk.addEventListener('change', () => { cfg.lockGrain = gChk.checked; rerender(); });

  const loadBtn = rootEl.querySelector('#pf-load-model');
  if(loadBtn){
   loadBtn.addEventListener('click', () => {
    const sel = rootEl.querySelector('#pf-model-sel');
    if(sel && sel.value && loadFromLibraryModel(sel.value)){
     if(window.TALAS.ses) window.TALAS.ses.play('ok');
     rerender();
    }
   });
  }

  const addBtn = rootEl.querySelector('#pf-add-row');
  if(addBtn){
   addBtn.addEventListener('click', () => {
    cfg.parts.push({ kod: 'P0' + (cfg.parts.length + 1), ad: 'Yeni parça', adet: 1, boy: 400, en: 200 });
    cfg.sourceLabel = 'Özel Kesim Listesi';
    if(window.TALAS.ses) window.TALAS.ses.play('tick');
    rerender();
   });
  }

  rootEl.querySelectorAll('[data-pf-del]').forEach(btn => {
   btn.addEventListener('click', () => {
    cfg.parts.splice(Number(btn.dataset.pfDel), 1);
    rerender();
   });
  });

  rootEl.querySelectorAll('[data-pf-idx]').forEach(inp => {
   inp.addEventListener('change', () => {
    const i = Number(inp.dataset.pfIdx), k = inp.dataset.pfK;
    if(cfg.parts[i]){
     cfg.parts[i][k] = (k === 'kod' || k === 'ad') ? inp.value : Math.max(1, Number(inp.value) || 1);
     rerender();
    }
   });
  });

  // 2D Pafta uzerinde zarif terakota-kirmizi vurgulu parca olcu & 0-0 mm kerf koordinat popup'i
  let pop = document.getElementById('pf-red-popup');
  if(!pop){
   pop = document.createElement('div');
   pop.id = 'pf-red-popup';
   pop.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;display:none;width:232px;background:rgba(24,26,24,.92);color:#E9E4DC;border:1px solid rgba(217,91,67,.36);border-left:3px solid #D95B43;border-radius:10px;box-shadow:0 10px 26px rgba(0,0,0,.38);backdrop-filter:blur(10px);overflow:hidden;font-family:"Plus Jakarta Sans",system-ui,sans-serif;font-size:11px;';
   document.body.appendChild(pop);
  }
  rootEl.querySelectorAll('.pf-part-g').forEach(g => {
   g.addEventListener('pointerenter', () => {
    const d = g.dataset;
    const rect = g.querySelector('.pf-part-rect');
    if(rect){ rect.setAttribute('stroke', '#D95B43'); rect.setAttribute('stroke-width', '2.2'); }
    pop.innerHTML =
     '<div style="background:rgba(217,91,67,.14);border-bottom:1px solid rgba(217,91,67,.24);padding:6px 10px;display:flex;justify-content:space-between;align-items:center;gap:6px">' +
      '<span style="display:inline-flex;align-items:center;gap:6px;min-width:0">' +
       '<span style="background:#D95B43;color:#fff;font-family:monospace;font-weight:700;font-size:10.5px;padding:1px 5px;border-radius:4px;flex-shrink:0">' + esc(d.tag) + '</span>' +
       '<span style="font-weight:600;font-size:11.5px;color:#F7F3EC;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(d.ad) + '</span>' +
      '</span>' +
      '<span style="color:#C8BFB4;font-size:10px;font-weight:600;flex-shrink:0">Şerit ' + esc(d.strip) + '</span>' +
     '</div>' +
     '<div style="padding:7px 10px;display:grid;gap:4px;line-height:1.35">' +
      '<div style="display:flex;justify-content:space-between;gap:8px"><span style="color:#A6A198">Net Ölçü</span><span style="font-family:monospace;font-weight:600;color:#FAF7F2">' + esc(d.w) + ' × ' + esc(d.h) + ' × ' + esc(d.kal) + ' mm</span></div>' +
      '<div style="border-top:1px solid rgba(255,255,255,.08);padding-top:4px;display:grid;gap:3px">' +
       '<div style="display:flex;justify-content:space-between;gap:8px"><span style="color:#E89885;font-weight:600">X (0–0)</span><span style="font-family:monospace;font-weight:700;color:#fff">' + esc(d.x0) + ' – ' + esc(d.x1) + ' mm' + (Number(d.x0) > 0 ? ' <small style="color:#E5C07B;font-weight:500">+' + esc(d.kerf) + '</small>' : '') + '</span></div>' +
       '<div style="display:flex;justify-content:space-between;gap:8px"><span style="color:#E89885;font-weight:600">Y (0–0)</span><span style="font-family:monospace;font-weight:600;color:#EAE5DD">' + esc(d.y0) + ' – ' + esc(d.y1) + ' mm' + (Number(d.y0) > 0 ? ' <small style="color:#E5C07B;font-weight:500">+' + esc(d.kerf) + '</small>' : '') + '</span></div>' +
      '</div>' +
     '</div>';
    pop.style.display = 'block';
   });
   g.addEventListener('pointermove', e => {
    const x = Math.min(window.innerWidth - 300, e.clientX + 14);
    const y = Math.min(window.innerHeight - 130, e.clientY + 14);
    pop.style.left = Math.max(8, x) + 'px';
    pop.style.top = Math.max(8, y) + 'px';
   });
   g.addEventListener('pointerleave', () => {
    const rect = g.querySelector('.pf-part-rect');
    if(rect){ rect.setAttribute('stroke', '#2c1a0a'); rect.setAttribute('stroke-width', '1'); }
    pop.style.display = 'none';
   });
  });

  const prBtn = rootEl.querySelector('#pf-print');
  if(prBtn){
   prBtn.addEventListener('click', () => {
    if(sheetEl){
     const layout = computeLayout(cfg.parts, cfg);
     sheetEl.innerHTML = '<h1>TALAŞ · 2D Levha Paftası ve Tezgâh Testere Kesim Planı</h1>' +
      '<p><strong>Kaynak:</strong> ' + esc(cfg.sourceLabel) + ' · <strong>Levha:</strong> ' + cfg.sheetW + ' × ' + cfg.sheetH + ' mm · <strong>Bıçak İzi (Kerf):</strong> ' + cfg.kerf + ' mm · <strong>Verimlilik:</strong> %' + layout.efficiencyPct + '</p>' +
      layout.sheets.map(sh => renderSheetSvg(sh) + '<ol>' + sh.sequence.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>').join('')+window.Kesim3B.render(cfg.parts,cfg.sourceLabel);
    }
    window.print();
   });
  }
 }

 return {
  SHEET_PRESETS,
  SEMANTIC_LEGEND,
  getSemanticPrefix,
  getConfig: () => JSON.parse(JSON.stringify(cfg)),
  computeLayout,
  loadFromLibraryModel,
  renderSheetSvg,
  renderHubPanel,
  bindHubPanel
 };
})();
