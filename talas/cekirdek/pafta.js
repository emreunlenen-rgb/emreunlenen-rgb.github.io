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

 // Tezgah testereye %100 uygun Giyotin Serit (Rip -> Crosscut) yerlestirme + kesin bıcak izi (kerf) hesabi
 function computeLayout(partsList, options){
  const o = Object.assign({ sheetW: 2440, sheetH: 1220, kerf: 3, trim: 10, lockGrain: true }, options || {});
  const sheetW = Math.max(100, Number(o.sheetW) || 2440);
  const sheetH = Math.max(100, Number(o.sheetH) || 1220);
  const kerf = Math.max(0, Number(o.kerf) || 0);
  const trim = Math.max(0, Number(o.trim) || 0);
  const lockGrain = !!o.lockGrain;
  const usableW = Math.max(1, sheetW - 2 * trim);
  const usableH = Math.max(1, sheetH - 2 * trim);

  // Parcalari adet kadar ac ve once enine (yukseklik), sonra boyuna gore buyukten kucuge sirala
  const expanded = [];
  (partsList || []).forEach(p => {
   const n = Math.max(0, Math.round(Number(p.adet) || 0));
   const boy = Math.max(1, Number(p.boy) || 0);
   const en = Math.max(1, Number(p.en) || 0);
   for(let i = 0; i < n; i++){
    expanded.push({
     kod: p.kod || 'P01',
     ad: p.ad || 'Parça',
     boy,
     en,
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
     kod: item.kod, ad: item.ad, aci: item.aci,
     x: trim + xStart,
     y: trim + bestStrip.y,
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
       kod: item.kod, ad: item.ad, aci: item.aci,
       x: trim,
       y: trim + yStart,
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
    seq.push('Şerit ' + (idx + 1) + ' (Boyuna Rip): Dayamayı ' + st.h + ' mm ayarla ve boydan boya kes (' + kerf + ' mm bıçak izi düşülür).');
    const piecesTxt = st.items.map(it => it.kod + ' (' + it.w + ' mm' + (it.rot ? ' ↻' : '') + ')').join(' → ');
    seq.push('Şerit ' + (idx + 1) + ' (Enine Crosscut): Gönye kızağıyla sırayla ' + piecesTxt + ' kes (her kesimde +' + kerf + ' mm bıçak izi).');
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
  // Yerlestirilen parcalar
  sheet.strips.forEach(st => {
   st.items.forEach(it => {
    const px = Number(sx(it.x)), py = Number(sy(it.y)), pw = Number(sw(it.w)), ph = Number(sw(it.h));
    inner += '<rect x="' + px + '" y="' + py + '" width="' + pw + '" height="' + ph + '" fill="' + pieceColor(it.kod) + '" stroke="#2c1a0a" stroke-width="1"/>';
    if(pw > 34 && ph > 14){
     inner += '<text x="' + (px + pw / 2).toFixed(1) + '" y="' + (py + ph / 2 + 3.5).toFixed(1) + '" text-anchor="middle" fill="#1e1307" font-size="' + (ph < 20 ? 8.5 : 10) + '" font-family="monospace" font-weight="bold">' +
      esc(it.kod) + (pw > 72 ? ' ' + it.w + '×' + it.h : '') + (it.aci && pw > 98 ? ' (' + esc(it.aci.split(' ')[0]) + ')' : '') +
     '</text>';
    }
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
  getConfig: () => JSON.parse(JSON.stringify(cfg)),
  computeLayout,
  loadFromLibraryModel,
  renderSheetSvg,
  renderHubPanel,
  bindHubPanel
 };
})();
