window.TALAS = window.TALAS || {};

// Kullanicinin elindeki ekipman profili (Ev/Temel Canta, Hobi Tezgahi, Tam Atolye veya ozel secim),
// dinamik marangozluk yonerge adaptoru ve calisma basi Malzeme & Sarf Listesi (BOM) motoru.
window.TALAS.ekipman = (function(){
 const KEY = 'talas.ekipman.1';

 const ALL_TOOLS = [
  { id: 'el_testeresi', name: 'El testeresi / gönye kutusu', group: 'temel' },
  { id: 'tornavida', name: 'Tornavida / akülü vidalama', group: 'temel' },
  { id: 'el_matkabi', name: 'El matkabı', group: 'temel' },
  { id: 'metre_gonye', name: 'Şerit metre ve marangoz gönyesi', group: 'temel' },
  { id: 'mengene', name: 'Mengene / işkence seti', group: 'hobi' },
  { id: 'delme_kilavuzu', name: 'Dik delme kılavuzu ve derinlik stoperi', group: 'hobi' },
  { id: 'daire_testere', name: 'El dairesel / gönye kesme testere', group: 'hobi' },
  { id: 'el_planyasi', name: 'El planyası', group: 'hobi' },
  { id: 'tezgah_testere', name: 'Tezgâh testere (paralel dayamalı)', group: 'atolye' },
  { id: 'kalinlik_planya', name: 'Yüzey / kalınlık planyası', group: 'atolye' },
  { id: 'dik_freze', name: 'Dik freze (kanal ve profil)', group: 'atolye' },
  { id: 'toz_emisi', name: 'Atölye toz emiş sistemi', group: 'atolye' }
 ];

 const PRESETS = {
  ev: {
   id: 'ev',
   name: 'Ev / Temel Çanta',
   desc: 'Sadece basit el testeresi, tornavida, el matkabı ve şerit metre/gönye.',
   tools: ['el_testeresi', 'tornavida', 'el_matkabi', 'metre_gonye'],
   timeFactor: 1.55
  },
  hobi: {
   id: 'hobi',
   name: 'Hobi Tezgâhı',
   desc: 'Daire/gönye testere, dik delme kılavuzu, el planyası ve mengene seti.',
   tools: ['el_testeresi', 'tornavida', 'el_matkabi', 'metre_gonye', 'mengene', 'delme_kilavuzu', 'daire_testere', 'el_planyasi'],
   timeFactor: 1.2
  },
  atolye: {
   id: 'atolye',
   name: 'Tam Marangoz Atölyesi',
   desc: 'Tezgâh testere, planya, dik freze, delme kılavuzu, mengene ve toz emişi.',
   tools: ALL_TOOLS.map(t => t.id),
   timeFactor: 1.0
  }
 };

 let state = {
  preset: 'hobi',
  owned: new Set(PRESETS.hobi.tools)
 };

 function load(){
  try{
   const raw = localStorage.getItem(KEY);
   if(!raw) return state;
   const parsed = JSON.parse(raw);
   if(parsed && Array.isArray(parsed.owned)){
    const valid = parsed.owned.filter(id => ALL_TOOLS.some(t => t.id === id));
    state.owned = new Set(valid);
    state.preset = PRESETS[parsed.preset] ? parsed.preset : 'ozel';
   }
  }catch(_){}
  return state;
 }

 function save(){
  try{
   localStorage.setItem(KEY, JSON.stringify({
    preset: state.preset,
    owned: Array.from(state.owned)
   }));
  }catch(_){}
 }

 function setPreset(presetId){
  const p = PRESETS[presetId];
  if(!p) return false;
  state.preset = p.id;
  state.owned = new Set(p.tools);
  save();
  return true;
 }

 function toggleTool(toolId){
  if(!ALL_TOOLS.some(t => t.id === toolId)) return false;
  if(state.owned.has(toolId)) state.owned.delete(toolId);
  else state.owned.add(toolId);
  // Hazir profillerden biriyle eslesiyor mu kontrol et
  const matched = Object.values(PRESETS).find(p =>
   p.tools.length === state.owned.size && p.tools.every(id => state.owned.has(id))
  );
  state.preset = matched ? matched.id : 'ozel';
  save();
  return state.owned.has(toolId);
 }

 function has(toolId){ return state.owned.has(toolId); }
 function hasAny(ids){ return ids.some(id => state.owned.has(id)); }
 function getPreset(){ return state.preset; }
 function getOwnedList(){ return Array.from(state.owned); }

 function getTimeFactor(){
  if(has('tezgah_testere') && has('kalinlik_planya')) return 1.0;
  if(has('daire_testere') || has('tezgah_testere')) return 1.2;
  return 1.55;
 }

 function getProfileSummary(){
  if(PRESETS[state.preset]) return PRESETS[state.preset].name + ' (' + state.owned.size + ' alet)';
  return 'Özel Atölye (' + state.owned.size + ' alet)';
 }

 // Kullanicinin elindeki ekipmana gore dinamik kesim, yuzey, birlestirme ve guvenlik yonergeleri uretir
 function adaptGuidance(trackId, opts){
  const options = opts || {};
  const hasPowerSaw = hasAny(['tezgah_testere', 'daire_testere']);
  const hasAnySaw = hasPowerSaw || has('el_testeresi');
  const hasPlaner = hasAny(['kalinlik_planya', 'el_planyasi']);
  const hasRouter = has('dik_freze');
  const hasDrillJig = has('delme_kilavuzu');
  const hasClamp = has('mengene');
  const notes = [];

  // 1) Kesim stratejisi
  if(has('tezgah_testere')){
   notes.push({ kind: 'ok', title: 'Kesim Yöntemi (Tezgâh Testere)', text: 'Paralel dayama ve yarma kamasıyla seri net kesim yap; testere izini (3–4 mm) fire tarafında bırak.' });
  }else if(has('daire_testere')){
   notes.push({ kind: 'ok', title: 'Kesim Yöntemi (Daire / Gönye Testere)', text: 'Kılavuz çıta veya gönye kesme makinesiyle 90°/45° kesim yap; parçayı her iki yandan destekle.' });
  }else if(has('el_testeresi')){
   notes.push({ kind: 'warn', title: 'Ev Ekipmanı · El Testeresi Uyarlaması', text: 'Büyük makine yok: Gönye kesim kutusu ile 1–2 mm zımpara payı bırakarak kes, sonra takozlu zımparayla çizgiye düzle. Çoklu seride (3+ parça) yapı marketten net ebatta kestirmek hız ve gönye kazandırır.' });
  }else{
   notes.push({ kind: 'err', title: 'Testere Yok · Hazır Kesim Gerekli', text: 'Elinde testere işaretli değil: Aşağıdaki Malzeme Listesindeki net ölçüleri yapı market veya marangoz kesim merkezine verip hazır kestirerek montaj aşamasına geç.' });
  }

  // 2) Yuzey / referans hazirligi
  if(!hasPlaner){
   notes.push({ kind: 'info', title: 'Planya Yok · Hazır Yüzeyli Malzeme', text: 'Planya bulunmadığı için 4 yüzü rendelenmiş (S4S) lamine kereste, huş kontrplak veya hazır MDF panel seç; planyalama adımını atla.' });
  }

  // 3) Delme / kavela / birlestirme
  if(trackId === 'kutu' || trackId === 'masa' || trackId === 'pdf_raf'){
   if(!hasDrillJig){
    notes.push({
     kind: 'warn',
     title: 'Dik Delme Kılavuzu Yok · Alternatif Birleştirme',
     text: 'Kör kavela deliklerini çıplak el matkabıyla açmak eksen kaçmasına yol açar. Matkap ucuna derinlik bandı sar ve gönyeyi kılavuz tut; ya da kavela yerine ön delikli (pilot delikli) havşa vida / gizli köşebent kullan.'
    });
   }
  }

  // 4) Freze ve gecmeli/kanalli isler
  if((trackId === 'cekmece' || trackId === 'masa' || options.shelfMount === 'gecmeli') && !hasRouter){
   notes.push({
    kind: 'warn',
    title: 'Dik Freze Yok · Kanalsız Alternatif',
    text: options.shelfMount === 'gecmeli'
     ? 'Geçmeli raf kanalı için dik freze gerekiyor. Elinde freze yoksa raf yerleşimini "Yan panellerin arasında" moduna alıp kavela, çıta desteği veya yan vidalamayla birleştir.'
     : 'Çekmece taban kanalı için freze yoksa taban kontraplağını kutunun altından tutkalla + küçük çivi/vida ile çakarak (bindirme taban) kolayca çözebilirsin.'
   });
  }

  // 5) Mengene / sabitleme
  if(!hasClamp){
   notes.push({ kind: 'warn', title: 'Mengene Yok · Sabitleme Alternatifi', text: 'Tutkallı sıkma için işkence/mengene yoksa ön delikli vida bağlantısıyla parçaları çekip hizala veya kaymaz mat + ağırlık kullan.' });
  }

  return {
   hasPowerSaw,
   hasAnySaw,
   hasPlaner,
   hasRouter,
   hasDrillJig,
   hasClamp,
   timeFactor: getTimeFactor(),
   notes
  };
 }

 // Her model ve PDF projesi icin calisma basi Malzeme, Donanim ve Sarf Listesi (BOM) uretir
 function buildBom(trackId, row, opts){
  const g = adaptGuidance(trackId, opts);
  const cutNote = g.hasPowerSaw ? 'Kesime hazır stok' : (g.hasAnySaw ? 'El kesimi + zımpara paylı' : 'Yapı markette NET kestir');
  const surfaceNote = g.hasPlaner ? 'Ham veya yarı işlenmiş kereste' : '4 yüzü düzlenmiş (S4S) / lamineli panel';
  const stock = [];
  const hardware = [];
  const consumables = ['Ahşap tutkalı (D3 / PVA)', 'Zımpara kâğıdı (120 · 180 · 240 kum)', 'Kurşun kalem (0,5 mm) veya markalama bıçağı'];
  const ppe = ['Koruyucu gözlük', 'Toz maskesi' + (g.hasPowerSaw ? ' + kulaklık' : '')];

  if(trackId === 'raf'){
   const [_, s, l, k, n] = row;
   stock.push({ kod: 'P01', item: 'Raf stoğu (' + surfaceNote + ')', spec: g.hasAnySaw ? (s + ' × 220 × 20 mm') : (n + '× ' + l + ' × 220 × 20 mm NET'), note: cutNote + ' · İz ' + k + ' mm' });
   hardware.push({ kod: 'G01', item: 'Duvar L-konsolu', spec: (n * 2) + ' adet', note: 'Dübel + vida' });
  }else if(trackId === 'kutu'){
   const [_, t, l, a, p, n] = row;
   stock.push({ kod: 'P01', item: 'Kutu panelleri (' + surfaceNote + ')', spec: t + ' mm kalınlık · en 90 mm', note: cutNote });
   hardware.push({ kod: 'D01', item: g.hasDrillJig ? 'Yivli kavela' : 'Kavela / 3,5×35 vida', spec: n + '× Ø8×' + l + ' mm', note: '+' + p + ' mm pay' });
  }else if(trackId === 'cerceve'){
   const [_, w, h, t] = row;
   stock.push({ kod: 'K01', item: 'Çerçeve çıtası (45°)', spec: '2×' + w + ' + 2×' + h + ' · en ' + t + ' mm', note: '+%15 fire payı' });
   hardware.push({ kod: 'D01', item: 'Köşe birleştirme + askı', spec: '4 köşe · 1 askı', note: 'Tutkal / V-zımba' });
  }else if(trackId === 'cekmece'){
   const [_, w, r, t, n] = row;
   const frontW = w - 2 * r - 2 * t;
   stock.push({ kod: 'P01', item: 'Ön / arka parça', spec: (n * 2) + '× ' + frontW + ' × 120 × ' + t + ' mm', note: cutNote });
   stock.push({ kod: 'P02', item: 'Yan paneller', spec: (n * 2) + '× 450 × 120 × ' + t + ' mm', note: g.hasRouter ? 'Freze kanalı' : 'Bindirme taban' });
   hardware.push({ kod: 'D01', item: 'Ray (örnek ' + r + ' mm)', spec: n + ' çift', note: 'Kataloğu doğrula' });
   hardware.push({ kod: 'D02', item: 'Kulp & vida', spec: n + ' kulp', note: 'Uygun boy' });
  }else if(trackId === 'masa'){
   const [_, w, d, h, t, b, e] = row;
   const leg = h - t, lr = w - 2 * (e + b), sr = d - 2 * (e + b);
   stock.push({ kod: 'P01', item: 'Masa tablası', spec: '1× ' + w + ' × ' + d + ' × ' + t + ' mm', note: surfaceNote });
   stock.push({ kod: 'A01', item: 'Kare ayak', spec: '4× ' + leg + ' × ' + b + ' × ' + b + ' mm', note: cutNote });
   stock.push({ kod: 'K01', item: 'Uzun kayıt', spec: '2× ' + lr + ' × 90 × 18 mm', note: cutNote });
   stock.push({ kod: 'K02', item: 'Kısa kayıt', spec: '2× ' + sr + ' × 90 × 18 mm', note: cutNote });
   hardware.push({ kod: 'D01', item: g.hasDrillJig ? 'Kavela Ø8×40' : 'Kavela / cep vidası', spec: '16 adet', note: 'Merkez ' + (b / 2) + ' mm' });
   hardware.push({ kod: 'D02', item: 'Sekiz tabla bağlantısı', spec: '8 adet', note: 'Hareket paylı' });
  }else if(trackId === 'pdf_raf' && opts && opts.model){
   const M = opts.model.measurements;
   const kal = M.panel_kalinlik.value, boy = M.dis_boy.value, der = M.derinlik.value, rn = M.raf_net_en.value, n = M.raf_adet.value || 3;
   stock.push({ kod: 'P01', item: 'Yan panel (' + surfaceNote + ')', spec: '2× ' + (boy || '?') + ' × ' + (der || '?') + ' × ' + (kal || '?') + ' mm', note: cutNote });
   stock.push({ kod: 'P02', item: 'Raf tablası', spec: n + '× ' + (rn || 'Bilinmiyor') + ' × ' + (der || '?') + ' × ' + (kal || '?') + ' mm', note: opts.model.shelfMount === 'gecmeli' ? 'Geçmeli' : 'Arada' });
   (opts.model.hardwareList || []).forEach((hw, idx) => {
    const c = /sabitleme|braket/i.test(hw.ad) ? 'G01' : ('D0' + (idx + 1));
    hardware.push({ kod: c, item: hw.ad + ' (' + hw.kod + ')', spec: (hw.bomAdet || hw.kullanilanAdet || '?') + '×' + (hw.cap ? ' ' + hw.cap : '') + (hw.boy ? '×' + hw.boy : ''), note: 'Belge' });
   });
   consumables.push('Kenar bandı (' + (boy && rn ? ((2 * boy + n * rn) / 1000).toFixed(1) : '?') + ' m)');
  }

  return { guidance: g, stock, hardware, consumables, ppe };
 }

 function renderBomAndEquipBlock(trackId, row, opts){
  const bom = buildBom(trackId, row, opts);
  const bdg = kod => (window.TALAS.kodlama && kod ? window.TALAS.kodlama.badge(kod) : '');
  const presetsHtml = Object.values(PRESETS).map(p =>
   '<button type="button" class="btn-sm eq-preset-btn'+(state.preset === p.id ? ' go' : '')+'" data-eq-preset="'+p.id+'">'+p.name+'</button>'
  ).join('');

  return '<section class="bom-card" aria-label="Malzeme listesi ve ekipman profili">' +
   '<div class="bom-top">' +
    '<div><small>MALZEME &amp; EKİPMAN</small><h3>Malzeme Listesi · '+getProfileSummary()+'</h3></div>' +
    '<div class="line">' +
     presetsHtml +
     '<button type="button" class="btn-sm" data-open-eq-modal="1">⚙ ('+state.owned.size+')</button>' +
    '</div>' +
   '</div>' +
   (window.TALAS.kodlama ? window.TALAS.kodlama.legendHtml() : '') +
   '<div class="bom-cols">' +
    '<div><h4>Parçalar</h4><ul class="bom-list">' +
     bom.stock.map(s => '<li><label class="chk"><input type="checkbox"> <span>'+bdg(s.kod)+'<strong>'+s.item+':</strong> '+s.spec+' <small>('+s.note+')</small></span></label></li>').join('') +
    '</ul></div>' +
    '<div><h4>Donanım &amp; KKD</h4><ul class="bom-list">' +
     bom.hardware.map(h => '<li><label class="chk"><input type="checkbox"> <span>'+bdg(h.kod)+'<strong>'+h.item+':</strong> '+h.spec+'</span></label></li>').join('') +
     '<li><label class="chk"><input type="checkbox"> <span><strong>KKD:</strong> '+bom.ppe.join(' · ')+'</span></label></li>' +
    '</ul></div>' +
   '</div>' +
   '<details class="bom-details" open><summary>Ekipmana Göre Yönergeler ('+bom.guidance.notes.length+')</summary>' +
    '<div class="eq-notes">' +
     bom.guidance.notes.map(n => '<div class="eq-note eq-'+n.kind+'"><strong>'+n.title+':</strong> '+n.text+'</div>').join('') +
    '</div>' +
   '</details>' +
  '</section>';
 }

 function renderInlinePanel(){
  return '<section class="bom-card" style="margin-top:12px">' +
   '<div class="bom-top">' +
    '<div><small>ATÖLYEM · AKTİF PROFİL</small><h3>'+getProfileSummary()+' ('+state.owned.size+' ekipman)</h3></div>' +
    '<div class="line">' +
     Object.values(PRESETS).map(p =>
      '<button type="button" class="btn-sm'+(state.preset===p.id?' go':'')+'" data-inline-preset="'+p.id+'">'+p.name+'</button>'
     ).join('') +
    '</div>' +
   '</div>' +
   '<div class="eq-check-grid" style="margin-top:12px">' +
    ALL_TOOLS.map(t =>
     '<label class="chk" style="background:#f6f4ea;padding:8px 10px;border-radius:6px;border:1px solid #d5d9cc"><input type="checkbox" data-inline-tool="'+t.id+'"'+(state.owned.has(t.id)?' checked':'')+'> <span>'+t.name+'</span></label>'
    ).join('') +
   '</div>' +
  '</section>';
 }

 function bindInlinePanel(rootEl, onChange){
  if(!rootEl) return;
  rootEl.querySelectorAll('[data-inline-preset]').forEach(b => {
   b.addEventListener('click', () => { setPreset(b.dataset.inlinePreset); if(window.TALAS.ses) window.TALAS.ses.play('tick'); if(onChange) onChange(); });
  });
  rootEl.querySelectorAll('[data-inline-tool]').forEach(chk => {
   chk.addEventListener('change', () => { toggleTool(chk.dataset.inlineTool); if(window.TALAS.ses) window.TALAS.ses.play('tick'); if(onChange) onChange(); });
  });
 }

 function renderModalBody(){
  return '<h3>Atölyem · Elimdeki Ekipmanlar</h3>' +
   '<p class="muted">Sahip olduğun cihazları seç; malzeme kesim listesi, birleştirme yönergeleri ve tahmini süreler ekipmanına göre otomatik uyarlansın.</p>' +
   '<div class="line" style="margin:10px 0">' +
    Object.values(PRESETS).map(p =>
     '<button type="button" class="btn-sm'+(state.preset===p.id?' btn-primary':'')+'" data-modal-preset="'+p.id+'">'+p.name+'</button>'
    ).join('') +
   '</div>' +
   '<div class="eq-check-grid">' +
    ALL_TOOLS.map(t =>
     '<label class="chk"><input type="checkbox" data-modal-tool="'+t.id+'"'+(state.owned.has(t.id)?' checked':'')+'> '+t.name+'</label>'
    ).join('') +
   '</div>' +
   '<div class="line" style="margin-top:14px"><button type="button" class="btn-primary" id="eq-modal-close">Kaydet ve Uygula</button></div>';
 }

 function bindBlock(rootEl, onChange){
  if(!rootEl) return;
  rootEl.querySelectorAll('[data-eq-preset]').forEach(btn => {
   btn.addEventListener('click', () => {
    setPreset(btn.dataset.eqPreset);
    if(window.TALAS.ses) window.TALAS.ses.play('tick');
    if(typeof onChange === 'function') onChange();
   });
  });
  rootEl.querySelectorAll('[data-open-eq-modal]').forEach(btn => {
   btn.addEventListener('click', () => openModal(onChange));
  });
 }

 function openModal(onChange){
  const dlg = document.getElementById('equip-dialog');
  if(!dlg) return;
  function paintDlg(){
   dlg.innerHTML = renderModalBody();
   dlg.querySelectorAll('[data-modal-preset]').forEach(b => {
    b.addEventListener('click', () => { setPreset(b.dataset.modalPreset); paintDlg(); if(onChange) onChange(); });
   });
   dlg.querySelectorAll('[data-modal-tool]').forEach(chk => {
    chk.addEventListener('change', () => { toggleTool(chk.dataset.modalTool); paintDlg(); if(onChange) onChange(); });
   });
   const closeBtn = dlg.querySelector('#eq-modal-close');
   if(closeBtn) closeBtn.addEventListener('click', () => { dlg.close(); if(onChange) onChange(); });
  }
  paintDlg();
  if(typeof dlg.showModal === 'function') dlg.showModal();
 }

 load();

 return {
  KEY,
  ALL_TOOLS,
  PRESETS,
  load,
  save,
  setPreset,
  toggleTool,
  has,
  hasAny,
  getPreset,
  getOwnedList,
  getTimeFactor,
  getProfileSummary,
  adaptGuidance,
  buildBom,
  renderBomAndEquipBlock,
  renderInlinePanel,
  bindInlinePanel,
  bindBlock,
  openModal
 };
})();
