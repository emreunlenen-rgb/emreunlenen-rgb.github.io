const money = n => Math.round(n || 0).toLocaleString('tr-TR') + ' ₺';
let num = 0, phase = 0, cut = 0, hole = 0, job, items, pins = [], attempts = 0;
let activeWoodId = 'pine';
let lastBuiltKey = '';
let drillMarker = null;

function currentPartsForCost(){
 return (items || []).map(([n, l, b, t]) => ({ kod: n.split(' ')[0], ad: n, adet: 1, boy: l, en: b, kalinlik: t }));
}
function getCostReport(){
 if(!window.TALAS || !window.TALAS.maliyet) return null;
 return window.TALAS.maliyet.calculate(currentPartsForCost(), { woodMat: activeWoodId, hardwareItems: 3 });
}
function renderCostSidebar(){
 const host = $('cost-panel');
 if(!host || !window.TALAS || !window.TALAS.maliyet) return;
 const parts = currentPartsForCost();
 const rep = getCostReport();
 $('cash').textContent = rep ? ('Maliyet · ' + money(rep.totalCost) + ' (' + window.TALAS.maliyet.fmtM3(rep.grossM3) + ')') : '';
 host.innerHTML = window.TALAS.maliyet.renderCostCard(parts, { woodMat: activeWoodId, hardwareItems: 3, dark: true, uid: 'atolye-cost' });
 window.TALAS.maliyet.bindCostCard(host, parts, { woodMat: activeWoodId, hardwareItems: 3, uid: 'atolye-cost' }, woodId => {
  activeWoodId = woodId;
  const r2 = getCostReport();
  if(r2) $('cash').textContent = 'Maliyet · ' + money(r2.totalCost) + ' (' + window.TALAS.maliyet.fmtM3(r2.grossM3) + ')';
  // 3D parcalarin fotorealistik ahsap dokusunu canli guncelle
  const mat = woodMats[activeWoodId] || pine;
  stock.material = mat;
  window.TALAS_PHYS.getBodies().forEach(b => { if(b.mesh) b.mesh.material = mat; });
  render();
 });
 host.addEventListener('input', () => {
  const r2 = getCostReport();
  if(r2) $('cash').textContent = 'Maliyet · ' + money(r2.totalCost) + ' (' + window.TALAS.maliyet.fmtM3(r2.grossM3) + ')';
 });
}

const stages = ['Hazırlık', 'Kesim', 'Delik şablonu', 'Kuru prova', 'Gönye', 'Yapıştırma', 'Tabla bağlantısı', 'Kontrol', 'Tamamlandı'];
const labels = ['Tezgâhı hazırla', 'Kesimi uygula', 'Deliği aç', 'Geçmeyi denetle', 'Gönye kontrolü yap', 'Çerçeveyi birleştir', 'Tablayı bağla', 'Projeyi tamamla', 'Sonraki masa modeli'];
const joints = ['Ön sol', 'Ön sağ', 'Arka sol', 'Arka sağ', 'Sol ön', 'Sol arka', 'Sağ ön', 'Sağ arka'];

const field = (id, text, value) => '<label>' + text + '<input type="number" step="any" id="' + id + '" value="' + value + '"></label>';
const pick = (id, text, options) => '<label>' + text + '<select id="' + id + '"><option value="">Seç…</option>' + options.map((s, i) => '<option value="' + i + '">' + s + '</option>').join('') + '</select></label>';
const check = (id, text) => '<label><input id="' + id + '" type="checkbox"> ' + text + '</label>';
const pair = (a, b) => '<div class="pair">' + a + b + '</div>';
const val = id => { const el = $(id); return !el || el.value === '' ? NaN : Number(el.value); };

function diagonal(){ return Math.hypot(job[1] * 10 - 100, job[2] * 10 - 100); }

