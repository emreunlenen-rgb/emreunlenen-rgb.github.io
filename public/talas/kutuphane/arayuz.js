window.TALAS = window.TALAS || {};

window.TALAS.kutuphaneUI = (function(){
 let hostEl = null;
 let sheetEl = null;
 let activeScene = null;
 let activeCat = 'tumu';
 let searchQuery = '';
 let selectedId = null;
 let exploded = 0.25;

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

 function renderFurniture3D(item){
  if(!activeScene || !item) return;
  activeScene.clearStage();
  const stage = activeScene.stage;
  const benchY = 80;
  const d = item.dims;
  const exp = exploded * 16;

  if(!activeScene.webgl){
   activeScene.setFallbackInfo(item.name + ' (' + item.articleCode + ')\n' + d.w + ' × ' + d.d + ' × ' + d.h + ' mm\n' + item.wood);
   return;
  }

  const ov = activeScene.getWoodOverride && activeScene.getWoodOverride();
  const wood = (ov && activeScene.mats[ov]) || activeScene.mats[item.woodMat] || activeScene.mats.pine;
  const S = item.category === 'masa' ? (d.w > 1800 ? 0.085 : 0.1) : 0.14;
  const W = d.w * S, D = d.d * S, H = d.h * S;
  const callouts = [];

  if(item.category === 'masa'){
   const T = (d.topT || 28) * S;
   const B = (d.legB || 55) * S;
   const E = (d.overhang || 45) * S;
   const legH = H - T;
   const lx = W / 2 - E - B / 2;
   const lz = D / 2 - E - B / 2;

   // Tabla
   activeScene.box(0, benchY + legH + T / 2 + exp, 0, W, T, D, wood, stage);
   // 4 ayak
   for(const sx of [-1, 1]){
    for(const sz of [-1, 1]){
     activeScene.box(sx * (lx + exp * 0.5), benchY + legH / 2, sz * (lz + exp * 0.5), B, legH, B, wood, stage);
    }
   }
   // Kayitlar (LISABO haric)
   if(item.id !== 'lisabo_masa'){
    const railH = Math.max(4, 70 * S);
    for(const sz of [-1, 1]) activeScene.box(0, benchY + legH - railH / 2, sz * (lz + exp * 0.35), Math.max(4, W - 2 * E - 2 * B), railH, 2.0, wood, stage);
    for(const sx of [-1, 1]){
     const sr = activeScene.box(sx * (lx + exp * 0.35), benchY + legH - railH / 2, 0, Math.max(4, D - 2 * E - 2 * B), railH, 2.0, wood, stage);
     sr.rotation.y = Math.PI / 2;
    }
   }
   callouts.push({ pos: [0, benchY + H + exp + 6, 0], title: 'Tabla ' + d.w + '×' + d.d + ' mm · 90°', sub: item.wood, tone: 'ok' });
   callouts.push({ pos: [-lx, benchY + legH / 2, lz], title: 'Yükseklik ' + d.h + ' mm', sub: 'Ayak ' + (d.legB || 55) + ' mm', tone: 'info' });
  }else if(item.category === 'sandalye'){
   const seatH = (d.seatH || 450) * S;
   const seatD = (d.seatD || 380) * S;
   const legB = 36 * S;
   const lx = W / 2 - legB / 2;
   const lz = seatD / 2 - legB / 2;
   // Oturma tablasi
   activeScene.box(0, benchY + seatH + exp * 0.8, 0, W, 2.6, seatD, wood, stage);
   // On 2 ayak
   for(const sx of [-1, 1]){
    activeScene.box(sx * (lx + exp * 0.35), benchY + seatH / 2, lz + exp * 0.35, legB, seatH, legB, wood, stage);
    // Arka 2 ayak + sirt dikmesi
    activeScene.box(sx * (lx + exp * 0.35), benchY + H / 2, -lz - exp * 0.35, legB, H, legB, wood, stage);
    // Yan kayit
    activeScene.box(sx * (lx + exp * 0.35), benchY + seatH - 4, 0, 2.2, 5.5, seatD - legB, wood, stage);
   }
   // On ve arka kayit + sirt citalari
   activeScene.box(0, benchY + seatH - 4, lz + exp * 0.35, W - 2 * legB, 5.5, 2.2, wood, stage);
   activeScene.box(0, benchY + seatH - 4, -lz - exp * 0.35, W - 2 * legB, 5.5, 2.2, wood, stage);
   activeScene.box(0, benchY + H - 6, -lz - exp * 0.5, W - 2 * legB, 7, 2.0, wood, stage);
   activeScene.box(0, benchY + seatH + (H - seatH) * 0.5, -lz - exp * 0.5, W - 2 * legB, 6, 2.0, wood, stage);

   callouts.push({ pos: [0, benchY + H + 5, -lz], title: 'Sırt ' + d.h + ' mm · En ' + d.w + ' mm', sub: item.wood, tone: 'ok' });
   callouts.push({ pos: [lx + 4, benchY + seatH + exp * 0.8 + 4, lz], title: 'Oturma ' + (d.seatH || 450) + ' mm · 90°', sub: 'Derinlik ' + d.d + ' mm', tone: 'info' });
  }else if(item.id === 'bekvam_tabure'){
   // 2 basamakli BEKVAM tabure
   const T = 3.0, legB = 3.4;
   activeScene.box(0, benchY + H - T / 2 + exp * 0.8, -D * 0.18, W, T, D * 0.55, wood, stage);
   activeScene.box(0, benchY + H * 0.48 + exp * 0.5, D * 0.25, W * 0.88, T, D * 0.45, wood, stage);
   for(const sx of [-1, 1]){
    const fLeg = activeScene.box(sx * (W * 0.42 + exp * 0.3), benchY + H * 0.5, D * 0.18, legB, H, 4.5, wood, stage);
    fLeg.rotation.x = -0.14;
    const bLeg = activeScene.box(sx * (W * 0.42 + exp * 0.3), benchY + H * 0.5, -D * 0.26, legB, H, 4.5, wood, stage);
    bLeg.rotation.x = 0.08;
   }
   activeScene.box(0, benchY + H * 0.26, -D * 0.26, W * 0.82, 4.5, 2.2, wood, stage);
   callouts.push({ pos: [0, benchY + H + exp * 0.8 + 5, -D * 0.18], title: 'BEKVÄM ' + d.w + '×' + d.d + '×' + d.h + ' mm', sub: '2 Basamaklı · Maks. 100 kg', tone: 'ok' });
  }else if(item.id === 'kyrre_tabure'){
   // 3 ayakli 120° KYRRE tabure
   const r = (d.seatDia || 340) * S * 0.5;
   activeScene.cyl(0, benchY + H - 1.5 + exp * 0.8, 0, r, r, 2.6, wood, stage, 24);
   for(let i = 0; i < 3; i++){
    const a = (i * 120) * Math.PI / 180;
    const dist = r * 0.72 + exp * 0.4;
    const leg = activeScene.box(Math.cos(a) * dist, benchY + H / 2, Math.sin(a) * dist, 3.8, H - 2, 2.8, wood, stage);
    leg.rotation.y = -a;
    leg.rotation.z = -0.12;
   }
   callouts.push({ pos: [0, benchY + H + exp * 0.8 + 5, 0], title: 'KYRRE Ø' + (d.seatDia || 340) + ' × ' + d.h + ' mm', sub: '3 Ayak · 120° Simetri', tone: 'ok' });
  }else{
   // 4 ayakli ODDVAR / INGOLF tabure
   const T = (d.topT || 22) * S, B = (d.legB || 34) * S;
   const lx = W * 0.38, lz = D * 0.38;
   activeScene.box(0, benchY + H - T / 2 + exp * 0.8, 0, W, T, D, wood, stage);
   for(const sx of [-1, 1]){
    for(const sz of [-1, 1]){
     activeScene.box(sx * (lx + exp * 0.35), benchY + (H - T) / 2, sz * (lz + exp * 0.35), B, H - T, B, wood, stage);
    }
    activeScene.box(0, benchY + H * 0.32, sx * (lz + exp * 0.3), W * 0.72, 3.2, 2.0, wood, stage);
    activeScene.box(0, benchY + H - T - 4, sx * (lz + exp * 0.3), W * 0.72, 4.5, 2.0, wood, stage);
   }
   callouts.push({ pos: [0, benchY + H + exp * 0.8 + 5, 0], title: item.name + ' · ' + d.w + '×' + d.d + '×' + d.h + ' mm', sub: item.wood, tone: 'ok' });
  }

  if(activeScene.dimArrow){
   activeScene.dimArrow([-W / 2, benchY + 1.2, D / 2 + 10], [W / 2, benchY + 1.2, D / 2 + 10], 0xf6ce52, stage);
  }
  activeScene.setCallouts(callouts);
  activeScene.render();
 }

 function renderPrintableManual(item){
  return '<h1>TALAŞ Eğitim Kılavuzu · IKEA ' + esc(item.name) + ' (' + esc(item.categoryLabel) + ')</h1>' +
   '<p><strong>Ürün Kodu:</strong> ' + esc(item.articleCode) + ' · <strong>Ölçüler:</strong> ' + item.dims.w + ' × ' + item.dims.d + ' × ' + item.dims.h + ' mm · <strong>Ahşap:</strong> ' + esc(item.wood) + '</p>' +
   '<p><strong>Resmi IKEA Sayfası / PDF:</strong> ' + esc(item.officialUrl) + '</p>' +
   '<h3>Tahmini Parça Listesi (Eğitim Senaryosu)</h3><table><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Ölçü</th></tr>' +
   item.parts.map(p => '<tr><td>'+esc(p.kod)+'</td><td>'+esc(p.ad)+'</td><td>'+p.adet+'</td><td>'+esc(p.olcu)+'</td></tr>').join('') +
   '</table><h3>Donanım</h3><ul>' + item.hardware.map(h => '<li>'+esc(h)+'</li>').join('') + '</ul>' +
   '<h3>Adım Adım Kılavuz</h3><ol>' + item.steps.map(s => '<li>'+esc(s)+'</li>').join('') + '</ol>' +
   '<p><strong>Güvenlik:</strong> ' + esc(item.safety) + '</p>';
 }

 function renderDetail(item){
  const eq = window.TALAS.ekipman;
  const g = eq ? eq.adaptGuidance(item.category === 'masa' ? 'masa' : 'kutu') : null;
  const eqPresets = eq ? Object.values(eq.PRESETS).map(p =>
   '<button type="button" class="btn-sm'+(eq.getPreset()===p.id?' btn-primary':'')+'" data-lib-preset="'+p.id+'">'+p.name+'</button>'
  ).join('') : '';

  hostEl.innerHTML =
   '<div class="workshop-shell">' +
    '<div class="ws-topbar">' +
     '<div class="ws-title">' +
      '<button type="button" class="btn-dark" id="lib-back">← Kütüphaneye dön</button>' +
      '<span><strong>IKEA ' + esc(item.name) + '</strong> · ' + esc(item.articleCode) + ' <small>(' + item.dims.w + '×' + item.dims.d + '×' + item.dims.h + ' mm)</small></span>' +
     '</div>' +
     '<div class="ws-cams">' +
      '<button type="button" class="cam-btn active" id="lib-labels">Ölçü/Açı: Açık</button>' +
      '<button type="button" class="cam-btn" id="lib-measure">📏 Metre: Kapalı</button>' +
      '<button type="button" class="cam-btn" id="lib-xray">🔍 Röntgen</button>' +
      '<button type="button" class="cam-btn" id="lib-reset" title="Sıfırla (R)">↺</button>' +
      '<button type="button" class="cam-btn" id="lib-zin">+</button>' +
      '<button type="button" class="cam-btn" id="lib-zout">−</button>' +
     '</div>' +
    '</div>' +
    '<div class="ws-main">' +
     '<div class="ws-view" id="lib-3d-view">' +
      '<div class="ws-hud">' + esc(item.categoryLabel) + ' · ' + esc(item.name) + ' · ' + item.dims.w + '×' + item.dims.d + '×' + item.dims.h + ' mm · ' + esc(item.wood) + '</div>' +
      '<div class="ws-tip">3D modeli döndür, patlatılmış görünümü aç veya resmi IKEA kılavuzunu indirip PDF Stüdyosuna yükle</div>' +
     '</div>' +
     '<aside class="ws-aside">' +
      '<div class="tier-banner"><b>IKEA ' + esc(item.name) + ' · ' + esc(item.subtitle) + '</b><span>Ürün Kodu: ' + esc(item.articleCode) + ' · ' + esc(item.joinery) + '</span></div>' +
      '<div class="panel-block">' +
       '<label>Patlatılmış 3D görünüm: <b>%' + Math.round(exploded * 100) + '</b><input type="range" id="lib-explode" min="0" max="1" step="0.05" value="' + exploded + '"></label>' +
       '<div class="line">' +
        '<a class="btn-dark" href="' + esc(item.officialUrl) + '" target="_blank" rel="noopener" style="text-decoration:none;display:inline-block">Resmi IKEA Sayfası / PDF ↗</a>' +
        '<button type="button" id="lib-open-pdf">PDF Stüdyosunda Yükle →</button>' +
       '</div>' +
       '<p class="muted" style="margin-top:6px">Yerel kılavuz dosyası: <code>' + esc(item.manualFile) + '</code></p>' +
      '</div>' +
      '<div class="panel-block"><h3>Parça &amp; Donanım</h3>' +
       '<ul class="bom-list" style="color:#e5e2d5">' +
        item.parts.map(p => '<li>'+(window.TALAS.kodlama ? window.TALAS.kodlama.badge(p.kod) : '<strong>'+esc(p.kod)+'</strong>')+' '+esc(p.ad)+' <small>('+p.adet+'× · '+esc(p.olcu)+')</small></li>').join('') +
        item.hardware.map((h, i) => '<li>'+(window.TALAS.kodlama ? window.TALAS.kodlama.badge('D0'+(i+1)) : 'D0'+(i+1))+' '+esc(h)+'</li>').join('') +
       '</ul>' +
      '</div>' +
      (g ? '<div class="panel-block"><h3>Ekipmanına Göre Uyarlama ('+esc(eq.getProfileSummary())+')</h3>' +
       '<div class="line" style="margin-bottom:8px">'+eqPresets+'</div>' +
       g.notes.slice(0, 3).map(n => '<p class="balance-line" style="margin-bottom:5px"><strong>'+esc(n.title)+':</strong> '+esc(n.text)+'</p>').join('') +
      '</div>' : '') +
      '<div class="panel-block"><h3>Adım Adım Montaj &amp; Marangozluk</h3>' +
       '<ol style="padding-left:18px;margin:0;font-size:13px;line-height:1.5">' +
        item.steps.map(s => '<li style="margin-bottom:5px">'+esc(s)+'</li>').join('') +
       '</ol>' +
       '<p class="box-alert" style="margin-top:10px"><strong>⚠ Güvenlik:</strong> '+esc(item.safety)+'</p>' +
      '</div>' +
      '<div class="ws-footer-actions"><button type="button" id="lib-print">Eğitim Kılavuzunu Yazdır</button></div>' +
     '</aside>' +
    '</div>' +
   '</div>';

  destroyScene();
  const viewEl = document.getElementById('lib-3d-view');
  activeScene = window.TALAS.sahne3d.create(viewEl);
  activeScene.focus({ x: 0, y: item.category === 'masa' ? 112 : 110, z: 0, dist: item.category === 'masa' ? 235 : 175, angle: 0.52, elev: 0.38 });
  renderFurniture3D(item);

  document.getElementById('lib-back').addEventListener('click', () => { selectedId = null; render(); });
  document.getElementById('lib-open-pdf').addEventListener('click', () => window.TALAS.uygulama.openPdfStudio());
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
   e.target.textContent = lblOn ? 'Ölçü/Açı: Açık' : 'Ölçü/Açı: Kapalı';
  });
  document.getElementById('lib-measure').addEventListener('click', e => {
   const n = !activeScene.isMeasureMode();
   activeScene.setMeasureMode(n);
   e.target.classList.toggle('active', n);
   e.target.textContent = n ? '📏 Metre: Açık' : '📏 Metre: Kapalı';
  });
  document.getElementById('lib-xray').addEventListener('click', e => {
   const n = !activeScene.isXRay();
   activeScene.setXRay(n);
   e.target.classList.toggle('active', n);
   e.target.textContent = n ? '🔍 Röntgen: Açık' : '🔍 Röntgen';
  });
  document.getElementById('lib-reset').addEventListener('click', () => activeScene.resetCamera());
  document.getElementById('lib-zin').addEventListener('click', () => activeScene.zoomBy(-24));
  document.getElementById('lib-zout').addEventListener('click', () => activeScene.zoomBy(24));

  hostEl.querySelectorAll('[data-lib-preset]').forEach(btn => {
   btn.addEventListener('click', () => {
    window.TALAS.ekipman.setPreset(btn.dataset.libPreset);
    render();
   });
  });
 }

 function renderCatalog(){
  const K = window.TALAS.kutuphane;
  const all = K.getAll();
  const q = searchQuery.trim().toLowerCase();
  const filtered = K.getByCategory(activeCat).filter(it =>
   !q || (it.name + ' ' + it.subtitle + ' ' + it.articleCode + ' ' + it.wood + ' ' + it.joinery).toLowerCase().includes(q)
  );

  const cats = [
   ['tumu', 'Tümü (' + all.length + ')'],
   ['masa', 'Masalar (' + K.getByCategory('masa').length + ')'],
   ['sandalye', 'Sandalyeler (' + K.getByCategory('sandalye').length + ')'],
   ['tabure', 'Tabureler (' + K.getByCategory('tabure').length + ')']
  ];

  hostEl.innerHTML =
   '<div class="paper" style="max-width:1120px">' +
    '<button type="button" onclick="TALAS.uygulama.home()">← Modeller</button>' +
    '<h1>Mobilya Kütüphanesi</h1>' +
    (window.TALAS.kodlama ? window.TALAS.kodlama.legendHtml() : '') +
    '<div class="line" style="justify-content:space-between;margin:12px 0">' +
     '<div class="line">' +
      cats.map(([cid, lbl]) => '<button type="button" class="'+(activeCat===cid?'go':'')+'" data-lib-cat="'+cid+'">'+lbl+'</button>').join('') +
     '</div>' +
     '<input id="lib-search" placeholder="Model, kod veya ahşap ara (örn. çam, kayın, INGO)…" value="'+esc(searchQuery)+'" style="max-width:340px;margin:0">' +
    '</div>' +
    '<section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">' +
     filtered.map(it =>
      '<div class="lib-card">' +
       '<div class="line" style="justify-content:space-between"><span class="tag tag-doc">'+esc(it.categoryLabel)+'</span><small>'+esc(it.articleCode)+'</small></div>' +
       silhouetteSvg(it.category) +
       '<h2>'+esc(it.name)+'</h2>' +
       '<p class="muted" style="margin:0 0 6px">'+esc(it.subtitle)+'</p>' +
       '<p style="margin:0;font:bold 12.5px monospace">'+it.dims.w+' × '+it.dims.d+' × '+it.dims.h+' mm</p>' +
       '<p class="muted" style="margin:4px 0 10px">🪵 '+esc(it.wood)+' · '+esc(it.difficulty)+'</p>' +
       '<div class="line" style="margin-top:auto">' +
        '<button type="button" class="go btn-sm" data-lib-open="'+esc(it.id)+'">3D &amp; Kılavuz →</button>' +
        '<a class="btn-sm" href="'+esc(it.officialUrl)+'" target="_blank" rel="noopener" style="border:1px solid #97a89e;border-radius:6px;text-decoration:none;padding:6px 9px;font-size:12px">IKEA ↗</a>' +
       '</div>' +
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
   b.addEventListener('click', () => { selectedId = b.dataset.libOpen; exploded = 0.25; render(); });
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
  openItem: id => { selectedId = id; exploded = 0.25; render(); },
  setCategory: c => { activeCat = c; selectedId = null; render(); },
  getSelectedId: () => selectedId
 };
})();
