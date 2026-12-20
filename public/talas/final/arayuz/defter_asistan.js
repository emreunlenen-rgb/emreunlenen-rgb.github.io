window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ · Ustanın Defteri · 5 Adımlı Kişisel Mobilya Tasarım Asistanı
// - İlk açılışta tamamen boştur (otomatik tezgâh/raf/kanepe yüklemez).
// - Dosya adından tahmin yapmaz; canlı sitede 127.0.0.1:8787'ye otomatik bağlanmaz.
// - Geliştirici/test jargonu içermez; adım dönüşlerinde kullanıcı ölçülerini korur.
window.TALAS.final.defterAsistan = (function(){
 'use strict';

 const STYLE_ID = 'talas-defter-asistan-css';
 const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
 const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
 const KERF_MM = 3;

 const PRODUCT_TYPES = [
  { id: 'iki_yanli_raf', label: 'İki yanlı raf / Kitaplık', needsShelfCount: true, needsClearance: true, hint: 'İki yan panel arasına oturan raflar için net raf boyu otomatik hesaplanır.' },
  { id: 'duvar_rafi', label: 'Duvar rafı', needsShelfCount: false, needsClearance: false, hint: 'Tek veya çoklu duvar rafı; dış genişlik doğrudan raf net boyudur.' },
  { id: 'masa', label: 'Masa / Tezgâh', needsShelfCount: false, needsClearance: false, hint: 'Üst tabla, dört ayak ve kayıtlar için net ölçüleri planlar.' },
  { id: 'sehpa', label: 'Sehpa', needsShelfCount: false, needsClearance: false, hint: 'Kompakt üst tabla ve ayak/kayıt listesi oluşturur.' },
  { id: 'tabure', label: 'Tabure / Sandalye', needsShelfCount: false, needsClearance: false, hint: 'Oturak, ayaklar ve ara kayıtlar; açılı uçlar belirsizse 90° bırakılır.' },
  { id: 'dolap', label: 'Dolap / Kutu', needsShelfCount: true, needsClearance: true, hint: 'Üst, alt, iki yan ve ara raflar; görünmeyen arkalık belirsiz bırakılır.' },
  { id: 'serbest', label: 'Serbest mobilya (elle parça gir)', needsShelfCount: false, needsClearance: false, hint: 'Özel tasarımlar için kendi parça listeni doğrudan oluştur.' }
 ];

 const WOOD_PALETTE = {
  pine: { name: 'Çam', fill: '#e5be7e', side: '#c89852', dark: '#9c7134' },
  oak: { name: 'Meşe', fill: '#cfa063', side: '#ab7c41', dark: '#7c5627' },
  birch: { name: 'Huş', fill: '#efe1c2', side: '#d2be96', dark: '#a9946b' },
  dark: { name: 'Ceviz', fill: '#8a5b3b', side: '#664026', dark: '#462a17' }
 };

 function esc(v){
  return String(v === null || v === undefined ? '' : v)
   .replace(/&/g, '&amp;')
   .replace(/</g, '&lt;')
   .replace(/>/g, '&gt;')
   .replace(/"/g, '&quot;')
   .replace(/'/g, '&#39;');
 }

 function parseNum(raw){
  if(raw === null || raw === undefined || String(raw).trim() === '') return null;
  const s = String(raw).trim().replace(/\s+/g, '').replace(',', '.');
  if(!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
 }

 function fmtMm(v){
  if(v === null || v === undefined || !Number.isFinite(Number(v))) return 'Belirsiz';
  const n = Number(v);
  return (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(1))).replace('.', ',')) + ' mm';
 }

 function ensureStyles(){
  if(typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const st = document.createElement('style');
  st.id = STYLE_ID;
  st.textContent = [
   '.da-wrap{max-width:1120px;margin:0 auto;display:flex;flex-direction:column;gap:14px}',
   '.da-head{background:#193830;color:#f7f4ea;border-radius:14px;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}',
   '.da-head h1{margin:2px 0 0;font-size:clamp(22px,3vw,30px);color:#fff}',
   '.da-head p{margin:4px 0 0;color:#d6e4dc;font-size:13.5px}',
   '.da-head-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
   '.da-head-actions select{width:auto;min-width:170px;margin:0;padding:8px 10px;background:#24483e;color:#fff;border:1px solid #4c7366;font-size:13px}',
   '.da-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}',
   '.da-step-btn{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;border:1.5px solid #c2c8b9;background:#fffdf5;color:#193830;text-align:left;font-weight:700;font-size:13px}',
   '.da-step-btn.is-active{background:#193830;color:#fff;border-color:#193830}',
   '.da-step-btn.is-done{border-color:#2e7d5b;background:#eaf4ee}',
   '.da-step-num{width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#e5e9dc;color:#193830;font:bold 12px monospace;flex-shrink:0}',
   '.da-step-btn.is-active .da-step-num{background:#f5bc55;color:#15251e}',
   '.da-step-btn.is-done .da-step-num{background:#2e7d5b;color:#fff}',
   '.da-card{background:#fffdf5;border:1px solid #c2c8b9;border-radius:12px;padding:18px;display:flex;flex-direction:column;gap:14px}',
   '.da-grid-2{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:16px;align-items:start}',
   '.da-drop{border:2px dashed #8da397;border-radius:12px;padding:20px;background:#f7f5ec;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px}',
   '.da-preview-img{max-width:100%;max-height:290px;object-fit:contain;border-radius:10px;border:1px solid #c2c8b9;background:#ece9de;display:block;margin:0 auto}',
   '.da-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
   '.da-field{display:flex;flex-direction:column;gap:4px;background:#f7f5ec;border:1px solid #d4d9cc;border-radius:8px;padding:9px 11px}',
   '.da-field label{margin:0;font-size:13px;font-weight:700;color:#193830;display:flex;justify-content:space-between;gap:6px}',
   '.da-field input,.da-field select{margin:0;padding:8px 10px;background:#fff;border:1px solid #96a89e;border-radius:6px;font:600 14.5px ui-monospace,Consolas,monospace}',
   '.da-field input.is-invalid{border-color:#b53a1d;background:#fff3ef}',
   '.da-err{color:#9b2810;font-size:12.5px;font-weight:600}',
   '.da-banner{padding:11px 14px;border-radius:9px;font-size:13.5px;border-left:4px solid #2e7d5b;background:#eaf4ee;color:#16382b}',
   '.da-banner.is-warn{border-left-color:#c98a1e;background:#fdf4df;color:#5a3804}',
   '.da-banner.is-err{border-left-color:#b53a1d;background:#fdebe5;color:#6c1b09}',
   '.da-schematic{width:100%;height:auto;background:#162520;border:1px solid #355046;border-radius:10px;display:block}',
   '.da-conflict{background:#fdf3dc;border:2px solid #c98a1e;border-radius:10px;padding:13px 15px;display:flex;flex-direction:column;gap:10px}',
   '.da-tbl-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}',
   '.da-tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:660px}',
   '.da-tbl th,.da-tbl td{padding:7px 6px;border-bottom:1px solid #d5dacd;text-align:left;vertical-align:middle}',
   '.da-tbl th{background:#ece9dd;font:700 11.5px monospace;color:#193830}',
   '.da-tbl input,.da-tbl select{margin:0;padding:5px 7px;font-size:12.5px;min-width:56px}',
   '.da-footer-nav{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:10px;border-top:1px solid #d5dacd}',
   '.da-pill{display:inline-block;padding:2px 8px;border-radius:99px;font:700 11px monospace;background:#e4eae2;color:#193830}',
   '.da-pill.is-user{background:#d9e9f7;color:#14436e}',
   '.da-pill.is-calc{background:#e7e3f5;color:#3d2473}',
   '.da-pill.is-doc{background:#d7ecdf;color:#144d33}',
   '.da-pill.is-miss{background:#f7d4cb;color:#8a230b}',
   '.da-watermark{border:2px dashed #a32c19;background:#fff4f0;color:#8a1f0b;padding:8px 12px;border-radius:8px;font:700 13px monospace;text-align:center}',
   '@media(max-width:860px){.da-steps{grid-template-columns:repeat(2,minmax(0,1fr))}.da-grid-2,.da-form-grid{grid-template-columns:1fr}}',
   '@media(max-width:480px){.da-steps{grid-template-columns:1fr}.da-card{padding:13px}.da-head{padding:13px 14px}}'
  ].join('\n');
  document.head.appendChild(st);
 }

 // Saf, test edilebilir ölçü -> parça hesap motoru
 // Kural: Yalnız iki yanlı raf / dolap için (dış genişlik − 2×kalınlık − boşluk) uygulanır.
 function computeDerivedParts(state){
  const d = state.dims || {};
  const W = parseNum(d.width);
  const H = parseNum(d.height);
  const D = parseNum(d.depth);
  const T = parseNum(d.thickness);
  const clr = parseNum(d.clearance);
  const shelfCount = Math.max(1, Math.min(12, Math.round(Number(d.shelfCount) || 2)));
  const type = state.productType || 'iki_yanli_raf';

  const errors = [];
  const warnings = [];
  const checkPos = (val, raw, label, minV, maxV) => {
   if(raw === '' || raw === null || raw === undefined) return null;
   if(Number.isNaN(val)) { errors.push(label + ' sayısal olmalıdır.'); return null; }
   if(val <= 0) { errors.push(label + ' sıfırdan büyük olmalıdır.'); return null; }
   if(val < minV || val > maxV) { errors.push(label + ' ' + minV + '–' + maxV + ' mm aralığında olmalıdır.'); return null; }
   return val;
  };

  const vW = checkPos(W, d.width, 'Dış genişlik', 100, 4000);
  const vH = checkPos(H, d.height, 'Yükseklik', 40, 3200);
  const vD = checkPos(D, d.depth, 'Derinlik', 60, 1600);
  const vT = checkPos(T, d.thickness, 'Malzeme kalınlığı', 4, 120);
  let vClr = 0;
  if(d.clearance !== '' && d.clearance !== null && d.clearance !== undefined){
   if(Number.isNaN(clr) || clr < 0 || clr > 50){
    errors.push('Birleşim boşluğu 0–50 mm arasında olmalıdır.');
   }else{
    vClr = clr;
   }
  }

  if((type === 'iki_yanli_raf' || type === 'dolap') && vW !== null && vT !== null){
   const innerW = vW - 2 * vT - vClr;
   if(innerW <= 20){
    errors.push('İki yan kalınlığı toplamı dış genişliği aşıyor (' + vW + ' − 2×' + vT + ' − ' + vClr + ' = ' + innerW + ' mm).');
   }
  }

  if(type === 'serbest'){
   return {
    parts: Array.isArray(state.customParts) ? state.customParts : [],
    errors,
    warnings,
    derived: {},
    representative: true
   };
  }

  const parts = [];
  const derived = {};

  if(type === 'iki_yanli_raf'){
   const innerW = (vW !== null && vT !== null) ? Number((vW - 2 * vT - vClr).toFixed(2)) : null;
   derived.raf_net_en = innerW;
   parts.push({
    id: 'P01', name: 'Yan panel', qty: 2,
    length: vH, width: vD, thickness: vT,
    angleL: '90°', angleR: '90°', joint: 'Kavela / Vida (doğrulanmadı)', holes: 'Belirsiz',
    tip: 'İki yan paneli aynı ayarla kes ki raflar gönyede otursun.'
   });
   parts.push({
    id: 'P02', name: 'Ara raf', qty: shelfCount,
    length: innerW, width: vD, thickness: vT,
    angleL: '90°', angleR: '90°', joint: 'Yan paneller arası', holes: 'Belirsiz',
    tip: 'Net raf boyu = ' + (vW !== null ? vW : '?') + ' − 2×' + (vT !== null ? vT : '?') + (vClr ? (' − ' + vClr) : '') + ' mm.'
   });
   warnings.push('Arkalık paneli ve duvar askı donanımı doğrulanmadı — gerekiyorsa elle ekle.');
  }else if(type === 'duvar_rafi'){
   parts.push({
    id: 'P01', name: 'Raf tablası', qty: 1,
    length: vW, width: vD, thickness: vT,
    angleL: '90°', angleR: '90°', joint: 'Duvar konsolu / gizli pim', holes: 'Belirsiz',
    tip: 'Duvar tipine uygun dübel ve konsol seçimi gerçek montajda doğrulanmalıdır.'
   });
  }else if(type === 'masa'){
   const legH = (vH !== null && vT !== null) ? Number((vH - vT).toFixed(2)) : null;
   const legSec = 60;
   const apronL = vW !== null ? Math.max(100, Number((vW - 180).toFixed(2))) : null;
   const apronS = vD !== null ? Math.max(100, Number((vD - 180).toFixed(2))) : null;
   derived.ayak_boy = legH;
   parts.push({ id: 'P01', name: 'Üst tabla', qty: 1, length: vW, width: vD, thickness: vT, angleL: '90°', angleR: '90°', joint: '8-klips / genleşme paylı', holes: 'Belirsiz', tip: 'Masif ahşap çalışması için tablaya genleşme payı bırak.' });
   parts.push({ id: 'P02', name: 'Masa ayağı', qty: 4, length: legH, width: legSec, thickness: legSec, angleL: '90°', angleR: '90°', joint: 'Kavela / zıvana (doğrulanmadı)', holes: 'Belirsiz', tip: '4 ayağı tek dayama ayarıyla aynı boyda kes.' });
   parts.push({ id: 'P03', name: 'Uzun kayıt', qty: 2, length: apronL, width: 70, thickness: 22, angleL: '90°', angleR: '90°', joint: 'Kavela (doğrulanmadı)', holes: 'Belirsiz', tip: 'Kayıt boyu ayak yerleşimine göre sahada kontrol edilmelidir.' });
   parts.push({ id: 'P04', name: 'Kısa kayıt', qty: 2, length: apronS, width: 70, thickness: 22, angleL: '90°', angleR: '90°', joint: 'Kavela (doğrulanmadı)', holes: 'Belirsiz', tip: 'Ön ve arka kayıtları montaj öncesi kuru prova yap.' });
  }else if(type === 'sehpa'){
   const legH = (vH !== null && vT !== null) ? Number((vH - vT).toFixed(2)) : null;
   parts.push({ id: 'P01', name: 'Sehpa tablası', qty: 1, length: vW, width: vD, thickness: vT, angleL: '90°', angleR: '90°', joint: 'Alt kayıt bağlantısı', holes: 'Belirsiz', tip: 'Kenarları zımpara ile hafif pahla.' });
   parts.push({ id: 'P02', name: 'Ayak', qty: 4, length: legH, width: 45, thickness: 45, angleL: '90°', angleR: '90°', joint: 'Belirsiz', holes: 'Belirsiz', tip: 'Eğimli ayak kullanacaksan uç açılarını elle güncelle.' });
  }else if(type === 'tabure'){
   const legH = (vH !== null && vT !== null) ? Number((vH - vT).toFixed(2)) : null;
   parts.push({ id: 'P01', name: 'Oturak', qty: 1, length: vW, width: vD, thickness: vT, angleL: '90°', angleR: '90°', joint: 'Alt kayıt', holes: 'Belirsiz', tip: 'Oturak köşelerini ergonomik kullanım için yumuşat.' });
   parts.push({ id: 'P02', name: 'Tabure ayağı', qty: 4, length: legH, width: 40, thickness: 40, angleL: '90°', angleR: '90°', joint: 'Belirsiz', holes: 'Belirsiz', tip: 'Açılı ayaklarda gerçek verev açısı fotoğraftan varsayılmaz.' });
  }else if(type === 'dolap'){
   const innerW = (vW !== null && vT !== null) ? Number((vW - 2 * vT - vClr).toFixed(2)) : null;
   derived.raf_net_en = innerW;
   parts.push({ id: 'P01', name: 'Yan gövde paneli', qty: 2, length: vH, width: vD, thickness: vT, angleL: '90°', angleR: '90°', joint: 'Kavela / minifiks (belirsiz)', holes: 'Belirsiz', tip: 'İki yan paneli eşleştirerek işaretle.' });
   parts.push({ id: 'P02', name: 'Üst ve alt tabla', qty: 2, length: innerW, width: vD, thickness: vT, angleL: '90°', angleR: '90°', joint: 'Yan paneller arası', holes: 'Belirsiz', tip: 'Köşegenleri ölçerek gövdeyi gönyede tut.' });
   if(shelfCount > 0){
    parts.push({ id: 'P03', name: 'İç raf', qty: shelfCount, length: innerW !== null ? Number((innerW - 2).toFixed(2)) : null, width: vD !== null ? Number((vD - 15).toFixed(2)) : null, thickness: vT, angleL: '90°', angleR: '90°', joint: 'Raf pimi', holes: 'Belirsiz', tip: 'Hareketli raf için 2 mm yan boşluk bırakıldı.' });
   }
   warnings.push('Arkalık, kapak ve menteşe boşlukları fotoğraftan doğrulanmadığı için belirsiz bırakıldı.');
  }

  return {
   parts,
   errors,
   warnings,
   derived,
   representative: type === 'masa' || type === 'sehpa' || type === 'tabure'
  };
 }

 // Adım 2 için sade şematik ölçü çizimi (hangi ölçünün istendiğini gösterir)
 function renderDimensionSchematic(type, dims){
  const wTxt = dims.width ? dims.width + ' mm' : 'Dış genişlik';
  const hTxt = dims.height ? dims.height + ' mm' : 'Yükseklik';
  const dTxt = dims.depth ? dims.depth + ' mm' : 'Derinlik';
  const tTxt = dims.thickness ? dims.thickness + ' mm' : 'Kalınlık';
  let shape = '';
  if(type === 'masa' || type === 'sehpa' || type === 'tabure'){
   shape =
    '<rect x="75" y="52" width="210" height="18" rx="2" fill="#cfa063" stroke="#f5d48c" stroke-width="1.5"/>' +
    '<rect x="92" y="70" width="16" height="106" fill="#ab7c41" stroke="#f5d48c" stroke-width="1"/>' +
    '<rect x="252" y="70" width="16" height="106" fill="#ab7c41" stroke="#f5d48c" stroke-width="1"/>' +
    '<rect x="108" y="70" width="144" height="16" fill="#9a6e37" stroke="#f5d48c" stroke-width="1"/>';
  }else if(type === 'duvar_rafi'){
   shape =
    '<rect x="65" y="96" width="230" height="22" rx="2" fill="#cfa063" stroke="#f5d48c" stroke-width="1.5"/>' +
    '<polygon points="95,118 112,118 95,148" fill="#899c92"/>' +
    '<polygon points="265,118 248,118 265,148" fill="#899c92"/>';
  }else{
   shape =
    '<rect x="80" y="42" width="16" height="136" fill="#ab7c41" stroke="#f5d48c" stroke-width="1.3"/>' +
    '<rect x="264" y="42" width="16" height="136" fill="#ab7c41" stroke="#f5d48c" stroke-width="1.3"/>' +
    '<rect x="96" y="48" width="168" height="14" fill="#cfa063" stroke="#f5d48c" stroke-width="1.2"/>' +
    '<rect x="96" y="102" width="168" height="14" fill="#cfa063" stroke="#f5d48c" stroke-width="1.2"/>' +
    '<rect x="96" y="156" width="168" height="14" fill="#cfa063" stroke="#f5d48c" stroke-width="1.2"/>';
  }
  return '<svg class="da-schematic" viewBox="0 0 360 215" role="img" aria-label="Ölçü şeması">' +
   shape +
   // Dış genişlik çizgisi (üst)
   '<line x1="75" y1="24" x2="285" y2="24" stroke="#6bf0a8" stroke-width="1.8"/>' +
   '<line x1="75" y1="18" x2="75" y2="30" stroke="#6bf0a8" stroke-width="1.5"/>' +
   '<line x1="285" y1="18" x2="285" y2="30" stroke="#6bf0a8" stroke-width="1.5"/>' +
   '<text x="180" y="18" fill="#6bf0a8" font-size="12" font-family="monospace" font-weight="bold" text-anchor="middle">' + esc(wTxt) + '</text>' +
   // Yükseklik çizgisi (sol)
   '<line x1="48" y1="42" x2="48" y2="178" stroke="#ffd27d" stroke-width="1.8"/>' +
   '<line x1="42" y1="42" x2="54" y2="42" stroke="#ffd27d" stroke-width="1.5"/>' +
   '<line x1="42" y1="178" x2="54" y2="178" stroke="#ffd27d" stroke-width="1.5"/>' +
   '<text x="42" y="114" fill="#ffd27d" font-size="11.5" font-family="monospace" font-weight="bold" text-anchor="middle" transform="rotate(-90 42 114)">' + esc(hTxt) + '</text>' +
   // Derinlik ve kalınlık alt notu
   '<text x="180" y="198" fill="#cfe2d8" font-size="11.5" font-family="monospace" text-anchor="middle">Derinlik: ' + esc(dTxt) + ' · Malzeme kalınlığı: ' + esc(tTxt) + '</text>' +
  '</svg>';
 }

 // Adım 4 için etkileşimli 3B izometrik önizleme (ahşap + röntgen + açı)
 function renderPreviewSvg(state, parts){
  const pal = WOOD_PALETTE[state.wood] || WOOD_PALETTE.oak;
  const xray = !!state.xray;
  const fillOp = xray ? '0.28' : '0.96';
  const strokeCol = xray ? '#6bf0a8' : '#3a2410';
  const view = state.previewAngle || 'iso';
  const wVal = parseNum(state.dims.width) || 800;
  const hVal = parseNum(state.dims.height) || 750;
  const dVal = parseNum(state.dims.depth) || 300;
  const tVal = parseNum(state.dims.thickness) || 18;
  const type = state.productType;

  // Orantılı ölçekleme (tüm parçalar çerçeveye sığsın)
  const scale = Math.min(200 / Math.max(wVal, 200), 130 / Math.max(hVal, 200));
  const sw = Math.max(70, Math.min(220, wVal * scale));
  const sh = Math.max(45, Math.min(135, hVal * scale));
  const sd = Math.max(24, Math.min(72, dVal * scale * 0.55));
  const st = Math.max(5, Math.min(14, tVal * scale * 1.4));
  const ox = 180 - sw / 2 - (view === 'iso' ? sd * 0.35 : 0);
  const oy = 185 - sh;
  const dx = view === 'iso' ? sd * 0.72 : (view === 'side' ? 0 : 0);
  const dy = view === 'iso' ? -sd * 0.42 : 0;

  function isoBox(x, y, w, h){
   const front = '<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+h.toFixed(1)+'" fill="'+pal.fill+'" fill-opacity="'+fillOp+'" stroke="'+strokeCol+'" stroke-width="1.2"/>';
   if(view !== 'iso') return front;
   const top = '<polygon points="'+x+','+y+' '+(x+dx)+','+(y+dy)+' '+(x+w+dx)+','+(y+dy)+' '+(x+w)+','+y+'" fill="'+pal.side+'" fill-opacity="'+fillOp+'" stroke="'+strokeCol+'" stroke-width="1"/>';
   const side = '<polygon points="'+(x+w)+','+y+' '+(x+w+dx)+','+(y+dy)+' '+(x+w+dx)+','+(y+h+dy)+' '+(x+w)+','+(y+h)+'" fill="'+pal.dark+'" fill-opacity="'+fillOp+'" stroke="'+strokeCol+'" stroke-width="1"/>';
   return top + side + front;
  }

  let body = '';
  if(view === 'top'){
   const tw = Math.max(80, Math.min(240, wVal * scale));
   const td = Math.max(45, Math.min(130, dVal * scale));
   body = '<rect x="'+(180-tw/2)+'" y="'+(110-td/2)+'" width="'+tw+'" height="'+td+'" fill="'+pal.fill+'" fill-opacity="'+fillOp+'" stroke="'+strokeCol+'" stroke-width="1.5"/>';
   if(xray){
    body += '<circle cx="'+(180-tw/2+14)+'" cy="'+(110-td/2+14)+'" r="4" fill="#ffd27d"/>' +
            '<circle cx="'+(180+tw/2-14)+'" cy="'+(110-td/2+14)+'" r="4" fill="#ffd27d"/>' +
            '<circle cx="'+(180-tw/2+14)+'" cy="'+(110+td/2-14)+'" r="4" fill="#ffd27d"/>' +
            '<circle cx="'+(180+tw/2-14)+'" cy="'+(110+td/2-14)+'" r="4" fill="#ffd27d"/>';
   }
  }else if(type === 'masa' || type === 'sehpa' || type === 'tabure'){
   const legW = Math.max(8, Math.min(16, sw * 0.08));
   body += isoBox(ox + 8, oy + st, legW, sh - st);
   body += isoBox(ox + sw - legW - 8, oy + st, legW, sh - st);
   body += isoBox(ox + 8 + legW, oy + st, sw - 16 - legW * 2, Math.max(10, st * 1.4));
   body += isoBox(ox, oy, sw, st);
  }else if(type === 'duvar_rafi'){
   body += isoBox(ox, 110, sw, Math.max(12, st * 1.5));
  }else{
   const cnt = Math.max(2, Math.min(6, Math.round(Number(state.dims.shelfCount) || 2)));
   body += isoBox(ox, oy, st, sh);
   for(let i = 0; i < cnt; i++){
    const sy = oy + (cnt === 1 ? sh / 2 : (i * (sh - st) / (cnt - 1)));
    body += isoBox(ox + st, sy, sw - 2 * st, st);
   }
   body += isoBox(ox + sw - st, oy, st, sh);
  }

  return '<svg class="da-schematic" viewBox="0 0 360 220" role="img" aria-label="3B parça önizlemesi">' +
   body +
   '<text x="12" y="20" fill="#ffd27d" font-size="11.5" font-family="monospace" font-weight="bold">' + esc(pal.name) + (xray ? ' · Röntgen' : '') + ' · ' + parts.length + ' parça grubu</text>' +
   '<text x="180" y="208" fill="#cfe2d8" font-size="11" font-family="monospace" text-anchor="middle">' + esc(fmtMm(parseNum(state.dims.width))) + ' × ' + esc(fmtMm(parseNum(state.dims.depth))) + ' × ' + esc(fmtMm(parseNum(state.dims.height))) + '</text>' +
  '</svg>';
 }

 function createEmptyState(){
  return {
   id: null,
   step: 1,
   title: '',
   productType: 'iki_yanli_raf',
   photos: [], // [{ dataUrl, mimeType, bytes, label }]
   photoError: '',
   dims: {
    width: '',
    height: '',
    depth: '',
    thickness: '',
    shelfCount: '2',
    clearance: '0',
    refDim: ''
   },
   dimSources: {}, // field -> 'kullanici' | 'belge' | 'hesap'
   consentChecked: false,
   analysisStatus: 'idle', // idle | running | unavailable | done | error
   analysisMessage: '',
   analysisResult: null,
   conflicts: [], // [{ id, field, label, userValue, detectedValue, choice: null|'user'|'detected' }]
   needsRecheck: false,
   customParts: [],
   partOverrides: {}, // index -> edited part
   wood: 'oak',
   xray: false,
   previewAngle: 'iso',
   voicePartIdx: 0,
   finalConfirmed: false,
   savedMessage: ''
  };
 }

 function mount(container, opts){
  ensureStyles();
  const cfg = opts || {};
  const state = createEmptyState();
  const sheetEl = document.getElementById('sheet');

  function getPartsBundle(){
   const calc = computeDerivedParts(state);
   const parts = calc.parts.map((p, idx) => Object.assign({}, p, state.partOverrides[idx] || {}));
   return {
    parts,
    errors: calc.errors,
    warnings: calc.warnings,
    derived: calc.derived,
    representative: calc.representative
   };
  }

  function getMissingCritical(){
   const bundle = getPartsBundle();
   const missing = [];
   if(bundle.errors.length){
    bundle.errors.forEach(e => missing.push(e));
   }
   if(state.productType !== 'serbest'){
    if(!parseNum(state.dims.width)) missing.push('Dış genişlik girilmedi.');
    if(!parseNum(state.dims.depth)) missing.push('Derinlik girilmedi.');
    if(!parseNum(state.dims.thickness)) missing.push('Malzeme kalınlığı girilmedi.');
    if(state.productType !== 'duvar_rafi' && !parseNum(state.dims.height)) missing.push('Yükseklik girilmedi.');
   }else if(!bundle.parts.length){
    missing.push('En az bir parça eklenmelidir.');
   }
   bundle.parts.forEach(p => {
    if(!p.length || !p.width || !p.thickness || p.length <= 0 || p.width <= 0 || p.thickness <= 0){
     missing.push(p.name + ' için net ölçü eksik.');
    }
   });
   const openConflicts = state.conflicts.filter(c => !c.choice);
   if(openConflicts.length){
    missing.push('Çözülmemiş ' + openConflicts.length + ' ölçü çelişkisi var (Adım 3).');
   }
   return missing;
  }

  function applyAnalysisResult(resData){
   if(!resData || typeof resData !== 'object') return;
   state.analysisResult = resData;
   state.analysisStatus = 'done';
   state.needsRecheck = false;
   const conflicts = [];
   const fieldMap = {
    dis_en: { key: 'width', label: 'Dış genişlik' },
    width: { key: 'width', label: 'Dış genişlik' },
    yukseklik: { key: 'height', label: 'Yükseklik' },
    height: { key: 'height', label: 'Yükseklik' },
    derinlik: { key: 'depth', label: 'Derinlik' },
    depth: { key: 'depth', label: 'Derinlik' },
    yan_kalinlik: { key: 'thickness', label: 'Malzeme kalınlığı' },
    thickness: { key: 'thickness', label: 'Malzeme kalınlığı' }
   };
   const cands = Array.isArray(resData.labeledCandidates) ? resData.labeledCandidates : [];
   let echoedOnly = 0;
   cands.forEach((c, idx) => {
    const fm = fieldMap[c.id];
    if(!fm || !Number.isFinite(Number(c.valueMm))) return;
    const uVal = parseNum(state.dims[fm.key]);
    const dVal = Number(c.valueMm);
    if(uVal !== null && !Number.isNaN(uVal)){
     if(Math.abs(uVal - dVal) >= 1){
      conflicts.push({
       id: 'cf-' + idx + '-' + fm.key,
       field: fm.key,
       label: fm.label,
       userValue: uVal,
       detectedValue: dVal,
       choice: null
      });
     }else if(c.independentlyVerified !== true){
      echoedOnly++;
     }
    }
   });
   state.conflicts = conflicts;
   if(conflicts.length){
    state.analysisMessage = 'Ölçülerin ile çizim/görsel arasında ' + conflicts.length + ' fark bulundu. Aşağıdan hangisini kullanacağımızı seç.';
   }else if(echoedOnly > 0){
    state.analysisMessage = 'Model girdiğin ölçüyü tekrarladı; bu bağımsız doğrulama sayılmaz. Ölçülerini kendi mezuranla teyit ederek devam et.';
   }else{
    state.analysisMessage = 'Görsel ve ölçüler kontrol edildi. Parça listesini inceleyebilirsin.';
   }
   render();
  }

  function buildPrintSheetHtml(isDraft){
   const bundle = getPartsBundle();
   const pal = WOOD_PALETTE[state.wood] || WOOD_PALETTE.oak;
   const title = (state.title || '').trim() || (PRODUCT_TYPES.find(t => t.id === state.productType) || PRODUCT_TYPES[0]).label;
   const kesimParts = bundle.parts.map(p => ({
    kod: p.id,
    ad: p.name,
    adet: p.qty,
    boy: Number(p.length) || 0,
    en: Number(p.width) || 0,
    kalinlik: Number(p.thickness) || 0,
    aciSol: p.angleL || '90°',
    aciSag: p.angleR || '90°'
   }));
   const cost = window.TALAS.maliyet && kesimParts.every(p => p.boy > 0 && p.en > 0 && p.kalinlik > 0)
    ? window.TALAS.maliyet.calculate(kesimParts, { woodMat: state.wood || 'oak', hardware: [] })
    : null;

   return '<div style="font-family:system-ui,sans-serif;color:#111">' +
    (isDraft ? '<div style="border:2px dashed #a32c19;padding:8px 12px;margin-bottom:12px;font-weight:700;color:#8a1f0b;text-align:center">TASLAK · KESİME UYGUN DEĞİL — Eksik veya doğrulanmamış ölçüler içerir</div>' : '') +
    '<h1 style="margin:0 0 6px;font-family:Georgia,serif">TALAŞ · Üretim Föyü · ' + esc(title) + '</h1>' +
    '<p style="margin:0 0 10px"><strong>Dış Ölçüler:</strong> ' + esc(fmtMm(parseNum(state.dims.width))) + ' × ' + esc(fmtMm(parseNum(state.dims.depth))) + ' × ' + esc(fmtMm(parseNum(state.dims.height))) +
     ' · <strong>Kalınlık:</strong> ' + esc(fmtMm(parseNum(state.dims.thickness))) +
     ' · <strong>Ahşap:</strong> ' + esc(pal.name) +
     ' · <strong>Testere izi (kerf):</strong> ' + KERF_MM + ' mm <em>(net parça ölçülerinden ayrıdır)</em></p>' +
    (cost ? '<p style="margin:0 0 10px"><strong>Tahmini Hacim &amp; Maliyet:</strong> Net ' + window.TALAS.maliyet.fmtM3(cost.netM3) + ' · Fireli ' + window.TALAS.maliyet.fmtM3(cost.grossM3) + ' · <strong>' + window.TALAS.maliyet.fmtTL(cost.totalCost) + '</strong></p>' : '') +
    '<h3>Parça ve Kesim Listesi (Net Ölçüler)</h3>' +
    '<table><thead><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Net Boy</th><th>En</th><th>Kalınlık</th><th>Sol / Sağ Uç</th><th>Birleşim &amp; Delik</th><th>Kritik İpucu</th></tr></thead><tbody>' +
    bundle.parts.map(p =>
     '<tr><td>' + esc(p.id) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.qty) + '</td>' +
     '<td><strong>' + esc(fmtMm(p.length)) + '</strong></td><td>' + esc(fmtMm(p.width)) + '</td><td>' + esc(fmtMm(p.thickness)) + '</td>' +
     '<td>' + esc((p.angleL || '90°') + ' / ' + (p.angleR || '90°')) + '</td>' +
     '<td>' + esc(p.joint || 'Belirsiz') + ' · Delik: ' + esc(p.holes || 'Belirsiz') + '</td>' +
     '<td>' + esc(p.tip || '') + '</td></tr>'
    ).join('') +
    '</tbody></table>' +
    '<h3>Gerekli Malzeme, Bağlantı ve Şablon</h3>' +
    '<ul>' +
     '<li><strong>Ahşap:</strong> ' + esc(pal.name) + ' (' + esc(fmtMm(parseNum(state.dims.thickness))) + ' kalınlık) · Her kesim hattı için +' + KERF_MM + ' mm testere izi payı ayır.</li>' +
     '<li><strong>Bağlantı &amp; Vida:</strong> Seçilen birleşim tipine uygun kavela/vida (kesin vida boyu ve taşıma kapasitesi sahada doğrulanmalıdır).</li>' +
     '<li><strong>Şablon / Jig:</strong> Aynı boy parçalar için dayama bloğu, delik tekrarları için kavela şablonu ve gönye kontrolü.</li>' +
    '</ul>' +
    '<h3>Montaj Sırası</h3>' +
    '<ol>' +
     '<li>Tüm parçaları net ölçülerine göre kes (kerf payını fire tarafında bırak) ve cetvelle doğrula.</li>' +
     '<li>Eş parçaları numaralandırıp yüz yönlerini işaretle.</li>' +
     '<li>Birleşim deliklerini aç ve tutkal sürmeden kuru prova yap.</li>' +
     '<li>Köşegenleri ölçerek gönyeyi doğrula, ardından tutkal ve işkence ile sabitle.</li>' +
    '</ol>' +
    (window.Kesim3B && typeof window.Kesim3B.render === 'function' && kesimParts.some(p => p.boy > 0)
     ? window.Kesim3B.render(kesimParts, title)
     : '') +
   '</div>';
  }

  function saveCurrentProject(){
   const S = window.TALAS.final && window.TALAS.final.sozlesme;
   if(!S || !S.store) return false;
   const bundle = getPartsBundle();
   const title = (state.title || '').trim() || (PRODUCT_TYPES.find(t => t.id === state.productType) || PRODUCT_TYPES[0]).label;
   const proj = S.createProject({
    id: state.id || undefined,
    title,
    mode: 'sifirdan_uretim',
    sourceRef: { kind: state.photos.length ? 'kullanici_foto' : 'manuel', demo: false }
   });
   state.id = proj.id;
   const addM = (key, label, raw) => {
    const v = parseNum(raw);
    proj.measurements[key] = S.createMeasurement({
     id: key,
     label,
     valueMm: Number.isFinite(v) && v > 0 ? v : null,
     source: Number.isFinite(v) && v > 0 ? (state.dimSources[key] || 'kullanici') : 'bilinmiyor',
     reviewState: Number.isFinite(v) && v > 0 ? 'onaylandi' : 'bekliyor'
    });
   };
   addM('dis_en', 'Dış genişlik', state.dims.width);
   addM('yukseklik', 'Yükseklik', state.dims.height);
   addM('derinlik', 'Derinlik', state.dims.depth);
   addM('yan_kalinlik', 'Malzeme kalınlığı', state.dims.thickness);
   proj.parts = bundle.parts.map(p => S.createPart({
    id: p.id,
    name: p.name,
    quantity: Number(p.qty) || 1,
    material: (WOOD_PALETTE[state.wood] || WOOD_PALETTE.oak).name,
    netSizeMm: { length: p.length, width: p.width, thickness: p.thickness },
    representative: bundle.representative
   }));
   proj.meta = Object.assign({}, proj.meta || {}, {
    defterAsistan: true,
    productType: state.productType,
    dimsRaw: Object.assign({}, state.dims),
    wood: state.wood,
    cutListReady: getMissingCritical().length === 0
   });
   S.store.save(proj, 'Ustanın Defteri kaydı', 'kullanici');
   state.savedMessage = 'Proje bu tarayıcıya kaydedildi (' + title + ').';
   if(window.TALAS.profil) window.TALAS.profil.recordMilestone('studioSaved', 'Ustanın Defteri projesi kaydedildi');
   return true;
  }

  function loadSavedProject(projId){
   const S = window.TALAS.final && window.TALAS.final.sozlesme;
   if(!S || !S.store) return;
   const p = S.store.get(projId);
   if(!p) return;
   state.id = p.id;
   state.title = p.title || '';
   if(p.meta && p.meta.productType) state.productType = p.meta.productType;
   if(p.meta && p.meta.dimsRaw){
    state.dims = Object.assign({}, state.dims, p.meta.dimsRaw);
   }else if(p.measurements){
    if(p.measurements.dis_en && p.measurements.dis_en.valueMm) state.dims.width = String(p.measurements.dis_en.valueMm);
    if(p.measurements.yukseklik && p.measurements.yukseklik.valueMm) state.dims.height = String(p.measurements.yukseklik.valueMm);
    if(p.measurements.derinlik && p.measurements.derinlik.valueMm) state.dims.depth = String(p.measurements.derinlik.valueMm);
    if(p.measurements.yan_kalinlik && p.measurements.yan_kalinlik.valueMm) state.dims.thickness = String(p.measurements.yan_kalinlik.valueMm);
   }
   if(p.meta && p.meta.wood) state.wood = p.meta.wood;
   state.partOverrides = {};
   state.step = 2;
   state.savedMessage = 'Kayıtlı proje açıldı: ' + (p.title || p.id);
   render();
  }

  function handleFileSelected(file, slotIdx){
   state.photoError = '';
   if(!file) return;
   if(file.type === 'application/pdf'){
    if(window.TALAS.uygulama) window.TALAS.uygulama.openHub('pdf');
    return;
   }
   if(!ALLOWED_IMAGE_TYPES.includes(file.type)){
    state.photoError = 'Desteklenmeyen dosya türü. Yalnız JPEG, PNG, WebP fotoğraf veya PDF kılavuz seçebilirsin.';
    render();
    return;
   }
   if(file.size > MAX_IMAGE_BYTES){
    state.photoError = 'Fotoğraf 4 MB sınırını aşıyor. Daha küçük bir fotoğraf seçebilirsin.';
    render();
    return;
   }
   const reader = new FileReader();
   reader.onload = () => {
    const entry = {
     dataUrl: String(reader.result || ''),
     mimeType: file.type,
     bytes: file.size,
     label: slotIdx === 1 ? 'İkinci açı' : 'Ana fotoğraf'
    };
    if(slotIdx === 1){
     state.photos[1] = entry;
    }else{
     state.photos[0] = entry;
    }
    state.analysisStatus = 'idle';
    state.analysisMessage = '';
    render();
   };
   reader.onerror = () => {
    state.photoError = 'Fotoğraf okunamadı. Başka bir dosya deneyebilirsin.';
    render();
   };
   reader.readAsDataURL(file);
  }

  async function runPhotoMeasurementCheck(){
   if(!state.photos[0]){
    state.analysisStatus = 'done';
    state.analysisMessage = 'Fotoğraf eklenmediği için yalnızca girdiğin ölçüler yerel geometri kurallarıyla kontrol edildi.';
    render();
    return;
   }
   if(!state.consentChecked){
    state.analysisStatus = 'error';
    state.analysisMessage = 'Fotoğrafı kontrol servisine göndermeden önce onay kutusunu işaretlemelisin.';
    render();
    return;
   }
   const ai = window.TALAS.final && window.TALAS.final.ai;
   const endpoint = ai && typeof ai.detectSafeEndpoint === 'function' ? ai.detectSafeEndpoint('') : '';
   if(!endpoint || !ai){
    state.analysisStatus = 'unavailable';
    state.analysisMessage = 'Görsel analiz şu anda kullanılamıyor. Ölçülerini elle girerek devam edebilirsin.';
    render();
    return;
   }
   state.analysisStatus = 'running';
   state.analysisMessage = 'Fotoğraf (EXIF temizlenmiş) ve onaylı sayısal ölçüler kontrol ediliyor…';
   render();

   const approvedMeasurements = [];
   const pushM = (field, raw) => {
    const v = parseNum(raw);
    if(v !== null && !Number.isNaN(v) && v > 0) approvedMeasurements.push({ field, valueMm: v, unit: 'mm' });
   };
   pushM('dis_en', state.dims.width);
   pushM('yukseklik', state.dims.height);
   pushM('derinlik', state.dims.depth);
   pushM('yan_kalinlik', state.dims.thickness);

   try{
    const resp = await ai.analyzeImage(state.photos[0].dataUrl, {
     endpoint,
     userConsent: true,
     approvedMeasurements
    });
    if(resp && resp.ok && resp.data){
     applyAnalysisResult(resp.data);
    }else{
     state.analysisStatus = 'unavailable';
     state.analysisMessage = 'Görsel analiz şu anda kullanılamıyor. Ölçülerini elle girerek devam edebilirsin.';
     render();
    }
   }catch(_){
    state.analysisStatus = 'unavailable';
    state.analysisMessage = 'Görsel analiz şu anda kullanılamıyor. Ölçülerini elle girerek devam edebilirsin.';
    render();
   }
  }

  function renderStepBody(){
   const bundle = getPartsBundle();
   const pTypeObj = PRODUCT_TYPES.find(t => t.id === state.productType) || PRODUCT_TYPES[0];

   if(state.step === 1){
    const p0 = state.photos[0];
    const p1 = state.photos[1];
    return '<div class="da-card">' +
     '<div><h2>1. Fotoğrafını ekle</h2><p class="muted" style="margin:4px 0 0">Yapmak istediğin mobilyanın fotoğrafını çek veya galeriden seç. İstersen PDF kılavuz da yükleyebilirsin.</p></div>' +
     (state.photoError ? '<div class="da-banner is-err" id="da-photo-err">' + esc(state.photoError) + '</div>' : '') +
     '<div class="da-grid-2">' +
      '<div class="da-drop">' +
       (p0
        ? '<img class="da-preview-img" src="' + esc(p0.dataUrl) + '" alt="Eklenen mobilya fotoğrafı">' +
          '<div class="line" style="justify-content:center">' +
           '<button type="button" class="btn-sm" id="da-change-photo">Fotoğrafı değiştir</button>' +
           '<button type="button" class="btn-sm" id="da-remove-photo">Kaldır</button>' +
          '</div>'
        : '<div style="font-size:32px">📷</div><strong>Mobilya fotoğrafı ekle</strong><p class="muted" style="margin:0;font-size:13px">JPEG, PNG veya WebP (en fazla 4 MB) · PDF kılavuz desteklenir</p>' +
          '<div class="line" style="justify-content:center">' +
           '<button type="button" class="go" id="da-btn-camera">📷 Kamerayla çek</button>' +
           '<button type="button" id="da-btn-gallery">🖼 Galeriden / Dosyadan seç</button>' +
          '</div>') +
       '<input type="file" id="da-input-camera" accept="image/jpeg,image/png,image/webp" capture="environment" hidden>' +
       '<input type="file" id="da-input-gallery" accept="image/jpeg,image/png,image/webp,application/pdf" hidden>' +
      '</div>' +
      '<div class="da-drop">' +
       (p1
        ? '<img class="da-preview-img" src="' + esc(p1.dataUrl) + '" alt="İkinci açı fotoğrafı">' +
          '<div class="line" style="justify-content:center">' +
           '<button type="button" class="btn-sm" id="da-change-photo2">İkinci açıyı değiştir</button>' +
           '<button type="button" class="btn-sm" id="da-remove-photo2">Kaldır</button>' +
          '</div>'
        : '<div style="font-size:26px">📐</div><strong>İkinci açı (isteğe bağlı)</strong><p class="muted" style="margin:0;font-size:13px">Yan görünüş veya birleşim detayı varsa ekleyebilirsin.</p>' +
          '<button type="button" class="btn-sm" id="da-btn-photo2">＋ İkinci fotoğraf seç</button>') +
       '<input type="file" id="da-input-photo2" accept="image/jpeg,image/png,image/webp" hidden>' +
      '</div>' +
     '</div>' +
     '<div class="da-footer-nav">' +
      '<span class="muted">Fotoğraf dosya adından asla otomatik tahmin yapılmaz.</span>' +
      '<button type="button" class="go" id="da-next-1">' + (p0 ? 'Ölçülerini gir →' : 'Fotoğrafsız ölçüyle devam et →') + '</button>' +
     '</div>' +
    '</div>';
   }

   if(state.step === 2){
    const wErr = state.dims.width !== '' && !(parseNum(state.dims.width) > 0);
    const hErr = state.dims.height !== '' && !(parseNum(state.dims.height) > 0);
    const dErr = state.dims.depth !== '' && !(parseNum(state.dims.depth) > 0);
    const tErr = state.dims.thickness !== '' && !(parseNum(state.dims.thickness) > 0);
    return '<div class="da-card">' +
     '<div><h2>2. Ölçülerini gir</h2><p class="muted" style="margin:4px 0 0">Tüm ölçüleri milimetre (mm) cinsinden yaz. Türetilen parçalar anında yeniden hesaplanır.</p></div>' +
     '<div class="da-grid-2">' +
      '<div style="display:flex;flex-direction:column;gap:10px">' +
       '<div class="da-field"><label for="da-title">Proje adı (isteğe bağlı)</label><input id="da-title" type="text" value="' + esc(state.title) + '" placeholder="Örn. Çalışma odası rafı" maxlength="80"></div>' +
       '<div class="da-field"><label for="da-type">Mobilya türü</label><select id="da-type">' +
        PRODUCT_TYPES.map(t => '<option value="' + t.id + '"' + (t.id === state.productType ? ' selected' : '') + '>' + esc(t.label) + '</option>').join('') +
       '</select><small class="muted">' + esc(pTypeObj.hint) + '</small></div>' +
       '<div class="da-form-grid">' +
        '<div class="da-field"><label for="da-w">Dış genişlik (mm)<span class="da-pill is-user">mm</span></label><input id="da-w" inputmode="decimal" class="' + (wErr ? 'is-invalid' : '') + '" value="' + esc(state.dims.width) + '" placeholder="Örn. 800"></div>' +
        '<div class="da-field"><label for="da-h">Yükseklik (mm)<span class="da-pill is-user">mm</span></label><input id="da-h" inputmode="decimal" class="' + (hErr ? 'is-invalid' : '') + '" value="' + esc(state.dims.height) + '" placeholder="Örn. 750"></div>' +
        '<div class="da-field"><label for="da-d">Derinlik (mm)<span class="da-pill is-user">mm</span></label><input id="da-d" inputmode="decimal" class="' + (dErr ? 'is-invalid' : '') + '" value="' + esc(state.dims.depth) + '" placeholder="Örn. 300"></div>' +
        '<div class="da-field"><label for="da-t">Malzeme kalınlığı (mm)<span class="da-pill is-user">mm</span></label><input id="da-t" inputmode="decimal" class="' + (tErr ? 'is-invalid' : '') + '" value="' + esc(state.dims.thickness) + '" placeholder="Örn. 18"></div>' +
        (pTypeObj.needsShelfCount ? '<div class="da-field"><label for="da-sc">Raf / bölme sayısı</label><input id="da-sc" type="number" min="1" max="12" value="' + esc(state.dims.shelfCount) + '"></div>' : '') +
        (pTypeObj.needsClearance ? '<div class="da-field"><label for="da-clr">Birleşim boşluğu (mm)</label><input id="da-clr" inputmode="decimal" value="' + esc(state.dims.clearance) + '" placeholder="0"></div>' : '') +
        '<div class="da-field"><label for="da-ref">Referans ölçü (isteğe bağlı, mm)</label><input id="da-ref" inputmode="decimal" value="' + esc(state.dims.refDim) + '" placeholder="Örn. bilinen tek kenar"></div>' +
       '</div>' +
       (bundle.errors.length ? '<div class="da-banner is-err" id="da-dim-errors">' + bundle.errors.map(e => '<div>• ' + esc(e) + '</div>').join('') + '</div>' : '') +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px">' +
       renderDimensionSchematic(state.productType, state.dims) +
       (bundle.derived.raf_net_en !== undefined && bundle.derived.raf_net_en !== null
        ? '<div class="da-banner" id="da-live-derived"><strong>Canlı hesaplanan ara raf net boyu:</strong> <span style="font:bold 16px monospace">' + esc(fmtMm(bundle.derived.raf_net_en)) + '</span> <span class="da-pill is-calc">Hesaplanmış</span></div>'
        : '') +
       (bundle.derived.ayak_boy !== undefined && bundle.derived.ayak_boy !== null
        ? '<div class="da-banner"><strong>Canlı hesaplanan ayak net boyu:</strong> <span style="font:bold 16px monospace">' + esc(fmtMm(bundle.derived.ayak_boy)) + '</span> <span class="da-pill is-calc">Hesaplanmış</span></div>'
        : '') +
      '</div>' +
     '</div>' +
     '<div class="da-footer-nav">' +
      '<button type="button" id="da-prev-2">← Fotoğrafa dön</button>' +
      '<button type="button" class="go" id="da-next-2">Birlikte kontrol et →</button>' +
     '</div>' +
    '</div>';
   }

   if(state.step === 3){
    const p0 = state.photos[0];
    return '<div class="da-card">' +
     '<div><h2>3. Birlikte kontrol et</h2><p class="muted" style="margin:4px 0 0">Fotoğrafın ve girdiğin ölçüler burada karşılaştırılır. Açık onayın olmadan hiçbir görsel dış servise gönderilmez.</p></div>' +
     (state.needsRecheck ? '<div class="da-banner is-warn">Ölçülerini değiştirdiğin için önceki onayların yeniden kontrol edilmesi gerekiyor.</div>' : '') +
     '<div class="da-grid-2">' +
      '<div>' +
       (p0
        ? '<img class="da-preview-img" src="' + esc(p0.dataUrl) + '" alt="Kontrol edilen fotoğraf">'
        : '<div class="da-banner is-warn">Fotoğraf eklemedin. Girdiğin ölçüler yerel geometri kurallarıyla kontrol edilecek.</div>') +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px">' +
       '<div class="da-field"><strong>Girilen Ölçüler</strong>' +
        '<div style="font-size:13.5px;margin-top:6px;line-height:1.7">' +
         'Dış genişlik: <b>' + esc(fmtMm(parseNum(state.dims.width))) + '</b> <span class="da-pill ' + (state.dimSources.width === 'belge' ? 'is-doc' : 'is-user') + '">' + (state.dimSources.width === 'belge' ? 'Çizimden' : 'Kullanıcı') + '</span><br>' +
         'Yükseklik: <b>' + esc(fmtMm(parseNum(state.dims.height))) + '</b><br>' +
         'Derinlik: <b>' + esc(fmtMm(parseNum(state.dims.depth))) + '</b><br>' +
         'Kalınlık: <b>' + esc(fmtMm(parseNum(state.dims.thickness))) + '</b>' +
        '</div>' +
       '</div>' +
       (p0
        ? '<div class="da-field">' +
           '<strong>Gönderim öncesi bilgilendirme</strong>' +
           '<p class="muted" style="margin:4px 0;font-size:12.5px">Onay verirsen fotoğrafın EXIF/konum bilgisi temizlenir; dosya adı gönderilmez, yalnız onayladığın sayısal ölçüler (mm) ile birlikte görsel analiz servisine iletilir.</p>' +
           '<label class="chk" style="margin:4px 0"><input type="checkbox" id="da-consent"' + (state.consentChecked ? ' checked' : '') + '> Fotoğrafı ve onayladığım sayısal ölçüleri analiz servisine göndermeyi onaylıyorum.</label>' +
           '<button type="button" class="go" id="da-run-check">🔍 Fotoğraf ve ölçüleri kontrol et</button>' +
          '</div>'
        : '') +
       (state.analysisMessage
        ? '<div class="da-banner ' + (state.analysisStatus === 'unavailable' || state.analysisStatus === 'error' ? 'is-warn' : '') + '" id="da-analysis-msg">' + esc(state.analysisMessage) + '</div>'
        : '') +
       state.conflicts.map(cf =>
        '<div class="da-conflict" data-conflict-id="' + esc(cf.id) + '">' +
         '<strong>' + esc(cf.label) + ' ölçüsünü ' + esc(cf.userValue) + ' mm girdin. Çizimde ' + esc(cf.detectedValue) + ' mm görünüyor. Hangisini kullanalım?</strong>' +
         '<div class="line">' +
          '<button type="button" class="' + (cf.choice === 'user' ? 'go' : '') + '" data-cf-pick="user" data-cf-id="' + esc(cf.id) + '">' + esc(cf.userValue) + ' mm (Kendi ölçümüm)</button>' +
          '<button type="button" class="' + (cf.choice === 'detected' ? 'go' : '') + '" data-cf-pick="detected" data-cf-id="' + esc(cf.id) + '">' + esc(cf.detectedValue) + ' mm (Çizimdeki ölçü)</button>' +
         '</div>' +
         (cf.choice ? '<small class="muted">Seçim kaydedildi: ' + (cf.choice === 'user' ? cf.userValue + ' mm · Kullanıcı ölçümü' : cf.detectedValue + ' mm · Çizimden') + '</small>' : '') +
        '</div>'
       ).join('') +
      '</div>' +
     '</div>' +
     '<div class="da-footer-nav">' +
      '<button type="button" id="da-prev-3">← Ölçülere dön</button>' +
      '<button type="button" class="go" id="da-next-3">Parçaları incele →</button>' +
     '</div>' +
    '</div>';
   }

   if(state.step === 4){
    return '<div class="da-card">' +
     '<div class="line" style="justify-content:space-between">' +
      '<div><h2>4. Parçaları incele</h2><p class="muted" style="margin:4px 0 0">Parça ölçülerini, uç açılarını ve birleşimleri düzenleyebilirsin. Görünmeyen detaylar belirsiz bırakılır.</p></div>' +
      (bundle.representative ? '<span class="da-pill is-miss">Temsili çizim</span>' : '<span class="da-pill is-calc">Parametrik önizleme</span>') +
     '</div>' +
     '<div class="da-grid-2">' +
      '<div style="display:flex;flex-direction:column;gap:8px">' +
       renderPreviewSvg(state, bundle.parts) +
       '<div class="line">' +
        '<select id="da-wood" style="width:auto;margin:0;padding:7px 10px" aria-label="Ahşap seç">' +
         Object.keys(WOOD_PALETTE).map(k => '<option value="' + k + '"' + (state.wood === k ? ' selected' : '') + '>Ahşap: ' + WOOD_PALETTE[k].name + '</option>').join('') +
        '</select>' +
        '<button type="button" class="btn-sm' + (state.xray ? ' go' : '') + '" id="da-xray">🔍 Röntgen</button>' +
        '<button type="button" class="btn-sm' + (state.previewAngle === 'iso' ? ' go' : '') + '" data-da-angle="iso">3B</button>' +
        '<button type="button" class="btn-sm' + (state.previewAngle === 'front' ? ' go' : '') + '" data-da-angle="front">Ön</button>' +
        '<button type="button" class="btn-sm' + (state.previewAngle === 'top' ? ' go' : '') + '" data-da-angle="top">Üst</button>' +
       '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' +
       '<div class="da-banner is-warn"><strong>Doğrulanmayan ayrıntılar uydurulmaz:</strong> Fotoğrafta görünmeyen arkalık, gizli delik merkezleri, eğimli açı veya taşıma kapasitesi belirsiz bırakılır.</div>' +
       bundle.warnings.map(w => '<div class="da-banner">' + esc(w) + '</div>').join('') +
      '</div>' +
     '</div>' +
     '<div class="da-tbl-wrap"><table class="da-tbl"><thead><tr><th>Parça</th><th>Adet</th><th>Net Boy (mm)</th><th>En (mm)</th><th>Kalınlık (mm)</th><th>Sol / Sağ Uç</th><th>Birleşim</th><th>Delik</th><th></th></tr></thead><tbody>' +
      bundle.parts.map((p, idx) =>
       '<tr>' +
        '<td><input type="text" data-p-idx="' + idx + '" data-p-key="name" value="' + esc(p.name) + '"></td>' +
        '<td><input type="number" min="1" max="50" style="width:62px" data-p-idx="' + idx + '" data-p-key="qty" value="' + esc(p.qty) + '"></td>' +
        '<td><input inputmode="decimal" style="width:82px" data-p-idx="' + idx + '" data-p-key="length" value="' + esc(p.length ?? '') + '"></td>' +
        '<td><input inputmode="decimal" style="width:82px" data-p-idx="' + idx + '" data-p-key="width" value="' + esc(p.width ?? '') + '"></td>' +
        '<td><input inputmode="decimal" style="width:72px" data-p-idx="' + idx + '" data-p-key="thickness" value="' + esc(p.thickness ?? '') + '"></td>' +
        '<td><input type="text" style="width:86px" data-p-idx="' + idx + '" data-p-key="angleL" value="' + esc(p.angleL || '90°') + '"></td>' +
        '<td><input type="text" style="width:120px" data-p-idx="' + idx + '" data-p-key="joint" value="' + esc(p.joint || 'Belirsiz') + '"></td>' +
        '<td><input type="text" style="width:90px" data-p-idx="' + idx + '" data-p-key="holes" value="' + esc(p.holes || 'Belirsiz') + '"></td>' +
        '<td>' + (state.productType === 'serbest' ? '<button type="button" class="btn-sm" data-p-del="' + idx + '">Sil</button>' : '') + '</td>' +
       '</tr>'
      ).join('') +
     '</tbody></table></div>' +
     '<div class="line">' +
      '<button type="button" class="btn-sm" id="da-add-part">＋ Parça ekle</button>' +
      '<button type="button" class="btn-sm" id="da-voice-mic" data-vu-mic="1" aria-pressed="false">🎤 Sesli Usta</button>' +
      '<button type="button" class="btn-sm" id="da-voice-next">🔊 Sıradaki Parçayı Oku</button>' +
     '</div>' +
     '<div class="da-footer-nav">' +
      '<button type="button" id="da-prev-4">← Kontrole dön</button>' +
      '<button type="button" class="go" id="da-next-4">Üretim föyünü al →</button>' +
     '</div>' +
    '</div>';
   }

   // Step 5: Üretim föyünü al
   const missing = getMissingCritical();
   const ready = missing.length === 0;
   const kesimParts = bundle.parts.map(p => ({
    kod: p.id, ad: p.name, adet: Number(p.qty) || 1,
    boy: Number(p.length) || 0, en: Number(p.width) || 0, kalinlik: Number(p.thickness) || 0
   }));
   const cost = ready && window.TALAS.maliyet ? window.TALAS.maliyet.calculate(kesimParts, { woodMat: state.wood || 'oak', hardware: [] }) : null;

   return '<div class="da-card">' +
    '<div><h2>5. Üretim föyünü al</h2><p class="muted" style="margin:4px 0 0">Ekrandaki ve A4 yazdırılacak föydeki tüm ölçüler birebir aynıdır. Testere izi (' + KERF_MM + ' mm) net ölçüden ayrı gösterilir.</p></div>' +
    (!ready
     ? '<div class="da-banner is-err" id="da-cut-locked"><strong>Kesin kesim föyü kilitli:</strong> Eksik veya çelişkili bilgiler tamamlanmadan kesin kesim çıktısı verilmez.' +
        '<ul style="margin:6px 0 0;padding-left:18px">' + missing.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>' +
       '</div>' +
       '<div class="da-watermark">İstersen aşağıdan “Taslak · Kesime uygun değil” önizlemesini yazdırabilirsin.</div>'
     : '<div class="da-banner"><strong>Ölçüler eksiksiz!</strong> Son kontrol onayını işaretleyip A4 üretim föyünü yazdırabilir veya PDF olarak kaydedebilirsin.</div>') +
    '<div class="da-tbl-wrap"><table class="da-tbl"><thead><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Net Boy</th><th>En</th><th>Kalınlık</th><th>Uçlar</th><th>Birleşim</th></tr></thead><tbody>' +
     bundle.parts.map(p =>
      '<tr><td>' + esc(p.id) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.qty) + '</td><td><strong>' + esc(fmtMm(p.length)) + '</strong></td><td>' + esc(fmtMm(p.width)) + '</td><td>' + esc(fmtMm(p.thickness)) + '</td><td>' + esc((p.angleL || '90°') + ' / ' + (p.angleR || '90°')) + '</td><td>' + esc(p.joint || 'Belirsiz') + '</td></tr>'
     ).join('') +
    '</tbody></table></div>' +
    (cost
     ? '<div class="da-banner"><strong>Tahmini Ahşap &amp; Maliyet (' + esc(cost.woodName) + '):</strong> Net ' + window.TALAS.maliyet.fmtM3(cost.netM3) + ' · Fireli ' + window.TALAS.maliyet.fmtM3(cost.grossM3) + ' · <strong>' + window.TALAS.maliyet.fmtTL(cost.totalCost) + '</strong></div>'
     : '') +
    (state.savedMessage ? '<div class="da-banner">' + esc(state.savedMessage) + '</div>' : '') +
    (ready
     ? '<label class="chk"><input type="checkbox" id="da-final-confirm"' + (state.finalConfirmed ? ' checked' : '') + '> Ölçüleri, parça adetlerini ve testere izi payını (' + KERF_MM + ' mm) son kez kontrol ettim.</label>'
     : '') +
    '<div class="da-footer-nav">' +
     '<button type="button" id="da-prev-5">← Parçalara dön</button>' +
     '<div class="line">' +
      '<button type="button" id="da-save-proj">💾 Projeyi kaydet</button>' +
      (ready
       ? '<button type="button" class="go" id="da-print-final"' + (state.finalConfirmed ? '' : ' disabled') + '>🖨 A4 Üretim Föyünü Yazdır / PDF</button>'
       : '<button type="button" id="da-print-draft">📄 Taslak · Kesime uygun değil (Önizle / Yazdır)</button>') +
     '</div>' +
    '</div>' +
   '</div>';
  }

  function render(){
   const S = window.TALAS.final && window.TALAS.final.sozlesme;
   const savedList = S && S.store ? S.store.list().filter(p => !p.isTrial) : [];
   const steps = [
    [1, 'Fotoğrafını ekle'],
    [2, 'Ölçülerini gir'],
    [3, 'Birlikte kontrol et'],
    [4, 'Parçaları incele'],
    [5, 'Üretim föyünü al']
   ];

   container.innerHTML =
    '<div class="da-wrap" id="defter-asistan-root">' +
     '<div class="da-head">' +
      '<div>' +
       '<small style="color:#ffd27d">TALAŞ · KİŞİSEL MOBİLYA TASARIM ASİSTANI</small>' +
       '<h1>Ustanın Defteri</h1>' +
       '<p>Fotoğrafını ekle, ölçülerini kontrol et, kesim ve montaj planını çıkar.</p>' +
      '</div>' +
      '<div class="da-head-actions">' +
       (savedList.length
        ? '<select id="da-saved-select" aria-label="Kayıtlı projelerim"><option value="">Kayıtlı projelerim (' + savedList.length + ')</option>' +
           savedList.map(p => '<option value="' + esc(p.id) + '"' + (state.id === p.id ? ' selected' : '') + '>' + esc(p.title || p.id) + '</option>').join('') +
          '</select>'
        : '') +
       '<button type="button" class="btn-dark" id="da-open-pdf">📄 PDF Kılavuz İçe Aktar</button>' +
       '<button type="button" class="btn-dark" id="da-new-empty">＋ Yeni Boş Tasarım</button>' +
      '</div>' +
     '</div>' +
     '<nav class="da-steps" aria-label="Tasarım adımları">' +
      steps.map(([n, lbl]) =>
       '<button type="button" class="da-step-btn' + (state.step === n ? ' is-active' : (state.step > n ? ' is-done' : '')) + '" data-da-step="' + n + '">' +
        '<span class="da-step-num">' + (state.step > n ? '✓' : n) + '</span><span>' + esc(lbl) + '</span>' +
       '</button>'
      ).join('') +
     '</nav>' +
     renderStepBody() +
    '</div>';

   bindEvents();
  }

  function bindEvents(){
   container.querySelectorAll('[data-da-step]').forEach(btn => {
    btn.addEventListener('click', () => { state.step = Number(btn.dataset.daStep); render(); });
   });
   const selSaved = container.querySelector('#da-saved-select');
   if(selSaved) selSaved.addEventListener('change', e => { if(e.target.value) loadSavedProject(e.target.value); });
   const pdfBtn = container.querySelector('#da-open-pdf');
   if(pdfBtn) pdfBtn.addEventListener('click', () => { if(window.TALAS.uygulama) window.TALAS.uygulama.openHub('pdf'); });
   const newBtn = container.querySelector('#da-new-empty');
   if(newBtn) newBtn.addEventListener('click', () => { Object.assign(state, createEmptyState()); render(); });

   // Step 1
   const inCam = container.querySelector('#da-input-camera');
   const inGal = container.querySelector('#da-input-gallery');
   const inP2 = container.querySelector('#da-input-photo2');
   const bCam = container.querySelector('#da-btn-camera');
   const bGal = container.querySelector('#da-btn-gallery');
   const bChg = container.querySelector('#da-change-photo');
   const bRem = container.querySelector('#da-remove-photo');
   const bP2 = container.querySelector('#da-btn-photo2');
   const bChg2 = container.querySelector('#da-change-photo2');
   const bRem2 = container.querySelector('#da-remove-photo2');
   if(bCam && inCam) bCam.addEventListener('click', () => inCam.click());
   if(bGal && inGal) bGal.addEventListener('click', () => inGal.click());
   if(bChg && inGal) bChg.addEventListener('click', () => inGal.click());
   if(bRem) bRem.addEventListener('click', () => { state.photos.splice(0, 1); state.analysisStatus = 'idle'; render(); });
   if(bP2 && inP2) bP2.addEventListener('click', () => inP2.click());
   if(bChg2 && inP2) bChg2.addEventListener('click', () => inP2.click());
   if(bRem2) bRem2.addEventListener('click', () => { state.photos.splice(1, 1); render(); });
   if(inCam) inCam.addEventListener('change', e => handleFileSelected(e.target.files && e.target.files[0], 0));
   if(inGal) inGal.addEventListener('change', e => handleFileSelected(e.target.files && e.target.files[0], 0));
   if(inP2) inP2.addEventListener('change', e => handleFileSelected(e.target.files && e.target.files[0], 1));
   const next1 = container.querySelector('#da-next-1');
   if(next1) next1.addEventListener('click', () => { state.step = 2; render(); });

   // Step 2
   const bindDim = (sel, key) => {
    const el = container.querySelector(sel);
    if(!el) return;
    el.addEventListener('input', e => {
     state.dims[key] = e.target.value;
     state.dimSources[key] = 'kullanici';
     state.partOverrides = {};
     if(state.conflicts.some(c => c.choice)) state.needsRecheck = true;
     const liveEl = container.querySelector('#da-live-derived');
     const bundle = computeDerivedParts(state);
     if(liveEl && bundle.derived.raf_net_en !== undefined && bundle.derived.raf_net_en !== null){
      liveEl.innerHTML = '<strong>Canlı hesaplanan ara raf net boyu:</strong> <span style="font:bold 16px monospace">' + esc(fmtMm(bundle.derived.raf_net_en)) + '</span> <span class="da-pill is-calc">Hesaplanmış</span>';
     }
     const errHost = container.querySelector('#da-dim-errors');
     if(bundle.errors.length){
      if(errHost) errHost.innerHTML = bundle.errors.map(x => '<div>• ' + esc(x) + '</div>').join('');
      else render();
     }else if(errHost){
      render();
     }
    });
    el.addEventListener('change', () => render());
   };
   const titleEl = container.querySelector('#da-title');
   if(titleEl) titleEl.addEventListener('input', e => { state.title = e.target.value; });
   const typeEl = container.querySelector('#da-type');
   if(typeEl) typeEl.addEventListener('change', e => { state.productType = e.target.value; state.partOverrides = {}; render(); });
   bindDim('#da-w', 'width');
   bindDim('#da-h', 'height');
   bindDim('#da-d', 'depth');
   bindDim('#da-t', 'thickness');
   bindDim('#da-sc', 'shelfCount');
   bindDim('#da-clr', 'clearance');
   bindDim('#da-ref', 'refDim');
   const prev2 = container.querySelector('#da-prev-2');
   if(prev2) prev2.addEventListener('click', () => { state.step = 1; render(); });
   const next2 = container.querySelector('#da-next-2');
   if(next2) next2.addEventListener('click', () => { state.step = 3; render(); });

   // Step 3
   const consentEl = container.querySelector('#da-consent');
   if(consentEl) consentEl.addEventListener('change', e => { state.consentChecked = !!e.target.checked; });
   const runCheck = container.querySelector('#da-run-check');
   if(runCheck) runCheck.addEventListener('click', () => runPhotoMeasurementCheck());
   container.querySelectorAll('[data-cf-pick]').forEach(btn => {
    btn.addEventListener('click', () => {
     const cf = state.conflicts.find(c => c.id === btn.dataset.cfId);
     if(!cf) return;
     cf.choice = btn.dataset.cfPick;
     if(cf.choice === 'detected'){
      state.dims[cf.field] = String(cf.detectedValue);
      state.dimSources[cf.field] = 'belge';
     }else{
      state.dims[cf.field] = String(cf.userValue);
      state.dimSources[cf.field] = 'kullanici';
     }
     state.partOverrides = {};
     state.needsRecheck = false;
     render();
    });
   });
   const prev3 = container.querySelector('#da-prev-3');
   if(prev3) prev3.addEventListener('click', () => { state.step = 2; render(); });
   const next3 = container.querySelector('#da-next-3');
   if(next3) next3.addEventListener('click', () => { state.step = 4; render(); });

   // Step 4
   const woodEl = container.querySelector('#da-wood');
   if(woodEl) woodEl.addEventListener('change', e => { state.wood = e.target.value; render(); });
   const xrayEl = container.querySelector('#da-xray');
   if(xrayEl) xrayEl.addEventListener('click', () => { state.xray = !state.xray; render(); });
   container.querySelectorAll('[data-da-angle]').forEach(btn => {
    btn.addEventListener('click', () => { state.previewAngle = btn.dataset.daAngle; render(); });
   });
   container.querySelectorAll('[data-p-idx]').forEach(inp => {
    inp.addEventListener('change', e => {
     const idx = Number(inp.dataset.pIdx);
     const key = inp.dataset.pKey;
     const val = (key === 'qty' || key === 'length' || key === 'width' || key === 'thickness') ? parseNum(e.target.value) : e.target.value;
     if(state.productType === 'serbest'){
      if(state.customParts[idx]) state.customParts[idx][key] = val;
     }else{
      state.partOverrides[idx] = Object.assign({}, state.partOverrides[idx] || {}, { [key]: val });
     }
    });
   });
   container.querySelectorAll('[data-p-del]').forEach(btn => {
    btn.addEventListener('click', () => {
     state.customParts.splice(Number(btn.dataset.pDel), 1);
     render();
    });
   });
   const addPart = container.querySelector('#da-add-part');
   if(addPart) addPart.addEventListener('click', () => {
    if(state.productType !== 'serbest'){
     state.customParts = getPartsBundle().parts.slice();
     state.productType = 'serbest';
     state.partOverrides = {};
    }
    state.customParts.push({
     id: 'P' + String(state.customParts.length + 1).padStart(2, '0'),
     name: 'Yeni parça',
     qty: 1,
     length: parseNum(state.dims.width) || null,
     width: parseNum(state.dims.depth) || null,
     thickness: parseNum(state.dims.thickness) || 18,
     angleL: '90°',
     angleR: '90°',
     joint: 'Belirsiz',
     holes: 'Belirsiz',
     tip: ''
    });
    render();
   });
   const prev4 = container.querySelector('#da-prev-4');
   if(prev4) prev4.addEventListener('click', () => { state.step = 3; render(); });
   const next4 = container.querySelector('#da-next-4');
   if(next4) next4.addEventListener('click', () => { state.step = 5; render(); });

   if(state.step === 4 && window.TALAS.sesliUsta){
    const getDaPart = (idx) => {
     const list = getPartsBundle().parts;
     if(!list.length) return null;
     const i = ((idx % list.length) + list.length) % list.length;
     state.voicePartIdx = i;
     const p = list[i];
     return { code: p.id, name: p.name, qty: p.qty, length: p.length, width: p.width, thickness: p.thickness, angleL: p.angleL || '90°', angleR: p.angleR || '90°', hint: p.tip || '' };
    };
    const previewBox = container.querySelector('.da-card');
    if(previewBox) previewBox.style.position = 'relative';
    window.TALAS.sesliUsta.attach({
     containerEl: previewBox,
     getPartInfo: () => getDaPart(state.voicePartIdx),
     nextPart: () => getDaPart(state.voicePartIdx + 1),
     prevPart: () => getDaPart(state.voicePartIdx - 1),
     triggerAction: () => ({ spoken: 'Sonraki parçaya geçebilirsin.' })
    });
    const daMic = container.querySelector('#da-voice-mic');
    const daNextVoice = container.querySelector('#da-voice-next');
    if(daMic) daMic.addEventListener('click', () => window.TALAS.sesliUsta.toggleListening());
    if(daNextVoice) daNextVoice.addEventListener('click', () => window.TALAS.sesliUsta.handleCommand('sıradaki parça'));
   }

   // Step 5
   const finChk = container.querySelector('#da-final-confirm');
   if(finChk) finChk.addEventListener('change', e => {
    state.finalConfirmed = !!e.target.checked;
    const pBtn = container.querySelector('#da-print-final');
    if(pBtn) pBtn.disabled = !state.finalConfirmed;
   });
   const saveBtn = container.querySelector('#da-save-proj');
   if(saveBtn) saveBtn.addEventListener('click', () => { saveCurrentProject(); render(); });
   const printFinal = container.querySelector('#da-print-final');
   if(printFinal) printFinal.addEventListener('click', () => {
    if(sheetEl) sheetEl.innerHTML = buildPrintSheetHtml(false);
    window.print();
   });
   const printDraft = container.querySelector('#da-print-draft');
   if(printDraft) printDraft.addEventListener('click', () => {
    if(sheetEl) sheetEl.innerHTML = buildPrintSheetHtml(true);
    window.print();
   });
   const prev5 = container.querySelector('#da-prev-5');
   if(prev5) prev5.addEventListener('click', () => { state.step = 4; render(); });
  }

  render();

  return {
   getState: () => state,
   getPartsBundle,
   buildPrintSheetHtml,
   applyAnalysisResult,
   setStep: n => { state.step = n; render(); },
   unmount: () => { container.innerHTML = ''; }
  };
 }

 return {
  PRODUCT_TYPES,
  computeDerivedParts,
  mount
 };
})();