function setup(){
 job = jobs[num % jobs.length];
 const [name, w, d, h, woodId] = job;
 activeWoodId = woodId || 'pine';
 items = [['P01 · Tabla', w * 10, d * 10, 40]];
 for(let i = 0; i < 4; i++) items.push(['A0' + (i + 1) + ' · Ayak ' + (i + 1), h * 10 - 40, 80, 80]);
 for(let i = 0; i < 4; i++) items.push(['K0' + (i + 1) + ' · ' + ['Ön', 'Arka', 'Sol', 'Sağ'][i] + ' kayıt', (i < 2 ? w : d) * 10 - 260, 90, 18]);
 phase = cut = hole = attempts = 0;
 pins = [];
 lastBuiltKey = '';
 const rep = getCostReport();
 $('title').textContent = name;
 $('info').textContent = [w * 10, d * 10, h * 10].join(' × ') + ' mm' + (rep ? '  ·  ' + window.TALAS.maliyet.fmtM3(rep.grossM3) : '');
 $('order').textContent = 'MODEL ' + (num + 1) + ' / 3  ·  ÖLÇÜLER mm';
 const rows = items.map(([n, l, b, t]) => '<tr><td>' + n + '</td><td>' + l + '</td><td>' + b + '</td><td>' + t + '</td></tr>').join('');
 $('sheet').innerHTML =
  '<h1>TALAŞ / ' + name + '</h1>' +
  '<p>Mimari kesim &amp; maliyet föyü · Bütün ölçüler mm · ' + $('info').textContent + (rep ? ' · Tahmini Toplam: ' + money(rep.totalCost) : '') + '</p>' +
  '<table><tr><th>Parça</th><th>Boy</th><th>En</th><th>Kalınlık</th></tr>' + rows + '</table>' +
  '<h3>Referanslar ve kesim</h3><p>Net ölçüler. Her kesimde 3 mm testere izini sağdaki firede bırak. Tabla taşması her kenarda 50 mm. Ayak boyu toplam yükseklik − 40 mm. Kayıt boyu ilgili tabla ölçüsü − 2 × (50 + 80) mm.</p>' +
  '<h3>Ayak ve kayıt bağlantısı</h3><p>Yivli Ø8 × 40 kavela. 8 birleşim, 16 kavela, 32 kör delik. Üstten merkezler 20 ve 70 mm. Kayıtta yandan 9 mm, derinlik 22 mm. Ayakta yandan 40 mm, derinlik 20 mm.</p>' +
  '<h3>Kontroller</h3><p>Dıştan dışa çapraz hedefi ' + diagonal().toFixed(1) + ' mm. Masif tablada harekete izin veren sekiz biçimli bağlantı kullan.</p>' +
  '<p>Eğitim ve ön maliyet planıdır. Gerçek imalattan önce planı deneyimli bir marangozla doğrula.</p>'+window.Kesim3B.render(items.map(([ad,boy,en,kalinlik])=>({ad,boy,en,kalinlik,adet:1})),name);
 renderCostSidebar();
 show();
}

function updateSnapBadge(){
 const el = $('snap-progress');
 if(!el || !window.TALAS_PHYS) return;
 const tot = window.TALAS_PHYS.getTargetTotal();
 const cur = window.TALAS_PHYS.getSnapCount();
 el.textContent = '🧲 3D Montaj: ' + cur + ' / ' + tot + ' parça yerinde' + (cur === tot && tot > 0 ? ' ✓' : ' · Parçaları sürükleyip yeşil hedeflere bırak');
}

