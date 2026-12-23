window.TALAS = window.TALAS || {};

// TALAŞ Özgün Mimari Mobilya Kütüphanesi — Gerçek Atölye Sırası (9 Aşama: 0..8)
// 0·Tam → 1·Büyük Plakadan Kesim (atlanabilir) → 2·İki Düzlemli cm/mm Cetvelde Ölçüm →
// 3·Yatay Freze/Delik → 4·Açı/Verev Kesimi → 5·Kavela Takma → 6·Yan Çerçeve → 7·Gergi Kilidi → 8·Tabla/Basamak Montajı → Ana Sayfa
window.TALAS.kutuphaneUI = (function(){
 let hostEl = null;
 let sheetEl = null;
 let activeScene = null;
 let activeCat = 'tumu';
 let activeRigSeg = 'tumu';
 let searchQuery = '';
 let selectedId = null;
 let savedCatalogScroll = 0;
 let activeStep = 0; // 0..8
 let measuredPartIdx = 0; // Adim 2'de cetvel uzerine yatirilan aktif parca indeksi
 let stepDone = {};  // stepIdx -> true
 let exploded = 0.0;
 let sheetPickMeshes = [];
 let hoveredSheetMesh = null;
 /** @type {'cartoon'|'realistic'} */
 const LIB_VIS_KEY = 'talas.library.visualMode.v2';
 let libraryVisualMode = 'realistic';
 try{
  const stored = localStorage.getItem(LIB_VIS_KEY);
  if(stored === 'cartoon' || stored === 'realistic') libraryVisualMode = stored;
  else if(localStorage.getItem('talas.library.visualMode.v1') === 'cartoon') libraryVisualMode = 'cartoon';
 }catch(_){}

 function saveLibraryVisualMode(){
  try{ localStorage.setItem(LIB_VIS_KEY, libraryVisualMode); }catch(_){}
 }

 function toggleLibraryVisualMode(){
  libraryVisualMode = libraryVisualMode === 'cartoon' ? 'realistic' : 'cartoon';
  saveLibraryVisualMode();
  if(selectedId){
   const item = window.TALAS.kutuphane.getById(selectedId);
   if(item) renderDetail(item);
  }else renderCatalog();
 }

 function libraryVisualToggleBtnHtml(extraClass){
  const isReal = libraryVisualMode === 'realistic';
  const label = isReal ? '🎨 Karikatür Görünüm' : '📷 Gerçek Görünüm';
  const title = isReal
   ? 'Çocuksu izometrik önizlemeye dön'
   : 'Tüm modelleri aynı stüdyo düzleminde gerçekçi önizleme';
  return '<button type="button" class="cam-btn' + (extraClass || '') + (isReal ? ' active' : '') + '" id="lib-visual-toggle" title="' + esc(title) + '">' + label + '</button>';
 }

 /** TZ-08 montaj adası üzerinde TT-02 provası */
 function isTz08IslandStool(item){
  return !!item && item.id === 'ucgen_tabure' && window.TALAS.tezgahlar?.motor?.loadState()?.stations?.['TZ-08']?.status === 'atolyemde_hazir';
 }

 /** Adım 0 / 6+ bitmiş ürün: mobilya zemin (y=0); 1–5 atölye tezgâhı (y=80) */
 function productGroundedOnFloor(item, step){
  if(!item || (step !== 0 && step < 6)) return false;
  if(item.category === 'rig') return false;
  if(isTz08IslandStool(item) || item.category === 'tezgah') return true;
  return /^(masa|sandalye|tabure|kanepe|ozel)$/.test(item.category);
 }

 function applyLibraryVisualToScene(item){
  if(!activeScene || libraryVisualMode !== 'realistic') return;
  if(activeScene.setBackdropMode) activeScene.setBackdropMode('studio');
  if(!item || !activeScene.showBench) return;
  const grounded = productGroundedOnFloor(item, activeStep);
  if(grounded || activeStep === 0) activeScene.showBench(false);
  else if(activeStep < 6) activeScene.showBench(true);
 }

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 }

 /** Parent React shell (Dijital Usta) — canli montaj baglami */
 function publishWorkshopContext(item){
  try{
   if(!item || !window.parent || window.parent === window) return;
   const parts = Array.isArray(item.parts) ? item.parts : [];
   const pIdx = Math.max(0, Math.min(parts.length - 1, measuredPartIdx));
   const mapPart = (pt) => pt ? {
    kod: String(pt.kod || ''),
    ad: String(pt.ad || ''),
    adet: Math.max(1, Number(pt.adet) || 1),
    boy: Number(pt.boy) || 0,
    en: Number(pt.en) || 0,
    kalinlik: Number(pt.kalinlik) || 18,
    aciSol: String(pt.aciSol || '90°'),
    aciSag: String(pt.aciSag || '90°')
   } : null;
   const completedSteps = Object.keys(stepDone).filter(k => stepDone[k]).map(k => Number(k));
   window.parent.postMessage({
    type: 'talas-workshop-state',
    furnitureId: selectedId,
    furnitureTitle: item.name,
    furnitureCode: item.code,
    activeStep: activeStep,
    maxStep: 8,
    measuredPartIndex: pIdx,
    completedSteps: completedSteps,
    parts: parts.map(mapPart),
    currentPart: mapPart(parts[pIdx]),
    nextPart: mapPart(parts[pIdx + 1] || null),
    lastCompletedPartIndex: (stepDone[2] || activeStep > 2) ? Math.max(0, pIdx - 1) : null
   }, '*');
  }catch(_){}
 }

 function fmtCmMm(mm){
  const cm = (mm / 10).toFixed(mm % 10 === 0 ? 0 : 1).replace('.', ',');
  return cm + ' cm (' + mm + ' mm)';
 }

 function destroyScene(){
  if(activeScene){
   activeScene.dispose();
   activeScene = null;
  }
 }

 function getBuildSteps(item){
  if(item && item.category === 'rig' && window.TALAS.rigRegistry && typeof window.TALAS.rigRegistry.getBuildSteps === 'function'){
   return window.TALAS.rigRegistry.getBuildSteps(item);
  }
  const totalPcs = item.parts.reduce((s, p) => s + p.adet, 0);
  const angledParts = item.parts.filter(p => p.aciSol && p.aciSol !== '90°');
  const frameParts = item.parts.filter(p => /^A/i.test(p.kod) || p.kod === 'K01' || p.kod === 'K02');
  const braceParts = item.parts.filter(p => /^K/i.test(p.kod) && p.kod !== 'K01');
  const topParts = item.parts.filter(p => /^P/i.test(p.kod));

  return [
   {
    id: 0, short: 'Tam', icon: '👁️',
    title: 'Bitmiş Ürün (Tam Gösterim)',
    instruction: 'Önce bitmiş ürünü 360° incele. İstersen büyük plakadan keserek başla, istersen kesik parçaları doğrudan cetvele yatır.',
    actionLabel: '▶ Başla (1 · Büyük Plakadan Kesim)',
    doneLabel: '▶ 1. Adıma Geç →',
    sound: 'tick',
    chips: item.parts.map(p => ({ qty: p.adet + '×', name: p.ad, size: fmtCmMm(p.boy) }))
   },
   {
    id: 1, short: '1·Plaka', icon: '🪚',
    title: 'Büyük Plakadan Parçaları Kes',
    instruction: 'Ham ahşap plakadan tüm parçaları 0–0 mm sol üst referans ve 3 mm bıçak iziyle (kerf) işaretle. 3D plakada parçanın üzerine gelince kırmızı ölçü ve 0–0 mm çizim koordinatları açılır.',
    actionLabel: '🪚 Büyük Plakadan Parçaları Kes (' + totalPcs + ' parça)',
    doneLabel: '✓ Parçalar Plakadan Kesildi · Cetvele Geç →',
    sound: 'cut',
    chips: (() => {
     const Pf = window.TALAS.pafta;
     const lay = Pf ? Pf.computeLayout(item.parts, { sheetW: 2440, sheetH: 1220, kerf: 3, trim: 0, lockGrain: true }) : null;
     const sh0 = lay && lay.sheets[0];
     if(sh0){
      const out = [];
      sh0.strips.forEach(st => st.items.forEach(it => {
       out.push({ qty: it.tag, name: it.ad, size: it.w + '×' + it.h + ' mm · X:' + it.x0 + '–' + it.x1 });
      }));
      return out;
     }
     return item.parts.map(p => ({ qty: p.adet + '×', name: p.ad, size: p.boy + '×' + p.en + ' mm' }));
    })()
   },
   {
    id: 2, short: '2·Cetvel', icon: '📏',
    title: 'Tezgâh Cetvelinde Parçaları Yatır ve Ölç',
    instruction: 'İki düzlemli cm / mm cetvelinde görmek istediğin parçaya tıkla (veya 3D sahnede seç); her parçanın boyunu ve enini santimetre/milimetre olarak doğrula.',
    actionLabel: '✓ Tüm Ölçüleri Doğruladım · Deliklere Geç →',
    doneLabel: '✓ Ölçüler Doğrulandı · 3 · Deliklere Geç →',
    sound: 'ok',
    chips: item.parts.map((p, i) => ({ qty: p.kod, name: p.ad, size: fmtCmMm(p.boy) + ' × ' + fmtCmMm(p.en), partIdx: i }))
   },
   {
    id: 3, short: '3·Delik', icon: '🔩',
    title: 'Yatay Freze / Kavela Deliklerini Aç',
    instruction: 'Ölçülen parçaların birleşim uçlarına Ø8 mm uç ve derinlik stoperiyle karşılıklı kavela deliklerini aç.',
    actionLabel: '🔩 Yatay Freze ile Delikleri Aç',
    doneLabel: '✓ Tüm Delikler Açıldı · Sonraki Adım →',
    sound: 'router',
    chips: [
     { qty: 'Ø8', name: 'Yatay Freze / Matkap Ucu', size: '20–22 mm derinlik' },
     ...frameParts.slice(0, 3).map(p => ({ qty: p.adet + '×', name: p.ad, size: 'Karşılıklı yuva' }))
    ]
   },
   {
    id: 4, short: '4·Açı', icon: '📐',
    title: 'Uçları Düzgün Açıla ve Verev Kes',
    instruction: angledParts.length
     ? 'Kavelaları takmadan önce eğimli ayak ve kayıt uçlarını paralel verev açısında (' + item.keyAngle + ') kes; kavela takılıyken makineye sokulmaz.'
     : 'Kavelaları takmadan önce tüm birleşim uçlarını ve köşe takozlarını tam 90° / 45° gönyesinde tek tek doğrula ve kes.',
    actionLabel: angledParts.length ? '📐 Verev Açılarını Tek Tek Kes' : '📐 90° / 45° Köşeleri Kes',
    doneLabel: '✓ Açılar Kesildi · Kavelalara Geç →',
    sound: 'cut',
    chips: (angledParts.length ? angledParts : item.parts.slice(0, 3)).map(p => ({ qty: p.adet + '×', name: p.ad, size: p.aciSol }))
   },
   {
    id: 5, short: '5·Kavela', icon: '🪵',
    title: 'Kavelaları Yerine Tak',
    instruction: 'Açıları kesilmiş parçaların deliklerine az tutkal damlatıp yivli Ø8×40 ahşap kavelaları yuvalarına oturt.',
    actionLabel: '🪵 Kavelaları Yuvalara Tak',
    doneLabel: '✓ Kavelalar Takıldı · Montaja Geç →',
    sound: 'snap',
    chips: [
     { qty: 'Ø8×40', name: 'Yivli Ahşap Kavela', size: '+2 mm tutkal payı' },
     { qty: 'D3', name: 'Ahşap Tutkalı', size: 'İnce tabaka' }
    ]
   },
   {
    id: 6, short: '6·Çerçeve', icon: '🧩',
    title: 'Ayak ve Yan Çerçeveleri Birleştir',
    instruction: 'Kavelalı ayakları ve ana yan kayıtları birbirine geçirip gönyeyi kontrol et.',
    actionLabel: '🧩 Yan Çerçeveleri Birleştir',
    doneLabel: '✓ Ana Çerçeve Kuruldu · Sonraki Adım →',
    sound: 'snap',
    chips: frameParts.map(p => ({ qty: p.adet + '×', name: p.ad, size: fmtCmMm(p.boy) }))
   },
   {
    id: 7, short: '7·Gergi', icon: '🔗',
    title: 'Alt Gergi, Kiriş ve Köşeleri Kilitle',
    instruction: 'İki yan çerçeveyi alt yatay kirişler, gergiler ve köşe destekleriyle bağlayıp iskeleti sağlamlaştır.',
    actionLabel: '🔗 Gergi ve Kirişleri Kilitle',
    doneLabel: '✓ İskelet Kilitlendi · Son Adım →',
    sound: 'snap',
    chips: (braceParts.length ? braceParts : item.parts.slice(-2)).map(p => ({ qty: p.adet + '×', name: p.ad, size: fmtCmMm(p.boy) }))
   },
   {
    id: 8, short: '8·Tabla', icon: '✨',
    title: 'Tabla / Basamakları Oturt ve Bitir',
    instruction: 'Üst tabla, oturak veya basamakları iskeletin üstüne hizalayıp alttan sabitle; düz zeminde dengeyi kontrol et.',
    actionLabel: '✨ Tablayı / Basamakları Yerleştir',
    doneLabel: '🎉 Ürün Tamamlandı · 360° İncele',
    sound: 'fanfare',
    chips: topParts.map(p => ({ qty: p.adet + '×', name: p.ad, size: p.boy + '×' + p.en + ' mm' }))
   }
  ];
 }

 // Her 12 model icin gercek 3D geometrisine ve ahsap turune birebir benzeyen izometrik thumbnail
 function woodPalette(woodMat, realistic){
  if(realistic){
   if(woodMat === 'birch') return { top: '#d9c4a0', front: '#b8956a', side: '#9a7448', dark: '#5c4528' };
   if(woodMat === 'oak')   return { top: '#c49358', front: '#a67440', side: '#7d5528', dark: '#4a3418' };
   if(woodMat === 'dark')  return { top: '#7a4e34', front: '#5c3824', side: '#432818', dark: '#2a180e' };
   return { top: '#cfa062', front: '#b8864a', side: '#946832', dark: '#5e421e' };
  }
  if(woodMat === 'birch') return { top: '#f0d8af', front: '#d7b47c', side: '#b28b52', dark: '#7c5d32' };
  if(woodMat === 'oak')   return { top: '#d6a05e', front: '#b77d3e', side: '#8d5926', dark: '#5e3916' };
  if(woodMat === 'dark')  return { top: '#945f3e', front: '#714328', side: '#522e19', dark: '#361c0e' };
  return { top: '#ecc481', front: '#d29e54', side: '#ac7835', dark: '#754d1e' };
 }

 function modelThumbnailForCatalog(item){
  if(libraryVisualMode === 'realistic') return modelThumbnailRealistic(item);
  if(item && item.category === 'rig' && window.TALAS.rigRender){
   return window.TALAS.rigRender.renderThumbnailSvg(item, { realistic: false });
  }
  return modelThumbnailSvg(item);
 }

 function modelThumbnailRealistic(item){
  if(window.TALAS.catalogMedia && typeof window.TALAS.catalogMedia.renderStudioThumb === 'function'){
   return window.TALAS.catalogMedia.renderStudioThumb(item, { realistic: true });
  }
  return modelThumbnailSvg(item, {realistic: true});
 }

 function modelThumbnailSvg(item, opts){
  const realistic = !!(opts && opts.realistic);
  if(item && item.category === 'tezgah' && window.TALAS.tezgahlar && window.TALAS.tezgahlar.modeller && typeof window.TALAS.tezgahlar.modeller.renderStationThumbnailSvg === 'function'){
   return window.TALAS.tezgahlar.modeller.renderStationThumbnailSvg(item);
  }
  const p = woodPalette(item.woodMat, realistic);
  const id = item.id;
  const st = realistic
   ? 'stroke="#3a2f26" stroke-width="0.9" stroke-linejoin="round"'
   : 'stroke="#23160b" stroke-width="1.35" stroke-linejoin="round"';
  let body = '';

  if(id === 'kuzey_masa'){
   body =
    '<ellipse cx="110" cy="118" rx="74" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="48,54 55,54 55,104 48,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="164,54 171,54 171,104 164,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="55,56 164,56 164,66 55,66" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="36,66 52,54 52,64 36,76" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="184,66 168,54 168,64 184,76" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="42,66 178,66 178,77 42,77" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="36,64 45,64 45,118 36,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="175,64 184,64 184,118 175,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="22,56 48,38 176,38 198,56" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="22,56 198,56 198,64 22,64" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'acili_masa'){
   body =
    '<ellipse cx="110" cy="119" rx="78" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="56,56 62,56 46,105 40,105" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="158,56 164,56 180,105 174,105" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="48,63 172,63 172,72 48,72" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="44,62 52,62 34,119 26,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="168,62 176,62 194,119 186,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="20,54 48,36 174,36 200,54" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="20,54 200,54 196,62 24,62" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'atolye_masa'){
   body =
    '<ellipse cx="110" cy="119" rx="78" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="50,55 59,55 59,106 50,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="161,55 170,55 170,106 161,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="40,94 55,84 55,92 40,102" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="180,94 165,84 165,92 180,102" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="47,89 173,89 173,97 47,97" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="42,64 178,64 178,76 42,76" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="35,62 46,62 46,119 35,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="174,62 185,62 185,119 174,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="20,54 48,36 174,36 200,54" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="20,54 200,54 200,63 20,63" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'banket_masa'){
   body =
    '<ellipse cx="110" cy="119" rx="86" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="48,58 56,58 64,106 56,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="164,58 172,58 164,106 156,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="46,91 174,91 174,100 46,100" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="40,58 49,58 32,118 23,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="171,58 180,58 197,118 188,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="34,92 61,92 61,99 34,99" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="159,92 186,92 186,99 159,99" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="14,50 40,34 180,34 206,50" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="14,50 206,50 206,60 14,60" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'citali_sandalye'){
   body =
    '<ellipse cx="110" cy="122" rx="46" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="78,16 86,16 92,114 84,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="128,16 136,16 142,114 134,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="84,22 130,22 131,34 85,34" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,42 132,42 133,54 87,54" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="75,98 88,92 88,98 75,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="135,98 148,92 148,98 135,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="76,100 138,100 138,106 76,106" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,76 78,76 78,122 70,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="136,76 144,76 144,122 136,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="76,75 138,75 138,84 76,84" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="65,70 84,59 138,59 149,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="65,70 149,70 149,76 65,76" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'capraz_sandalye'){
   body =
    '<ellipse cx="110" cy="122" rx="46" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="78,16 86,16 92,114 84,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="128,16 136,16 142,114 134,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="84,18 130,18 130,25 84,25" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,52 132,52 132,58 86,58" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="85,24 92,24 131,53 124,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="123,24 130,24 91,53 84,53" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="76,100 138,100 138,106 76,106" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,76 78,76 78,122 70,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="136,76 144,76 144,122 136,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="76,75 138,75 138,84 76,84" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="65,70 84,59 138,59 149,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="65,70 149,70 149,76 65,76" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'hafif_sandalye'){
   body =
    '<ellipse cx="110" cy="122" rx="44" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="80,20 87,20 92,114 85,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="127,20 134,20 139,114 132,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="85,24 129,24 129,31 85,31" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,36 130,36 130,43 86,43" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="87,48 131,48 131,55 87,55" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="78,99 136,99 136,105 78,105" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="72,76 79,76 79,122 72,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="135,76 142,76 142,122 135,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="67,70 85,60 136,60 147,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="67,70 147,70 147,76 67,76" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'yuksek_sandalye'){
   body =
    '<ellipse cx="110" cy="122" rx="46" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="77,11 85,11 92,114 84,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="129,11 137,11 144,114 136,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="83,14 131,14 131,22 83,22" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,52 132,52 132,58 86,58" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="93,22 99,22 101,53 95,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="105,22 111,22 113,53 107,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="117,22 123,22 125,53 119,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="76,100 138,100 138,106 76,106" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,76 78,76 78,122 70,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="136,76 144,76 144,122 136,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="65,70 84,59 138,59 149,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="65,70 149,70 149,76 65,76" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'basamakli_tabure'){
   body =
    '<ellipse cx="110" cy="121" rx="58" ry="10" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="78,42 86,42 74,112 66,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="146,42 154,42 162,112 154,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="72,96 156,96 156,104 72,104" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="64,46 84,38 84,47 64,55" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="134,46 152,38 152,47 134,55" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="50,82 78,72 78,81 50,91" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="130,82 158,72 158,81 130,91" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="64,46 73,46 58,121 49,121" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="132,46 141,46 152,121 143,121" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="44,80 68,71 148,71 132,82" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="44,80 132,82 132,89 44,87" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="58,40 82,28 160,28 140,42" fill="'+p.top+'" '+st+'/>' +
    '<ellipse cx="109" cy="34" rx="10" ry="2.6" fill="#202a2e" stroke="#452d14" stroke-width="1"/>' +
    '<polygon points="58,40 140,42 140,49 58,47" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'ucgen_tabure'){
   body =
    '<ellipse cx="110" cy="120" rx="50" ry="10" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="106,48 114,48 114,108 106,108" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="74,94 110,84 146,94 146,100 110,91 74,100" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="74,94 146,94 146,101 74,101" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="82,52 90,52 72,120 64,120" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="130,52 138,52 156,120 148,120" fill="'+p.front+'" '+st+'/>' +
    '<path d="M62,46 A48,14 0 0,0 158,46 L158,54 A48,14 0 0,1 62,54 Z" fill="'+p.front+'" '+st+'/>' +
    '<ellipse cx="110" cy="46" rx="48" ry="14" fill="'+p.top+'" '+st+'/>';
  }else if(id === 'bar_tabure'){
   body =
    '<ellipse cx="110" cy="123" rx="42" ry="8" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="82,14 89,14 94,116 87,116" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="126,14 133,14 138,116 131,116" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="87,18 128,18 128,27 87,27" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="88,32 129,32 129,40 88,40" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="77,94 90,88 90,94 77,100" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="132,94 144,88 144,94 132,100" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="76,102 140,102 140,109 76,109" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="74,56 81,56 81,123 74,123" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="135,56 142,56 142,123 135,123" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="79,56 137,56 137,65 79,65" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="68,50 86,41 134,41 148,50" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="68,50 148,50 148,57 68,57" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'ceviz_kanepe'){
   // TK-01 · Ceviz Iskeletli Modern Kanepe — zarif kavisli ceviz iskelet + yumusak yuvarlatilmis keten minderler
   body =
    '<defs>' +
     '<linearGradient id="ckSeat" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ebe4d8"/><stop offset="100%" stop-color="#cfc4b3"/></linearGradient>' +
     '<linearGradient id="ckBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e3dacb"/><stop offset="100%" stop-color="#c4b8a5"/></linearGradient>' +
     '<linearGradient id="ckWal" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b5936"/><stop offset="100%" stop-color="#4e2d16"/></linearGradient>' +
    '</defs>' +
    '<ellipse cx="110" cy="117" rx="88" ry="8" fill="rgba(0,0,0,.32)"/>' +
    // Arka orta destek ayagi + sag arka ayak (ince konik)
    '<path d="M138,97 L142,97 L141,109 L139,109 Z" fill="#462814"/>' +
    '<path d="M189,93 L194,93 L192,113 L189,113 Z" fill="#4e2e18"/>' +
    // Arka sirt minderleri (yumusak kose)
    '<rect x="44" y="51" width="66" height="30" rx="8" fill="url(#ckBack)" stroke="#9e9180" stroke-width=".9"/>' +
    '<rect x="111" y="51" width="66" height="30" rx="8" fill="url(#ckBack)" stroke="#9e9180" stroke-width=".9"/>' +
    // 5 kirlent (yumusak kavisli yastik formlari)
    '<path d="M36,41 Q50,39 62,43 Q66,57 62,73 Q49,75 37,72 Q33,57 36,41 Z" fill="#dfd5c6" stroke="#9b8d7a" stroke-width=".9"/>' +
    '<path d="M58,45 Q72,44 83,48 Q86,61 82,74 Q69,76 59,73 Q55,60 58,45 Z" fill="#7c5d43" stroke="#573f2c" stroke-width=".9"/>' +
    '<rect x="78" y="58" width="26" height="16" rx="5" transform="rotate(3 91 66)" fill="#b79878" stroke="#7d634a" stroke-width=".9"/>' +
    '<path d="M144,46 Q158,44 169,48 Q172,61 168,74 Q155,76 144,73 Q141,60 144,46 Z" fill="#7c5d43" stroke="#573f2c" stroke-width=".9"/>' +
    '<path d="M127,48 Q140,46 151,50 Q154,62 150,74 Q138,76 128,73 Q124,61 127,48 Z" fill="#e2d8c9" stroke="#9b8d7a" stroke-width=".9"/>' +
    // 2 genis oturma minderi (yumusak bombe ve yuvarlak on kenar)
    '<rect x="40" y="72" width="70" height="21" rx="7" fill="url(#ckSeat)" stroke="#9e9180" stroke-width=".9"/>' +
    '<rect x="111" y="72" width="70" height="21" rx="7" fill="url(#ckSeat)" stroke="#9e9180" stroke-width=".9"/>' +
    // Sol ve sag yumusak kolcak minderleri
    '<rect x="21" y="57" width="24" height="36" rx="7" fill="url(#ckBack)" stroke="#9b8d7a" stroke-width=".9"/>' +
    '<rect x="176" y="57" width="24" height="36" rx="7" fill="url(#ckBack)" stroke="#9b8d7a" stroke-width=".9"/>' +
    // Heykelsi kavisli ceviz alt kiris + ince konik ayaklar (kemerli birlesim!)
    '<path d="M21,62 L25,62 L26,91 Q28,93 34,93 L187,93 Q193,93 195,91 L196,62 L200,62 L199,115 L195,115 L193,101 Q192,98 186,98 L35,98 Q29,98 28,101 L26,115 L22,115 Z" fill="url(#ckWal)" stroke="#3b200e" stroke-width="1"/>' +
    // Cikintili ince yan ceviz kolcak barlari (+45 mm)
    '<rect x="14" y="73" width="26" height="4.5" rx="2" fill="#8b5936" stroke="#3b200e" stroke-width=".8"/>' +
    '<rect x="181" y="73" width="26" height="4.5" rx="2" fill="#8b5936" stroke="#3b200e" stroke-width=".8"/>';
  }else{
   body =
    '<ellipse cx="110" cy="121" rx="50" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="80,48 88,48 78,112 70,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="132,48 140,48 150,112 142,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="74,94 146,94 146,100 74,100" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="68,98 80,90 80,96 68,104" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="140,90 152,98 152,104 140,96" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,100 150,100 150,107 70,107" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="72,54 148,54 148,63 72,63" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,50 79,50 66,121 57,121" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="141,50 150,50 163,121 154,121" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="62,46 84,33 136,33 158,46" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="62,46 158,46 158,54 62,54" fill="'+p.front+'" '+st+'/>';
  }

  const bgStyle = realistic
   ? 'background:linear-gradient(180deg,#eceae4 0%,#e8e6e1 55%,#ddd9d0 100%);border-radius:8px;margin:6px 0'
   : 'background:linear-gradient(180deg,#243137 0%,#192226 100%);border-radius:8px;margin:6px 0';
  const grid = realistic
   ? '<ellipse cx="110" cy="124" rx="72" ry="9" fill="rgba(0,0,0,.12)"/>'
   : '<g stroke="rgba(160,205,205,.12)" stroke-width="1"><line x1="0" y1="108" x2="220" y2="108"/><line x1="0" y1="122" x2="220" y2="122"/></g>';
  return '<svg class="icon-svg" aria-hidden="true" viewBox="0 0 220 136" style="' + bgStyle + '">' +
   grid +
   body +
  '</svg>';
 }

 function getExperienceModeFromUrl(){
  const m = new URLSearchParams(window.location.search).get('mode') || 'hobi';
  return (m === 'ev' || m === 'hobi' || m === 'atolye') ? m : 'hobi';
 }

 function getModeDeviceCatalog(){
  return {
   ev: [
    { slug: 'gyokucho-610', name: 'Gyokucho 610 Japon Testeresi', role: 'Hassas el kesimi', img: '../varliklar/cihazlar/japon-ryoba.jpg' },
    { slug: 'bosch-gsb-183-li', name: 'Bosch GSB 183-LI Akülü Matkap', role: 'Kavela ve montaj', img: '../varliklar/cihazlar/akulu-matkap.jpg' },
    { slug: 'bosch-gex-125-1-ae', name: 'Bosch GEX 125-1 AE Zımpara', role: 'Yüzey hazırlığı', img: '../varliklar/cihazlar/eksantrik-zimpara.jpg' },
    { slug: 'stanley-0-16-130', name: 'Stanley İskarpela Seti', role: 'Temizleme ve rötuş', img: '../varliklar/cihazlar/iskarpela.jpg' }
   ],
   hobi: [
    { slug: 'bosch-gks-190', name: 'Bosch GKS 190 Daire Testere', role: 'Plaka kesimi', img: '../varliklar/cihazlar/daire-testere.jpg' },
    { slug: 'bosch-gcm-8-sjl', name: 'Bosch GCM 8 SJL Gönye', role: 'Açılı / verev kesim', img: '../varliklar/cihazlar/gonye-testeresi.jpg' },
    { slug: 'bosch-pof-1200-ae', name: 'Bosch POF 1200 AE Dik Freze', role: 'Kanal ve kenar', img: '../kilavuzlar/assets/images/bosch-pof-1200-ae.jpg' },
    { slug: 'bosch-gsb-183-li', name: 'Bosch GSB 183-LI Matkap', role: 'Delme ve kavela', img: '../varliklar/cihazlar/akulu-matkap.jpg' },
    { slug: 'bosch-gex-125-1-ae', name: 'Bosch GEX 125-1 AE', role: 'Zımpara', img: '../varliklar/cihazlar/eksantrik-zimpara.jpg' }
   ],
   atolye: [
    { slug: 'bosch-gts-254', name: 'Bosch GTS 254 Tezgâh Testeresi', role: '3 mm kerf plaka kesimi', img: '../kilavuzlar/assets/images/bosch-gts-254.jpg' },
    { slug: 'einhell-tc-sp-204-2', name: 'Einhell TC-SP 204/2 Planya', role: 'Yüzey ve kalınlık', img: '../varliklar/cihazlar/planya-kalinlik.jpg' },
    { slug: 'bosch-pbd-40', name: 'Bosch PBD 40 Sütunlu Matkap', role: 'Dik kavela delikleri', img: '../varliklar/cihazlar/sutunlu-matkap.jpg' },
    { slug: 'bosch-gcm-8-sjl', name: 'Bosch GCM 8 SJL Gönye', role: 'Profil kesimi', img: '../varliklar/cihazlar/gonye-testeresi.jpg' },
    { slug: 'bosch-gas-12-25-pl', name: 'Bosch GAS 12-25 Toz Emiş', role: 'Atölye temizliği', img: '../varliklar/cihazlar/toz-emis.jpg' }
   ]
  };
 }

 function toolsForBuildStep(step, urlMode){
  const cat = getModeDeviceCatalog();
  const all = cat[urlMode] || cat.atolye;
  if(step === 2) return all.filter(t => /iskarpela|Gyokucho|Metre|Zımpara/i.test(t.name + t.role)).concat(all.slice(0, 1));
  if(step === 1 || step === 4) return all.filter(t => /Testere|Testeresi|GTS|GKS|GCM/i.test(t.name));
  if(step === 3) return all.filter(t => /Freze|Matkap|PBD|GSB/i.test(t.name));
  if(step === 5) return all.filter(t => /Matkap|PBD|GSB/i.test(t.name));
  if(step >= 6) return all.filter(t => /Matkap|İskarpela|Zımpara/i.test(t.name)).concat(all.slice(-1));
  return all.slice(0, 3);
 }

 function getAllModeDeviceCards(){
  const cat = getModeDeviceCatalog();
  const out = [];
  const seen = new Set();
  ['ev', 'hobi', 'atolye'].forEach(k => {
   (cat[k] || []).forEach(t => {
    if(!seen.has(t.slug)){ seen.add(t.slug); out.push(t); }
   });
  });
  return out;
 }

 function getDeviceCardsBySlugs(slugs){
  const all = getAllModeDeviceCards();
  const list = [];
  (slugs || []).forEach(slug => {
   const t = all.find(x => x.slug === slug);
   if(t && !list.some(u => u.slug === t.slug)) list.push(t);
  });
  return list;
 }

 function renderWorkshopToolCards(list){
  return list.map(t =>
   '<div style="display:flex;align-items:center;gap:9px;padding:6px;border-radius:8px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)">' +
    '<img src="' + esc(t.img) + '" alt="" style="width:48px;height:38px;object-fit:cover;border-radius:6px;flex-shrink:0;background:#141a17" onerror="this.style.display=\'none\'">' +
    '<div style="min-width:0;flex:1">' +
     '<div style="font-size:11.5px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(t.name) + '</div>' +
     '<div style="font-size:10.5px;color:#c9d6cf">' + esc(t.role) + '</div>' +
    '</div>' +
    '<button type="button" class="btn-sm" data-open-v4-device="' + esc(t.slug) + '" style="padding:4px 8px;font-size:11px;border-color:#d5a15f;color:#ffd27d;flex-shrink:0">3B →</button>' +
   '</div>'
  ).join('');
 }

 function renderWorkshopEquipmentPanel(item){
  const urlMode = getExperienceModeFromUrl();
  const stepTools = item.category === 'rig'
   ? (getDeviceCardsBySlugs(item.relatedSlugs).length
      ? getDeviceCardsBySlugs(item.relatedSlugs)
      : toolsForBuildStep(activeStep, urlMode))
   : toolsForBuildStep(activeStep, urlMode);
  const presetLabel = { ev: 'Evde Temel', hobi: 'Hobi Tezgâhı', atolye: 'Tam Marangozhane' }[urlMode] || urlMode;
  let ownedNames = [];
  if(window.TALAS.ekipman){
   try{
    window.TALAS.ekipman.load();
    ownedNames = window.TALAS.ekipman.getOwnedList().map(id => {
     const t = (window.TALAS.ekipman.ALL_TOOLS || []).find(x => x.id === id);
     return t ? t.name : id;
    });
   }catch(_){}
  }
  const hw = Array.isArray(item.hardware) ? item.hardware : [];
  return '<details class="lego-details" open>' +
   '<summary>🛠 Bu Adımda Kullanılacak Cihazlar · ' + esc(presetLabel) + '</summary>' +
   '<p style="font-size:11px;color:#b8c5be;margin:6px 0 8px">Adım ' + activeStep + '/8 · Program başında seçtiğin deneyim setine göre listelenir.</p>' +
   '<div style="display:grid;gap:7px;margin-top:4px">' + renderWorkshopToolCards(stepTools) + '</div>' +
   '</details>' +
   '<details class="lego-details" open>' +
   '<summary>📦 Malzeme ve Sarf (bu model)</summary>' +
   '<ul style="margin:8px 0 0;padding-left:18px;font-size:11.5px;color:#d9e2dc;line-height:1.45">' +
    hw.map(h => '<li>' + esc(h) + '</li>').join('') +
    (hw.length ? '' : '<li>Ø8 kavela, PVA tutkal, zımpara seti (varsayılan)</li>') +
   '</ul>' +
   (ownedNames.length
    ? '<p style="font-size:11px;color:#9eb5aa;margin:10px 0 0"><strong>Atölyende kayıtlı el aletleri:</strong> ' + esc(ownedNames.join(' · ')) + '</p>'
    : '') +
   '</details>';
 }

 // Gercek cm ve mm taksimatli 3D tezgah cetveli dokusu (pirinc/celik marangoz cetveli)
 function makeRulerMat(maxMm, isZAxis){
  const T = window.THREE;
  const W = 1024, H = 128;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  // Mat pirinc-celik cetvel yuzeyi
  g.fillStyle = '#e7c96b';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#c9a644';
  g.fillRect(0, 0, W, 8);
  g.fillRect(0, H - 8, W, 8);

  const cmCount = Math.floor(maxMm / 10);
  const pxPerMm = W / Math.max(100, maxMm);
  const mmStep = maxMm > 1200 ? 5 : (maxMm > 700 ? 2 : 1);
  g.strokeStyle = '#181e1a';
  g.fillStyle = '#141916';

  for(let mm = 0; mm <= maxMm; mm += mmStep){
   const x = isZAxis ? (W - mm * pxPerMm) : (mm * pxPerMm);
   const is10Cm = mm % 100 === 0;
   const is5Cm = mm % 50 === 0;
   const is1Cm = mm % 10 === 0;
   const tickH = is10Cm ? 54 : (is5Cm ? 42 : (is1Cm ? 32 : (mm % 5 === 0 ? 22 : 14)));
   g.lineWidth = is10Cm ? 3.2 : (is1Cm ? 2.0 : 1.1);
   g.beginPath();
   g.moveTo(x, 0);
   g.lineTo(x, tickH);
   g.stroke();
  }

  // cm rakamlari (her 5 veya 10 cm'de okunakli)
  const lblStepCm = cmCount > 120 ? 20 : (cmCount > 60 ? 10 : 5);
  g.font = 'bold 34px monospace';
  g.textAlign = 'center';
  for(let cm = 0; cm <= cmCount; cm += lblStepCm){
   const x = isZAxis ? (W - cm * 10 * pxPerMm) : (cm * 10 * pxPerMm);
   const safeX = Math.max(24, Math.min(W - 28, x));
   g.fillText(String(cm), safeX, 98);
  }
  g.font = 'bold 24px monospace';
  g.textAlign = isZAxis ? 'left' : 'right';
  g.fillText('cm · mm', isZAxis ? 14 : W - 14, 112);

  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.25 });
 }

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

 function makeSheetSideMat(isBrace){
  const T = window.THREE;
  return new T.MeshStandardMaterial({
   color: isBrace ? 0xb9834b : 0xd6a468,
   roughness: 0.78,
   metalness: 0.03
  });
 }

 // Ust yuzey UV orani = parca en/boy (mm); etiket yan yuzlere tasmaz
 function makeSheetPieceMat(tag, rangeTxt, isBrace, pieceWmm, pieceHmm){
  const T = window.THREE;
  const pW = Math.max(48, Number(pieceWmm) || 400);
  const pH = Math.max(48, Number(pieceHmm) || 200);
  const aspect = pW / pH;
  const cw = 512;
  const ch = Math.max(80, Math.min(512, Math.round(cw / aspect)));
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isBrace ? '#b9834b' : '#d6a468';
  ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = isBrace ? 'rgba(72,40,14,0.22)' : 'rgba(92,56,22,0.18)';
  ctx.lineWidth = Math.max(1, Math.round(ch / 64));
  const grainStep = Math.max(8, Math.round(ch / 11));
  for(let y = grainStep; y < ch; y += grainStep){
   ctx.beginPath();
   ctx.moveTo(0, y);
   ctx.lineTo(cw, y + ((y % (grainStep * 2) === 0) ? 2 : -2));
   ctx.stroke();
  }
  const pad = Math.max(3, Math.round(Math.min(cw, ch) * 0.02));
  ctx.strokeStyle = 'rgba(35,18,6,0.55)';
  ctx.lineWidth = Math.max(2, Math.round(Math.min(cw, ch) * 0.018));
  ctx.strokeRect(pad, pad, cw - pad * 2, ch - pad * 2);
  const tagSize = Math.max(16, Math.min(44, Math.round(Math.min(cw, ch) * 0.34)));
  let rangeSize = Math.max(12, Math.min(30, Math.round(tagSize * 0.62)));
  const range = String(rangeTxt || '');
  if(range.length > 11) rangeSize = Math.max(11, Math.round(rangeSize * 0.82));
  ctx.fillStyle = '#1b0f05';
  ctx.font = 'bold ' + tagSize + 'px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(tag || ''), cw / 2, ch * 0.38);
  ctx.fillStyle = '#5c1810';
  ctx.font = 'bold ' + rangeSize + 'px monospace';
  ctx.fillText(range, cw / 2, ch * 0.78);
  const tex = new T.CanvasTexture(c);
  if(T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  if(activeScene && activeScene.renderer && activeScene.renderer.capabilities){
   const maxA = activeScene.renderer.capabilities.getMaxAnisotropy();
   if(maxA) tex.anisotropy = Math.min(8, maxA);
  }
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.04 });
 }

 function makeSheetAxisRulerMat(maxMm){
  const T = window.THREE;
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e2724';
  ctx.fillRect(0, 0, 1024, 96);
  ctx.fillStyle = '#c9332b';
  ctx.fillRect(0, 0, 74, 96);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('0,0', 37, 56);
  ctx.strokeStyle = '#ffd27d';
  ctx.fillStyle = '#f5eedc';
  ctx.font = 'bold 22px monospace';
  for(let mm = 100; mm <= maxMm; mm += 100){
   const x = (mm / maxMm) * 1024;
   const major = (mm % 500 === 0);
   ctx.lineWidth = major ? 3 : 1.5;
   ctx.beginPath(); ctx.moveTo(x, 96); ctx.lineTo(x, major ? 44 : 68); ctx.stroke();
   if(major && x > 80 && x < 990){
    ctx.fillText(mm + 'mm', x, 30);
   }
  }
  const tex = new T.CanvasTexture(c);
  if(T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.1 });
 }

 function hideSheetOverlay(){
  sheetPickMeshes = [];
  hoveredSheetMesh = null;
  const pop = document.getElementById('lib-sheet-popup');
  if(pop) pop.style.display = 'none';
  const bar = document.getElementById('lib-sheet-ruler-bar');
  if(bar) bar.style.display = 'none';
 }

 // ADIM 1: Buyuk ham plakadan 0-0 mm referans & 3 mm bicak iziyle parcalari kesme (3D plaka gorunumu)
 function renderSheetCut3D(item, wood, braceWood){
  const stage = activeScene.stage;
  const benchY = 80;
  const isDone = !!stepDone[1];
  const Pf = window.TALAS.pafta;
  const sheetW = 2440, sheetH = 1220, kerf = 3;
  // Sol ust kose tam 0-0 mm sifirlanmis referans (trim: 0) -> ilk parca 0-620, sonraki 623-1243!
  const layout = Pf ? Pf.computeLayout(item.parts, { sheetW, sheetH, kerf, trim: 0, lockGrain: true }) : null;
  const sh = layout && layout.sheets[0];
  sheetPickMeshes = [];
  hoveredSheetMesh = null;

  const sc = 230 / sheetW; // ~230 birim x 115 birim tam tezgaha sigan buyuk plaka
  const pw = sheetW * sc, pd = sheetH * sc, pt = 2.6;
  const x0 = -pw / 2, z0 = -pd / 2;

  // Ham plaka zemini (artik alan koyu ahsap / tezgah kontrastli)
  activeScene.box(0, benchY + pt / 2, 0, pw, pt * 0.75, pd, activeScene.mats.darkMetal, stage);
  // 0,0 mm sol ust sifir referans cetveli (ust kenar boyunca) + kirmizi 0-0 kose blogu
  const axisMat = makeSheetAxisRulerMat(sheetW);
  activeScene.box(0, benchY + pt * 0.65, z0 - 4.4, pw, 1.4, 8.2, axisMat, stage);
  activeScene.box(x0 - 3.6, benchY + pt * 0.85, z0 - 4.4, 7.2, 2.0, 8.2, activeScene.mats.cutLine, stage);

  if(sh){
   sh.strips.forEach((st, sIdx) => {
    st.items.forEach((it, iIdx) => {
     const spreadX = isDone ? (iIdx * 1.4) : 0;
     const spreadZ = isDone ? (sIdx * 2.2) : 0;
     const px = x0 + (it.x + it.w / 2) * sc + spreadX;
     const pz = z0 + (it.y + it.h / 2) * sc + spreadZ;
     const isBrace = /^K|^D/i.test(it.tag || it.kod);
     const topMat = makeSheetPieceMat(it.tag || it.kod, it.x0 + '–' + it.x1, isBrace, it.w, it.h);
     const sideMat = makeSheetSideMat(isBrace);
     const pieceMats = [sideMat, sideMat, topMat, topMat, sideMat, sideMat];
     const mesh = activeScene.box(px, benchY + pt / 2 + (isDone ? 0.6 : 0.2), pz, Math.max(2, it.w * sc), pt, Math.max(2, it.h * sc), pieceMats, stage);
     const nextInStrip = st.items[iIdx + 1] || null;
     mesh.userData.sheetPart = {
      tag: it.tag || it.kod,
      kod: it.kod,
      ad: it.ad,
      w: it.w,
      h: it.h,
      kalinlik: it.kalinlik || 18,
      aci: it.aci || '',
      x0: it.x0,
      x1: it.x1,
      y0: it.y0,
      y1: it.y1,
      stripNo: it.stripNo || (sIdx + 1),
      stripH: st.h,
      kerf,
      nextTag: nextInStrip ? (nextInStrip.tag || nextInStrip.kod) : null,
      nextX0: nextInStrip ? nextInStrip.x0 : null,
      nextX1: nextInStrip ? nextInStrip.x1 : null
     };
     sheetPickMeshes.push(mesh);
    });
   });
   // Kirmizi 3 mm boyuna (rip) ve enine (crosscut) tezgah testere bicak kesim hatlari
   if(!isDone){
    sh.ripCuts.forEach(c => {
     const cz = z0 + c.y * sc;
     activeScene.box(0, benchY + pt + 0.35, cz, pw - 2, 0.55, 0.7, activeScene.mats.cutLine, stage);
    });
    sh.crossCuts.forEach(c => {
     const cx = x0 + c.x * sc;
     const cz = z0 + ((c.y1 + c.y2) / 2) * sc;
     activeScene.box(cx, benchY + pt + 0.35, cz, 0.6, 0.55, Math.max(2, (c.y2 - c.y1) * sc), activeScene.mats.warn, stage);
    });
   }
  }

  // 0-0 mm Cizim Destek Seridi (alt panel) — serit serit 0-620 +3mm 623-1243 ozeti
  const bar = document.getElementById('lib-sheet-ruler-bar');
  if(bar && sh){
   const firstStrip = sh.strips[0];
   const stripHtml = sh.strips.slice(0, 3).map(st =>
    '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">' +
     '<strong style="color:#E69A86;min-width:88px;font-size:10.5px;font-weight:700">Şerit ' + st.stripNo + ' (Y:' + Math.round(st.y) + '–' + Math.round(st.y + st.h) + ')</strong>' +
     st.items.map((it, idx) =>
      (idx > 0 ? '<span style="color:#D97A64;font-weight:700;font-size:9.5px">+' + kerf + '</span>' : '') +
      '<button type="button" class="sheet-coord-pill" data-sheet-tag="' + esc(it.tag) + '" style="background:rgba(217,91,67,.12);border:1px solid rgba(217,91,67,.35);color:#F4EFE8;border-radius:6px;padding:2px 6px;font-size:10.5px;font-family:monospace;cursor:pointer;transition:background .15s">' +
       '<strong style="color:#F3A693">' + esc(it.tag) + '</strong> ' + it.x0 + '–' + it.x1 +
      '</button>'
     ).join('') +
    '</div>'
   ).join('');
   bar.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px;flex-wrap:wrap">' +
     '<span style="font-weight:700;color:#E8C38E;font-size:10.5px;letter-spacing:.02em">📐 0–0 mm ÇİZİM DESTEĞİ · KERF: ' + kerf + ' mm</span>' +
     '<span style="font-size:10px;color:#B8C2BC">A: Ayak · B: Basamak · D: Dikme · K: Kiriş · T: Tabla · Y: Yan</span>' +
    '</div>' +
    '<div style="display:grid;gap:4px">' + stripHtml + '</div>';
   bar.style.display = 'block';
   bar.querySelectorAll('.sheet-coord-pill').forEach(btn => {
    btn.addEventListener('pointerenter', () => {
     const m = sheetPickMeshes.find(x => x.userData.sheetPart && x.userData.sheetPart.tag === btn.dataset.sheetTag);
     if(m) showSheetPartPopup(m, null);
    });
    btn.addEventListener('click', () => {
     const m = sheetPickMeshes.find(x => x.userData.sheetPart && x.userData.sheetPart.tag === btn.dataset.sheetTag);
     if(m) showSheetPartPopup(m, null);
    });
   });
  }

  activeScene.setCallouts([
   {
    pos: [x0 + 8, benchY + 11, z0 - 4],
    title: '0–0 mm Referans',
    sub: 'Sol üst sıfır noktası · +' + kerf + ' mm kerf',
    tone: 'err'
   },
   {
    pos: [0, benchY + 12, -pd * 0.32],
    title: isDone ? '✓ Parçalar Plakadan Ayrıldı' : 'Ham Plaka 2440×1220 mm · 3 mm İz',
    sub: sh ? (sh.ripCuts.length + ' boyuna · ' + sh.crossCuts.length + ' enine kesim · Üzerine gel → ölçüyü gör') : '3 mm tezgâh testere izi',
    tone: isDone ? 'ok' : 'err'
   }
  ]);
  activeScene.render();
 }

 function showSheetPartPopup(mesh, clientEvt){
  const pop = document.getElementById('lib-sheet-popup');
  const viewEl = document.getElementById('lib-3d-view');
  if(!pop || !viewEl || !mesh || !mesh.userData.sheetPart) return;
  if(hoveredSheetMesh && hoveredSheetMesh !== mesh && hoveredSheetMesh.material && hoveredSheetMesh.material.emissive){
   hoveredSheetMesh.material.emissive.setHex(0x000000);
  }
  hoveredSheetMesh = mesh;
  if(mesh.material && mesh.material.emissive){
   mesh.material.emissive.setHex(0x631910);
   if(activeScene) activeScene.render();
  }
  const d = mesh.userData.sheetPart;
  pop.innerHTML =
   '<div style="background:rgba(217,91,67,.14);border-bottom:1px solid rgba(217,91,67,.24);padding:6px 10px;display:flex;justify-content:space-between;align-items:center;gap:6px">' +
    '<span style="display:inline-flex;align-items:center;gap:6px;min-width:0">' +
     '<span style="background:#D95B43;color:#fff;font-family:monospace;font-weight:700;font-size:10.5px;padding:1px 5px;border-radius:4px;flex-shrink:0">' + esc(d.tag) + '</span>' +
     '<span style="font-weight:600;font-size:11.5px;color:#F7F3EC;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(d.ad) + '</span>' +
    '</span>' +
    '<span style="color:#C8BFB4;font-size:10px;font-weight:600;flex-shrink:0">Şerit ' + d.stripNo + '</span>' +
   '</div>' +
   '<div style="padding:7px 10px;display:grid;gap:4px;color:#E9E4DC;font-size:11px;line-height:1.35">' +
    '<div style="display:flex;justify-content:space-between;gap:8px"><span style="color:#A6A198">Net Ölçü</span><span style="font-family:monospace;font-weight:600;color:#FAF7F2">' + d.w + ' × ' + d.h + ' × ' + d.kalinlik + ' mm' + (d.aci ? ' · ' + esc(d.aci) : '') + '</span></div>' +
    '<div style="border-top:1px solid rgba(255,255,255,.08);padding-top:4px;display:grid;gap:3px">' +
     '<div style="display:flex;justify-content:space-between;gap:8px"><span style="color:#E89885;font-weight:600">X (0–0)</span><span style="font-family:monospace;font-weight:700;color:#fff">' + d.x0 + ' – ' + d.x1 + ' mm' + (d.x0 > 0 ? ' <small style="color:#E5C07B;font-weight:500">+' + d.kerf + '</small>' : '') + '</span></div>' +
     '<div style="display:flex;justify-content:space-between;gap:8px"><span style="color:#E89885;font-weight:600">Y (0–0)</span><span style="font-family:monospace;font-weight:600;color:#EAE5DD">' + d.y0 + ' – ' + d.y1 + ' mm' + (d.y0 > 0 ? ' <small style="color:#E5C07B;font-weight:500">+' + d.kerf + '</small>' : '') + '</span></div>' +
     (d.nextTag ? '<div style="display:flex;justify-content:space-between;gap:8px;font-size:10px;color:#A8B5AE;padding-top:2px"><span>Sonraki (' + esc(d.nextTag) + ')</span><span style="font-family:monospace">' + d.nextX0 + ' – ' + d.nextX1 + ' mm</span></div>' : '') +
    '</div>' +
   '</div>';
  const rect = viewEl.getBoundingClientRect();
  let left = 16, top = 56;
  if(clientEvt){
   left = Math.min(rect.width - 246, Math.max(10, clientEvt.clientX - rect.left + 16));
   top = Math.min(rect.height - 130, Math.max(46, clientEvt.clientY - rect.top - 16));
  }
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
  pop.style.display = 'block';
 }

 function bindSheetHoverPopup(viewEl){
  if(!viewEl) return;
  let pop = document.getElementById('lib-sheet-popup');
  if(!pop){
   pop = document.createElement('div');
   pop.id = 'lib-sheet-popup';
   pop.style.cssText = 'position:absolute;z-index:26;pointer-events:none;display:none;width:232px;background:rgba(24,26,24,.92);border:1px solid rgba(217,91,67,.36);border-left:3px solid #D95B43;border-radius:10px;box-shadow:0 10px 26px rgba(0,0,0,.38);backdrop-filter:blur(10px);overflow:hidden;font-family:"Plus Jakarta Sans",system-ui,sans-serif;';
   viewEl.appendChild(pop);
  }
  let bar = document.getElementById('lib-sheet-ruler-bar');
  if(!bar){
   bar = document.createElement('div');
   bar.id = 'lib-sheet-ruler-bar';
   bar.style.cssText = 'position:absolute;left:12px;right:12px;bottom:34px;z-index:22;display:none;background:rgba(22,25,23,.88);border:1px solid rgba(217,91,67,.32);border-radius:10px;padding:7px 10px;backdrop-filter:blur(8px);max-height:104px;overflow-y:auto;';
   viewEl.appendChild(bar);
  }
  const T = window.THREE;
  if(!T) return;
  const raycaster = new T.Raycaster();
  const mouse = new T.Vector2();
  viewEl.addEventListener('pointermove', e => {
   if(activeStep !== 1 || !sheetPickMeshes.length || !activeScene || !activeScene.cam) return;
   const canvas = activeScene.renderer && activeScene.renderer.domElement;
   if(!canvas) return;
   const r = canvas.getBoundingClientRect();
   if(!r.width || !r.height) return;
   mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
   mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
   raycaster.setFromCamera(mouse, activeScene.cam);
   const hits = raycaster.intersectObjects(sheetPickMeshes, false);
   if(hits.length){
    viewEl.style.cursor = 'pointer';
    showSheetPartPopup(hits[0].object, e);
   }else{
    viewEl.style.cursor = '';
    if(hoveredSheetMesh && hoveredSheetMesh.material && hoveredSheetMesh.material.emissive){
     hoveredSheetMesh.material.emissive.setHex(0x000000);
     hoveredSheetMesh = null;
     activeScene.render();
    }
    pop.style.display = 'none';
   }
  });
  viewEl.addEventListener('pointerleave', () => {
   if(hoveredSheetMesh && hoveredSheetMesh.material && hoveredSheetMesh.material.emissive){
    hoveredSheetMesh.material.emissive.setHex(0x000000);
    hoveredSheetMesh = null;
    if(activeScene) activeScene.render();
   }
   pop.style.display = 'none';
  });
 }

 // ADIM 2: Iki Duzlemli (cm / mm) Tezgah Cetveli — Her parcayi tek tek yatirip olc!
 function renderRulerMeasure3D(item, wood, braceWood){
  const stage = activeScene.stage;
  const benchY = 80;
  const activeIdx = Math.max(0, Math.min(item.parts.length - 1, measuredPartIdx));
  const curP = item.parts[activeIdx];

  const maxBoy = Math.max(...item.parts.map(p => p.boy));
  const maxEn = Math.max(...item.parts.map(p => p.en));
  const rulerXMm = Math.ceil(Math.max(500, maxBoy + 60) / 100) * 100;
  const rulerZMm = Math.ceil(Math.max(300, maxEn + 50) / 100) * 100;
  // Tek ortak olcek (1:1 orantili — boy ve en bozulmaz!)
  const sc = Math.min(182 / rulerXMm, 68 / rulerZMm);
  const lenX = rulerXMm * sc;
  const lenZ = rulerZMm * sc;
  const ox = -104; // Sifir kosesi X (0 cm)
  const oz = 34;   // Sifir kosesi Z (0 cm)

  // 1) Iki duzlemli L-cetvel (X: Boy cm/mm, Z: En cm/mm)
  const rMatX = makeRulerMat(rulerXMm, false);
  const rMatZ = makeRulerMat(rulerZMm, true);
  activeScene.box(ox + lenX / 2, benchY + 0.55, oz + 5.2, lenX, 1.1, 9.6, rMatX, stage);
  const zRuler = activeScene.box(ox - 5.2, benchY + 0.55, oz - lenZ / 2, lenZ, 1.1, 9.6, rMatZ, stage);
  zRuler.rotation.y = Math.PI / 2;
  // Sifir (0,0) pirinc kose blogu
  activeScene.box(ox - 5.2, benchY + 0.65, oz + 5.2, 9.8, 1.3, 9.8, activeScene.mats.datum, stage);

  // 2) Secili parca cetvelin (0, 0) kosesine tam yapisik yatirilir!
  const pw = Math.max(4, curP.boy * sc);
  const pd = Math.max(2.6, curP.en * sc);
  const ph = Math.max(1.8, Math.min(6.0, curP.kalinlik * sc * 1.4));
  const matCur = /^K/i.test(curP.kod) ? braceWood : wood;
  activeScene.box(ox + pw / 2, benchY + ph / 2, oz - pd / 2, pw, ph, pd, matCur, stage);

  // Boy (X) ve En (Z) olcu lazer cizgileri cetvelin tam ilgili mm cizgisine iner!
  activeScene.line([ox + pw, benchY + ph + 0.4, oz - pd], [ox + pw, benchY + 1.3, oz + 10.2], 0x57f2a8, stage);
  activeScene.line([ox + pw, benchY + ph + 0.4, oz - pd], [ox - 10.2, benchY + 1.3, oz - pd], 0xffd166, stage);
  if(activeScene.dimArrow){
   activeScene.dimArrow([ox, benchY + ph + 1.6, oz + 12], [ox + pw, benchY + ph + 1.6, oz + 12], 0x57f2a8, stage);
   activeScene.dimArrow([ox - 12, benchY + ph + 1.6, oz], [ox - 12, benchY + ph + 1.6, oz - pd], 0xffd166, stage);
  }

  // 3) Diger kesik parcalar sag/arka bekleme alaninda — 3D uzerinden tiklayarak da cetvele yatirilabilir!
  let parkZ = -48;
  item.parts.forEach((p, idx) => {
   if(idx === activeIdx) return;
   const bw = Math.max(8, Math.min(54, p.boy * sc * 0.55));
   const bd = Math.max(3.2, Math.min(12, p.en * sc * 0.55));
   const bh = 2.0;
   const px = 98;
   const m = activeScene.box(px, benchY + bh / 2, parkZ, bw, bh, bd, /^K/i.test(p.kod) ? braceWood : wood, stage);
   activeScene.makeDraggable(m, {
    cursor: 'pointer',
    onClick: () => {
     measuredPartIdx = idx;
     publishWorkshopContext(item);
     if(window.TALAS.ses) window.TALAS.ses.play('pick');
     updateLegoCardDom(item);
     renderFurniture3D(item);
    }
   });
   parkZ += bd + 4.5;
  });

  activeScene.setCallouts([
   {
    pos: [ox + pw / 2, benchY + ph + 6, oz + 10],
    title: 'Boy: ' + fmtCmMm(curP.boy),
    sub: curP.kod + ' · ' + curP.ad + ' (' + curP.adet + '×)',
    tone: 'ok'
   },
   {
    pos: [ox - 12, benchY + ph + 6, oz - pd / 2],
    title: 'En: ' + fmtCmMm(curP.en),
    sub: 'Kalınlık: ' + fmtCmMm(curP.kalinlik),
    tone: 'warn'
   }
  ]);
  activeScene.render();
 }

 function partUsesKavelaJoinery(p){
  return /Ø8|kavela/i.test(p.baglanti || '') && !/^P/i.test(p.kod || '');
 }
 function partNeedsAngleCut(p){
  const a = (p.aciSol || '').trim();
  return a.length > 0 && !/^90°(\s|\(|$)/.test(a);
 }
 function partAppliesToBenchPrepStep(p, step){
  if(step === 3 || step === 5) return partUsesKavelaJoinery(p);
  if(step === 4) return partNeedsAngleCut(p);
  return false;
 }
 function benchPrepPartIndices(item, step){
  return item.parts.map((p, idx) => (partAppliesToBenchPrepStep(p, step) ? idx : -1)).filter(i => i >= 0);
 }
 function ensureBenchPrepPartIdx(item, step){
  const eligible = benchPrepPartIndices(item, step);
  if(!eligible.length) return;
  if(!eligible.includes(measuredPartIdx)) measuredPartIdx = eligible[0];
 }
 function benchPrepDims(p, sc){
  const bw = Math.max(14, p.boy * sc);
  const bd = Math.max(5, Math.min(28, p.en * sc));
  const bh = Math.max(2.0, Math.min(6.0, p.kalinlik * sc));
  return { bw, bd, bh };
 }
 function drawBenchPrepPart(p, layout, stage, wood, braceWood, stackN, drawFn){
  const { bw, bd, bh, ox, oz, benchY } = layout;
  const y = benchY + bh / 2;
  const xCenter = ox + bw / 2;
  const mat = /^K/i.test(p.kod) ? braceWood : wood;
  const n = Math.min(stackN, Math.max(1, p.adet));
  for(let k = 0; k < n; k++){
   activeScene.box(xCenter, y + k * (bh + 0.3), oz, bw, bh, bd, mat, stage);
  }
  drawFn({ bw, bd, bh, xCenter, y, oz, n });
 }

 // ADIM 3 (Yatay Freze / Delikler), ADIM 4 (Aci / Verev Kesimi), ADIM 5 (Kavela Takma)
 function renderBenchPrep3D(item, wood, braceWood){
  const stage = activeScene.stage;
  const benchY = 80;
  const callouts = [];
  const isDone = !!stepDone[activeStep];
  ensureBenchPrepPartIdx(item, activeStep);
  const eligible = benchPrepPartIndices(item, activeStep);
  const activeIdx = eligible.length
   ? (eligible.includes(measuredPartIdx) ? measuredPartIdx : eligible[0])
   : Math.max(0, Math.min(item.parts.length - 1, measuredPartIdx));
  const curP = item.parts[activeIdx];
  const maxBoy = Math.max(...item.parts.map(p => p.boy));
  const rulerXMm = Math.ceil(Math.max(400, maxBoy + 40) / 100) * 100;
  const sc = Math.min(0.105, 182 / Math.max(500, rulerXMm));
  const ox = -104;
  const oz = 34;
  const activeLayout = { benchY, ox, oz, ...benchPrepDims(curP, sc) };

  const addKavelaHoles = ({ bw, bd, bh, xCenter, y, oz: zPos, n }, doneVisual) => {
   const holeZ = Math.max(0.28, bd * 0.32);
   for(const sx of [-1, 1]){
    const endX = xCenter + sx * (bw / 2 + 0.12);
    for(const side of [-1, 1]){
     const hole = activeScene.cyl(endX, y + bh * 0.12, zPos + side * holeZ, 0.65, 0.65, Math.min(0.75, bd * 0.35), doneVisual ? activeScene.mats.darkMetal : activeScene.mats.cutLine, stage, 14);
     hole.rotation.z = Math.PI / 2;
    }
   }
   callouts.push({
    pos: [xCenter + bw * 0.42, y + n * bh + 5, zPos],
    title: doneVisual ? 'Ø8 Delikler Açıldı ✓' : 'Yatay Freze · Ø8×22 mm',
    sub: curP.kod + ' · Karşılıklı kavela yuvaları',
    tone: doneVisual ? 'ok' : 'warn'
   });
  };

  if(partAppliesToBenchPrepStep(curP, activeStep)){
   if(activeStep === 3){
    drawBenchPrepPart(curP, activeLayout, stage, wood, braceWood, 1, (geom) => addKavelaHoles(geom, isDone));
   }else if(activeStep === 4){
    drawBenchPrepPart(curP, activeLayout, stage, wood, braceWood, 1, ({ bw, bd, bh, xCenter, y, oz: zPos, n }) => {
     const markerMat = isDone ? activeScene.mats.ok : activeScene.mats.warn;
     const tilt = /8°|verev/i.test(curP.aciSol || '') ? 0.2 : 0.35;
     for(const sx of [-1, 1]){
      const guide = activeScene.box(xCenter + sx * (bw / 2 - 0.9), y + n * bh * 0.45, zPos, 0.65, bh * n + 2, bd + 2.5, markerMat, stage);
      guide.rotation.y = tilt * sx;
     }
     callouts.push({
      pos: [xCenter + bw * 0.35, y + n * bh + 4.5, zPos],
      title: curP.kod + ' · ' + curP.aciSol + (isDone ? ' ✓' : ''),
      sub: curP.egim,
      tone: isDone ? 'ok' : 'warn'
     });
    });
   }else if(activeStep === 5){
    drawBenchPrepPart(curP, activeLayout, stage, wood, braceWood, 1, ({ bw, bd, bh, xCenter, y, oz: zPos, n }) => {
     const holeZ = Math.max(0.28, bd * 0.32);
     const offset = isDone ? 1.1 : 4.8;
     for(const sx of [-1, 1]){
      const endX = xCenter + sx * (bw / 2 + offset);
      for(const side of [-1, 1]){
       const pin = activeScene.cyl(endX, y + bh * 0.12, zPos + side * holeZ, 0.58, 0.58, 3.6, isDone ? activeScene.mats.ok : activeScene.mats.warn, stage, 14);
       pin.rotation.z = Math.PI / 2;
      }
     }
     callouts.push({
      pos: [xCenter + bw * 0.42 + 2, y + n * bh + 5, zPos],
      title: isDone ? 'Ø8×40 Kavelalar Oturdu ✓' : 'Kavelaları Yuvalara Tak',
      sub: curP.kod + ' · Yivli kayın kavela + D3 tutkal',
      tone: isDone ? 'ok' : 'warn'
     });
    });
   }
  }else{
   activeScene.setCallouts([{
    pos: [0, benchY + 18, 0],
    title: 'Bu adımda işlem yok',
    sub: 'Listeden kavela / verev gereken parçayı seç',
    tone: 'warn'
   }]);
   activeScene.render();
   return;
  }

  let parkZ = -46;
  item.parts.forEach((p, idx) => {
   if(idx === activeIdx || !partAppliesToBenchPrepStep(p, activeStep)) return;
   const dims = benchPrepDims(p, sc * 0.62);
   const px = 96;
   const m = activeScene.box(px, benchY + dims.bh / 2, parkZ, dims.bw, dims.bh, dims.bd, /^K/i.test(p.kod) ? braceWood : wood, stage);
   activeScene.makeDraggable(m, {
    cursor: 'pointer',
    onClick: () => {
     measuredPartIdx = idx;
     publishWorkshopContext(item);
     if(window.TALAS.ses) window.TALAS.ses.play('pick');
     updateLegoCardDom(item);
     renderFurniture3D(item);
    }
   });
   parkZ += dims.bd + 5;
  });

  activeScene.setCallouts(callouts.slice(0, 4));
  activeScene.render();
 }

 function bindLibDeviceButtons(root){
  (root || hostEl).querySelectorAll('[data-open-v4-device]').forEach(btn => {
   btn.addEventListener('click', () => {
    const slug = btn.dataset.openV4Device;
    if(slug && window.parent && window.parent !== window){
     window.parent.postMessage({ type: 'talas-open-device', slug }, '*');
    }
   });
  });
 }

 function refreshLibEquipmentPanel(item){
  const eqHost = document.getElementById('lib-equipment-host');
  if(eqHost){
   eqHost.innerHTML = renderWorkshopEquipmentPanel(item);
   bindLibDeviceButtons(eqHost);
  }
  updateLibEquipStrip(item);
 }

 function updateLibEquipStrip(item){
  const strip = document.getElementById('lib-equip-strip');
  if(!strip || !item) return;
  const tools = item.category === 'rig'
   ? (getDeviceCardsBySlugs(item.relatedSlugs).length ? getDeviceCardsBySlugs(item.relatedSlugs) : toolsForBuildStep(activeStep, getExperienceModeFromUrl()))
   : toolsForBuildStep(activeStep, getExperienceModeFromUrl());
  strip.innerHTML = tools.map(t =>
   '<span style="background:rgba(0,0,0,.58);color:#e8f0eb;padding:3px 8px;border-radius:6px;border:1px solid rgba(213,161,95,.38);pointer-events:auto" title="' + esc(t.role) + '">' + esc(t.name) + '</span>'
  ).join('');
 }

 function renderFurniture3D(item){
  if(!activeScene || !item) return;
  activeScene.clearStage();
  const stage = activeScene.stage;
  const island = isTz08IslandStool(item);
  const grounded = productGroundedOnFloor(item, activeStep);
  const benchY = grounded ? 0 : 80;
  activeScene.showBench?.(!grounded && activeStep >= 1 && activeStep <= 5);
  applyLibraryVisualToScene(item);
  const base=window.TALAS.kutuphane.getById('tz08_merkez_ada');
  const surface=island&&grounded?base.dims.h*.1:benchY;
  if(grounded){
   if(island){
    activeScene.focus({x:0,y:68,z:0,dist:Math.max(225,base.dims.w*.14),angle:.52,elev:.32});
   }else{
    const dist = item.category === 'tezgah' ? Math.max(225, item.dims.w * 0.14)
     : item.category === 'kanepe' ? 255
     : item.category === 'masa' ? 235
     : item.category === 'sandalye' ? 195
     : item.category === 'tabure' ? 170
     : Math.max(175, (item.dims.w || 400) * 0.14);
    activeScene.focus({x:0,y:item.dims.h * 0.05,z:0,dist,angle:.52,elev:.32});
   }
  }
  const d = item.dims;
  const exp = (activeStep === 0 || activeStep >= 6) ? exploded * 14 : 0;

  if(!activeScene.webgl){
   activeScene.setFallbackInfo(item.code + ' · ' + item.name + '\nAdım ' + activeStep + ' / 8');
   return;
  }

  const ov = activeScene.getWoodOverride && activeScene.getWoodOverride();
  const wood = (ov && activeScene.mats[ov]) || activeScene.mats[item.woodMat] || activeScene.mats.pine;
  const braceWood = activeScene.mats.oak === wood ? activeScene.mats.dark : activeScene.mats.oak;
  const ghostMat = activeScene.mats.ghostTarget;

  if(activeStep === 1){ renderSheetCut3D(item, wood, braceWood); return; }
  hideSheetOverlay();
  if(activeStep === 2){ renderRulerMeasure3D(item, wood, braceWood); return; }
  if(activeStep >= 3 && activeStep <= 5){ renderBenchPrep3D(item, wood, braceWood); return; }

  // Adim 0 (Tam), 6 (Yan Cerceve), 7 (Gergiler), 8 (Tabla/Basamaklar)
  const frameSolid = activeStep === 0 || activeStep > 6 || (activeStep === 6 && !!stepDone[6]);
  const showFrame = true;
  const braceSolid = activeStep === 0 || activeStep > 7 || (activeStep === 7 && !!stepDone[7]);
  const showBrace = activeStep === 0 || activeStep >= 7;
  const topSolid = activeStep === 0 || (activeStep === 8 && !!stepDone[8]);
  const showTop = activeStep === 0 || activeStep >= 8;

  const fMat = frameSolid ? wood : ghostMat;
  const fBraceMat = frameSolid ? braceWood : ghostMat;
  const bMat = braceSolid ? braceWood : ghostMat;
  const bWoodMat = braceSolid ? wood : ghostMat;
  const tMat = topSolid ? wood : ghostMat;
  const topLift = (activeStep === 8 && !topSolid) ? 16 : exp;
  const frameExp = (activeStep === 6 && !frameSolid) ? 10 : exp;

  const S = item.category === 'ozel'
   ? Math.min(0.11, 145 / Math.max(800, d.w, d.h))
   : (item.category === 'rig'
   ? Math.min(0.26, 200 / Math.max(120, d.w, d.d, d.h))
   : (item.category === 'tezgah' ? (d.w > 2000 ? 0.078 : 0.092) : (item.category === 'kanepe' ? 0.088 : (item.category === 'masa' ? (d.w > 1800 ? 0.082 : 0.098) : 0.138))));
  const W = d.w * S, D = d.d * S, H = d.h * S;
  const callouts = [];

  if(item.category === 'rig' && window.TALAS.rigRender){
   window.TALAS.rigRender.render3D(activeScene, item, {
    stage, benchY, wood, ghostMat: ghostMat, S, d, activeStep, topSolid, frameSolid
   });
   return;
  }

  // Fotoğraftan Tasarla / Kendi Tasarımlarım parametrik 3B oluşturucu
  if(item.category === 'ozel'){
   const ft = String(item.furnitureType || item.name || '').toLocaleLowerCase('tr-TR');
   const t = Math.max(1.6, ((item.parts[0] && item.parts[0].kalinlik) || 18) * S);
   const isTable = /masa|sehpa/.test(ft);
   const isSofa = /kanepe|koltuk/.test(ft);
   if(isTable){
    const legT = Math.max(3.6, 58 * S);
    const topT = Math.max(2.2, 28 * S);
    const legH = Math.max(12, H - topT);
    const lx = W / 2 - legT * 1.15, lz = D / 2 - legT * 1.15;
    if(showFrame){
     [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
      activeScene.box(x + Math.sign(x) * frameExp * 0.4, benchY + legH / 2, z, legT, legH, legT, fMat, stage);
     });
    }
    if(showBrace){
     const apH = Math.max(4.5, 80 * S), apT = Math.max(1.5, 22 * S);
     const apY = benchY + legH - apH / 2 - 0.6;
     activeScene.box(0, apY, lz, lx * 2 - legT, apH, apT, bMat, stage);
     activeScene.box(0, apY, -lz, lx * 2 - legT, apH, apT, bMat, stage);
     activeScene.box(-lx, apY, 0, apT, apH, lz * 2 - legT, bMat, stage);
     activeScene.box(lx, apY, 0, apT, apH, lz * 2 - legT, bMat, stage);
    }
    if(showTop){
     activeScene.box(0, benchY + legH + topT / 2 + topLift, 0, W, topT, D, tMat, stage);
    }
   }else if(isSofa){
    const legT = Math.max(3.4, 54 * S);
    const seatH = H * 0.48;
    const lx = W / 2 - legT, lz = D / 2 - legT;
    if(showFrame){
     [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => {
      activeScene.box(x + Math.sign(x) * frameExp * 0.35, benchY + H * 0.42, z, legT, H * 0.84, legT, fMat, stage);
     });
     activeScene.box(-lx, benchY + H * 0.72, 0, legT * 0.9, legT * 0.7, D, fMat, stage);
     activeScene.box(lx, benchY + H * 0.72, 0, legT * 0.9, legT * 0.7, D, fMat, stage);
    }
    if(showBrace){
     activeScene.box(0, benchY + seatH * 0.72, lz, W - legT * 2, legT * 1.1, legT * 0.75, bMat, stage);
     activeScene.box(0, benchY + seatH * 0.72, -lz, W - legT * 2, legT * 1.1, legT * 0.75, bMat, stage);
     activeScene.box(0, benchY + H * 0.72, -lz, W - legT * 2, H * 0.44, t, bWoodMat, stage);
    }
    if(showTop){
     const cushionMat = 0xe8e0d2;
     activeScene.box(0, benchY + seatH + topLift, 1.5, W - legT * 2.2, Math.max(8, H * 0.19), D - legT * 2.2, cushionMat, stage);
     activeScene.box(0, benchY + seatH + H * 0.24 + topLift, -lz + Math.max(6, D * 0.16), W - legT * 2.4, Math.max(12, H * 0.32), Math.max(6, D * 0.18), cushionMat, stage);
    }
   }else{
    // Kitaplık, TV Ünitesi, Duvar Rafı, Portmanto, Komodin
    const innerW = Math.max(10, W - 2 * t);
    const isLow = H < 62;
    if(showFrame){
     activeScene.box(-W / 2 + t / 2 - frameExp * 0.4, benchY + H / 2, 0, t, H, D, fMat, stage);
     activeScene.box(W / 2 - t / 2 + frameExp * 0.4, benchY + H / 2, 0, t, H, D, fMat, stage);
     activeScene.box(0, benchY + t / 2, 0, innerW, t, D, fMat, stage);
    }
    if(showBrace){
     const shelfPart = item.parts.find(p => /raf/i.test(p.ad));
     const shelfCount = shelfPart ? Math.min(6, Math.max(1, shelfPart.adet)) : (isLow ? 1 : Math.max(2, Math.min(5, Math.round(d.h / 360))));
     for(let si = 1; si <= shelfCount; si++){
      const sy = benchY + (H - t) * (si / (shelfCount + 1));
      activeScene.box(0, sy, 0, innerW, t, Math.max(4, D - 0.6), bWoodMat, stage);
     }
     if(isLow && d.w >= 900){
      activeScene.box(0, benchY + H / 2, 0, t, Math.max(4, H - 2 * t), Math.max(4, D - 1), bMat, stage);
     }
     activeScene.box(0, benchY + H * 0.82, -D / 2 + t / 2, innerW, Math.max(4, 70 * S), t * 0.9, bMat, stage);
    }
    if(showTop){
     activeScene.box(0, benchY + H - t / 2 + topLift, 0, W, t, D, tMat, stage);
    }
   }
   callouts.push({ pos: [0, benchY + H + 8, 0], title: item.name, sub: d.w + ' × ' + d.d + ' × ' + d.h + ' mm', tone: 'info' });
  }else if(item.category === 'tezgah' && window.TALAS.tezgahlar && window.TALAS.tezgahlar.modeller && typeof window.TALAS.tezgahlar.modeller.renderStation3D === 'function'){
   window.TALAS.tezgahlar.modeller.renderStation3D(activeScene, item, {
    showFrame, showBrace, showTop, fMat, bMat, tMat, topLift, frameExp, benchY, scale:.1
   });
  }else if(item.id === 'ucgen_tabure' && window.TALAS.tezgahlar && window.TALAS.tezgahlar.motor && window.TALAS.tezgahlar.modeller){
   const mSt = window.TALAS.tezgahlar.motor.loadState();
   const tz08Ready = mSt && mSt.stations && mSt.stations['TZ-08'] && mSt.stations['TZ-08'].status === 'atolyemde_hazir';
   if(tz08Ready){
    // TZ-08 -> TT-02: Hazir Merkez Montaj Adasi uzerinde ayni olcekte ucgen tabure 3B provasi!
    const tz08Item = window.TALAS.kutuphane.getById('tz08_merkez_ada');
    const stoolStep = activeStep === 0 ? 3 : (activeStep === 6 ? 1 : (activeStep === 7 ? 2 : 3));
    window.TALAS.tezgahlar.modeller.renderStation3D(activeScene, tz08Item || item, {
     showFrame: true, showBrace: true, showTop: true,
     fMat: activeScene.mats.oak, bMat: activeScene.mats.oak, tMat: activeScene.mats.birch,
     benchY, scale:.1, mountOnTz08: true, trialStoolOnIsland: true, stoolStep
    });
    callouts.push({
     pos: [-65, surface, 30],
     title: 'TZ-08 Üzerinde TT-02 Provası (Aynı Ölçek)',
     sub: 'Tabure ve işkence alanı bu yüzeye sığıyor',
     tone: 'ok'
    });
   }else{
    // TZ-08 hazir degilse normal ucgen tabure 3B gorunumu
    const r = (d.seatDia || 340) * S * 0.5, topT = 3.0;
    const rTop = r * 0.62 + frameExp * 0.35, rBot = rTop + Math.tan(8 * Math.PI / 180) * (H - topT);
    const lowFrac = 0.34, topRailY = benchY + H - topT - 3.5, lowRailY = benchY + (H - topT) * lowFrac;
    const rLow = rBot + (rTop - rBot) * lowFrac;
    if(showTop) activeScene.cyl(0, benchY + H - topT / 2 + topLift * 0.85, 0, r, r, topT, tMat, stage, 28);
    const topPts = [], lowPts = [];
    for(let i = 0; i < 3; i++){
     const a = (i * 120 - 90) * Math.PI / 180;
     const tx = Math.cos(a) * rTop, tz = Math.sin(a) * rTop;
     const bx = Math.cos(a) * rBot, bz = Math.sin(a) * rBot;
     if(showFrame) addBeamBetween([bx, benchY, bz], [tx, benchY + H - topT, tz], 3.8, 3.2, fMat, stage);
     topPts.push([tx, topRailY, tz]);
     lowPts.push([Math.cos(a) * rLow, lowRailY, Math.sin(a) * rLow]);
    }
    for(let i = 0; i < 3; i++){
     const j = (i + 1) % 3;
     if(showFrame) addBeamBetween(topPts[i], topPts[j], 2.4, 4.6, fBraceMat, stage);
     if(showBrace) addBeamBetween(lowPts[i], lowPts[j], 2.4, 3.6, bMat, stage);
    }
   }
  }else if(item.id === 'ceviz_kanepe'){
   // TK-01 · Ceviz Iskeletli Modern Kanepe — heykelsi kavisli ceviz iskelet + organik yuvarlatilmis keten minderler
   const legH = 165 * S;          // zarif yerden yukseklik (alt bosluk ferah)
   const railH = 44 * S;          // ince, zarif alt ceviz cerceve bandi
   const railY = benchY + legH + railH / 2;
   const postH = 545 * S;         // zarif yan/arka ceviz dikmeler
   const postT = 28 * S;          // ince mimari kesit (kaba blok degil!)
   const lx = W / 2 - postT * 0.65;
   const lz = D / 2 - postT * 0.65;
   const armBarY = benchY + 388 * S;
   const backBotY = benchY + 265 * S;
   const backTopY = benchY + 538 * S;
   const backH = backTopY - backBotY;

   // Prosedurel ince dokuma Belcika keteni / bukle kumas dokusu (pürüzsüz, dogal kumas hissi)
   const makeLinenMat = (baseHex, accentHex, bumpScale) => {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const cx = cv.getContext('2d');
    cx.fillStyle = baseHex;
    cx.fillRect(0, 0, 256, 256);
    for(let y = 0; y < 256; y += 2){
     cx.fillStyle = (y % 4 === 0) ? 'rgba(255,255,255,0.025)' : 'rgba(55,38,24,0.022)';
     cx.fillRect(0, y, 256, 1);
    }
    for(let x = 0; x < 256; x += 2){
     cx.fillStyle = (x % 4 === 0) ? 'rgba(255,255,255,0.020)' : 'rgba(55,38,24,0.018)';
     cx.fillRect(x, 0, 1, 256);
    }
    // Ince dogal keten lifleri & yumusak ton gecisleri
    let s = baseHex.charCodeAt(1) * 97 + baseHex.charCodeAt(3) * 31;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for(let i = 0; i < 900; i++){
     cx.fillStyle = rnd() > 0.5 ? accentHex : 'rgba(255,252,246,0.05)';
     cx.fillRect(rnd() * 256, rnd() * 256, 1.5 + rnd() * 5, 1);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    if(THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
     map: tex,
     bumpMap: tex,
     bumpScale: (bumpScale || 0.22) * 0.45,
     roughness: 0.94,
     metalness: 0.0
    });
   };

   // Yuvarlatilmis, hafif bombeli lüks minder geometrisi (0 keskin Minecraft kosesi!)
   const addPlushCushion = (x, y, z, w, h, dLen, radius, puff, mat, rotX, rotY, rotZ) => {
    const geo = new THREE.BoxGeometry(w, h, dLen, 18, 12, 16);
    const pos = geo.attributes.position;
    const hw = w / 2, hh = h / 2, hd = dLen / 2;
    const r = Math.min(radius, hw * 0.45, hh * 0.45, hd * 0.45);
    const iw = Math.max(0.01, hw - r), ih = Math.max(0.01, hh - r), id = Math.max(0.01, hd - r);
    for(let i = 0; i < pos.count; i++){
     let vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
     // Yumusak kose yuvarlama (rounded box SDF projection)
     const qx = Math.max(Math.abs(vx) - iw, 0);
     const qy = Math.max(Math.abs(vy) - ih, 0);
     const qz = Math.max(Math.abs(vz) - id, 0);
     const len = Math.hypot(qx, qy, qz);
     if(len > 1e-4){
      const scale = r / len;
      vx = Math.sign(vx) * (iw + qx * scale);
      vy = Math.sign(vy) * (ih + qy * scale);
      vz = Math.sign(vz) * (id + qz * scale);
     }
     // Dogal dolgunluk (ortada hafif bombe, kenarlarda dikis yumusakligi)
     const nx = vx / hw, ny = vy / hh, nz = vz / hd;
     const domeXZ = Math.max(0, 1 - nx * nx * 0.72) * Math.max(0, 1 - nz * nz * 0.72);
     const domeXY = Math.max(0, 1 - nx * nx * 0.75) * Math.max(0, 1 - ny * ny * 0.75);
     const domeYZ = Math.max(0, 1 - ny * ny * 0.75) * Math.max(0, 1 - nz * nz * 0.75);
     vy += Math.sign(vy) * puff * domeXZ * (vy > 0 ? 1.15 : 0.35);
     vz += Math.sign(vz) * puff * 0.65 * domeXY;
     vx += Math.sign(vx) * puff * 0.45 * domeYZ;
     pos.setXYZ(i, vx, vy, vz);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if(rotX) mesh.rotation.x = rotX;
    if(rotY) mesh.rotation.y = rotY;
    if(rotZ) mesh.rotation.z = rotZ;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    stage.add(mesh);
    return mesh;
   };

   // Gercekci yumusak kirlent geometrisi (kose kulaklari ince, gobegi dolgun, dogal egimli!)
   const addThrowPillow = (x, y, z, w, h, thick, mat, rx, ry, rz) => {
    const geo = new THREE.BoxGeometry(w, h, thick, 16, 16, 6);
    const pos = geo.attributes.position;
    const hw = w / 2, hh = h / 2, ht = thick / 2;
    for(let i = 0; i < pos.count; i++){
     let vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
     const nx = vx / hw, ny = vy / hh, nz = vz / ht;
     // Kenarlarda hafif iceri kavis + kose kulaklari (gercek yastik profili)
     const edgePinchX = 1 - 0.07 * (1 - ny * ny);
     const edgePinchY = 1 - 0.07 * (1 - nx * nx);
     vx *= edgePinchX;
     vy *= edgePinchY;
     // Gobek dolgunlugu ve dikis kenarinda incelme
     const belly = Math.pow(Math.max(0, Math.cos(nx * Math.PI * 0.48) * Math.cos(ny * Math.PI * 0.48)), 0.72);
     const seam = 0.08 + 0.92 * belly;
     vz = nz * ht * seam;
     // Hafif dogal cokme (alt kismi biraz daha dolgun)
     vz += (1 - ny) * 0.38 * belly * Math.sign(vz || 1);
     // Ust kisminda hafif geriye yumusak yaslanma kavisi
     vz -= Math.pow(Math.max(0, ny), 2) * 1.1;
     pos.setXYZ(i, vx, vy, vz);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    stage.add(mesh);
    return mesh;
   };

   // Pahli/yumusak kenarli zarif ceviz cita (keskin kutu yerine marangozluk pahli profil)
   const addChamferedBar = (x, y, z, w, h, dLen, mat) => {
    const bev = Math.min(0.28, w * 0.14, h * 0.14, dLen * 0.14);
    const sh = new THREE.Shape();
    const hw = w / 2 - bev, hh = h / 2 - bev;
    sh.moveTo(-hw, -hh); sh.lineTo(hw, -hh); sh.lineTo(hw, hh); sh.lineTo(-hw, hh); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
     depth: Math.max(0.2, dLen - bev * 2),
     bevelEnabled: true,
     bevelThickness: bev,
     bevelSize: bev,
     bevelSegments: 2
    });
    geo.center();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    stage.add(m);
    return m;
   };

   // Heykelsi kemerli yan ceviz cerceve (fotograftaki kavisli ayak + ince taban birlesimi!)
   const addSculptedSideCradle = (xCenter, mat) => {
    const halfD = lz + postT * 0.48;
    const thick = postT * 0.86;
    const legTopY = legH + railH;
    const legFoot = postT * 0.56;
    const legNeck = postT * 1.05;
    const archSpan = 9.5;
    const archDrop = 4.2;

    // 2D yan profili: on ayak + kemerli alt kiris + arka ayak + on/arka dikmeler tek parca heykelsi ceviz!
    const sh = new THREE.Shape();
    // Sol (arka) ayak tabani -> dis kenar yukari (arka dikme tepesine)
    sh.moveTo(-halfD + 0.5, 0);
    sh.lineTo(-halfD, legH);
    sh.lineTo(-halfD + 0.3, postH);
    sh.lineTo(-halfD + postT * 0.92, postH);
    sh.lineTo(-halfD + legNeck, legTopY);
    // Ust duz taban cizgisi (minderin oturdugu yatay ceviz ray)
    sh.lineTo(halfD - legNeck, legTopY);
    // On dikme ic kenari yukari -> tepe -> on dis kenar asagi on ayaga
    sh.lineTo(halfD - postT * 0.92, postH);
    sh.lineTo(halfD - 0.3, postH);
    sh.lineTo(halfD, legH);
    sh.lineTo(halfD - 0.5, 0);
    // On ayak ic kenari yukari + zarif kemerli gecis (haunch) -> alt ray -> arka ayak kemeri
    sh.lineTo(halfD - legFoot, 0);
    sh.lineTo(halfD - legNeck * 0.95, legH - archDrop);
    sh.quadraticCurveTo(halfD - legNeck * 0.95, legH, halfD - legNeck - archSpan, legH);
    sh.lineTo(-halfD + legNeck + archSpan, legH);
    sh.quadraticCurveTo(-halfD + legNeck * 0.95, legH, -halfD + legNeck * 0.95, legH - archDrop);
    sh.lineTo(-halfD + legFoot, 0);
    sh.closePath();

    const geo = new THREE.ExtrudeGeometry(sh, {
     depth: thick,
     bevelEnabled: true,
     bevelThickness: 0.32,
     bevelSize: 0.28,
     bevelSegments: 3,
     curveSegments: 12
    });
    geo.translate(0, 0, -thick / 2);
    // Profil XY duzleminde (X = derinlik Z, Y = yukseklik); Y etrafinda 90 derece dondurerek Z eksenine hizala!
    geo.rotateY(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(xCenter, benchY, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    stage.add(mesh);
    return mesh;
   };

   // On & arka uzun ceviz baza kirisinde de kose kemerleri (fotograftaki zarif on kemer gorunumu)
   const addSculptedFrontRail = (zPos, mat) => {
    const halfW = lx;
    const thick = postT * 0.82;
    const archSpan = 10.5;
    const archDrop = 4.6;
    const sh = new THREE.Shape();
    sh.moveTo(-halfW, legH + railH);
    sh.lineTo(halfW, legH + railH);
    sh.lineTo(halfW, legH - archDrop);
    sh.quadraticCurveTo(halfW - 1.2, legH, halfW - archSpan, legH);
    sh.lineTo(-halfW + archSpan, legH);
    sh.quadraticCurveTo(-halfW + 1.2, legH, -halfW, legH - archDrop);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
     depth: thick,
     bevelEnabled: true,
     bevelThickness: 0.28,
     bevelSize: 0.24,
     bevelSegments: 2,
     curveSegments: 10
    });
    geo.translate(0, 0, -thick / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, benchY, zPos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    stage.add(mesh);
    return mesh;
   };

   const linenMain = makeLinenMat('#ddd5c8', 'rgba(110,90,72,0.10)', 0.22);
   const linenArm = makeLinenMat('#d5ccbe', 'rgba(105,86,68,0.11)', 0.24);
   const pillowIvory = makeLinenMat('#e2d9cb', 'rgba(115,96,78,0.09)', 0.20);
   const pillowCocoa = makeLinenMat('#7d5d43', 'rgba(42,27,16,0.16)', 0.30);
   const pillowBoucle = makeLinenMat('#b49678', 'rgba(78,56,36,0.20)', 0.38);

   // ADIM 6: Heykelsi yan ceviz cerceveler (A01+K02), 5. orta arka ayak (A02), uzun kemerli baza kirisleri (K01), cikintili kolcak barlari (K03)
   if(showFrame){
    for(const sx of [-1, 1]){
     const xSide = sx * (lx + frameExp * 0.45);
     addSculptedSideCradle(xSide, fMat);
     // Imza cikintili yan kolcak bari (K03 — zarif pahli, onden & arkadan +52 mm cikintili)
     addChamferedBar(xSide + sx * (postT * 0.56), armBarY, 0, postT * 0.62, 26 * S, D + 104 * S, fBraceMat);
    }
    // 5. Orta Arka Destek Ayagi & Dikmesi (A02 — konik ince ayak + zarif dikme)
    addBeamBetween([0, benchY, -lz - frameExp * 0.25], [0, benchY + legH + 2, -lz - frameExp * 0.25], postT * 0.64, postT * 0.64, fMat, stage);
    addChamferedBar(0, benchY + legH + (postH - legH) / 2, -lz - frameExp * 0.25, postT * 0.84, postH - legH, postT * 0.88, fMat);
    // On ve arka uzun kemerli ceviz taban kirisleri (K01)
    addSculptedFrontRail(lz + frameExp * 0.25, fMat);
    addSculptedFrontRail(-lz - frameExp * 0.25, fMat);
   }

   // ADIM 7: Ic oturma destek latalari (K05) + Arka ust cerceve kirisleri (K04) + 2 Arka masif ceviz sirt paneli (P01)
   if(showBrace){
    for(const fx of [-0.34, -0.17, 0, 0.17, 0.34]){
     addChamferedBar(fx * (W - postT * 2.2), railY + 0.2, 0, 32 * S, 34 * S, D - postT * 2.4, bMat);
    }
    const bayW = (W - postT * 3.1) / 2 - 0.3;
    for(const sx of [-1, 1]){
     const bx = sx * (bayW / 2 + postT * 0.50);
     // Arka masif ceviz sirt paneli (P01 — iki esit kanat, ust ve alt zarif ceviz cerceve icinde)
     addChamferedBar(bx, backTopY - 0.6, -lz - frameExp * 0.15, bayW, 24 * S, 24 * S, bMat);
     addChamferedBar(bx, backBotY + 0.6, -lz - frameExp * 0.15, bayW, 22 * S, 24 * S, bMat);
     addChamferedBar(bx, (backBotY + backTopY) / 2, -lz - frameExp * 0.15, bayW - 0.3, backH - 1.6, 18 * S, bWoodMat);
    }
   }

   // ADIM 8: Yumusak yuvarlatilmis keten minderler & organik 5 kirlent (sifir Minecraft blok gorunumu!)
   if(showTop){
    const cMain = topSolid ? linenMain : ghostMat;
    const cArm = topSolid ? linenArm : ghostMat;
    const pIvory = topSolid ? pillowIvory : ghostMat;
    const pCocoa = topSolid ? pillowCocoa : ghostMat;
    const pBoucle = topSolid ? pillowBoucle : ghostMat;

    const armCushW = 162 * S;
    const armCushH = 358 * S;
    const innerSpanW = W - postT * 1.9 - armCushW * 2 - 1.0;
    const seatBaseY = benchY + legH + railH - 0.3 + topLift * 0.55;
    const seatH = 168 * S;
    const seatD = D - postT * 1.8 - 10 * S;

    // 2 yumusak yuvarlatilmis yan kolcak minderi (ceviz yan barin icine dogal oturan kavisli form)
    for(const sx of [-1, 1]){
     const ax = sx * (W / 2 - postT * 0.95 - armCushW / 2 - 0.2);
     addPlushCushion(ax, seatBaseY + armCushH / 2 - 1.4, 0.8, armCushW, armCushH, seatD + 1.2, 3.2, 0.85, cArm);
    }

    // 2 genis, alcak profilli, ustten hafif bombeli oturma minderi
    const halfSeatW = innerSpanW / 2 - 0.45;
    for(const sx of [-1, 1]){
     addPlushCushion(sx * (halfSeatW / 2 + 0.45), seatBaseY + seatH / 2, 3.4, halfSeatW, seatH, seatD - 3.0, 3.8, 1.35, cMain);
    }

    // 2 geriye hafif yasli, dolgun sirt minderi (arka ceviz panellerinin ustunden zarifce yukselir)
    const backCushH = 315 * S;
    const backCushD = 165 * S;
    for(const sx of [-1, 1]){
     addPlushCushion(
      sx * (halfSeatW / 2 + 0.45),
      seatBaseY + seatH * 0.78 + backCushH / 2 - 1.2,
      -lz + postT + backCushD / 2 + 1.4,
      halfSeatW - 0.4,
      backCushH,
      backCushD,
      4.4,
      1.55,
      cMain,
      -0.11, 0, 0
     );
    }

    // 5 organik sekilli kirlent (fotograftaki tam dizilim ve sicak toprak/keten renk paleti!)
    if(topSolid){
     const pZBase = -lz + postT + backCushD + 5.2;
     const pYBase = seatBaseY + seatH + 10.6;
     // 1) Sol kose uzun acik bej kirlent (kolcaga yasli)
     addThrowPillow(-halfSeatW * 0.78, pYBase + 2.4, pZBase - 1.2, 30, 29, 9.2, pIvory, -0.22, 0.34, 0.14);
     // 2) Sol-orta koyu kakao kare kirlent
     addThrowPillow(-halfSeatW * 0.43, pYBase + 0.8, pZBase + 3.4, 27, 25, 8.8, pCocoa, -0.25, 0.18, 0.08);
     // 3) Orta-sol kucuk dokulu camel bel yastigi
     addThrowPillow(-halfSeatW * 0.07, pYBase - 3.6, pZBase + 7.2, 26, 15.5, 7.6, pBoucle, -0.22, 0.05, 0.03);
     // 4) Sag arka koyu kakao kare kirlent
     addThrowPillow(halfSeatW * 0.64, pYBase + 1.1, pZBase + 1.0, 27.5, 25.5, 8.8, pCocoa, -0.22, -0.20, -0.07);
     // 5) Sag on acik keten kare kirlent
     addThrowPillow(halfSeatW * 0.36, pYBase + 0.4, pZBase + 5.8, 25.5, 23.5, 8.4, pIvory, -0.26, -0.14, -0.06);
    }
   }

  }else if(item.category === 'masa'){
   const T = (d.topT || 28) * S, B = (d.legB || 55) * S, E = (d.overhang || 45) * S;
   const legH = H - T, lx = W / 2 - E - B / 2, lz = D / 2 - E - B / 2;
   const splayDx = Math.sin((d.splayDeg || 0) * Math.PI / 180) * legH;

   if(showTop) activeScene.box(0, benchY + legH + T / 2 + topLift, 0, W, T, D, tMat, stage);

   if(item.id === 'banket_masa'){
    const topZ = lz * 0.62, botZ = lz + splayDx * 0.45;
    for(const sx of [-1, 1]){
     const x = sx * (lx + frameExp * 0.45);
     if(showFrame){
      addBeamBetween([x, benchY, -botZ], [x, benchY + legH, -topZ], B * 0.85, B * 0.95, fMat, stage);
      addBeamBetween([x, benchY, botZ], [x, benchY + legH, topZ], B * 0.85, B * 0.95, fMat, stage);
      addBeamBetween([x, benchY + legH - 4, -topZ - 2], [x, benchY + legH - 4, topZ + 2], 3.2, 7.2, fBraceMat, stage);
     }
     if(showBrace){
      const lowY = benchY + 170 * S, lowZ = topZ + (botZ - topZ) * (1 - 170 / (d.h - d.topT));
      addBeamBetween([x, lowY, -lowZ], [x, lowY, lowZ], 3.2, 6.2, bMat, stage);
     }
    }
    if(showBrace){
     activeScene.box(0, benchY + legH - 4, 0, lx * 2 + frameExp * 0.5, 7.0, 3.4, bWoodMat, stage);
     activeScene.box(0, benchY + 170 * S, 0, lx * 2 + frameExp * 0.5, 6.4, 3.4, bWoodMat, stage);
    }
   }else{
    const railH = Math.max(4.5, 72 * S);
    const rx = lx - splayDx * 0.35 + frameExp * 0.3, rz = lz - splayDx * 0.35 + frameExp * 0.3;
    if(showFrame){
     for(const sx of [-1, 1]) for(const sz of [-1, 1]){
      addBeamBetween([sx * (lx + splayDx * 0.5 + frameExp * 0.4), benchY, sz * (lz + splayDx * 0.5 + frameExp * 0.4)], [sx * (lx - splayDx * 0.4 + frameExp * 0.4), benchY + legH, sz * (lz - splayDx * 0.4 + frameExp * 0.4)], B, B, fMat, stage);
     }
     for(const sz of [-1, 1]) activeScene.box(0, benchY + legH - railH / 2, sz * rz, Math.max(4, rx * 2 - B * 0.6), railH, 2.2, fMat, stage);
     for(const sx of [-1, 1]) activeScene.box(sx * rx, benchY + legH - railH / 2, 0, 2.2, railH, Math.max(4, rz * 2 - B * 0.6), fMat, stage);
    }
    if(showBrace){
     const brOff = Math.min(10, rx * 0.25);
     for(const sx of [-1, 1]) for(const sz of [-1, 1]){
      addBeamBetween([sx * (rx - brOff), benchY + legH - railH / 2, sz * (rz - 1.5)], [sx * (rx - 1.5), benchY + legH - railH / 2, sz * (rz - brOff)], 2.2, railH * 0.72, bMat, stage);
     }
     if(item.id === 'atolye_masa'){
      const lowY = benchY + 180 * S;
      for(const sx of [-1, 1]) activeScene.box(sx * lx, lowY, 0, 2.6, 5.2, Math.max(4, lz * 2 - B), bMat, stage);
      activeScene.box(0, lowY, 0, Math.max(4, lx * 2 - B), 5.4, 2.6, bWoodMat, stage);
     }
    }
   }

  }else if(item.category === 'sandalye'){
   const seatH = (d.seatH || 450) * S, seatD = (d.seatD || 385) * S, legB = 36 * S;
   const lx = W / 2 - legB / 2, lz = seatD / 2 - legB / 2;
   const tiltRad = (d.backTiltDeg || 6) * Math.PI / 180;
   const backShiftTop = Math.sin(tiltRad) * (H - seatH), backShiftBot = Math.sin(tiltRad) * (seatH * 0.45);
   const lowY = benchY + 150 * S;

   if(showTop) activeScene.box(0, benchY + seatH + topLift * 0.8, 0, W, 2.6, seatD, tMat, stage);
   for(const sx of [-1, 1]){
    const x = sx * (lx + frameExp * 0.35);
    if(showFrame){
     addBeamBetween([x, benchY, lz + frameExp * 0.3], [x, benchY + seatH, lz + frameExp * 0.3], legB, legB, fMat, stage);
     addBeamBetween([x, benchY, -lz - backShiftBot - frameExp * 0.3], [x, benchY + seatH, -lz - frameExp * 0.3], legB, legB * 0.9, fMat, stage);
     addBeamBetween([x, benchY + seatH, -lz - frameExp * 0.3], [x, benchY + H, -lz - backShiftTop - frameExp * 0.3], legB, legB * 0.85, fMat, stage);
     addBeamBetween([x, benchY + seatH - 4.2, lz + frameExp * 0.3], [x, benchY + seatH - 4.2, -lz - frameExp * 0.3], 2.2, 5.4, fMat, stage);
    }
    if(showBrace){
     const backLowZ = -lz - backShiftBot * (1 - 150 / (d.seatH || 450)) - frameExp * 0.3;
     addBeamBetween([x, lowY, lz + frameExp * 0.3], [x, lowY, backLowZ], 2.0, 3.2, bMat, stage);
    }
   }
   if(showFrame){
    activeScene.box(0, benchY + seatH - 4.2, lz + frameExp * 0.3, lx * 2, 5.4, 2.2, fMat, stage);
    activeScene.box(0, benchY + seatH - 4.2, -lz - frameExp * 0.3, lx * 2, 5.4, 2.2, fMat, stage);
   }
   if(showBrace){
    if(item.id === 'hafif_sandalye') activeScene.box(0, lowY, 0, lx * 2, 3.0, 2.0, bMat, stage);
    else{
     activeScene.box(0, lowY, lz + frameExp * 0.3, lx * 2, 3.0, 2.0, bMat, stage);
     const backLowZ = -lz - backShiftBot * (1 - 150 / (d.seatH || 450)) - frameExp * 0.3;
     activeScene.box(0, lowY, backLowZ, lx * 2, 3.0, 2.0, bMat, stage);
    }
    const topZ = -lz - backShiftTop - frameExp * 0.3, lowBackZ = -lz - backShiftTop * 0.15 - frameExp * 0.3;
    if(item.id === 'capraz_sandalye'){
     activeScene.box(0, benchY + H - 4, topZ, lx * 2, 4.6, 2.0, bWoodMat, stage);
     activeScene.box(0, benchY + seatH + 9, lowBackZ, lx * 2, 4.2, 2.0, bWoodMat, stage);
     addBeamBetween([-lx + 1, benchY + seatH + 10, lowBackZ], [lx - 1, benchY + H - 5, topZ], 2.8, 1.8, bMat, stage);
     addBeamBetween([lx - 1, benchY + seatH + 10, lowBackZ], [-lx + 1, benchY + H - 5, topZ], 2.8, 1.8, bMat, stage);
    }else if(item.id === 'yuksek_sandalye'){
     activeScene.box(0, benchY + H - 5, topZ, lx * 2, 5.2, 2.0, bWoodMat, stage);
     activeScene.box(0, benchY + seatH + 10, lowBackZ, lx * 2, 4.2, 2.0, bWoodMat, stage);
     for(const fx of [-0.55, 0, 0.55]) addBeamBetween([fx * lx, benchY + seatH + 10, lowBackZ], [fx * lx, benchY + H - 5, topZ], 3.2, 1.8, bMat, stage);
    }else{
     const count = item.id === 'hafif_sandalye' ? 3 : 2;
     for(let i = 0; i < count; i++){
      const frac = count === 3 ? (0.28 + i * 0.31) : (0.42 + i * 0.44);
      activeScene.box(0, benchY + seatH + (H - seatH) * frac, -lz - backShiftTop * frac - frameExp * 0.3, lx * 2, 5.2, 2.0, bWoodMat, stage);
     }
    }
   }

  }else if(item.id === 'basamakli_tabure'){
   const topT = 3.0, legW = 3.4, legD = 5.4, lx = W * 0.42 + frameExp * 0.3;
   const topFrontZ = D * 0.14, topBackZ = -D * 0.30;
   const splayZ = Math.tan(7 * Math.PI / 180) * (H - topT);
   const botFrontZ = topFrontZ + splayZ, botBackZ = topBackZ - splayZ;
   const midFrac = 0.46, lowFrac = 0.22;
   const midY = benchY + (H - topT) * midFrac, lowY = benchY + (H - topT) * lowFrac;
   const midFrontZ = botFrontZ + (topFrontZ - botFrontZ) * midFrac;
   const midBackZ = botBackZ + (topBackZ - botBackZ) * midFrac;
   const lowBackZ = botBackZ + (topBackZ - botBackZ) * lowFrac;

   if(showTop){
    activeScene.box(0, benchY + H - topT / 2 + topLift * 0.9, (topFrontZ + topBackZ) / 2, W, topT, (topFrontZ - topBackZ) + 12, tMat, stage);
    activeScene.box(0, midY + topT * 0.95 + topLift * 0.5, midFrontZ + 5.5, W * 0.92, topT, 20, tMat, stage);
   }
   for(const sx of [-1, 1]){
    const x = sx * lx;
    if(showFrame){
     addBeamBetween([x, benchY, botFrontZ], [x, benchY + H - topT, topFrontZ], legW, legD, fMat, stage);
     addBeamBetween([x, benchY, botBackZ], [x, benchY + H - topT, topBackZ], legW, legD, fMat, stage);
     addBeamBetween([x, benchY + H - topT - 3.6, topBackZ], [x, benchY + H - topT - 3.6, topFrontZ], 2.8, 5.4, fBraceMat, stage);
     addBeamBetween([x, midY, midBackZ], [x, midY, midFrontZ + 12], 2.8, 5.4, fBraceMat, stage);
    }
   }
   if(showBrace){
    activeScene.box(0, benchY + H - topT - 3.6, topFrontZ, lx * 2, 5.2, 2.6, bMat, stage);
    activeScene.box(0, benchY + H - topT - 3.6, topBackZ, lx * 2, 5.2, 2.6, bMat, stage);
    activeScene.box(0, lowY, lowBackZ, lx * 2, 5.6, 2.6, bMat, stage);
    activeScene.box(0, midY, midBackZ, lx * 2, 5.2, 2.6, bMat, stage);
   }

  }else if(item.id === 'ucgen_tabure'){
   const r = (d.seatDia || 340) * S * 0.5, topT = 3.0;
   const rTop = r * 0.62 + frameExp * 0.35, rBot = rTop + Math.tan(8 * Math.PI / 180) * (H - topT);
   const lowFrac = 0.34, topRailY = benchY + H - topT - 3.5, lowRailY = benchY + (H - topT) * lowFrac;
   const rLow = rBot + (rTop - rBot) * lowFrac;

   if(showTop) activeScene.cyl(0, benchY + H - topT / 2 + topLift * 0.85, 0, r, r, topT, tMat, stage, 28);
   const topPts = [], lowPts = [];
   for(let i = 0; i < 3; i++){
    const a = (i * 120 - 90) * Math.PI / 180;
    const tx = Math.cos(a) * rTop, tz = Math.sin(a) * rTop;
    const bx = Math.cos(a) * rBot, bz = Math.sin(a) * rBot;
    if(showFrame) addBeamBetween([bx, benchY, bz], [tx, benchY + H - topT, tz], 3.8, 3.2, fMat, stage);
    topPts.push([tx, topRailY, tz]);
    lowPts.push([Math.cos(a) * rLow, lowRailY, Math.sin(a) * rLow]);
   }
   for(let i = 0; i < 3; i++){
    const j = (i + 1) % 3;
    if(showFrame) addBeamBetween(topPts[i], topPts[j], 2.4, 4.6, fBraceMat, stage);
    if(showBrace) addBeamBetween(lowPts[i], lowPts[j], 2.4, 3.6, bMat, stage);
   }

  }else if(item.id === 'bar_tabure'){
   const seatH = (d.seatH || 630) * S, seatD = (d.seatD || 360) * S, legB = 38 * S;
   const lx = W / 2 - legB / 2, lz = seatD / 2 - legB / 2;
   const tiltRad = 5 * Math.PI / 180;
   const shiftTop = Math.sin(tiltRad) * (H - seatH), shiftBot = Math.sin(tiltRad) * (seatH * 0.35);
   const lowFB = benchY + 210 * S, lowLR = benchY + 245 * S;

   if(showTop) activeScene.box(0, benchY + seatH + topLift * 0.7, 0, W, 2.8, seatD, tMat, stage);
   for(const sx of [-1, 1]){
    const x = sx * (lx + frameExp * 0.35);
    if(showFrame){
     addBeamBetween([x, benchY, lz + frameExp * 0.3], [x, benchY + seatH, lz + frameExp * 0.3], legB, legB, fMat, stage);
     addBeamBetween([x, benchY, -lz - shiftBot - frameExp * 0.3], [x, benchY + seatH, -lz - frameExp * 0.3], legB, legB, fMat, stage);
     addBeamBetween([x, benchY + seatH, -lz - frameExp * 0.3], [x, benchY + H, -lz - shiftTop - frameExp * 0.3], legB, legB * 0.85, fMat, stage);
     addBeamBetween([x, benchY + seatH - 4.4, lz + frameExp * 0.3], [x, benchY + seatH - 4.4, -lz - frameExp * 0.3], 2.4, 5.6, fMat, stage);
    }
    if(showBrace){
     const bZ = -lz - shiftBot * (1 - 245 / 630) - frameExp * 0.3;
     addBeamBetween([x, lowLR, lz + frameExp * 0.3], [x, lowLR, bZ], 2.4, 3.8, bMat, stage);
    }
   }
   if(showFrame){
    activeScene.box(0, benchY + seatH - 4.4, lz + frameExp * 0.3, lx * 2, 5.6, 2.4, fMat, stage);
    activeScene.box(0, benchY + seatH - 4.4, -lz - frameExp * 0.3, lx * 2, 5.6, 2.4, fMat, stage);
   }
   if(showBrace){
    activeScene.box(0, lowFB, lz + frameExp * 0.3, lx * 2, 4.0, 2.6, bMat, stage);
    activeScene.box(0, lowFB, -lz - shiftBot * (1 - 210 / 630) - frameExp * 0.3, lx * 2, 3.8, 2.4, bMat, stage);
    for(const f of [0.42, 0.84]) activeScene.box(0, benchY + seatH + (H - seatH) * f, -lz - shiftTop * f - frameExp * 0.3, lx * 2, 5.4, 2.0, bWoodMat, stage);
   }

  }else{
   const T = (d.topT || 24) * S, B = (d.legB || 34) * S;
   const lxTop = W * 0.36 + frameExp * 0.3, lzTop = D * 0.36 + frameExp * 0.3;
   const sp = Math.tan((d.splayDeg || 4) * Math.PI / 180) * (H - T);
   const lxBot = lxTop + sp, lzBot = lzTop + sp;
   const lowFrac = 0.32, lowY = benchY + (H - T) * lowFrac;
   const lxLow = lxBot + (lxTop - lxBot) * lowFrac, lzLow = lzBot + (lzTop - lzBot) * lowFrac;

   if(showTop) activeScene.box(0, benchY + H - T / 2 + topLift * 0.85, 0, W, T, D, tMat, stage);
   if(showFrame){
    for(const sx of [-1, 1]) for(const sz of [-1, 1]) addBeamBetween([sx * lxBot, benchY, sz * lzBot], [sx * lxTop, benchY + H - T, sz * lzTop], B, B, fMat, stage);
    for(const s of [-1, 1]){
     activeScene.box(0, benchY + H - T - 4.0, s * lzTop, lxTop * 2, 4.8, 2.2, fMat, stage);
     activeScene.box(s * lxTop, benchY + H - T - 4.0, 0, 2.2, 4.8, lzTop * 2, fMat, stage);
    }
   }
   if(showBrace){
    for(const s of [-1, 1]){
     activeScene.box(0, lowY, s * lzLow, lxLow * 2, 3.4, 2.2, bMat, stage);
     activeScene.box(s * lxLow, lowY + 2.4, 0, 2.2, 3.4, lzLow * 2, bMat, stage);
    }
   }
  }

  const curStepObj = getBuildSteps(item)[activeStep];
  callouts.push({
   pos: [0, surface + (grounded?d.h*.1:H) + topLift + 6, 0],
   title: item.code + ' · ' + (activeStep === 0 ? (d.w + '×' + d.d + '×' + d.h + ' mm') : curStepObj.title),
   sub: activeStep === 0 ? item.keyAngle : (stepDone[activeStep] ? '✓ Uygulandı' : 'Sarı hayalet parçaları yerleştirmek için düğmeye bas'),
   tone: (activeStep === 0 || stepDone[activeStep]) ? 'ok' : 'warn'
  });

  if(activeScene.dimArrow && !grounded){
   activeScene.dimArrow([-W / 2, benchY + 1.2, D / 2 + 12], [W / 2, benchY + 1.2, D / 2 + 12], 0xf6ce52, stage);
  }
  activeScene.setCallouts(callouts);
  activeScene.render();
 }

 function renderPrintableManual(item){
  const cost = window.TALAS.maliyet ? window.TALAS.maliyet.calculate(item.parts, { woodMat: item.woodMat, hardware: item.hardware }) : null;
  const pSteps = getBuildSteps(item);
  return '<h1>TALAŞ Adım Adım Yapım Kılavuzu · ' + esc(item.code) + ' ' + esc(item.name) + '</h1>' +
   '<p><strong>Ölçüler:</strong> ' + item.dims.w + ' × ' + item.dims.d + ' × ' + item.dims.h + ' mm · <strong>Ahşap:</strong> ' + esc(cost ? cost.woodName : item.wood) + '</p>' +
   (cost ? '<p><strong>Hacim &amp; Maliyet:</strong> Net ' + window.TALAS.maliyet.fmtM3(cost.netM3) + ' · %' + cost.wastePct + ' fireli ' + window.TALAS.maliyet.fmtM3(cost.grossM3) + ' · <strong>Tahmini Toplam: ' + window.TALAS.maliyet.fmtTL(cost.totalCost) + '</strong></p>' : '') +
   '<h3>Parça Listesi</h3><table><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Boy × En × Kalınlık</th><th>Açı</th></tr>' +
   item.parts.map(p => '<tr><td>'+esc(p.kod)+'</td><td>'+esc(p.ad)+'</td><td>'+p.adet+'</td><td>'+fmtCmMm(p.boy)+' × '+fmtCmMm(p.en)+' × '+p.kalinlik+' mm</td><td>'+esc(p.aciSol)+'</td></tr>').join('') +
   '</table><h3>Sıralı Yapım Adımları</h3><ol>' + pSteps.slice(1).map(s => '<li><strong>' + esc(s.title) + ':</strong> ' + esc(s.instruction) + '</li>').join('') + '</ol>' +
   '<p><strong>Güvenlik:</strong> ' + esc(item.safety) + '</p>'+window.Kesim3B.render(item.parts,item.code+' · '+item.name);
 }

 function updateLegoCardDom(item){
  const pSteps = getBuildSteps(item);
  const cur = pSteps[activeStep] || pSteps[0];
  const isDone = !!stepDone[activeStep];

  const hud = document.getElementById('lib-hud');
  if(hud) hud.textContent = item.code + ' · ' + (activeStep === 0 ? 'Tam Gösterim' : 'Adım ' + activeStep + '/8 · ' + cur.title);

  const cardHost = document.getElementById('lego-card-host');
  const actionHost = document.getElementById('lego-action-bar');
  if(cardHost){
   const isRulerStep = activeStep === 2;
   const isBenchPrepStep = activeStep >= 3 && activeStep <= 5;
   if(isBenchPrepStep) ensureBenchPrepPartIdx(item, activeStep);
   const benchEligible = isBenchPrepStep ? benchPrepPartIndices(item, activeStep) : [];
   const curP = (isRulerStep || isBenchPrepStep)
    ? item.parts[Math.max(0, Math.min(item.parts.length - 1, measuredPartIdx))]
    : null;

   cardHost.innerHTML =
    '<div class="line" style="justify-content:space-between;align-items:center">' +
     '<div class="line" style="gap:8px">' +
      '<span class="lego-step-num">' + (activeStep === 0 ? '★' : activeStep) + '</span>' +
      '<div><small>' + (activeStep === 0 ? 'ÖN İNCELEME' : 'ADIM ' + activeStep + ' / 8') + '</small><h3 style="margin:0;color:#fff">' + esc(cur.title) + '</h3></div>' +
     '</div>' +
    '</div>' +
    '<p style="margin:0;font-size:13.5px;color:#e3ece6;line-height:1.45">' + esc(cur.instruction) + '</p>' +

    (isRulerStep && curP
     ? '<div class="live-readout" style="margin:2px 0">' +
        '📏 Cetvelde: <strong>' + esc(curP.kod + ' · ' + curP.ad) + '</strong> (' + curP.adet + ' adet)<br>' +
        'Boy: <strong style="color:#6bf0a8">' + fmtCmMm(curP.boy) + '</strong> · En: <strong style="color:#ffd27d">' + fmtCmMm(curP.en) + '</strong> · Kal: ' + fmtCmMm(curP.kalinlik) +
       '</div>' +
       '<div class="lego-parts">' +
        item.parts.map((p, idx) =>
         '<button type="button" class="step-pill-btn' + (idx === measuredPartIdx ? ' active' : '') + '" data-measure-part="' + idx + '">' + esc(p.kod + ' · ' + p.ad) + '</button>'
        ).join('') +
       '</div>'
     : isBenchPrepStep && curP
     ? '<div class="live-readout" style="margin:2px 0">' +
        '🔧 Tezgâhta: <strong>' + esc(curP.kod + ' · ' + curP.ad) + '</strong> (' + curP.adet + ' adet)<br>' +
        'Boy: <strong style="color:#6bf0a8">' + fmtCmMm(curP.boy) + '</strong> · En: <strong style="color:#ffd27d">' + fmtCmMm(curP.en) + '</strong> · ' + esc(curP.baglanti || '') +
       '</div>' +
       '<div class="lego-parts">' +
        benchEligible.map(idx => {
         const p = item.parts[idx];
         return '<button type="button" class="step-pill-btn' + (idx === measuredPartIdx ? ' active' : '') + '" data-measure-part="' + idx + '">' + esc(p.kod + ' · ' + p.ad) + '</button>';
        }).join('') +
       '</div>'
     : '<div class="lego-parts">' +
        cur.chips.map(c => '<span class="lego-chip"><b>' + esc(c.qty) + '</b> ' + esc(c.name) + ' <small style="color:#9fc4b2">(' + esc(c.size) + ')</small></span>').join('') +
       '</div>') +

    ((activeStep === 8 && isDone)
     ? '<div class="live-readout" style="margin:2px 0;border-color:#45d48a;background:rgba(45,111,90,.28)">🎉 <strong>' + esc(item.code + ' · ' + item.name) + '</strong> tamamlandı! Bitmiş ürünü 360° döndürüp inceleyebilir, hazır olduğunda Ana Sayfaya dönebilirsin.</div>'
     : '');

   if(actionHost){
    actionHost.innerHTML =
     '<button type="button" class="lego-action' + (isDone ? ' is-done' : '') + '" id="lego-do-btn">' + esc(isDone ? cur.doneLabel : cur.actionLabel) + '</button>' +
     ((activeStep === 8 && isDone)
      ? '<button type="button" class="lego-action" id="lego-go-home" style="background:#f0b846;color:#14241e">🏠 Ana Sayfaya Dön →</button>'
      : '') +
     ((activeStep === 0 || activeStep === 1)
      ? '<button type="button" class="btn-sm" id="skip-to-ruler" style="width:100%">⏭ Plaka Kesimini Geç · Cetvele Yatır →</button>'
      : '') +
     '<div class="line" style="justify-content:space-between">' +
      '<button type="button" class="btn-sm" id="stp-prev" style="flex:1"' + (activeStep <= 0 ? ' disabled' : '') + '>◀ Önceki</button>' +
      '<button type="button" class="btn-sm" id="stp-next" style="flex:1">' + (activeStep < 8 ? 'İleri ▶' : '🏠 Ana Sayfa') + '</button>' +
     '</div>';
   }

   const finishToHome = () => {
    selectedId = null;
    activeStep = 0;
    measuredPartIdx = 0;
    stepDone = {};
    exploded = 0;
    if(window.TALAS.ses) window.TALAS.ses.play('ok');
    if(window.TALAS.uygulama && window.TALAS.uygulama.home) window.TALAS.uygulama.home();
    else render();
   };

   const goHomeBtn = document.getElementById('lego-go-home');
   if(goHomeBtn) goHomeBtn.addEventListener('click', finishToHome);

   cardHost.querySelectorAll('[data-measure-part]').forEach(btn => {
    btn.addEventListener('click', () => {
     measuredPartIdx = Number(btn.dataset.measurePart);
     if(window.TALAS.ses) window.TALAS.ses.play('pick');
     updateLegoCardDom(item);
     renderFurniture3D(item);
     publishWorkshopContext(item);
    });
   });

   const skipBtn = document.getElementById('skip-to-ruler');
   if(skipBtn) skipBtn.addEventListener('click', () => goStep(2));

   const doBtn = document.getElementById('lego-do-btn');
   if(doBtn){
    doBtn.addEventListener('click', () => {
     if(activeStep === 0){ goStep(1); return; }
     if(activeStep === 2){
      stepDone[2] = true;
      if(window.TALAS.ses) window.TALAS.ses.play('ok');
      goStep(3);
      return;
     }
     if(!stepDone[activeStep]){
      stepDone[activeStep] = true;
      if(activeStep === 8){
       exploded = 0;
       if(window.TALAS.profil){
        window.TALAS.profil.recordLibraryComplete(item.id, item.code + ' · ' + item.name);
       }
      }
      if(window.TALAS.ses) window.TALAS.ses.play(cur.sound || 'snap');
      if(activeScene){
       if(activeStep === 1 || activeStep === 4) activeScene.burstSawdust([0, 86, 0], 24);
       else if(activeStep >= 5) activeScene.pulseSnap([0, 86, 0], 0x45d48a);
      }
      updateLegoCardDom(item);
      renderFurniture3D(item);
     }else if(activeStep < 8){
      goStep(activeStep + 1);
     }else{
      // Bitmis urunu 360 derece tam gorunumde birak; kullanici hazir olunca "Ana Sayfaya Don" butonuna basar!
      if(activeScene) activeScene.resetCamera();
     }
    });
   }
   document.getElementById('stp-prev').addEventListener('click', () => goStep(activeStep - 1));
   document.getElementById('stp-next').addEventListener('click', () => {
    if(activeStep < 8) goStep(activeStep + 1);
    else finishToHome();
   });
  }

  hostEl.querySelectorAll('[data-step-idx]').forEach(b => {
   const i = Number(b.dataset.stepIdx);
   b.classList.toggle('active', i === activeStep);
   b.classList.toggle('is-done', !!stepDone[i] && i !== activeStep);
  });
  publishWorkshopContext(item);
 }

 function goStep(idx){
  const item = selectedId ? window.TALAS.kutuphane.getById(selectedId) : null;
  if(!item) return;
  activeStep = Math.max(0, Math.min(8, idx));
  if(window.TALAS.ses) window.TALAS.ses.play('tick');
  if(activeScene){
   if(activeStep === 1 || activeStep === 2 || (activeStep >= 3 && activeStep <= 5)){
    // Plaka kesimi ve iki duzlemli cetvel olcumunde ust-egimli net tezgah acisina gec!
    activeScene.focus({ x: 0, y: 84, z: 0, dist: 235, angle: 0.08, elev: 1.02 });
   }else{
    const camDist = item.category === 'kanepe' ? 255 : (item.category === 'masa' ? 235 : 175);
    const camY = item.category === 'kanepe' ? 106 : (item.category === 'masa' ? 112 : 110);
    activeScene.focus({ x: 0, y: camY, z: 0, dist: camDist, angle: 0.52, elev: 0.32 });
   }
  }
  updateLegoCardDom(item);
  renderFurniture3D(item);
  refreshLibEquipmentPanel(item);
  publishWorkshopContext(item);
  const scrollBox = document.getElementById('lib-aside-scroll');
  if(scrollBox) scrollBox.scrollTop = 0;
 }

 function renderDetail(item){
  const pSteps = getBuildSteps(item);
  const cost = window.TALAS.maliyet ? window.TALAS.maliyet.calculate(item.parts, { woodMat: item.woodMat, hardware: item.hardware }) : null;

  hostEl.innerHTML =
   '<div class="workshop-shell" id="lib-ws-shell">' +
    '<div class="ws-topbar">' +
     '<div class="ws-title">' +
      '<button type="button" class="btn-dark" id="lib-back">← Kütüphane</button>' +
      '<span><strong>' + esc(item.code) + ' · ' + esc(item.name) + '</strong> <small>(' + item.dims.w + '×' + item.dims.d + '×' + item.dims.h + ' mm)</small></span>' +
     '</div>' +
     '<div class="ws-cams">' +
      libraryVisualToggleBtnHtml() +
      '<button type="button" class="cam-btn active" id="lib-bg-toggle" title="3B İskandinav Atölye / Sade Stüdyo geçişi">🌑 Sade Stüdyo</button>' +
      '<button type="button" class="cam-btn" id="lib-ar-btn" style="border-color:#d5a15f;color:#ffd27d" title="Cep telefonunda 1:1 gerçek ölçekte odana yerleştir">📱 Odanda Gör (AR)</button>' +
      '<button type="button" class="cam-btn" id="lib-measure">📏 Metre</button>' +
      '<button type="button" class="cam-btn" id="lib-xray">🔍 Röntgen</button>' +
      '<button type="button" class="cam-btn" id="lib-voice-mic" data-vu-mic="1" aria-pressed="false" title="Sesli komut: Sıradaki parça, önceki, tekrarla, uygula">🎤 Sesli Usta</button>' +
      '<details class="ws-tools-menu" id="lib-tools-menu">' +
       '<summary>⚙ Araçlar ▾</summary>' +
       '<div class="ws-tools-pop">' +
        '<button type="button" class="cam-btn active" id="lib-labels">Etiketler: Açık</button>' +
        '<button type="button" class="cam-btn" id="lib-face">Yüzey incele</button>' +
        '<button type="button" class="cam-btn" id="lib-solo" hidden>Parça / Tümü</button>' +
        '<small id="lib-normal"></small>' +
        '<button type="button" class="cam-btn" id="lib-voice-read">🔊 Aktif Parçayı Oku</button>' +
        '<div class="ws-pop-row">' +
         '<button type="button" class="cam-btn" id="lib-reset" title="Sıfırla (R)">↺ Sıfırla</button>' +
         '<button type="button" class="cam-btn" id="lib-zin">+</button>' +
         '<button type="button" class="cam-btn" id="lib-zout">−</button>' +
        '</div>' +
       '</div>' +
      '</details>' +
     '</div>' +
    '</div>' +
    '<div class="ws-mobile-toggle" role="group" aria-label="Görünüm seçimi">' +
     '<button type="button" class="active" data-lib-mview="split">Bölünmüş</button>' +
     '<button type="button" data-lib-mview="scene">3B Sahne</button>' +
     '<button type="button" data-lib-mview="steps">Adımlar</button>' +
    '</div>' +
    '<div class="ws-main">' +
     '<div class="ws-view" id="lib-3d-view">' +
      '<div class="ws-hud" id="lib-hud">' + esc(item.code) + ' · Tam Gösterim</div>' +
      '<div id="lib-equip-strip" style="position:absolute;left:10px;right:10px;top:40px;z-index:5;display:flex;flex-wrap:wrap;gap:5px;max-height:52px;overflow:hidden" aria-label="Bu adımdaki cihazlar"></div>' +
      '<div class="ws-tip">3D modeli 360° döndür · Adım 2’de herhangi bir parçaya tıklayıp iki düzlemli cm/mm cetvelinde ölç</div>' +
     '</div>' +
     '<aside class="ws-aside">' +
      '<div class="ws-aside-top">' +
       '<div class="step-pills" aria-label="Yapım adımları">' +
        pSteps.map(s => '<button type="button" class="step-pill-btn' + (s.id === activeStep ? ' active' : '') + '" data-step-idx="' + s.id + '">' + esc(s.short) + '</button>').join('') +
       '</div>' +
      '</div>' +
      '<div class="ws-aside-scroll" id="lib-aside-scroll">' +
       '<div class="lego-card" id="lego-card-host"></div>' +

       (item.category === 'tezgah' && window.TALAS.tezgahlar && window.TALAS.tezgahlar.motor ? (function(){
        const M = window.TALAS.tezgahlar.motor;
        const st = M.loadState();
        const rec = st && st.stations && st.stations[item.code];
        const curStat = rec ? rec.status : 'taslak';
        return '<div class="lego-details" style="padding:10px;border:1px solid #3c544a;border-radius:8px;background:rgba(255,255,255,.04)">' +
         '<div style="font-size:12px;color:#ffd27d;font-weight:700;margin-bottom:6px">🏭 Atölye Durumu: ' + esc(curStat) + '</div>' +
         '<div class="line" style="gap:6px">' +
          '<button type="button" class="btn-sm" id="lib-tz-confirm" style="flex:1;background:#2d6f5a;color:#fff">' + (curStat === 'atolyemde_hazir' ? '✓ Atölyemde Hazır' : '✓ Gerçekte Kurdum') + '</button>' +
          '<button type="button" class="btn-sm" id="lib-tz-room">Oda Planı →</button>' +
         '</div>' +
        '</div>';
       })() : '') +

       (item.id === 'ucgen_tabure' && window.TALAS.tezgahlar && window.TALAS.tezgahlar.motor ? (function(){
        const M = window.TALAS.tezgahlar.motor;
        const st = M.loadState();
        const readyTz08 = (st && st.stations && st.stations['TZ-08'] && st.stations['TZ-08'].status === 'atolyemde_hazir') ? st.stations['TZ-08'] : null;
        if(!readyTz08) return '<div class="lego-details" style="padding:9px;font-size:12.5px;color:#c9d6cf">ℹ TZ-08 Merkez Montaj Adası henüz fiziksel olarak kurulmadığı için hazır kaynaklar arasında gösterilmiyor.</div>';
        const fit = M.evaluateAssemblyFit({ code: 'TT-02', name: item.name, dims: item.dims }, readyTz08);
        return '<div class="live-readout" style="margin:0;border-color:#45d48a;background:rgba(45,111,90,.25)"><strong>✓ Önerilen İstasyon: TZ-08 Merkez Montaj Adası</strong><br>' + esc(fit.reason || 'Tabure ve işkence alanı bu yüzeye sığıyor') + '</div>';
       })() : '') +

       '<div id="lib-equipment-host">' + renderWorkshopEquipmentPanel(item) + '</div>' +

       '<details class="lego-details">' +
        '<summary>💰 Ahşap Türü &amp; m³ Maliyet Hesabı' + (cost ? ' (' + window.TALAS.maliyet.fmtTL(cost.totalCost) + ')' : '') + '</summary>' +
        '<div style="margin-top:10px">' +
         (window.TALAS.maliyet ? window.TALAS.maliyet.renderCostCard(item.parts, { woodMat: item.woodMat, hardware: item.hardware, dark: true, uid: 'lib-cost' }) : '') +
        '</div>' +
       '</details>' +

       '<details class="lego-details">' +
        '<summary>🔎 Patlatılmış Görünüm &amp; Güvenlik Notu</summary>' +
        '<div style="margin-top:8px">' +
         '<label>Patlatılmış 3D: <b>%' + Math.round(exploded * 100) + '</b><input type="range" id="lib-explode" min="0" max="1" step="0.05" value="' + exploded + '"></label>' +
         '<p class="box-alert" style="margin-top:8px"><strong>⚠ Güvenlik:</strong> ' + esc(item.safety) + '</p>' +
        '</div>' +
       '</details>' +
       (item.photoUrl
        ? '<details class="lego-details">' +
           '<summary>📷 Referans Fotoğrafı Gör</summary>' +
           '<div style="margin-top:8px">' +
            '<img src="' + esc(item.photoUrl) + '" alt="' + esc(item.name) + '" style="width:100%;border-radius:8px;display:block;border:1px solid #3c544a">' +
           '</div>' +
          '</details>'
        : '') +
      '</div>' +
      '<div class="ws-aside-actions">' +
       '<div id="lego-action-bar" style="display:flex;flex-direction:column;gap:6px"></div>' +
       '<div class="ws-footer-actions">' +
        '<button type="button" class="btn-sm" id="lib-send-pafta" style="flex:1">📐 2D Pafta</button>' +
        '<button type="button" class="btn-sm" id="lib-print">🖨 Yazdır</button>' +
       '</div>' +
      '</div>' +
     '</aside>' +
    '</div>' +
   '</div>';

  const libShell = document.getElementById('lib-ws-shell');
  if(libShell){
   libShell.querySelectorAll('[data-lib-mview]').forEach(btn => {
    btn.addEventListener('click', () => {
     const v = btn.dataset.libMview;
     libShell.dataset.mobileView = v === 'split' ? '' : v;
     libShell.querySelectorAll('[data-lib-mview]').forEach(b => b.classList.toggle('active', b === btn));
    });
   });
  }

  destroyScene();
  const viewEl = document.getElementById('lib-3d-view');
  activeScene = window.TALAS.sahne3d.create(viewEl);
  if(libraryVisualMode === 'realistic'){
   applyLibraryVisualToScene(item);
  }else if(activeScene.setBackdropMode) activeScene.setBackdropMode('workshop');
  bindSheetHoverPopup(viewEl);
  const face=document.getElementById('lib-face');
  if(activeScene.yuz)activeScene.yuz.bind(face,document.getElementById('lib-solo'),document.getElementById('lib-normal'));
  else face.hidden=true;
  const initDist = item.category === 'kanepe' ? 255 : (item.category === 'masa' ? 235 : 175);
  const initY = item.category === 'kanepe' ? 106 : (item.category === 'masa' ? 112 : 110);
  activeScene.focus({ x: 0, y: initY, z: 0, dist: initDist, angle: 0.52, elev: 0.32 });
  updateLegoCardDom(item);
  renderFurniture3D(item);
  updateLibEquipStrip(item);

  hostEl.querySelectorAll('[data-step-idx]').forEach(btn => {
   btn.addEventListener('click', () => goStep(Number(btn.dataset.stepIdx)));
  });
  bindLibDeviceButtons(hostEl);

  document.getElementById('lib-send-pafta').addEventListener('click', () => {
   if(window.TALAS.pafta) window.TALAS.pafta.loadFromLibraryModel(item.id);
   if(window.TALAS.profil) window.TALAS.profil.recordMilestone('paftaUsed', '2D Levha Paftası oluşturuldu (' + item.code + ')');
   if(window.TALAS.ses) window.TALAS.ses.play('ok');
   window.TALAS.uygulama.openHub('pafta');
  });

  const tzConfBtn = document.getElementById('lib-tz-confirm');
  if(tzConfBtn && window.TALAS.tezgahlar && window.TALAS.tezgahlar.motor){
   tzConfBtn.addEventListener('click', () => {
    const M = window.TALAS.tezgahlar.motor;
    let st = M.loadState();
    if(!st.stations || !st.stations[item.code]){
     st = M.loadMatrixExampleProfile();
    }
    M.setStationStatus(st, item.code, 'atolyemde_hazir', { userConfirmed: true });
    M.saveState(st);
    if(window.TALAS.ses) window.TALAS.ses.play('ok');
    render();
   });
  }
  const tzRoomBtn = document.getElementById('lib-tz-room');
  if(tzRoomBtn){
   tzRoomBtn.addEventListener('click', () => window.TALAS.uygulama.openHub('oda'));
  }

  if(window.TALAS.maliyet){
   window.TALAS.maliyet.bindCostCard(hostEl, item.parts, { woodMat: item.woodMat, hardware: item.hardware, uid: 'lib-cost' }, woodId => {
    activeScene.setWoodOverride(woodId);
    renderFurniture3D(item);
   });
  }

  document.getElementById('lib-back').addEventListener('click', () => {
   if(window.TALAS.sesliUsta) window.TALAS.sesliUsta.detach();
   selectedId = null; activeStep = 0; measuredPartIdx = 0; stepDone = {}; render();
  });

  if(window.TALAS.sesliUsta){
   const buildPartInfo = () => {
    const p = item.parts[Math.max(0, Math.min(item.parts.length - 1, measuredPartIdx))] || item.parts[0];
    const curStep = getBuildSteps(item)[activeStep];
    return {
     code: p.kod,
     name: p.ad,
     qty: p.adet,
     length: p.boy,
     width: p.en,
     thickness: p.kalinlik,
     angleL: p.aciSol || '90°',
     angleR: p.aciSag || p.aciSol || '90°',
     hint: curStep ? ('Adım ' + activeStep + ': ' + curStep.title) : ''
    };
   };
   const focusPartOnRuler = (idx) => {
    measuredPartIdx = ((idx % item.parts.length) + item.parts.length) % item.parts.length;
    if(activeStep === 0 || activeStep === 1) goStep(2);
    else { updateLegoCardDom(item); renderFurniture3D(item); }
    return buildPartInfo();
   };
   window.TALAS.sesliUsta.attach({
    containerEl: viewEl,
    getPartInfo: buildPartInfo,
    nextPart: () => focusPartOnRuler(measuredPartIdx + 1),
    prevPart: () => focusPartOnRuler(measuredPartIdx - 1),
    triggerAction: () => {
     const b = document.getElementById('lego-do-btn');
     if(b) b.click();
     return { spoken: 'Adım tamamlandı.' };
    }
   });
   const vMic = document.getElementById('lib-voice-mic');
   const vRead = document.getElementById('lib-voice-read');
   if(vMic) vMic.addEventListener('click', () => window.TALAS.sesliUsta.toggleListening());
   if(vRead) vRead.addEventListener('click', () => window.TALAS.sesliUsta.speakCurrent());
  }
  document.getElementById('lib-print').addEventListener('click', () => {
   if(sheetEl) sheetEl.innerHTML = renderPrintableManual(item);
   window.print();
  });

  const expEl = document.getElementById('lib-explode');
  if(expEl){
   expEl.addEventListener('input', () => {
    exploded = Number(expEl.value);
    expEl.previousElementSibling.textContent = '%' + Math.round(exploded * 100);
    renderFurniture3D(item);
   });
  }

  let lblOn = true;
  document.getElementById('lib-labels').addEventListener('click', e => {
   lblOn = !lblOn;
   activeScene.setCalloutsVisible(lblOn);
   e.target.classList.toggle('active', lblOn);
  });
  const visToggle = document.getElementById('lib-visual-toggle');
  if(visToggle){
   visToggle.addEventListener('click', () => toggleLibraryVisualMode());
  }
  const bgBtn = document.getElementById('lib-bg-toggle');
  if(bgBtn){
   if(libraryVisualMode === 'realistic'){ bgBtn.classList.remove('active'); }
   bgBtn.addEventListener('click', () => {
    const next = activeScene.getBackdropMode && activeScene.getBackdropMode() === 'workshop' ? 'studio' : 'workshop';
    if(activeScene.setBackdropMode) activeScene.setBackdropMode(next);
    bgBtn.textContent = next === 'workshop' ? '🌑 Sade Stüdyo' : '🏛 İskandinav Atölye';
    bgBtn.classList.toggle('active', next === 'workshop');
   });
  }
  const arBtn = document.getElementById('lib-ar-btn');
  if(arBtn){
   arBtn.addEventListener('click', () => {
    if(window.TALAS && window.TALAS.arYerlestir){
     const prevStep = activeStep;
     if(prevStep !== 0){
      activeStep = 0;
      renderFurniture3D(item);
     }
     window.TALAS.arYerlestir.openArModal(item, activeScene);
     if(prevStep !== 0){
      activeStep = prevStep;
      renderFurniture3D(item);
     }
    }
   });
  }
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
  let baseList = K.getByCategory(activeCat);
  if(activeCat === 'rig' && activeRigSeg !== 'tumu'){
   baseList = baseList.filter(it => it.rigSegment === activeRigSeg);
  }
  const filtered = baseList.filter(it =>
   !q || (it.code + ' ' + it.name + ' ' + it.subtitle + ' ' + it.wood + ' ' + (it.rigSegmentLabel || '')).toLowerCase().includes(q)
  );

  const cats = [
   ['tumu', 'Tümü (' + all.length + ')'],
   ['tezgah', 'Tezgâhlar ve İstasyonlar (' + K.getByCategory('tezgah').length + ')'],
   ['kanepe', 'Kanepeler (' + K.getByCategory('kanepe').length + ')'],
   ['masa', 'Masalar (' + K.getByCategory('masa').length + ')'],
   ['sandalye', 'Sandalyeler (' + K.getByCategory('sandalye').length + ')'],
   ['tabure', 'Tabureler (' + K.getByCategory('tabure').length + ')'],
   ['rig', 'Rig / Fikstürler (' + K.getByCategory('rig').length + ')']
  ];

  const rigSegBar = (activeCat === 'rig' && window.TALAS.rigRegistry) ? (function(){
   const segs = [{ id: 'tumu', label: 'Tüm rigler' }].concat(
    (window.TALAS.rigRegistry.SEGMENTS || []).map(s => ({
     id: s.id,
     label: s.label + ' (' + K.getByCategory('rig').filter(r => r.rigSegment === s.id).length + ')'
    }))
   );
   return '<div class="line" style="margin:-4px 0 12px;gap:6px;flex-wrap:wrap">' +
    segs.map(s => '<button type="button" class="' + (activeRigSeg === s.id ? 'go' : '') + '" data-rig-seg="' + s.id + '">' + esc(s.label) + '</button>').join('') +
   '</div>';
  })() : '';

  hostEl.innerHTML =
   '<div class="paper" style="max-width:1180px">' +
    '<div class="line" style="justify-content:space-between;align-items:center;margin-bottom:14px;gap:12px">' +
     '<div class="d2-seg-bar" role="tablist" aria-label="Mobilya sekmeleri">' +
      '<button type="button" role="tab" aria-selected="true" class="d2-seg-btn is-active">Kütüphane (' + all.length + ')</button>' +
      '<button type="button" role="tab" aria-selected="false" class="d2-seg-btn" id="lib-go-vitrin">Usta Vitrini</button>' +
     '</div>' +
     '<div class="line" style="gap:8px;align-items:center">' +
      libraryVisualToggleBtnHtml(' btn-sm') +
      '<input id="lib-search" aria-label="Model veya ahşap ara" placeholder="Model veya ahşap ara…" value="'+esc(searchQuery)+'" style="max-width:260px;margin:0">' +
     '</div>' +
    '</div>' +
    '<div class="line" style="margin:0 0 16px;gap:8px;flex-wrap:wrap">' +
     cats.map(([cid, lbl]) => '<button type="button" class="'+(activeCat===cid?'go':'')+'" data-lib-cat="'+cid+'">'+lbl+'</button>').join('') +
    '</div>' +
    rigSegBar +
    (filtered.length
     ? '<section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">' +
       filtered.map(it => {
        const doneLib = window.TALAS.profil && window.TALAS.profil.isLibraryCompleted(it.id);
        const realCard = libraryVisualMode === 'realistic';
        const dimLine = realCard
         ? '<p class="muted" style="margin:2px 0 0;font-size:11px">Ölçü: '+it.dims.w+'×'+it.dims.d+'×'+it.dims.h+' mm · '+it.parts.reduce((s,p)=>s+p.adet,0)+' parça</p>'
         : '<p style="margin:0;font:bold 12.5px monospace">'+it.dims.w+' × '+it.dims.d+' × '+it.dims.h+' mm</p>';
        return '<div class="lib-card'+(realCard ? ' lib-card--realistic' : '')+'">' +
         '<div class="line" style="justify-content:space-between"><span class="tag tag-doc">'+esc(it.category === 'rig' ? (it.rigSegmentLabel || it.categoryLabel) : it.categoryLabel)+'</span>' +
         (doneLib ? '<span class="tag tag-doc" style="background:#2d6f5a;color:#fff">✓ Üretildi (+150 TP)</span>' : '<small>'+esc(it.code)+'</small>') + '</div>' +
         modelThumbnailForCatalog(it) +
         '<h2>'+esc(it.name)+'</h2>' +
         dimLine +
         (realCard
          ? '<p class="muted" style="margin:4px 0 10px">🪵 '+esc(it.wood)+'</p>'
          : '<p class="muted" style="margin:4px 0 10px">🪵 '+esc(it.wood)+' · '+it.parts.reduce((s,p)=>s+p.adet,0)+' parça</p>') +
         '<button type="button" class="go btn-sm" style="margin-top:auto" data-lib-open="'+esc(it.id)+'">'+(doneLib ? 'Tekrar İncele / Üret →' : 'Adım Adım Yapıma Başla →')+'</button>' +
        '</div>';
       }).join('') +
      '</section>'
     : '<div class="d2-empty" id="lib-empty-state"><strong>Sonuç bulunamadı</strong><p class="muted" style="margin:0">Aradığın ölçütlere uyan model yok. Filtreyi temizleyerek tüm modelleri görebilirsin.</p><button type="button" class="go" id="lib-clear-filter">Filtreyi temizle</button></div>') +
   '</div>';

  const clrBtn = hostEl.querySelector('#lib-clear-filter');
  if(clrBtn){
   clrBtn.addEventListener('click', () => { searchQuery = ''; activeCat = 'tumu'; render(); });
  }

  const devBtn = hostEl.querySelector('#lib-go-devices');
  if(devBtn){
   devBtn.addEventListener('click', () => { if(window.TALAS.uygulama) window.TALAS.uygulama.openDevices(); });
  }
  const vitBtn = hostEl.querySelector('#lib-go-vitrin');
  if(vitBtn){
   vitBtn.addEventListener('click', () => { if(window.TALAS.pano) window.TALAS.pano.open('all'); });
  }
  hostEl.querySelectorAll('[data-lib-cat]').forEach(b => {
   b.addEventListener('click', () => {
    activeCat = b.dataset.libCat;
    if(activeCat !== 'rig') activeRigSeg = 'tumu';
    render();
   });
  });
  hostEl.querySelectorAll('[data-rig-seg]').forEach(b => {
   b.addEventListener('click', () => { activeRigSeg = b.dataset.rigSeg; renderCatalog(); });
  });
  const sEl = hostEl.querySelector('#lib-search');
  if(sEl){
   sEl.addEventListener('input', () => { searchQuery = sEl.value; render(); });
  }
  hostEl.querySelectorAll('[data-lib-open]').forEach(b => {
   b.addEventListener('click', () => {
    savedCatalogScroll = window.scrollY || 0;
    selectedId = b.dataset.libOpen;
    activeStep = 0; measuredPartIdx = 0; stepDone = {}; exploded = 0;
    render();
   });
  });
  const catVis = hostEl.querySelector('#lib-visual-toggle');
  if(catVis) catVis.addEventListener('click', () => toggleLibraryVisualMode());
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
  selectedId = null;
  try{
   const qCustom = new URLSearchParams(window.location.search).get('customDesign');
   if(qCustom && window.TALAS.kutuphane && window.TALAS.kutuphane.getById(qCustom)){
    selectedId = qCustom;
    activeStep = 0; measuredPartIdx = 0; stepDone = {}; exploded = 0;
   }
  }catch(_){}
  render();
 }

 function unmount(){
  destroyScene();
  hostEl = null;
 }

 return {
  mount,
  unmount,
  openItem: id => { selectedId = id; activeStep = 0; measuredPartIdx = 0; stepDone = {}; exploded = 0; render(); },
  setStep: idx => goStep(idx),
  getStep: () => activeStep,
  selectMeasurePart: idx => {
   const item = selectedId ? window.TALAS.kutuphane.getById(selectedId) : null;
   if(!item) return;
   measuredPartIdx = Math.max(0, Math.min(item.parts.length - 1, idx));
   if(activeStep === 2){ updateLegoCardDom(item); renderFurniture3D(item); }
  },
  isStepDone: idx => !!stepDone[idx],
  backToCatalog: () => {
   selectedId = null; activeStep = 0; measuredPartIdx = 0; stepDone = {};
   render();
   if(savedCatalogScroll > 0) setTimeout(() => window.scrollTo(0, savedCatalogScroll), 0);
  },
  getSelectedId: () => selectedId,
  refresh: () => render()
 };
})();
