window.TALAS = window.TALAS || {};

// TALAŞ Gerçek m³ Kereste & Proje Maliyet Motoru
// Tüm ölçüler mm; hacim m³ = (adet × boy × en × kalınlık) / 1.000.000.000
window.TALAS.maliyet = (function(){
 const KEY = 'talas.maliyet.1';

 const WOODS = {
  pine:  { id: 'pine',  name: 'Masif Çam',          defaultPrice: 22000, densityKgM3: 520 },
  birch: { id: 'birch', name: 'Masif Huş / Kayın',  defaultPrice: 34000, densityKgM3: 680 },
  oak:   { id: 'oak',   name: 'Masif Meşe',         defaultPrice: 58000, densityKgM3: 720 },
  dark:  { id: 'dark',  name: 'Masif Ceviz / Akasya', defaultPrice: 88000, densityKgM3: 660 }
 };

 let state = {
  prices: { pine: 22000, birch: 34000, oak: 58000, dark: 88000 }, // ₺ / m³
  wastePct: 15,        // Kesim & budak fire payı (%)
  finishPerM2: 180,    // Zımpara + tutkal + doğal yağ/cila sarfı (₺ / m²)
  defaultHwUnit: 18    // Donanım birim tahmini (₺ / kalem)
 };

 function load(){
  try{
   const raw = localStorage.getItem(KEY);
   if(raw){
    const p = JSON.parse(raw);
    if(p && p.prices){
     Object.keys(WOODS).forEach(k => {
      if(Number.isFinite(p.prices[k]) && p.prices[k] >= 0) state.prices[k] = Math.round(p.prices[k]);
     });
    }
    if(Number.isFinite(p.wastePct) && p.wastePct >= 0 && p.wastePct <= 60) state.wastePct = Math.round(p.wastePct);
    if(Number.isFinite(p.finishPerM2) && p.finishPerM2 >= 0) state.finishPerM2 = Math.round(p.finishPerM2);
   }
  }catch(_){}
  return getSettings();
 }

 function save(){
  try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(_){}
 }

 function getSettings(){
  return {
   prices: Object.assign({}, state.prices),
   wastePct: state.wastePct,
   finishPerM2: state.finishPerM2,
   defaultHwUnit: state.defaultHwUnit
  };
 }

 function setWoodPrice(woodId, pricePerM3){
  if(!WOODS[woodId] || !Number.isFinite(pricePerM3) || pricePerM3 < 0) return false;
  state.prices[woodId] = Math.round(pricePerM3);
  save();
  if(window.TALAS.profil) window.TALAS.profil.recordMilestone('costUsed', 'm³ kereste maliyet birimi güncellendi');
  return true;
 }

 function setWastePct(pct){
  if(!Number.isFinite(pct) || pct < 0 || pct > 60) return false;
  state.wastePct = Math.round(pct);
  save();
  return true;
 }

 function setFinishPerM2(val){
  if(!Number.isFinite(val) || val < 0) return false;
  state.finishPerM2 = Math.round(val);
  save();
  return true;
 }

 function getWoodPrice(woodId){
  return state.prices[woodId] !== undefined ? state.prices[woodId] : state.prices.pine;
 }

 // Parca listesinden kesin hacim (m³), agirlik (kg), yuzey alani (m²) ve maliyet (₺) hesaplar
 // parts: [{ kod, ad, adet, boy, en, kalinlik }] (mm)
 function calculate(parts, opts){
  const cfg = opts || {};
  const woodId = WOODS[cfg.woodMat] ? cfg.woodMat : 'pine';
  const unitPrice = Number.isFinite(cfg.pricePerM3) && cfg.pricePerM3 >= 0 ? cfg.pricePerM3 : getWoodPrice(woodId);
  const wastePct = Number.isFinite(cfg.wastePct) && cfg.wastePct >= 0 ? cfg.wastePct : state.wastePct;
  const hwCount = Number.isFinite(cfg.hardwareCost) ? null : (Array.isArray(cfg.hardware) ? cfg.hardware.length : (cfg.hardwareItems || 0));

  let netM3 = 0;
  let areaM2 = 0;
  const rows = (parts || []).map(p => {
   const adet = Math.max(0, Number(p.adet) || 0);
   const boy = Math.max(0, Number(p.boy) || 0);
   const en = Math.max(0, Number(p.en) || 0);
   const kal = Math.max(0, Number(p.kalinlik) || 0);
   const volM3 = (adet * boy * en * kal) / 1e9;
   const surfM2 = (adet * 2 * (boy * en + boy * kal + en * kal)) / 1e6;
   netM3 += volM3;
   areaM2 += surfM2;
   const grossPartM3 = volM3 * (1 + wastePct / 100);
   return {
    kod: p.kod || 'P01',
    ad: p.ad || 'Parça',
    adet, boy, en, kalinlik: kal,
    netM3: volM3,
    grossM3: grossPartM3,
    costTL: Math.round(grossPartM3 * unitPrice)
   };
  });

  const grossM3 = netM3 * (1 + wastePct / 100);
  const woodCost = Math.round(grossM3 * unitPrice);
  const finishCost = Math.round(areaM2 * state.finishPerM2);
  const hardwareCost = Number.isFinite(cfg.hardwareCost) ? Math.round(cfg.hardwareCost) : Math.round((hwCount || 0) * 65);
  const totalCost = woodCost + finishCost + hardwareCost;
  const weightKg = Number((netM3 * WOODS[woodId].densityKgM3).toFixed(1));

  return {
   woodId,
   woodName: WOODS[woodId].name,
   unitPrice,
   wastePct,
   netM3,
   grossM3,
   netDm3: Number((netM3 * 1000).toFixed(2)),
   grossDm3: Number((grossM3 * 1000).toFixed(2)),
   areaM2: Number(areaM2.toFixed(2)),
   weightKg,
   woodCost,
   finishCost,
   hardwareCost,
   totalCost,
   rows
  };
 }

 // 5 Ustalik Defteri modeli icin kesin mm parca listesi uretir
 function partsForTrack(trackId, row){
  if(!row) return [];
  if(trackId === 'raf'){
   const [_, s, l, k, n] = row;
   return [{ kod: 'P01', ad: 'Duvar rafı', adet: n, boy: l, en: 220, kalinlik: 20 }];
  }
  if(trackId === 'kutu'){
   const [_, t] = row;
   return [
    { kod: 'P01', ad: 'Ön / arka panel', adet: 2, boy: 220, en: 90, kalinlik: t },
    { kod: 'P02', ad: 'Yan panel', adet: 2, boy: 110, en: 90, kalinlik: t },
    { kod: 'P03', ad: 'Taban', adet: 1, boy: 220, en: 110, kalinlik: 6 }
   ];
  }
  if(trackId === 'cerceve'){
   const [_, w, h, t] = row;
   return [
    { kod: 'K01', ad: 'Yatay çıta (45°)', adet: 2, boy: w, en: t, kalinlik: 20 },
    { kod: 'K02', ad: 'Dikey çıta (45°)', adet: 2, boy: h, en: t, kalinlik: 20 }
   ];
  }
  if(trackId === 'cekmece'){
   const [_, w, r, t, n] = row;
   const frontW = Math.max(100, w - 2 * r - 2 * t);
   return [
    { kod: 'P01', ad: 'Ön / arka çekmece paneli', adet: n * 2, boy: frontW, en: 120, kalinlik: t },
    { kod: 'P02', ad: 'Yan çekmece paneli', adet: n * 2, boy: 450, en: 120, kalinlik: t },
    { kod: 'P03', ad: 'Taban paneli', adet: n, boy: frontW + 10, en: 440, kalinlik: 6 }
   ];
  }
  if(trackId === 'masa'){
   const [_, w, d, h, t, b, e] = row;
   const leg = h - t, lr = w - 2 * (e + b), sr = d - 2 * (e + b);
   return [
    { kod: 'P01', ad: 'Masa tablası', adet: 1, boy: w, en: d, kalinlik: t },
    { kod: 'A01', ad: 'Kare ayak', adet: 4, boy: leg, en: b, kalinlik: b },
    { kod: 'K01', ad: 'Uzun kayıt', adet: 2, boy: lr, en: 90, kalinlik: 18 },
    { kod: 'K02', ad: 'Kısa kayıt', adet: 2, boy: sr, en: 90, kalinlik: 18 }
   ];
  }
  return [];
 }

 function fmtTL(n){ return Math.round(n || 0).toLocaleString('tr-TR') + ' ₺'; }
 function fmtM3(v){ return (v || 0).toFixed(4).replace('.', ',') + ' m³'; }

 // Herhangi bir model sayfasina gomulebilen canli m³ Maliyet Karti (acik veya koyu tema)
 function renderCostCard(parts, opts){
  const cfg = opts || {};
  const res = calculate(parts, cfg);
  const darkTheme = !!cfg.dark;
  const uid = cfg.uid || 'cost';
  const woodOpts = Object.values(WOODS).map(w =>
   '<option value="'+w.id+'"'+(w.id === res.woodId ? ' selected' : '')+'>'+w.name+'</option>'
  ).join('');

  return '<div class="'+(darkTheme ? 'panel-block cost-card-dark' : 'cost-card-light')+'" data-cost-uid="'+uid+'">' +
   '<div class="line" style="justify-content:space-between;margin-bottom:8px">' +
    '<strong>💰 Malzeme Hacmi &amp; Maliyet (m³)</strong>' +
    '<b style="font-size:16px;color:'+(darkTheme ? '#6bf0a8' : '#14593c')+'" data-cost-total>'+fmtTL(res.totalCost)+'</b>' +
   '</div>' +
   '<div class="pair" style="margin-bottom:8px">' +
    '<label style="margin:0">Ahşap Türü<select data-cost-wood>'+woodOpts+'</select></label>' +
    '<label style="margin:0">Birim Fiyat (₺ / m³)<input type="number" min="0" step="500" data-cost-price value="'+res.unitPrice+'"></label>' +
   '</div>' +
   '<div class="pair" style="margin-bottom:8px">' +
    '<label style="margin:0">Kesim Firesi (%)<input type="number" min="0" max="60" step="1" data-cost-waste value="'+res.wastePct+'"></label>' +
    '<div class="cost-metric"><small>Net / Brüt Hacim</small><strong data-cost-vol>'+fmtM3(res.netM3)+' · '+fmtM3(res.grossM3)+'</strong></div>' +
   '</div>' +
   '<div class="cost-breakdown">' +
    '<span>🪵 Ahşap: <b data-cost-wood-tl>'+fmtTL(res.woodCost)+'</b></span>' +
    '<span>🔩 Donanım: <b data-cost-hw-tl>'+fmtTL(res.hardwareCost)+'</b></span>' +
    '<span>🧴 Zımpara/Yağ: <b data-cost-fin-tl>'+fmtTL(res.finishCost)+'</b></span>' +
    '<span>⚖️ ~<b data-cost-kg>'+res.weightKg+'</b> kg</span>' +
   '</div>' +
  '</div>';
 }

 function bindCostCard(rootEl, parts, opts, onWoodChange){
  if(!rootEl) return;
  const uid = (opts && opts.uid) || 'cost';
  const box = rootEl.querySelector('[data-cost-uid="'+uid+'"]');
  if(!box) return;
  const woodSel = box.querySelector('[data-cost-wood]');
  const priceInp = box.querySelector('[data-cost-price]');
  const wasteInp = box.querySelector('[data-cost-waste]');

  function recalc(fromWoodSelect){
   const wId = woodSel ? woodSel.value : 'pine';
   if(fromWoodSelect && priceInp){
    priceInp.value = getWoodPrice(wId);
   }
   const pVal = Number(priceInp ? priceInp.value : getWoodPrice(wId));
   const wPct = Number(wasteInp ? wasteInp.value : state.wastePct);
   if(Number.isFinite(pVal) && pVal >= 0) setWoodPrice(wId, pVal);
   if(Number.isFinite(wPct) && wPct >= 0 && wPct <= 60) setWastePct(wPct);
   const res = calculate(parts, Object.assign({}, opts, { woodMat: wId, pricePerM3: pVal, wastePct: wPct }));
   const setT = (sel, txt) => { const el = box.querySelector(sel); if(el) el.textContent = txt; };
   setT('[data-cost-total]', fmtTL(res.totalCost));
   setT('[data-cost-vol]', fmtM3(res.netM3) + ' · ' + fmtM3(res.grossM3));
   setT('[data-cost-wood-tl]', fmtTL(res.woodCost));
   setT('[data-cost-hw-tl]', fmtTL(res.hardwareCost));
   setT('[data-cost-fin-tl]', fmtTL(res.finishCost));
   setT('[data-cost-kg]', String(res.weightKg));
   if(fromWoodSelect && typeof onWoodChange === 'function') onWoodChange(wId, res);
  }

  if(woodSel) woodSel.addEventListener('change', () => recalc(true));
  if(priceInp) priceInp.addEventListener('input', () => recalc(false));
  if(wasteInp) wasteInp.addEventListener('input', () => recalc(false));
 }

 // Atolye Merkezi > m³ Fiyat & Hizli Hesaplayici sekmesi
 function renderHubPanel(){
  const s = getSettings();
  return '<div class="pdf-panel-grid">' +
   '<section class="bom-card" style="margin:0">' +
    '<div class="bom-top"><div><small>KERESTE BİRİM FİYATLARI</small><h3>Güncel m³ Fiyat Listesi (₺ / m³)</h3></div></div>' +
    '<p class="muted" style="margin:8px 0">Kendi kerestecinizin güncel m³ fiyatını girin; kütüphanedeki 12 mimari model ve tüm atölye projelerinin maliyetleri anında güncellenir.</p>' +
    '<div class="missing-grid">' +
     Object.values(WOODS).map(w =>
      '<label style="margin:0">'+w.name+' (₺ / m³)<input type="number" min="0" step="500" data-hub-wood-price="'+w.id+'" value="'+s.prices[w.id]+'"></label>'
     ).join('') +
    '</div>' +
    '<div class="missing-grid" style="margin-top:10px">' +
     '<label style="margin:0">Varsayılan Kesim Firesi (%)<input type="number" min="0" max="60" id="hub-waste-pct" value="'+s.wastePct+'"></label>' +
     '<label style="margin:0">Yüzey İşlem / Sarf (₺ / m²)<input type="number" min="0" step="20" id="hub-finish-m2" value="'+s.finishPerM2+'"></label>' +
    '</div>' +
   '</section>' +
   '<section class="bom-card" style="margin:0">' +
    '<div class="bom-top"><div><small>SERBEST PARÇA HESAPLAYICI</small><h3>Hızlı Kereste m³ &amp; Fiyat Hesabı</h3></div></div>' +
    '<div class="missing-grid" style="margin-top:10px">' +
     '<label style="margin:0">Boy (mm)<input type="number" id="qc-boy" value="1200" min="1"></label>' +
     '<label style="margin:0">En (mm)<input type="number" id="qc-en" value="650" min="1"></label>' +
     '<label style="margin:0">Kalınlık (mm)<input type="number" id="qc-kal" value="30" min="1"></label>' +
     '<label style="margin:0">Adet<input type="number" id="qc-adet" value="1" min="1"></label>' +
    '</div>' +
    '<label style="margin:10px 0">Ahşap Türü<select id="qc-wood">' +
     Object.values(WOODS).map(w => '<option value="'+w.id+'">'+w.name+' ('+fmtTL(s.prices[w.id])+'/m³)</option>').join('') +
    '</select></label>' +
    '<div id="qc-out" class="spec" style="margin-top:8px"></div>' +
   '</section>' +
  '</div>';
 }

 function bindHubPanel(rootEl){
  if(!rootEl) return;
  function updateQuickCalc(){
   const boy = Number((rootEl.querySelector('#qc-boy') || {}).value) || 0;
   const en = Number((rootEl.querySelector('#qc-en') || {}).value) || 0;
   const kal = Number((rootEl.querySelector('#qc-kal') || {}).value) || 0;
   const adet = Number((rootEl.querySelector('#qc-adet') || {}).value) || 0;
   const wId = (rootEl.querySelector('#qc-wood') || {}).value || 'pine';
   const res = calculate([{ kod: 'P01', ad: 'Parça', adet, boy, en, kalinlik: kal }], { woodMat: wId, hardwareCost: 0 });
   const out = rootEl.querySelector('#qc-out');
   if(out){
    out.innerHTML = 'Net: <strong>' + fmtM3(res.netM3) + '</strong> (' + res.netDm3 + ' dm³) · %' + res.wastePct + ' fireli: <strong>' + fmtM3(res.grossM3) + '</strong><br>' +
     'Kereste: <strong>' + fmtTL(res.woodCost) + '</strong> · Yüzey/Sarf: ' + fmtTL(res.finishCost) + ' · Ağırlık: ~' + res.weightKg + ' kg';
   }
  }
  rootEl.querySelectorAll('[data-hub-wood-price]').forEach(inp => {
   inp.addEventListener('input', () => {
    setWoodPrice(inp.dataset.hubWoodPrice, Number(inp.value));
    updateQuickCalc();
   });
  });
  const wInp = rootEl.querySelector('#hub-waste-pct');
  if(wInp) wInp.addEventListener('input', () => { setWastePct(Number(wInp.value)); updateQuickCalc(); });
  const fInp = rootEl.querySelector('#hub-finish-m2');
  if(fInp) fInp.addEventListener('input', () => { setFinishPerM2(Number(fInp.value)); updateQuickCalc(); });
  ['#qc-boy', '#qc-en', '#qc-kal', '#qc-adet', '#qc-wood'].forEach(sel => {
   const el = rootEl.querySelector(sel);
   if(el) el.addEventListener('input', updateQuickCalc);
   if(el && el.tagName === 'SELECT') el.addEventListener('change', updateQuickCalc);
  });
  updateQuickCalc();
 }

 load();

 return {
  KEY,
  WOODS,
  load,
  save,
  getSettings,
  getWoodPrice,
  setWoodPrice,
  setWastePct,
  setFinishPerM2,
  calculate,
  partsForTrack,
  fmtTL,
  fmtM3,
  renderCostCard,
  bindCostCard,
  renderHubPanel,
  bindHubPanel
 };
})();