function buildBodies(forceScatter){
 const [name, w, d, h] = job;
 const wood = woodMats[activeWoodId] || pine;
 const P = window.TALAS_PHYS;
 P.clear();
 model.traverse(o => { if(o.geometry) o.geometry.dispose(); });
 model.clear();
 drillMarker = null;

 if(phase < 2){
  raw.visible = true;
  const [n, l, b, t] = items[cut];
  stock.visible = true;
  stock.material = wood;
  stock.scale.set((l + 100) / 10, t / 10, b / 10);
  stock.rotation.set(0, 0, 0);
  stock.position.set(0, 80 + t / 20 + (forceScatter ? 16 : 0), 0);
  P.addBody({
   id: 'stock-' + cut,
   name: n + ' (Ham stok)',
   mesh: stock,
   resting: !forceScatter,
   isStock: true
  });
  return;
 }

 raw.visible = false;
 const explode = phase === 2 ? 4 : 0;
 const scatter = forceScatter || phase === 3;
 const legH = h - 4;

 // 4 Ayak (A01..A04)
 const legCoords = [
  [-1, 1, 'A01 · Ön sol ayak'],
  [1, 1, 'A02 · Ön sağ ayak'],
  [-1, -1, 'A03 · Arka sol ayak'],
  [1, -1, 'A04 · Arka sağ ayak']
 ];
 legCoords.forEach(([sx, sz, lbl], idx) => {
  const tx = sx * (w / 2 - 9 + explode);
  const ty = 80 + legH / 2;
  const tz = sz * (d / 2 - 9 + explode);
  const startX = scatter ? (-82 + idx * 24) : tx;
  const startY = scatter ? (80 + 4 + 14 + idx * 3) : ty;
  const startZ = scatter ? 36 : tz;
  const leg = box(startX, startY, startZ, legH, 8, 8, wood, model, true);
  if(scatter){
   leg.rotation.set(0, Math.PI / 2, 0); // Tezgahta yatay durus
  }else{
   leg.rotation.set(0, 0, Math.PI / 2);
  }
  P.addBody({
   id: 'leg-' + idx,
   name: lbl,
   mesh: leg,
   resting: !scatter,
   snapped: !scatter,
   target: { x: tx, y: ty, z: tz, rx: 0, ry: 0, rz: Math.PI / 2 },
   ghostDims: [legH, 8, 8]
  });
 });

 // 4 Kayit (K01..K04)
 const longW = w - 26, shortW = d - 26;
 const railDefs = [
  { id: 'rail-0', name: 'K01 · Ön kayıt', dims: [longW, 9, 1.8], tx: 0, ty: 80 + h - 8.5, tz: (d / 2 - 9 + explode), ry: 0, sx: 0, sz: -34 },
  { id: 'rail-1', name: 'K02 · Arka kayıt', dims: [longW, 9, 1.8], tx: 0, ty: 80 + h - 8.5, tz: -(d / 2 - 9 + explode), ry: 0, sx: 0, sz: -46 },
  { id: 'rail-2', name: 'K03 · Sol kayıt', dims: [shortW, 9, 1.8], tx: -(w / 2 - 9 + explode), ty: 80 + h - 8.5, tz: 0, ry: Math.PI / 2, sx: 76, sz: -22 },
  { id: 'rail-3', name: 'K04 · Sağ kayıt', dims: [shortW, 9, 1.8], tx: (w / 2 - 9 + explode), ty: 80 + h - 8.5, tz: 0, ry: Math.PI / 2, sx: 76, sz: -36 }
 ];
 railDefs.forEach((rd, idx) => {
  const startX = scatter ? rd.sx : rd.tx;
  const startY = scatter ? (80 + 4.5 + 16 + idx * 2) : rd.ty;
  const startZ = scatter ? rd.sz : rd.tz;
  const rail = box(startX, startY, startZ, rd.dims[0], rd.dims[1], rd.dims[2], wood, model, true);
  rail.rotation.set(0, scatter ? 0 : rd.ry, 0);
  P.addBody({
   id: rd.id,
   name: rd.name,
   mesh: rail,
   resting: !scatter,
   snapped: !scatter,
   target: { x: rd.tx, y: rd.ty, z: rd.tz, rx: 0, ry: rd.ry, rz: 0 },
   ghostDims: rd.dims
  });
 });

 // Phase 6+: Masif Tabla (P01)
 if(phase >= 6){
  const ty = 80 + h - 2;
  const startX = phase === 6 ? 12 : 0;
  const startY = phase === 6 ? (ty + 24) : ty;
  const startZ = phase === 6 ? 26 : 0;
  const topMesh = box(startX, startY, startZ, w, 4, d, wood, model, true);
  P.addBody({
   id: 'tabla',
   name: 'P01 · Masif Tabla',
   mesh: topMesh,
   resting: phase > 6,
   snapped: phase > 6,
   target: { x: 0, y: ty, z: 0, rx: 0, ry: 0, rz: 0 },
   ghostDims: [w, 4, d]
  });
 }

 // Phase 2: aktif delik noktasi isaretcisi
 if(phase === 2){
  drillMarker = box(0, 0, 0, 1.6, 1.6, 1.6, 0xff3d18, model);
 }
 updateSnapBadge();
}

function updateDynamicOverlays(){
 const [name, w, d, h] = job;
 if(phase < 2){
  const [n, l, b, t] = items[cut];
  const p = val('pos'), side = val('side');
  const end = p + (side - 2) * 1.5;
  mark.visible = phase === 1 && Number.isFinite(p) && p >= 0 && p <= l + 100;
  mark.scale.set(0.45, 0.35, b / 10 + 1.2);
  const localX = ((Number.isFinite(end) ? end + 1.5 : p) - (l + 100) / 2) / 10;
  mark.position.set(stock.position.x + localX, stock.position.y + t / 20 + 0.2, stock.position.z);
  if(phase === 1 && $('diagram')){
   $('diagram').textContent = Number.isFinite(end) && p >= 0 && p <= l + 100
    ? 'Net boy ' + end + ' mm · Kalan ' + (l + 97 - end) + ' mm (Kırmızı çizgiyi 3D sahnede de sürükleyebilirsin)'
    : 'İşareti ve iz yönünü ayarla veya kırmızı çizgiyi sürükle.';
  }
 }
 if(phase === 2 && drillMarker){
  const j = hole >> 2, front = j < 4;
  const side = front ? (j % 2 ? 1 : -1) : (j >= 6 ? 1 : -1);
  const dir = front ? (j >= 2 ? 1 : -1) : (j % 2 ? 1 : -1);
  const face = hole % 4 >= 2;
  let x = side * (w / 2 - 4), z = dir * (d / 2 - 4);
  if(front) x -= side * (face ? 4 : 9); else z -= dir * (face ? 4 : 9);
  drillMarker.position.set(x, 80 + h - 4 - (hole % 2 ? 7 : 2), z);
 }
 if(phase === 2 && $('diagram')){
  const face = hole % 4 >= 2, x = val('x'), y = val('y'), width = face ? 80 : 18, left = 73 - width / 2;
  let svg = '<rect x="' + left + '" y="10" width="' + width + '" height="90" fill="#be8753"/>';
  for(const t of [20, 70]) svg += '<circle cx="73" cy="' + (10 + t) + '" r="4" fill="' + (hole % 2 && t === 20 ? '#191914' : 'none') + '" stroke="#fff" stroke-dasharray="2 1"/>';
  if(x >= 0 && x <= width && y >= 0 && y <= 90) svg += '<circle cx="' + (left + x) + '" cy="' + (10 + y) + '" r="4" fill="#fc442e"/>';
  const depth = Math.max(0, Math.min(50, val('depth') || 0));
  $('diagram').innerHTML = '<svg viewBox="0 0 300 110">' + svg + '<g fill="#f5eedc" font-size="11"><text x="135" y="25">ÜSTTEN KESİT</text><rect x="135" y="40" width="150" height="36" fill="#be8753"/><rect x="135" y="50" width="' + depth * 3 + '" height="16" fill="#141c1c"/><text x="135" y="95">Derinlik ' + depth + ' mm</text></g></svg>';
 }
 if(phase === 4 && $('diagram')){
  const k = val('skew') || 0, a = w * 10 - 100, b = d * 10 - 100;
  $('diagram').textContent = 'AC ' + Math.hypot(a + k, b).toFixed(1) + ' mm  /  BD ' + Math.hypot(a - k, b).toFixed(1) + ' mm';
 }
 render();
}

function paint(forceRebuild){
 const key = num + ':' + phase + ':' + cut;
 if(forceRebuild || key !== lastBuiltKey){
  lastBuiltKey = key;
  buildBodies(false);
 }
 updateDynamicOverlays();
}

window.resetWorkshopParts = () => {
 buildBodies(true);
 updateDynamicOverlays();
 window.TALAS_PHYS.updateHud();
};

window.TALAS_PHYS.setMarkDragCb(worldX => {
 if(phase !== 1) return;
 const l = items[cut][1];
 const rawMm = Math.round((worldX - stock.position.x) * 10 + (l + 100) / 2);
 const clamped = Math.max(0, Math.min(l + 100, rawMm));
 const posEl = $('pos');
 if(posEl){ posEl.value = clamped; updateDynamicOverlays(); }
});

window.TALAS_PHYS.setSnapChangeCb(() => {
 updateSnapBadge();
});

function show(message = '', isOk = false){
 const rep = getCostReport();
 $('cash').textContent = rep ? ('Maliyet · ' + money(rep.totalCost) + ' (' + window.TALAS.maliyet.fmtM3(rep.grossM3) + ')') : '';
 $('step').textContent = stages[phase].toLocaleUpperCase('tr');
 $('count').textContent = phase === 1 ? cut + ' / 9' : phase === 2 ? hole + ' / 32' : phase + ' / 8';
 $('parts').innerHTML = stages.slice(0, 8).map((_, i) => '<i class="' + (phase > i ? 'done' : '') + '"></i>').join('');
 $('action').textContent = labels[phase];
 $('msg').textContent = message;
 $('msg').className = isOk ? 'is-ok' : '';

 let html = '';
 if(!phase){
  html = '<p>1 tabla, 4 ayak ve 4 kayıt hazırlayacaksın. 3D sahnedeki keresteyi fareyle tutup kaldırabilir, bırakınca yer çekimiyle tezgâha düşüşünü deneyebilirsin.</p>' +
   check('ppe', 'Göz ve işitme koruması, toz emişi hazır') +
   check('guard', 'Koruyucular ve makine ayarları kontrol edildi') +
   check('ref', 'Düz referans yüzü ve gönyeli başı işaretledim');
 }
 if(phase === 1){
  const [n, l, b, t] = items[cut];
  html = '<b>' + n + ' · ' + l + ' × ' + b + ' × ' + t + ' mm</b>' +
   '<p>Stok ' + (l + 100) + ' mm · Testere izi 3 mm · Net parça solda kalacak.</p>' +
   pair(field('pos', 'İşaret (mm)', l - 5), pick('side', 'İz konumu', ['Sol', 'Çizgi ortası', 'Sağ'])) +
   '<div id="diagram"></div>' +
   pick('square', 'Kesim açısı', ['45°', '90°', '60°']) +
   check('secure', 'Parça destekli, referans kenarı dayamada') +
   '<details class="hint-box"><summary>💡 Hızlı İpucu</summary>İşaret: <b>' + l + ' mm</b>, İz konumu: <b>Sağ</b> (fire tarafı), Açı: <b>90°</b>.</details>';
 }
 if(phase === 2){
  const face = hole % 4 >= 2;
  html = '<b>' + joints[hole >> 2] + ' · ' + (face ? 'Ayak iç yüzü' : 'Kayıt ucu') + ' · ' + (1 + hole % 2) + '. delik</b>' +
   '<p>Kavela Ø8 × 40 mm · Üstten 20 ve 70 mm · Eninde ortalı.</p>' +
   '<div id="diagram"></div>' +
   pair(field('x', 'Soldan (mm)', 0), field('y', 'Üstten (mm)', 0)) +
   pair(pick('bit', 'Ahşap ucu', ['Ø6', 'Ø8', 'Ø10']), field('depth', 'Stoper (mm)', 0)) +
   check('clamp', 'Parça ve dik delme kılavuzu sabitlendi') +
   '<details class="hint-box"><summary>💡 Hızlı İpucu</summary>Soldan: <b>' + (face ? '40' : '9') + ' mm</b> · Üstten: <b>' + (hole % 2 ? '70' : '20') + ' mm</b> · Uç: <b>Ø8</b> · Stoper: <b>' + (face ? '20' : '22') + ' mm</b>.</details>';
  if(hole >= 4 && hole % 4 === 0) html += '<button type="button" id="repeat" style="width:100%;margin-top:6px">Bu birleşime ilk şablonu aktar (+4 delik)</button>';
 }
 if(phase === 3){
  html = '<div class="snap-badge" id="snap-progress"></div>' +
   '<div class="btn-row"><button type="button" id="snap-all-btn">🧲 Tüm Parçaları Yerine Oturt</button></div>' +
   '<p>Parçaları fareyle tutup yeşil hedeflere sürükleyerek birleştir. Kavela 40 mm; iki kör deliğin toplam derinliğinden sonra ne kadar tutkal boşluğu kalır?</p>' +
   field('gap', 'Toplam boşluk (mm)', 0) +
   check('flush', 'Üst kenarları ve omuzlarda açıklık olmadığını kontrol ettim') +
   '<details class="hint-box"><summary>💡 Hızlı İpucu</summary>22 + 20 − 40 = <b>2 mm</b> tutkal payı.</details>';
 }
 if(phase === 4){
  html = '<p>Çerçeveyi düz zeminde prova et. İki çaprazı eşitle.</p><div id="diagram"></div>' +
   field('skew', 'Üst kenarın yana kaçıklığı (mm)', 6) +
   check('plane', 'Dört köşeyi gönye ile ve ayakları düzlemde kontrol ettim') +
   '<details class="hint-box"><summary>💡 Hızlı İpucu</summary>Kaçıklık <b>0 mm</b> olduğunda AC = BD çaprazları eşitlenir.</details>';
 }
 if(phase === 5){
  html = pick('glue', 'Tutkallama sırası', ['Tutkalı sür, sonra kuru prova yap', 'Prova parçalarını ayır, yüzleri temizle, tutkalla, sık ve gönyeyi doğrula']) +
   check('cure', 'Sıkma ve kür sürelerini simülasyonda tamamla');
 }
 if(phase === 6){
  html = '<div class="snap-badge" id="snap-progress"></div>' +
   '<div class="btn-row"><button type="button" id="snap-all-btn">🧲 Tablayı Çerçeveye Oturt</button></div>' +
   '<p>Masif tablayı 3D sahnede tutup çerçevenin üstüne bırak. Dört yanda eşit taşma payı bırak.</p>' +
   field('edge', 'Taşma (mm)', 0) +
   pick('fix', 'Bağlantı seçimi', ['Kayıtların tüm üst yüzünü tutkalla', 'Harekete izin veren sekiz biçimli tabla bağlantısı', 'Her köşeye sabit vida']) +
   check('hardware', 'Donanım yerleşimini ve vida boyunu kontrol ettim') +
   '<details class="hint-box"><summary>💡 Hızlı İpucu</summary>Taşma: <b>50 mm</b> · Bağlantı: <b>Sekiz biçimli tabla bağlantısı</b>.</details>';
 }
 if(phase >= 7){
  html = '<p>9 parça · 16 kavela · 32 delik · ' + attempts + ' düzeltme</p>' +
   '<p>Bitmiş masayı 360° inceleyebilir, parçaları tutup kaldırarak yer çekimiyle test edebilirsin.</p>';
 }

 $('controls').innerHTML = html;
 if($('repeat')){
  $('repeat').onclick = () => {
   pins.push(...pins.slice(0, 4));
   hole += 4;
   if(hole === 32) phase++;
   show('Dört delik aynı üst referansla aktarıldı.', true);
  };
 }
 if($('snap-all-btn')){
  $('snap-all-btn').onclick = () => {
   window.TALAS_PHYS.snapAll();
   updateSnapBadge();
  };
 }
 paint(false);
 updateSnapBadge();
}

$('controls').oninput = () => updateDynamicOverlays();

function fail(text){
 attempts++;
 $('msg').textContent = text;
 $('msg').className = '';
}

$('action').onclick = () => {
 const ok = id => $(id) && $(id).checked;
 let msg = '';
 if(phase === 0){
  if(!ok('ppe') || !ok('guard') || !ok('ref')) return fail('Koruma ve referans kontrolünü tamamla.');
  phase++;
 }else if(phase === 1){
  const len = items[cut][1], p = val('pos'), side = val('side');
  if(!ok('secure') || val('square') !== 1) return fail('Dik bir uç için parçayı destekle ve 90° ayarla.');
  if(!Number.isFinite(p + side)) return fail('Ölçü ve testere izinin tarafını seç.');
  if(p !== len || side !== 2) return fail('Kesim durduruldu. Net ölçüyü (' + len + ' mm) işaretle; testere izi sağdaki firede kalmalı.');
  cut++;
  if(cut === 9) phase++;
  msg = '✓ Net boy doğrulandı. Kesim tamamlandı.';
 }else if(phase === 2){
  const face = hole % 4 >= 2, x = val('x'), y = val('y'), depth = val('depth');
  if(!ok('clamp')) return fail('Delmeye başlamadan önce parçayı ve kılavuzu sabitle.');
  if(val('bit') !== 1) return fail('Uç çapını kavela çapıyla eşleştir (Ø8).');
  if(x !== (face ? 40 : 9)) return fail('Eni ikiye böl (Ayak: 40 mm, Kayıt: 9 mm).');
  if(y !== (hole % 2 ? 70 : 20)) return fail('Üst yüzeyi sıfır kabul et (20 ve 70 mm).');
  if(depth !== (face ? 20 : 22)) return fail('Stoperi kontrol et (Ayak: 20 mm, Kayıt: 22 mm).');
  pins.push({ x, y, depth }); hole++;
  if(hole === 32) phase++;
  msg = '✓ Delik ' + hole + ' tamamlandı.';
 }else if(phase === 3){
  const expectedGap = pins.length >= 3 ? (pins[0].depth + pins[2].depth - 40) : 2;
  if(val('gap') !== expectedGap || !ok('flush')) return fail('22 + 20 − 40 = 2 mm boşluğu ve omuz kontrolünü doğrula.');
  phase++;
 }else if(phase === 4){
  if(val('skew') !== 0 || !ok('plane')) return fail('Kaçıklığı 0 mm yapıp çaprazları eşitle ve düzlemi kontrol et.');
  phase++;
 }else if(phase === 5){
  if(val('glue') !== 1 || !ok('cure')) return fail('Önce kuru prova, sonra temizlik, tutkallama, sıkma ve gönye kontrolü.');
  phase++;
 }else if(phase === 6){
  if(val('edge') !== 50) return fail('Tabla taşması dört yanda 50 mm olmalıdır.');
  if(val('fix') !== 1 || !ok('hardware')) return fail('Harekete izin veren sekiz biçimli tabla bağlantısını seç ve onayla.');
  phase++;
 }else if(phase === 7){
  phase++; msg = '✓ Masa modeli ve maliyet özeti doğrulandı.';
 }else{
  num++; return setup();
 }
 show(msg, true);
};

setup();
view(1);
