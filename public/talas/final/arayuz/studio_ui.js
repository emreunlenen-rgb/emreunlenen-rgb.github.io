window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 11 · Ürün Deneyimi, Erişilebilirlik ve Kalite
// - İki girişli sakin yetişkin ürün deneyimi: "Projemi yap" (birincil, kilitsiz) & "Bana öğret" (ikincil)
// - Kişisel kayıtlardan tamamen izole deneme örnekleri ve tek tık sıfırlama
// - Paket 01–10'u tek revizyonlu Project sözleşmesi üzerinde orkestre eden uçtan uca stüdyo
// - Kaynak şeffaflığı şeridi: Canlı API / Yerel Hesap / Kayıtlı Örnek / Elle Girilen Veri
// - WCAG erişilebilirlik, 360px mobil & 1440px masaüstü duyarlı tasarım, çevrimdışı dayanıklılık
window.TALAS.final.arayuz = (function(){
 'use strict';

 const VERSION = '1.0.0';
 const STYLE_ID = 'talas-final-studio-styles';

 // Modülleri her erişimde güvenli biçimde oku (eksik alt modüllerde asla patlamaz)
 function mods(){
  const f = (window.TALAS && window.TALAS.final) || {};
  return {
   sozlesme: f.sozlesme || null,
   ornekler: f.ornekler || null,
   ai: f.ai || null,
   belge: f.belge || null,
   inceleme: f.inceleme || null,
   geometri: f.geometri || null,
   ucboyut: f.ucboyut || null,
   atolye: f.atolye || null,
   kesim: f.kesim || null,
   zaman: f.zaman || null,
   rapor: f.rapor || null,
   kayit: f.kayit || null
  };
 }

 function esc(raw){
  return String(raw === null || raw === undefined ? '' : raw)
   .replace(/&/g, '&amp;')
   .replace(/</g, '&lt;')
   .replace(/>/g, '&gt;')
   .replace(/"/g, '&quot;')
   .replace(/'/g, '&#39;');
 }

 function deepClone(v){
  return JSON.parse(JSON.stringify(v));
 }

 function parseDec(raw){
  const S = mods().sozlesme;
  if(S && typeof S.parseDecimal === 'function') return S.parseDecimal(raw);
  if(raw === null || raw === undefined || raw === '') return null;
  if(typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim().replace(/\s+/g, '').replace(',', '.');
  if(!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
 }

 function fmtNum(n){
  const S = mods().sozlesme;
  if(S && typeof S.fmtNum === 'function') return S.fmtNum(n);
  if(n === null || n === undefined || !Number.isFinite(Number(n))) return 'Bilinmiyor';
  const v = Number(n);
  return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2))).replace('.', ',');
 }

 function fmtTry(val){
  const K = mods().kesim;
  if(K && typeof K.formatCurrency === 'function') return K.formatCurrency(val, 'TRY');
  if(val === null || val === undefined || !Number.isFinite(Number(val))) return 'Eksik fiyat';
  return Number(val).toFixed(2).replace('.', ',') + ' ₺';
 }

 function fmtClock(totalSec){
  const s = Math.max(0, Math.round(Number(totalSec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
 }

 function isOnline(){
  try{ return typeof navigator !== 'undefined' && navigator.onLine !== false; }
  catch(_){ return true; }
 }

 // ---------------------------------------------------------------------------
 // 1. TASARIM DİLİ & ERİŞİLEBİLİR DUYARLI CSS (360px mobil + 1440px masaüstü)
 // ---------------------------------------------------------------------------
 function ensureStyles(){
  if(typeof document === 'undefined') return;
  if(document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = [
   '.tfs-root,.tfs-hero{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#193830;line-height:1.5;box-sizing:border-box}',
   '.tfs-root *,.tfs-hero *{box-sizing:border-box}',
   '.tfs-hero{background:#f3f0e6;border:1px solid #c2c8b9;border-radius:14px;padding:24px;max-width:1280px;margin:0 auto}',
   '.tfs-hero-head{margin-bottom:18px}',
   '.tfs-kicker{display:inline-block;font:700 12px/1.2 monospace;letter-spacing:.08em;text-transform:uppercase;color:#193830;background:#e4e9dc;padding:5px 10px;border-radius:999px;margin-bottom:8px}',
   '.tfs-hero h1,.tfs-root h1,.tfs-root h2,.tfs-root h3{font-family:Georgia,"Times New Roman",serif;color:#193830;margin:0 0 8px}',
   '.tfs-hero h1{font-size:clamp(24px,3.6vw,38px);line-height:1.15}',
   '.tfs-lead{margin:0;color:#2f4c43;max-width:740px;font-size:15.5px}',
   '.tfs-entry-grid{display:grid;grid-template-columns:1.35fr 1fr;gap:16px;margin:18px 0}',
   '.tfs-entry-card{border-radius:12px;padding:20px;display:flex;flex-direction:column;gap:12px;border:2px solid #c2c8b9;background:#fffdf5}',
   '.tfs-entry-primary{background:#193830;color:#f7f4ea;border-color:#193830}',
   '.tfs-entry-primary h2,.tfs-entry-primary p,.tfs-entry-primary li{color:#f7f4ea}',
   '.tfs-entry-primary .tfs-entry-pill{background:rgba(245,212,140,.2);color:#f5d48c;border:1px solid rgba(245,212,140,.45)}',
   '.tfs-entry-secondary{background:#fffdf5;color:#193830;border-color:#b8bfa9}',
   '.tfs-entry-pill{display:inline-flex;align-items:center;gap:6px;width:fit-content;padding:4px 10px;border-radius:999px;font:700 12px monospace;background:#e7eee8;color:#193830;border:1px solid #b3c8bd}',
   '.tfs-entry-list{margin:0;padding-left:18px;font-size:14px;display:flex;flex-direction:column;gap:4px}',
   '.tfs-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:10px 16px;border-radius:8px;border:1.5px solid #193830;background:#fffdf5;color:#193830;font:700 14.5px/1.25 system-ui,sans-serif;cursor:pointer;text-decoration:none;transition:background .15s,color .15s,border-color .15s}',
   '.tfs-btn:hover:not(:disabled){background:#f5bc55;color:#152821;border-color:#b97f1d}',
   '.tfs-btn:focus-visible,.tfs-input:focus-visible,.tfs-select:focus-visible,.tfs-tab:focus-visible,summary:focus-visible{outline:3px solid #f5bc55;outline-offset:2px}',
   '.tfs-btn:disabled{opacity:.5;cursor:not-allowed}',
   '.tfs-btn-primary{background:#193830;color:#ffffff;border-color:#193830}',
   '.tfs-btn-accent{background:#f5bc55;color:#152821;border-color:#c98d22}',
   '.tfs-btn-accent:hover:not(:disabled){background:#ffd074;color:#12221c}',
   '.tfs-btn-subtle{background:#ece9dd;color:#193830;border-color:#b7bfae}',
   '.tfs-btn-sm{min-height:38px;padding:7px 12px;font-size:13px}',
   '.tfs-examples-bar{background:#ece9dd;border:1px solid #c2c8b9;border-radius:10px;padding:14px 16px;margin-top:8px}',
   '.tfs-examples-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}',
   '.tfs-examples-head strong{font-size:14px;color:#193830}',
   '.tfs-trial-note{font-size:12.5px;color:#2e4f44;background:#dde7e0;padding:3px 9px;border-radius:999px;font-weight:600}',
   '.tfs-btn-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',

   /* Studio Shell */
   '.tfs-root{background:#f3f0e6;border:1px solid #c2c8b9;border-radius:14px;padding:18px;max-width:1360px;margin:0 auto}',
   '.tfs-topbar{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid #c9cfc0}',
   '.tfs-title-wrap h2{font-size:clamp(20px,2.4vw,28px);margin-bottom:4px}',
   '.tfs-meta-line{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:13px;color:#355148}',
   '.tfs-rev-pill{background:#193830;color:#fff;padding:3px 9px;border-radius:999px;font:700 12px monospace}',
   '.tfs-trial-pill{background:#f5e4bc;color:#5a3b08;border:1px solid #cfa34b;padding:3px 9px;border-radius:999px;font:700 12px monospace}',
   '.tfs-offline-pill{background:#f6e2dc;color:#7a2614;border:1px solid #c87b69;padding:3px 9px;border-radius:999px;font:700 12px monospace}',

   /* Source Transparency Strip */
   '.tfs-source-strip{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0;padding:10px 12px;background:#fffdf5;border:1px solid #c6ccbe;border-radius:10px}',
   '.tfs-source-title{font:700 12px monospace;text-transform:uppercase;color:#3c584e;margin-right:4px}',
   '.tfs-src-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font:700 12.5px system-ui,sans-serif;border:1.5px solid #c6ccbe;background:#f0eee4;color:#4a5d56}',
   '.tfs-src-badge.is-active{border-color:#193830;background:#e1efe7;color:#14332a}',
   '.tfs-src-badge[data-tfs-source-badge="canli_api"].is-active{background:#dceef7;border-color:#1f6585;color:#113d52}',
   '.tfs-src-badge[data-tfs-source-badge="kayitli_ornek"].is-active{background:#f8eccb;border-color:#b88422;color:#573b06}',
   '.tfs-src-badge[data-tfs-source-badge="elle_girilen"].is-active{background:#e4f2e8;border-color:#266d4e;color:#123c2a}',
   '.tfs-src-dot{width:8px;height:8px;border-radius:50%;background:#96a39c;display:inline-block}',
   '.tfs-src-badge.is-active .tfs-src-dot{background:#1f7a53}',

   /* Dismissible Toast */
   '.tfs-toast{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 14px;border-radius:10px;margin:10px 0;border:1.5px solid #2b6b51;background:#e4f2ea;color:#14362a;font-size:14px;font-weight:600}',
   '.tfs-toast.is-warn{background:#fbf0d6;border-color:#c28b24;color:#543806}',
   '.tfs-toast.is-error{background:#fae6e0;border-color:#a3361b;color:#661a0a}',
   '.tfs-toast-close{min-height:34px;padding:4px 10px;border-radius:6px;border:1px solid currentColor;background:transparent;color:inherit;font:700 13px system-ui,sans-serif;cursor:pointer;flex-shrink:0}',

   /* Tabs */
   '.tfs-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 16px;padding-bottom:10px;border-bottom:2px solid #c6ccbe}',
   '.tfs-tab{min-height:44px;padding:9px 15px;border-radius:8px;border:1.5px solid #aeb8a7;background:#eae7db;color:#193830;font:700 14px system-ui,sans-serif;cursor:pointer}',
   '.tfs-tab[aria-selected="true"]{background:#193830;color:#ffffff;border-color:#193830}',
   '.tfs-tab:hover:not([aria-selected="true"]){background:#f5bc55;color:#152821;border-color:#b97f1d}',

   /* Grids & Cards */
   '.tfs-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}',
   '.tfs-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}',
   '.tfs-card{background:#fffdf5;border:1px solid #c2c8b9;border-radius:11px;padding:16px}',
   '.tfs-card-dark{background:#193830;color:#f5f2e8;border-color:#193830}',
   '.tfs-card-dark h3,.tfs-card-dark p,.tfs-card-dark small{color:#f5f2e8}',
   '.tfs-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:12px 0}',
   '.tfs-metric{background:#eef4ef;border:1px solid #b7d0c1;border-radius:9px;padding:11px 13px}',
   '.tfs-metric small{display:block;font:600 12px system-ui,sans-serif;color:#35554a;margin-bottom:4px}',
   '.tfs-metric strong{display:block;font:800 22px/1.15 ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums;color:#14362a}',
   '.tfs-metric .tfs-sub{display:block;font-size:12px;color:#3e5c52;margin-top:4px}',

   /* Inputs & Forms */
   '.tfs-field-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:12px;margin:10px 0}',
   '.tfs-field{display:flex;flex-direction:column;gap:5px;padding:10px;border-radius:8px;background:#f7f5ec;border:1px solid #d4d8ca}',
   '.tfs-field label{font-size:13.5px;font-weight:700;color:#193830;display:flex;justify-content:space-between;gap:6px;align-items:center}',
   '.tfs-input,.tfs-select{width:100%;min-height:42px;padding:8px 11px;border-radius:7px;border:1.5px solid #8fa197;background:#ffffff;color:#193830;font:600 15px ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums}',
   '.tfs-input[aria-invalid="true"]{border-color:#a3361b;background:#fff4f1}',
   '.tfs-src-tag{display:inline-block;padding:2px 7px;border-radius:999px;font:700 11px monospace;background:#e4e9dc;color:#193830}',
   '.tfs-src-tag.is-belge{background:#dceef7;color:#123e54}',
   '.tfs-src-tag.is-kullanici{background:#dff2e6;color:#14462e}',
   '.tfs-src-tag.is-hesap{background:#e7e6f7;color:#2c2863}',
   '.tfs-src-tag.is-varsayim{background:#f8eccb;color:#5a3b08}',
   '.tfs-src-tag.is-bilinmiyor{background:#f8dfd8;color:#7a2110}',

   /* Alerts & Gates */
   '.tfs-banner{padding:12px 14px;border-radius:9px;margin:10px 0;font-size:14px;border-left:4px solid #2b6b51;background:#e7f3ec;color:#14362a}',
   '.tfs-banner.is-locked{border-left-color:#a3361b;background:#fae8e3;color:#5f1a0a}',
   '.tfs-banner.is-warn{border-left-color:#c28b24;background:#fbf2da;color:#543806}',
   '.tfs-banner ul{margin:6px 0 0;padding-left:18px}',

   /* Tables */
   '.tfs-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:10px 0}',
   '.tfs-table{width:100%;border-collapse:collapse;font-size:13.5px;min-width:460px}',
   '.tfs-table th,.tfs-table td{padding:9px 10px;border-bottom:1px solid #d5dacd;text-align:left;vertical-align:top}',
   '.tfs-table th{background:#ebe8dc;color:#193830;font:700 12px monospace;text-transform:uppercase}',
   '.tfs-num{font-family:ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums;font-weight:700}',

   /* 3D Preview & Gap Close-up */
   '.tfs-svg-stage{width:100%;height:auto;display:block;background:#162520;border:1px solid #355046;border-radius:10px;margin:8px 0}',
   '.tfs-gap-box{background:#fbf2da;border:2px solid #c98d22;border-radius:10px;padding:12px 14px;margin:10px 0;color:#4a3006}',
   '.tfs-gap-box strong{font-family:ui-monospace,Consolas,monospace;font-size:16px}',

   /* Route & Operations */
   '.tfs-op-list{list-style:none;margin:10px 0;padding:0;display:flex;flex-direction:column;gap:8px}',
   '.tfs-op-item{border:1px solid #c8cec0;border-radius:9px;padding:11px 13px;background:#faf8f0}',
   '.tfs-op-item.is-yapilabilir{border-left:4px solid #247250}',
   '.tfs-op-item.is-disarida_hazirlat{border-left:4px solid #c28b24}',
   '.tfs-op-item.is-ek_bilgi_gerekli,.tfs-op-item.is-uzman_destegi{border-left:4px solid #a3361b}',
   '.tfs-op-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}',

   /* Stopwatch */
   '.tfs-stopwatch{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 14px;border-radius:10px;background:#193830;color:#f5f2e8;margin:12px 0}',
   '.tfs-sw-clock{font:800 28px/1 ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums;color:#f5d48c;min-width:94px}',

   /* Collapsible secondary panels */
   '.tfs-details{border:1px solid #c6ccbe;border-radius:9px;background:#f7f4ea;padding:10px 13px;margin:12px 0}',
   '.tfs-details summary{cursor:pointer;font-weight:700;color:#193830;list-style:none;display:flex;justify-content:space-between;align-items:center}',
   '.tfs-details summary::-webkit-details-marker{display:none}',
   '.tfs-details summary::after{content:"▸";font-size:14px;transition:transform .15s}',
   '.tfs-details[open] summary::after{transform:rotate(90deg)}',
   '.tfs-details-body{margin-top:10px;padding-top:10px;border-top:1px solid #d5dacd}',

   /* Responsive breakpoints: 360px mobile & tablet */
   '@media (max-width: 900px){',
   ' .tfs-entry-grid,.tfs-grid-2,.tfs-grid-3{grid-template-columns:1fr}',
   '}',
   '@media (max-width: 480px){',
   ' .tfs-hero,.tfs-root{padding:12px;border-radius:10px}',
   ' .tfs-entry-card,.tfs-card{padding:13px}',
   ' .tfs-tabs{gap:6px}',
   ' .tfs-tab{flex:1 1 calc(50% - 6px);text-align:center;padding:8px 10px;font-size:13px}',
   ' .tfs-btn{width:100%}',
   ' .tfs-btn-sm{width:auto}',
   ' .tfs-metric strong{font-size:19px}',
   '}',
   '@media print{',
   ' .tfs-tabs,.tfs-toast,.tfs-no-print,.tfs-stopwatch{display:none!important}',
   ' .tfs-root{border:none;background:#fff;padding:0}',
   ' .tfs-card{break-inside:avoid;border-color:#999}',
   '}'
  ].join('\n');
  document.head.appendChild(style);
 }

 // ---------------------------------------------------------------------------
 // 2. GÖRSELSİZ JSON DIŞA AKTARIM & KAYNAK ŞEFFAFLIĞI YARDIMCILARI
 // ---------------------------------------------------------------------------
 function stripImagesFromExport(value){
  const IMAGE_KEY_RE = /^(image|img|photo|thumbnail|preview|blob|rawBytes|fileBuffer|dataUrl|imageDataUrl|thumbnailDataUrl|base64)/i;
  function walk(node){
   if(node === null || node === undefined) return node;
   if(typeof node === 'string'){
    if(/^data:image\//i.test(node) || /^blob:/i.test(node)){
     return '[gorsel_haric_tutuldu]';
    }
    return node;
   }
   if(Array.isArray(node)) return node.map(walk);
   if(typeof node === 'object'){
    const out = {};
    Object.keys(node).forEach(k => {
     if(IMAGE_KEY_RE.test(k)) return;
     const v = node[k];
     if(typeof v === 'string' && (/^data:image\//i.test(v) || /^blob:/i.test(v))) return;
     out[k] = walk(v);
    });
    return out;
   }
   return node;
  }
  return walk(deepClone(value));
 }

 function exportProjectJsonWithoutImages(project){
  const cleaned = stripImagesFromExport(project || {});
  return JSON.stringify({
   exportedBy: 'TALAS Final Studio v' + VERSION,
   exportedAt: new Date().toISOString(),
   imagesIncluded: false,
   project: cleaned
  }, null, 2);
 }

 function computeSourceBadges(project, extraState){
  const p = project || {};
  const st = extraState || {};
  const M = p.measurements || {};
  const keys = Object.keys(M);
  const hasLiveApi = st.liveApiUsed === true && !(p.sourceRef && p.sourceRef.demo);
  const hasCalc = keys.some(k => M[k] && M[k].source === 'hesap') || !!st.lastBudget || !!st.lastTimeline;
  const hasExample = !!(p.isTrial || (p.sourceRef && (p.sourceRef.demo || p.sourceRef.kind === 'ornek_belge' || p.sourceRef.kind === 'senaryo')));
  const hasManual = keys.some(k => M[k] && M[k].source === 'kullanici') || (p.sourceRef && p.sourceRef.kind === 'manuel');

  return [
   {
    id: 'canli_api',
    label: 'Canlı API',
    active: hasLiveApi,
    detail: hasLiveApi ? 'Etkin' : 'Kapalı'
   },
   {
    id: 'yerel_hesap',
    label: 'Yerel Hesap',
    active: hasCalc,
    detail: hasCalc ? 'Aktif' : 'Bekliyor'
   },
   {
    id: 'kayitli_ornek',
    label: 'Kayıtlı Örnek',
    active: hasExample,
    detail: hasExample ? (p.isTrial ? 'Deneme' : 'Örnek') : 'Hayır'
   },
   {
    id: 'elle_girilen',
    label: 'Elle Girilen Veri',
    active: hasManual,
    detail: hasManual ? 'Var' : 'Yok'
   }
  ];
 }

 // ---------------------------------------------------------------------------
 // 3. İKİ GİRİŞLİ SAKİN YETİŞKİN KARŞILAMA (renderTwoEntryHero)
 //    Birincil: "Projemi yap" (sıfır ders/puan kilidi!)
 //    İkincil:  "Bana öğret" (rehberli Ustalık Defteri & alet eğitimi)
 // ---------------------------------------------------------------------------
 function buildExampleProject(key, opts){
  const M = mods();
  const isTrial = opts && opts.isTrial !== undefined ? !!opts.isTrial : true;
  if(M.ornekler){
   if(key === 'atolyemi_kuruyorum' || key === 'tezgah'){
    return M.ornekler.createAtolyemiKuruyorumTezgah({ isTrial });
   }
   if(key === 'atolyemi_dolap' || key === 'dolap'){
    return M.ornekler.createAtolyemiKuruyorumDolap({ isTrial });
   }
   if(key === 'ornek_a'){
    return M.ornekler.createOrnekARaf({ isTrial });
   }
   if(key === 'ornek_b'){
    return M.ornekler.createOrnekBKitaplikFoto({ isTrial });
   }
  }
  if(M.sozlesme){
   return M.sozlesme.createProject({
    id: isTrial ? 'deneme-yeni-proje' : undefined,
    title: 'Yeni Mobilya Projesi',
    templateId: 'raf',
    isTrial
   });
  }
  return {
   id: 'deneme-proje',
   revision: 1,
   title: 'Yeni Mobilya Projesi',
   templateId: 'raf',
   mode: 'sifirdan_uretim',
   isTrial,
   sourceRef: { kind: 'manuel', demo: isTrial },
   measurements: {},
   parts: [],
   joints: [],
   operations: [],
   evidence: [],
   issues: [],
   assumptions: [],
   approvals: [],
   history: [],
   meta: {}
  };
 }

 function renderTwoEntryHeroHtml(){
  return '<section class="tfs-hero" role="region" aria-label="TALAŞ başlangıç seçimi">' +
   '<div class="tfs-hero-head">' +
    '<span class="tfs-kicker">TALAŞ · Sakin Marangozluk Stüdyosu</span>' +
    '<h1>Bugün ne yapmak istiyorsun?</h1>' +
    '<p class="tfs-lead">Önce üretim, yanında öğrenme: ders veya puan kilidi olmadan doğrudan kendi mobilya projeni planlayabilir ya da Ustalık Defteri ile temel atölye becerilerini geliştirebilirsin.</p>' +
   '</div>' +

   '<div class="tfs-entry-grid">' +
    '<article class="tfs-entry-card tfs-entry-primary" data-tfs-entry="projemi-yap" aria-label="Projemi yap — Birincil serbest üretim stüdyosu">' +
     '<span class="tfs-entry-pill">Birincil · Ders veya Puan Kilidi Yok</span>' +
     '<h2>Projemi yap</h2>' +
     '<p>Fotoğraf, PDF kılavuz veya sıfırdan ölçüyle kendi mobilya projeni tasarla; 3D montaj, kişisel atölye rotası, kesim planı, bütçe ve süre simülasyonunu tek revizyonda gör.</p>' +
     '<ul class="tfs-entry-list">' +
      '<li>Ölçü ve kaynak şeffaflığı (Belge / Kullanıcı / Hesap / Varsayım)</li>' +
      '<li>Kalınlık değişiminde anında parça, 3D, bütçe ve süre güncellemesi</li>' +
      '<li>İnternet olmadan da tamamen yerel çalışma</li>' +
     '</ul>' +
     '<div class="tfs-btn-row" style="margin-top:auto">' +
      '<button type="button" class="tfs-btn tfs-btn-accent" data-tfs-action="start-project" aria-label="Projemi yap stüdyosunu aç">Projemi yap</button>' +
     '</div>' +
    '</article>' +

    '<article class="tfs-entry-card tfs-entry-secondary" data-tfs-entry="bana-ogret" aria-label="Bana öğret — Rehberli Ustalık Defteri">' +
     '<span class="tfs-entry-pill">İkincil · Rehberli Öğrenme</span>' +
     '<h2>Bana öğret</h2>' +
     '<p>Ölçüm, gönye, kerf payı, güvenli alet kullanımı ve adım adım marangozluk alıştırmalarıyla Ustalık Defteri üzerinde pratik yap.</p>' +
     '<ul class="tfs-entry-list">' +
      '<li>El aletleri ve makineler için güvenlik kontrol listeleri</li>' +
      '<li>Adım adım montaj rehberleri ve atölye kütüphanesi</li>' +
      '<li>Kişisel ilerleme ve rozet kayıtları korunur</li>' +
     '</ul>' +
     '<div class="tfs-btn-row" style="margin-top:auto">' +
      '<button type="button" class="tfs-btn" data-tfs-action="start-learn" aria-label="Bana öğret modunu aç">Bana öğret</button>' +
     '</div>' +
    '</article>' +
   '</div>' +

   '<div class="tfs-examples-bar" role="region" aria-label="Hızlı başlangıç ve izole deneme örnekleri">' +
    '<div class="tfs-examples-head">' +
     '<strong>Tek tıkla deneme örneği aç</strong>' +
     '<span class="tfs-trial-note">Deneme örnekleri kişisel kayıtlarınızı etkilemez</span>' +
    '</div>' +
    '<div class="tfs-btn-row">' +
     '<button type="button" class="tfs-btn tfs-btn-primary tfs-btn-sm" data-tfs-example="atolyemi_kuruyorum" aria-label="Atölyemi Kuruyorum ana örneğini aç">🛠 Atölyemi Kuruyorum (Ana Örnek)</button>' +
     '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-example="ornek_a" aria-label="Örnek A 800 milimetre raf örneğini aç">Örnek A (800 mm Raf · 18→16)</button>' +
     '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-example="ornek_b" aria-label="Örnek B ölçeksiz fotoğraf örneğini aç">Örnek B (Ölçeksiz Fotoğraf)</button>' +
     '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-action="reset-trial" aria-label="Deneme örneğini sıfırla">↺ Deneme Örneğini Sıfırla</button>' +
    '</div>' +
   '</div>' +
  '</section>';
 }

 // renderTwoEntryHero(callbacks) -> HTMLElement
 // renderTwoEntryHero(containerEl, callbacks) -> { element, unmount }
 function renderTwoEntryHero(arg1, arg2){
  ensureStyles();
  const isContainer = arg1 && typeof arg1 === 'object' && arg1.nodeType === 1;
  const container = isContainer ? arg1 : null;
  const callbacks = (isContainer ? arg2 : arg1) || {};

  const wrapper = document.createElement('div');
  wrapper.innerHTML = renderTwoEntryHeroHtml();
  const heroEl = wrapper.firstElementChild;

  function onClick(e){
   const btn = e.target && e.target.closest ? e.target.closest('button') : null;
   if(!btn) return;
   const action = btn.getAttribute('data-tfs-action');
   const exKey = btn.getAttribute('data-tfs-example');

   if(action === 'start-project'){
    const proj = buildExampleProject('atolyemi_kuruyorum', { isTrial: true });
    if(typeof callbacks.onStartProject === 'function') callbacks.onStartProject(proj);
    else if(typeof callbacks.onProjemiYap === 'function') callbacks.onProjemiYap(proj);
    return;
   }
   if(action === 'start-learn'){
    if(typeof callbacks.onStartLearn === 'function') callbacks.onStartLearn();
    else if(typeof callbacks.onBanaOgret === 'function') callbacks.onBanaOgret();
    return;
   }
   if(action === 'reset-trial'){
    if(typeof callbacks.onResetTrial === 'function') callbacks.onResetTrial();
    return;
   }
   if(exKey){
    const proj = buildExampleProject(exKey, { isTrial: true });
    if(typeof callbacks.onLoadExample === 'function') callbacks.onLoadExample(exKey, proj);
    else if(typeof callbacks.onStartProject === 'function') callbacks.onStartProject(proj);
   }
  }

  heroEl.addEventListener('click', onClick);

  if(container){
   container.innerHTML = '';
   container.appendChild(heroEl);
   return {
    element: heroEl,
    unmount: function(){
     heroEl.removeEventListener('click', onClick);
     if(heroEl.parentNode === container) container.removeChild(heroEl);
    }
   };
  }

  heroEl._tfsCleanup = function(){ heroEl.removeEventListener('click', onClick); };
  return heroEl;
 }

 // ---------------------------------------------------------------------------
 // 4. 2D/3D YEDEK SVG GÖRÜNÜMLERİ (WebGL olmadan da net, duyarlı görseller)
 // ---------------------------------------------------------------------------
 function renderAssemblyPreviewSvg(project, ucboyutCtrl, gapInfo){
  const M = mods();
  const parts = (project && Array.isArray(project.parts)) ? project.parts : [];
  const state = ucboyutCtrl && typeof ucboyutCtrl.getState === 'function' ? ucboyutCtrl.getState() : null;
  const layout = M.ucboyut && typeof M.ucboyut.buildAssemblyLayout === 'function'
   ? M.ucboyut.buildAssemblyLayout(project)
   : null;

  const w = 520, h = 230;
  let inner = '';

  // Zemin ve tezgah referans cizgisi
  inner += '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="#15231e"/>';
  inner += '<line x1="24" y1="196" x2="496" y2="196" stroke="#355247" stroke-width="1.5" stroke-dasharray="4 4"/>';

  if(layout && Array.isArray(layout.nodes) && layout.nodes.length){
   const b = layout.boundsMm || { minX: -400, maxX: 400, minY: 0, maxY: 900, widthMm: 800, heightMm: 900 };
   const spanX = Math.max(200, b.widthMm || 800);
   const spanY = Math.max(200, b.heightMm || 800);
   const scale = Math.min(340 / spanX, 132 / spanY);
   const exploded = state ? (state.exploded || 0) : 0;
   const cam = state ? state.cameraPreset : 'izometrik';
   const showDim = state ? state.dimensionLines : true;
   const cx = 260;
   const baseY = 188;

   layout.nodes.forEach((n, idx) => {
    const dir = n.explodeDir || [0, 1, 0];
    const ex = (dir[0] || 0) * (n.explodeDistMm || 80) * exploded;
    const ey = (dir[1] || 0) * (n.explodeDistMm || 80) * exploded;
    const xMm = (n.basePos.x + (n.userOffset ? n.userOffset.x : 0) + ex) - (b.minX + b.maxX) / 2;
    const yMm = (n.basePos.y + (n.userOffset ? n.userOffset.y : 0) + ey) - b.minY;
    const pw = Math.max(8, (n.sizeMm.w || 60) * scale);
    const ph = Math.max(8, (n.sizeMm.h || 20) * scale);
    const rx = cx + xMm * scale - pw / 2 + (cam === 'izometrik' ? (idx % 3) * 3 : 0);
    const ry = baseY - yMm * scale - ph;
    const fill = n.representative ? '#4d5d56' : (n.sceneMatKey === 'pine' ? '#d9b37c' : '#c89b5d');
    const stroke = (state && state.selectedPartId === n.partId) ? '#f5bc55' : '#261a0e';
    inner += '<rect x="' + rx.toFixed(1) + '" y="' + ry.toFixed(1) + '" width="' + pw.toFixed(1) + '" height="' + ph.toFixed(1) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3" opacity="' + (n.representative ? '0.68' : '0.94') + '"/>';
    if(pw > 38 && ph > 14){
     inner += '<text x="' + (rx + pw / 2).toFixed(1) + '" y="' + (ry + ph / 2 + 4).toFixed(1) + '" text-anchor="middle" fill="#18120a" font-size="9.5" font-family="monospace" font-weight="bold">' + esc(n.partId) + '</text>';
    }
   });

   if(showDim){
    inner += '<text x="20" y="22" fill="#f5d48c" font-size="11" font-family="monospace" font-weight="bold">' +
     'Kamera: ' + esc(cam) + ' · Dış: ' + esc(fmtNum(b.widthMm)) + '×' + esc(fmtNum(b.heightMm)) + '×' + esc(fmtNum(b.depthMm)) + ' mm · Patlatma: %' + Math.round(exploded * 100) + '</text>';
   }
  }else{
   inner += '<text x="260" y="112" text-anchor="middle" fill="#b7cfc5" font-size="13" font-family="system-ui">Parça boyutları doğrulandığında 3D dijital montaj yerleşimi burada görünür.</text>';
  }

  if(gapInfo && gapInfo.applicable && gapInfo.extraGapMm > 0){
   inner += '<rect x="18" y="198" width="484" height="24" rx="5" fill="#4f3509" stroke="#f5bc55"/>';
   inner += '<text x="260" y="214" text-anchor="middle" fill="#ffe19e" font-size="11" font-family="monospace" font-weight="bold">' +
    'Yakın Çekim: 18→' + esc(fmtNum(gapInfo.currentThicknessMm)) + ' mm · Eski raf ' + esc(fmtNum(gapInfo.oldShelfLenMm)) +
    ' mm kalırsa +' + esc(fmtNum(gapInfo.extraGapMm)) + ' mm ekstra boşluk (+' + esc(fmtNum(gapInfo.extraGapPerSideMm)) + ' mm/yan) · Yeni raf: ' + esc(fmtNum(gapInfo.newShelfLenMm)) + ' mm</text>';
  }else{
   inner += '<text x="20" y="216" fill="#9fbcb0" font-size="10.5" font-family="monospace">Parça türü: ' + parts.length + ' · Matematiksel AABB çarpışma kontrolü görsel temsilden ayrıdır.</text>';
  }

  return '<svg class="tfs-svg-stage" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="3D dijital montaj önizlemesi">' + inner + '</svg>';
 }

 function renderFallback2DSheetSvg(sheet){
  const w = 520, h = 190;
  const sw = Math.max(100, Number(sheet.sheetW || 2440));
  const sh = Math.max(100, Number(sheet.sheetH || 1220));
  const scale = Math.min(460 / sw, 130 / sh);
  const ox = 28, oy = 32;
  let inner = '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="#15231e"/>';
  inner += '<text x="' + ox + '" y="20" fill="#f5d48c" font-size="11" font-family="monospace" font-weight="bold">Levha ' + esc(sheet.index || 1) + ' · ' + sw + '×' + sh + ' mm · Sezgisel 2D yerleşim (garantili optimum değildir)</text>';
  inner += '<rect x="' + ox + '" y="' + oy + '" width="' + (sw * scale).toFixed(1) + '" height="' + (sh * scale).toFixed(1) + '" fill="#243a32" stroke="#7ea896" stroke-width="1.5"/>';
  (sheet.placed || []).forEach(p => {
   const px = ox + (p.x || 0) * scale;
   const py = oy + (p.y || 0) * scale;
   const pw = Math.max(6, (p.w || 0) * scale);
   const ph = Math.max(6, (p.h || 0) * scale);
   inner += '<rect x="' + px.toFixed(1) + '" y="' + py.toFixed(1) + '" width="' + pw.toFixed(1) + '" height="' + ph.toFixed(1) + '" fill="#d6a868" stroke="#241608" stroke-width="1"/>';
   if(pw > 34 && ph > 14){
    inner += '<text x="' + (px + pw / 2).toFixed(1) + '" y="' + (py + ph / 2 + 3.5).toFixed(1) + '" text-anchor="middle" fill="#1b1207" font-size="9" font-family="monospace" font-weight="bold">' + esc(p.id || '') + '</text>';
   }
  });
  return '<svg class="tfs-svg-stage" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="2D levha kesim planı levha ' + esc(sheet.index || 1) + '">' + inner + '</svg>';
 }

 // ---------------------------------------------------------------------------
 // 5. UÇTAN UCA "PROJEMİ YAP" STÜDYO ÇALIŞMA ALANI (mount)
 // ---------------------------------------------------------------------------
 function mount(container, opts){
  ensureStyles();
  if(!container || container.nodeType !== 1){
   throw new Error('TALAS.final.arayuz.mount: geçerli bir DOM kapsayıcısı gereklidir.');
  }

  const options = opts && typeof opts === 'object' ? opts : {};
  const M = mods();

  // İzole başlangıç: deneme projesi verilmişse veya belirtilmemişse kişisel kayıtları kirletmez
  const initialExampleKey = options.exampleKey || (options.project ? null : 'atolyemi_kuruyorum');
  const initialProject = options.project
   ? deepClone(options.project)
   : buildExampleProject(initialExampleKey || 'atolyemi_kuruyorum', { isTrial: options.isTrial !== false });

  // Çalışma atölye durumu: deneme projelerinde izole bellek profili kullanılır
  function createInitialWorkshopState(isTrial){
   if(M.atolye){
    if(isTrial){
     return M.atolye.createWorkshopProfile(options.workshopPreset || 'bos_atolye');
    }
    return M.atolye.loadProfile();
   }
   return {
    profileId: 'bos_atolye',
    name: 'Boş Atölye · Atölyemi Kuruyorum',
    handTools: [],
    machines: [],
    builtWorkbenches: []
   };
  }

  const state = {
   unmounted: false,
   activeTab: options.initialTab || 'inceleme',
   activeExampleKey: initialExampleKey,
   project: initialProject,
   workshopState: createInitialWorkshopState(!!initialProject.isTrial),
   priceBook: M.kesim ? M.kesim.createPriceBook() : {},
   toast: options.initialToast || null,
   liveApiUsed: false,
   invalidFields: {},
   lastReadiness: null,
   lastRoute: null,
   lastCut1D: null,
   lastCut2D: null,
   lastBudget: null,
   lastTimeline: null,
   lastModeCompare: null,
   lastGapInfo: null,
   lastCollisions: null,
   ucboyutCtrl: null,
   stopwatch: M.zaman && typeof M.zaman.createStopwatch === 'function' ? M.zaman.createStopwatch() : null,
   stopwatchOpId: null,
   stopwatchTimerId: null,
   selectedTimelineMode: 'sifirdan_uretim',
   uploadedFileNote: ''
  };

  // İlk proje kaydını tek revizyonlu store'a al (isTrial:true ise localStorage'a YAZMAZ!)
  if(M.sozlesme && M.sozlesme.store){
   const saved = M.sozlesme.store.save(state.project, 'Stüdyo oturumu başlatıldı', 'sistem');
   if(saved && saved.project) state.project = saved.project;
  }

  // Tüm alt motorları (geometri, inceleme, 3D, atölye, kesim, bütçe, süre) TEK revizyon altında senkronize eder
  function recomputeAll(summary, actor, bumpRevision){
   const m = mods();
   const p = state.project;

   // 1) İnceleme türetilmiş ölçüleri + Geometri kısıt çözücü
   if(m.inceleme && typeof m.inceleme.recomputeDerived === 'function'){
    try{ m.inceleme.recomputeDerived(p); }catch(_){}
   }
   if(m.geometri && typeof m.geometri.solve === 'function'){
    try{ m.geometri.solve(p); }catch(_){}
   }
   if(m.inceleme && typeof m.inceleme.recomputeDerived === 'function'){
    try{ m.inceleme.recomputeDerived(p); }catch(_){}
   }

   // 2) Kesin kesim listesi hazırlık denetimi
   if(m.inceleme && typeof m.inceleme.evaluateCutListReadiness === 'function'){
    try{ state.lastReadiness = m.inceleme.evaluateCutListReadiness(p); }
    catch(_){ state.lastReadiness = { ready: true, blockers: [], warnings: [] }; }
   }else{
    state.lastReadiness = { ready: true, blockers: [], warnings: [] };
   }

   // 3) Atölye üretim rotası
   if(m.atolye && typeof m.atolye.evaluateProductionRoute === 'function'){
    try{ state.lastRoute = m.atolye.evaluateProductionRoute(p, state.workshopState); }
    catch(_){ state.lastRoute = null; }
   }else{
    state.lastRoute = null;
   }

   // 4) 3D dijital montaj, boşluk yakın çekimi (18->16 mm) ve matematiksel AABB çarpışma
   if(m.ucboyut){
    try{
     if(!state.ucboyutCtrl || state.ucboyutCtrl.isDisposed()){
      const adapter = m.ucboyut.createFallbackSceneAdapter();
      state.ucboyutCtrl = m.ucboyut.createController(adapter, p, { cameraPreset: 'izometrik' });
     }else{
      state.ucboyutCtrl.setProject(p);
     }
     state.lastCollisions = state.ucboyutCtrl.checkCollisions();
     if(p.templateId === 'raf'){
      state.lastGapInfo = m.ucboyut.inspectThicknessChangeGap(p, 762);
     }else{
      state.lastGapInfo = null;
     }
    }catch(_){
     state.lastGapInfo = null;
     state.lastCollisions = null;
    }
   }

   // 5) Kesim (1D/2D) ve Bütçe — Yalnızca kesin kesim hazırsa kesin plan çıkarır
   if(m.kesim){
    try{
     if(state.lastReadiness && state.lastReadiness.ready){
      const bom = m.kesim.buildBomFromProject(p, { routeResult: state.lastRoute });
      const lumberParts = (bom && Array.isArray(bom.lumber)) ? bom.lumber : [];
      const panelParts = (bom && Array.isArray(bom.panels)) ? bom.panels : [];
      state.lastCut1D = lumberParts.length ? m.kesim.plan1D(lumberParts) : null;
      state.lastCut2D = panelParts.length ? m.kesim.plan2D(panelParts) : null;
      state.lastBudget = m.kesim.calculateBudget(p, {
       priceBook: state.priceBook,
       routeResult: state.lastRoute
      });
      p.costs = state.lastBudget;
     }else{
      state.lastCut1D = null;
      state.lastCut2D = null;
      state.lastBudget = null;
      p.costs = null;
     }
    }catch(_){
     state.lastCut1D = null;
     state.lastCut2D = null;
     state.lastBudget = null;
    }
   }

   // 6) Süre simülasyonu (iyimser / tipik / temkinli + mod karşılaştırması)
   if(m.zaman){
    try{
     state.lastTimeline = m.zaman.simulateProject(p, { mode: state.selectedTimelineMode, mutate: true });
     state.lastModeCompare = m.zaman.compareModes(p);
     if(!state.stopwatchOpId && state.lastTimeline && Array.isArray(state.lastTimeline.timeline) && state.lastTimeline.timeline.length){
      state.stopwatchOpId = state.lastTimeline.timeline[0].id;
     }
    }catch(_){
     state.lastTimeline = null;
     state.lastModeCompare = null;
    }
   }

   // 7) Tek doğruluk kaynağı revizyon kaydı (isTrial:true ise localStorage'a yazmaz!)
   if(bumpRevision && m.sozlesme && m.sozlesme.store){
    const res = m.sozlesme.store.save(p, summary || 'Proje güncellendi', actor || 'kullanici');
    if(res && res.project){
     state.project = res.project;
    }
   }else if(bumpRevision){
    p.revision = (Number(p.revision) || 1) + 1;
   }

   if(typeof options.onProjectChange === 'function'){
    try{ options.onProjectChange(deepClone(state.project)); }catch(_){}
   }
  }

  function showToast(message, kind){
   state.toast = { message: String(message || ''), kind: kind || 'info', at: Date.now() };
   render();
  }

  function dismissToast(){
   state.toast = null;
   render();
  }

  function loadExample(key){
   const exKey = key || 'atolyemi_kuruyorum';
   const proj = buildExampleProject(exKey, { isTrial: true });
   state.activeExampleKey = exKey;
   state.project = proj;
   state.invalidFields = {};
   state.liveApiUsed = false;
   state.uploadedFileNote = '';
   if(exKey === 'atolyemi_kuruyorum'){
    state.workshopState = createInitialWorkshopState(true);
   }
   recomputeAll('Deneme örneği yüklendi: ' + proj.title, 'kullanici', true);
   showToast('İzole deneme örneği açıldı: ' + proj.title + ' (kişisel kayıtlarınız korunur).', 'info');
   return deepClone(state.project);
  }

  function resetTrialExample(){
   const targetKey = state.activeExampleKey || 'atolyemi_kuruyorum';
   const fresh = buildExampleProject(targetKey, { isTrial: true });
   state.project = fresh;
   state.workshopState = createInitialWorkshopState(true);
   state.invalidFields = {};
   state.liveApiUsed = false;
   state.uploadedFileNote = '';
   recomputeAll('Deneme örneği başlangıç hâline sıfırlandı', 'kullanici', true);
   showToast('Deneme örneği sıfırlandı. Kişisel projeleriniz ve akademi kayıtlarınız etkilenmedi.', 'info');
   return deepClone(state.project);
  }

  function updateMeasurementValue(fieldId, rawValue){
   const p = state.project;
   const m = p.measurements && p.measurements[fieldId];
   if(!m){
    showToast('Ölçü alanı bulunamadı: ' + fieldId, 'error');
    return { ok: false, error: 'Ölçü alanı bulunamadı.' };
   }
   const parsed = parseDec(rawValue);
   if(parsed === null){
    state.invalidFields[fieldId] = 'Geçerli bir sayı girin (ör. 16 veya 16,5).';
    showToast('Geçersiz sayı girişi reddedildi ("' + String(rawValue) + '"). Ondalık için virgül veya nokta kullanın.', 'error');
    return { ok: false, error: 'Geçersiz sayı.' };
   }
   const allowZero = fieldId === 'toplam_bosluk' || fieldId === 'tasma';
   if(parsed < 0 || (!allowZero && parsed === 0)){
    state.invalidFields[fieldId] = allowZero ? 'Değer negatif olamaz.' : 'Değer 0\'dan büyük olmalıdır.';
    showToast('Negatif veya geçersiz ölçü reddedildi (' + fieldId + ': ' + fmtNum(parsed) + ').', 'error');
    return { ok: false, error: 'Negatif veya sıfır değer reddedildi.' };
   }
   if(m.minMm !== null && m.minMm !== undefined && parsed < m.minMm){
    state.invalidFields[fieldId] = 'En az ' + fmtNum(m.minMm) + ' mm olmalıdır.';
    showToast(m.label + ' en az ' + fmtNum(m.minMm) + ' mm olmalıdır.', 'warn');
    return { ok: false, error: 'Alt sınırın altında.' };
   }
   if(m.maxMm !== null && m.maxMm !== undefined && parsed > m.maxMm){
    state.invalidFields[fieldId] = 'En fazla ' + fmtNum(m.maxMm) + ' mm olmalıdır.';
    showToast(m.label + ' en fazla ' + fmtNum(m.maxMm) + ' mm olmalıdır.', 'warn');
    return { ok: false, error: 'Üst sınırın üzerinde.' };
   }

   delete state.invalidFields[fieldId];
   const mod = mods();
   if(mod.geometri && typeof mod.geometri.updateMeasurement === 'function'){
    mod.geometri.updateMeasurement(p, fieldId, parsed, 'kullanici');
   }else if(mod.sozlesme && typeof mod.sozlesme.updateMeasurement === 'function'){
    mod.sozlesme.updateMeasurement(p, fieldId, parsed, 'kullanici');
   }else{
    m.valueMm = parsed;
    m.source = 'kullanici';
   }

   recomputeAll(m.label + ' → ' + fmtNum(parsed) + ' ' + (m.originalUnit || 'mm'), 'kullanici', true);

   // 18 -> 16 mm özel bilgilendirme notu
   if(fieldId === 'yan_kalinlik' && state.lastGapInfo && state.lastGapInfo.applicable && state.lastGapInfo.extraGapMm > 0){
    showToast(
     'Revizyon ' + state.project.revision + ': Yan kalınlık ' + fmtNum(parsed) + ' mm → Raf net boyu ' +
     fmtNum(state.project.measurements.raf_net_en.valueMm) + ' mm (+' + fmtNum(state.lastGapInfo.extraGapMm) + ' mm boşluk farkı), bütçe ve süre birlikte güncellendi.',
     'info'
    );
   }else{
    showToast('Revizyon ' + state.project.revision + ': ' + m.label + ' güncellendi (' + fmtNum(parsed) + ' ' + (m.originalUnit || 'mm') + ').', 'info');
   }
   return { ok: true, revision: state.project.revision, valueMm: parsed };
  }

  function answerUncertaintyQuestion(qId, rawValue){
   const mod = mods();
   const p = state.project;
   if(mod.inceleme && typeof mod.inceleme.answerQuestion === 'function'){
    // Sayısal sorularda negatif/geçersiz erken kontrol
    const questions = mod.inceleme.buildUncertaintyQuestions(p);
    const q = questions.find(x => x.id === qId);
    if(q && q.inputType === 'number'){
     const parsed = parseDec(rawValue);
     const allowZero = qId === 'toplam_bosluk';
     if(parsed === null || parsed < 0 || (!allowZero && parsed === 0)){
      showToast('Geçersiz yanıt reddedildi ("' + String(rawValue) + '"). Pozitif bir ölçü girin.', 'error');
      return { ok: false, error: 'Geçersiz sayısal yanıt.' };
     }
    }
    const res = mod.inceleme.answerQuestion(p, qId, rawValue, 'kullanici');
    if(!res || !res.ok){
     showToast((res && res.error) || 'Yanıt kaydedilemedi.', 'error');
     return res || { ok: false, error: 'Yanıt kaydedilemedi.' };
    }
    recomputeAll('Belirsizlik sorusu yanıtlandı: ' + qId, 'kullanici', true);
    const readyNow = state.lastReadiness && state.lastReadiness.ready;
    showToast(
     readyNow
      ? 'Yanıt kaydedildi. Tüm kritik belirsizlikler çözüldü — kesin kesim listesi açıldı!'
      : 'Yanıt kaydedildi (Revizyon ' + state.project.revision + '). Kalan belirsizlikleri tamamlayın.',
     'info'
    );
    return { ok: true, ready: readyNow, revision: state.project.revision };
   }
   return { ok: false, error: 'İnceleme modülü yüklü değil.' };
  }

  function setWorkshopPreset(presetId){
   const mod = mods();
   if(mod.atolye && typeof mod.atolye.createWorkshopProfile === 'function'){
    const prevWorkbenches = Array.isArray(state.workshopState.builtWorkbenches)
     ? state.workshopState.builtWorkbenches.filter(w => w && !w.preset && w.builtConfirmed)
     : [];
    const nextWs = mod.atolye.createWorkshopProfile(presetId);
    if(prevWorkbenches.length && presetId !== 'bos_atolye'){
     nextWs.builtWorkbenches = nextWs.builtWorkbenches.concat(prevWorkbenches);
     if(!nextWs.handTools.includes('calisma_tezgahi')) nextWs.handTools.push('calisma_tezgahi');
    }
    state.workshopState = nextWs;
    if(!state.project.isTrial && typeof mod.atolye.saveProfile === 'function'){
     mod.atolye.saveProfile(state.workshopState);
    }
   }else{
    state.workshopState.profileId = presetId;
   }
   recomputeAll('Atölye profili değiştirildi: ' + presetId, 'kullanici', false);
   showToast('Atölye profili güncellendi: ' + (state.workshopState.name || presetId), 'info');
   return deepClone(state.workshopState);
  }

  function confirmWorkbenchBuilt(){
   const mod = mods();
   if(!mod.atolye || typeof mod.atolye.confirmWorkbenchBuilt !== 'function'){
    showToast('Atölye modülü yüklü değil.', 'error');
    return { ok: false, error: 'Atölye modülü yok.' };
   }
   const res = mod.atolye.confirmWorkbenchBuilt(state.workshopState, state.project, {
    userConfirmed: true,
    persist: !state.project.isTrial
   });
   if(!res || !res.ok){
    showToast((res && res.error) || 'Tezgâh onayı tamamlanamadı.', 'error');
    return res || { ok: false };
   }
   recomputeAll('İlk çalışma tezgâhı gerçek hayatta tamamlandı olarak onaylandı', 'kullanici', true);
   showToast('✓ Tezgâh atölye envanterine eklendi! Artık yeni tezgâhınızda Duvar Takım Rafı başlatabilirsiniz.', 'info');
   return res;
  }

  function startWorkbenchShelfProject(){
   const isTrial = !!state.project.isTrial;
   const shelfProj = buildExampleProject('atolyemi_dolap', { isTrial });
   state.project = shelfProj;
   state.activeExampleKey = 'atolyemi_dolap';
   state.invalidFields = {};
   recomputeAll('Yeni tezgâhta Duvar Takım Rafı projesi başlatıldı', 'kullanici', true);
   const wbReady = !!(state.lastRoute && state.lastRoute.workbenchReady);
   showToast(
    wbReady
     ? '▶ Duvar Takım Rafı başlatıldı — Onaylı çalışma tezgâhınız hazır kaynak olarak tanındı!'
     : '▶ Duvar Takım Rafı açıldı. Çalışma tezgâhı henüz onaylanmadığı için eksik ekipman olarak işaretlendi.',
    wbReady ? 'info' : 'warn'
   );
   return { ok: true, workbenchReady: wbReady, project: deepClone(state.project) };
  }

  function handleLocalFileUpload(file){
   if(!file) return;
   const mod = mods();
   const fileName = String(file.name || 'yuklenen_dosya');
   const isPdf = /\.pdf$/i.test(fileName) || file.type === 'application/pdf';
   const maxBytes = isPdf ? 20 * 1024 * 1024 : 4 * 1024 * 1024;
   if(file.size > maxBytes){
    showToast('Dosya boyut sınırını aşıyor (' + (isPdf ? 'PDF 20 MB' : 'Görsel 4 MB') + '). Daha küçük bir dosya seçin.', 'error');
    return;
   }

   // Dosya adına göre ASLA mobilya türü veya ölçü tahmin edilmez!
   const cleanName = mod.sozlesme ? mod.sozlesme.sanitizeUntrustedText(fileName) : fileName;
   const newProj = mod.sozlesme
    ? mod.sozlesme.createProject({
       id: 'deneme-yukleme-' + Date.now().toString(36),
       title: 'Yüklenen Kaynak · ' + cleanName,
       templateId: 'serbest',
       mode: 'sifirdan_uretim',
       isTrial: true,
       sourceRef: {
        kind: isPdf ? 'pdf' : 'fotograf',
        fileName: cleanName,
        demo: false,
        note: 'Yerel dosya yüklendi; dosya adına göre mobilya tahmini yapılmaz.'
       },
       measurements: {
        dis_en: mod.sozlesme.createMeasurement({ id: 'dis_en', label: 'Dış genişlik', valueMm: null, source: 'bilinmiyor', minMm: 100, maxMm: 4000 }),
        dis_boy: mod.sozlesme.createMeasurement({ id: 'dis_boy', label: 'Dış yükseklik', valueMm: null, source: 'bilinmiyor', minMm: 100, maxMm: 4000 }),
        derinlik: mod.sozlesme.createMeasurement({ id: 'derinlik', label: 'Derinlik', valueMm: null, source: 'bilinmiyor', minMm: 50, maxMm: 2000 }),
        yan_kalinlik: mod.sozlesme.createMeasurement({ id: 'yan_kalinlik', label: 'Panel kalınlığı', valueMm: null, source: 'bilinmiyor', minMm: 6, maxMm: 80 })
       },
       parts: [
        mod.sozlesme.createPart({ id: 'P01', name: 'Ana Gövde / Yan Parça (ölçü bekliyor)', quantity: 2, material: 'belirsiz', netSizeMm: { length: null, width: null, thickness: null }, representative: true })
       ],
       joints: [{ id: 'j-up-1', type: 'bilinmiyor', parts: ['P01'], verified: false, representative: true, note: 'Bağlantı tipi doğrulanmadı.' }],
       meta: { unscaledPhoto: !isPdf, shelfMount: 'bilinmiyor' }
      })
    : buildExampleProject('ornek_b', { isTrial: true });

   state.project = newProj;
   state.liveApiUsed = false;
   state.uploadedFileNote = 'Yerel kaynak yüklendi: ' + cleanName + ' (dosya adına göre tahmin yapılmadı; ölçüler aşağıdan doğrulanır).';
   recomputeAll('Yerel dosya incelemeye alındı: ' + cleanName, 'kullanici', true);
   showToast(state.uploadedFileNote, 'info');
  }

  function savePersonalProject(){
   const mod = mods();
   if(!mod.sozlesme || !mod.sozlesme.store){
    showToast('Kayıt deposu yüklü değil.', 'error');
    return { ok: false };
   }
   const copy = deepClone(state.project);
   if(copy.isTrial){
    copy.isTrial = false;
    copy.id = 'prj-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5);
    copy.title = copy.title.replace(/^Deneme ·\s*/i, '') + ' (Kişisel)';
   }
   const res = mod.sozlesme.store.save(copy, 'Kişisel projelerime kaydedildi', 'kullanici');
   if(res && res.ok){
    state.project = res.project;
    recomputeAll('Kişisel kayıt güncellendi', 'kullanici', false);
    showToast('💾 Proje kişisel kayıtlarınıza güvenle kaydedildi (Revizyon ' + state.project.revision + ').', 'info');
   }else{
    showToast((res && res.error) || 'Kaydetme sırasında depolama hatası oluştu.', 'error');
   }
   return res;
  }

  function cloneCurrentProject(){
   const copy = deepClone(state.project);
   copy.id = (copy.isTrial ? 'deneme-kopya-' : 'prj-kopya-') + Date.now().toString(36);
   copy.revision = 1;
   copy.title = copy.title + ' (Kopya)';
   copy.history = [{ revision: 1, at: new Date().toISOString(), summary: 'Mevcut projeden çoğaltıldı', actor: 'kullanici' }];
   state.project = copy;
   recomputeAll('Proje çoğaltıldı', 'kullanici', true);
   showToast('📋 Proje kopyalandı: ' + state.project.title, 'info');
   return deepClone(state.project);
  }

  function printWorkSheet(){
   if(typeof options.onPrint === 'function'){
    options.onPrint(deepClone(state.project));
   }else if(typeof window !== 'undefined' && typeof window.print === 'function'){
    const sheet=document.getElementById('sheet'),archive=window.TALAS.final.arsiv;
    if(sheet&&archive)sheet.innerHTML=archive.renderPrintableWorkSheet(state.project,{fragmentOnly:true});
    window.print();
   }
   showToast('🖨 İş föyü yazdırma görünümü hazırlandı.', 'info');
  }

  function triggerJsonDownload(){
   const jsonText = exportProjectJsonWithoutImages(state.project);
   if(typeof options.onExportJson === 'function'){
    options.onExportJson(jsonText, deepClone(state.project));
   }else if(typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'){
    try{
     const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
     const url = URL.createObjectURL(blob);
     const a = document.createElement('a');
     a.href = url;
     a.download = (state.project.id || 'talas-proje') + '-rev' + state.project.revision + '.json';
     document.body.appendChild(a);
     a.click();
     document.body.removeChild(a);
     setTimeout(() => { try{ URL.revokeObjectURL(url); }catch(_){} }, 1000);
    }catch(_){}
   }
   showToast('⬇ Görselsiz JSON dışa aktarıldı (' + jsonText.length + ' bayt).', 'info');
   return jsonText;
  }

  // ---------------------------------------------------------------------------
  // 6. SEKME İÇERİK OLUŞTURUCULARI
  // ---------------------------------------------------------------------------
  function renderSourceStripHtml(){
   const badges = computeSourceBadges(state.project, state);
   return '<div class="tfs-source-strip" role="region" aria-label="Veri kaynağı şeffaflığı">' +
    '<span class="tfs-source-title">Veri Kaynağı:</span>' +
    badges.map(b =>
     '<span class="tfs-src-badge' + (b.active ? ' is-active' : '') + '" data-tfs-source-badge="' + esc(b.id) + '" data-active="' + (b.active ? 'true' : 'false') + '">' +
      '<span class="tfs-src-dot" aria-hidden="true"></span>' +
      esc(b.label) + ' <small>(' + esc(b.detail) + ')</small>' +
     '</span>'
    ).join('') +
   '</div>';
  }

  function renderIncelemeTabHtml(){
   const mod = mods();
   const p = state.project;
   const readiness = state.lastReadiness || { ready: true, blockers: [], warnings: [] };
   const questions = (mod.inceleme && typeof mod.inceleme.buildUncertaintyQuestions === 'function')
    ? mod.inceleme.buildUncertaintyQuestions(p)
    : [];

   const gateHtml = readiness.ready
    ? '<div class="tfs-banner" role="status" data-tfs-cutlist-gate="ready"><strong>✓ Kesin Kesim Listesi Hazır</strong> — Kritik dış ölçüler, panel kalınlığı ve bağlantılar doğrulandı.</div>'
    : '<div class="tfs-banner is-locked" role="alert" data-tfs-cutlist-gate="locked"><strong>⛔ Kesin Kesim Listesi Kilitli</strong> — Eksik veya doğrulanmamış kritik bilgiler tamamlanmadan kesin kesim listesi üretilmez:' +
      '<ul>' + (readiness.blockers || []).map(b => '<li>' + esc(b.message) + '</li>').join('') + '</ul></div>';

   const questionsHtml = questions.length
    ? questions.map(q => {
       const inputId = 'tfs-q-' + esc(q.id);
       let control = '';
       if(q.inputType === 'select' && Array.isArray(q.options)){
        control = '<select id="' + inputId + '" class="tfs-select" name="answerValue" aria-label="' + esc(q.prompt) + '">' +
         '<option value="">Seçiniz…</option>' +
         q.options.map(o => '<option value="' + esc(o.id) + '">' + esc(o.label) + '</option>').join('') +
         '</select>';
       }else{
        control = '<input id="' + inputId + '" type="text" inputmode="decimal" class="tfs-input" name="answerValue" placeholder="Ör. ' + (q.presets && q.presets[0] ? q.presets[0] : '800') + '" aria-label="' + esc(q.prompt) + '">';
       }
       const presetsHtml = Array.isArray(q.presets) && q.presets.length
        ? '<div class="tfs-btn-row" style="margin-top:6px">' + q.presets.map(v =>
           '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-q-preset="' + esc(q.id) + '" data-tfs-val="' + esc(v) + '">' + esc(v) + (q.unit ? ' ' + esc(q.unit) : '') + '</button>'
          ).join('') + '</div>'
        : '';
       return '<form class="tfs-field" data-tfs-form="answer-question" data-q-id="' + esc(q.id) + '">' +
        '<label for="' + inputId + '"><span>' + esc(q.categoryLabel) + ' · ' + esc(q.prompt) + '</span>' +
        '<span class="tfs-src-tag is-bilinmiyor">' + (q.deferred ? 'Ertelendi' : 'Belirsiz') + '</span></label>' +
        control +
        (q.hint ? '<small style="color:#435e54">' + esc(q.hint) + '</small>' : '') +
        presetsHtml +
        '<div class="tfs-btn-row" style="margin-top:6px">' +
         '<button type="submit" class="tfs-btn tfs-btn-primary tfs-btn-sm">Yanıtı Kaydet</button>' +
         '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-defer-q="' + esc(q.id) + '">Şimdilik Ertele</button>' +
        '</div>' +
       '</form>';
      }).join('')
    : '<p style="margin:6px 0;color:#275343;font-weight:600">Açık belirsizlik sorusu bulunmuyor. İstersen Parametrik Ölçüler sekmesinden ince ayar yapabilirsin.</p>';

   const evList = (p.evidence || []).map(ev =>
    '<li><strong>' + esc(ev.kind) + '</strong> (Sayfa ' + esc(ev.page) + ', sağlayıcı: ' + esc(ev.provider) + '): ' + esc(ev.rawText || '—') + '</li>'
   ).join('');

   return '<div class="tfs-grid-2">' +
    '<section class="tfs-card" aria-label="Kaynak ve hızlı örnek seçimi">' +
     '<h3>1. Kaynak Yükle veya Deneme Örneği Seç</h3>' +
     '<p style="margin:0 0 10px;font-size:14px;color:#355148">Fotoğraf veya PDF dosyasını yerel olarak inceleyebilirsin. Dosya adına göre mobilya tahmini yapılmaz; eksik ölçüler sırayla sorulur.</p>' +
     '<div class="tfs-field" style="margin-bottom:12px">' +
      '<label for="tfs-file-upload">Yerel Fotoğraf veya PDF Yükle (Görsel ≤ 4 MB, PDF ≤ 20 MB)</label>' +
      '<input id="tfs-file-upload" type="file" accept=".pdf,image/*" class="tfs-input" data-tfs-upload aria-label="Fotoğraf veya PDF belge yükle">' +
      (state.uploadedFileNote ? '<small style="color:#1c5c40;font-weight:600">' + esc(state.uploadedFileNote) + '</small>' : '') +
     '</div>' +
     '<div class="tfs-btn-row">' +
      '<button type="button" class="tfs-btn tfs-btn-primary tfs-btn-sm" data-tfs-example="atolyemi_kuruyorum">🛠 Atölyemi Kuruyorum</button>' +
      '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-example="ornek_a">Örnek A (800 mm Raf · 18→16)</button>' +
      '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-example="ornek_b">Örnek B (Ölçeksiz Fotoğraf)</button>' +
      '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-action="reset-trial">↺ Deneme Örneğini Sıfırla</button>' +
     '</div>' +
     '<details class="tfs-details">' +
      '<summary>Belge Kanıtları ve Varsayımlar (' + (p.evidence ? p.evidence.length : 0) + ' kanıt)</summary>' +
      '<div class="tfs-details-body">' +
       (evList ? '<ul style="margin:0;padding-left:18px;font-size:13.5px">' + evList + '</ul>' : '<p style="margin:0;font-size:13.5px">Henüz belge kanıtı eklenmedi.</p>') +
       ((p.assumptions && p.assumptions.length)
        ? '<p style="margin:10px 0 4px;font-weight:700;font-size:13px">Varsayımlar & Uyarılar:</p><ul style="margin:0;padding-left:18px;font-size:13px">' +
          p.assumptions.map(a => '<li>' + esc(a.text) + '</li>').join('') + '</ul>'
        : '') +
      '</div>' +
     '</details>' +
    '</section>' +

    '<section class="tfs-card" aria-label="Belirsizlik soruları ve kesin kesim kilidi">' +
     '<h3>2. İnceleme & Belirsizlik Soruları</h3>' +
     gateHtml +
     '<div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">' + questionsHtml + '</div>' +
    '</section>' +
   '</div>';
  }

  function renderGeometriTabHtml(){
   const p = state.project;
   const M = p.measurements || {};
   const keys = Object.keys(M);
   const editableKeys = keys.filter(k => M[k] && M[k].source !== 'hesap');
   const derivedKeys = keys.filter(k => M[k] && M[k].source === 'hesap');

   const metricsHtml = derivedKeys.map(k => {
    const m = M[k];
    return '<div class="tfs-metric" data-tfs-derived="' + esc(k) + '">' +
     '<small>' + esc(m.label || k) + '</small>' +
     '<strong>' + esc(fmtNum(m.valueMm)) + (m.valueMm !== null ? ' ' + esc(m.originalUnit || 'mm') : '') + '</strong>' +
     (m.formula ? '<span class="tfs-sub">' + esc(m.formula) + '</span>' : '') +
    '</div>';
   }).join('');

   const fieldsHtml = editableKeys.map(k => {
    const m = M[k];
    const inputId = 'tfs-m-' + esc(k);
    const errText = state.invalidFields[k] || '';
    const valStr = m.valueMm === null || m.valueMm === undefined ? '' : fmtNum(m.valueMm);
    return '<div class="tfs-field">' +
     '<label for="' + inputId + '"><span>' + esc(m.label || k) + ' (' + esc(m.originalUnit || 'mm') + ')</span>' +
     '<span class="tfs-src-tag is-' + esc(m.source) + '">' + esc(m.source) + '</span></label>' +
     '<input id="' + inputId + '" type="text" inputmode="decimal" class="tfs-input" data-tfs-measure="' + esc(k) + '" value="' + esc(valStr) + '"' +
     (errText ? ' aria-invalid="true"' : '') + ' aria-label="' + esc(m.label || k) + '">' +
     (errText ? '<small role="alert" style="color:#a3361b;font-weight:700">' + esc(errText) + '</small>' : '') +
    '</div>';
   }).join('');

   const partsRows = (p.parts || []).map(part => {
    const sz = part.netSizeMm || {};
    const sizeText = (sz.length !== null && sz.width !== null && sz.thickness !== null)
     ? fmtNum(sz.length) + ' × ' + fmtNum(sz.width) + ' × ' + fmtNum(sz.thickness) + ' mm'
     : 'Bilinmiyor';
    return '<tr data-tfs-part-row="' + esc(part.id) + '">' +
     '<td class="tfs-num">' + esc(part.id) + '</td>' +
     '<td>' + esc(part.name) + (part.representative ? ' <span class="tfs-src-tag is-varsayim">Temsili</span>' : '') + '</td>' +
     '<td class="tfs-num">' + esc(part.quantity) + '</td>' +
     '<td class="tfs-num">' + esc(sizeText) + '</td>' +
     '<td>' + esc(part.material) + '</td>' +
    '</tr>';
   }).join('');

   const gap = state.lastGapInfo;
   const gapBoxHtml = (gap && gap.extraGapMm > 0)
    ? '<div class="tfs-gap-box" data-tfs-gap-callout="true" role="status">' +
      '<strong>3D Yakın Çekim · 18 → ' + esc(fmtNum(gap.currentThicknessMm || gap.newThicknessMm || 16)) + ' mm Boşluk Etkisi:</strong><br>' +
      'İç açıklık: <b>' + esc(fmtNum(gap.innerWidthMm || gap.innerOpening)) + ' mm</b> · Yeni net raf: <b>' + esc(fmtNum(gap.newShelfLenMm || gap.newShelf)) + ' mm</b> · ' +
      'Eski ' + esc(fmtNum(gap.oldShelfLenMm || gap.oldShelf)) + ' mm raf kalırsa toplam boşluk <b>' + esc(fmtNum(gap.totalGapWithOldShelfMm || gap.totalGapMm)) + ' mm</b> ' +
      '(<b>+' + esc(fmtNum(gap.extraGapMm)) + ' mm</b> ekstra boşluk, yan başına +' + esc(fmtNum(gap.extraGapPerSideMm || gap.extraGapMm / 2)) + ' mm).' +
      '</div>'
    : '';

   const ucState = state.ucboyutCtrl && !state.ucboyutCtrl.isDisposed() ? state.ucboyutCtrl.getState() : null;
   const col = state.lastCollisions;
   const colSummary = col
    ? (col.hasCollisions ? '⚠ ' + col.collisionCount + ' çarpışma tespit edildi (AABB)' : '✓ Çarpışma yok (matematiksel AABB)')
    : 'AABB denetimi beklemede';

   return '<div class="tfs-grid-2">' +
    '<section class="tfs-card" aria-label="Parametrik ölçüler ve parça listesi">' +
     '<h3>Parametrik Ölçüler (Canlı Revizyon)</h3>' +
     '<p style="margin:0 0 8px;font-size:13.5px;color:#355148">Ondalık için virgül (16,5) veya nokta (16.5) kullanabilirsin. Değişiklik anında parça listesi, 3D görünüm, bütçe ve süreyi aynı revizyonda günceller.</p>' +
     (metricsHtml ? '<div class="tfs-metrics">' + metricsHtml + '</div>' : '') +
     '<div class="tfs-field-grid">' + fieldsHtml + '</div>' +
     (p.templateId === 'raf'
      ? '<div class="tfs-btn-row" style="margin-top:8px">' +
        '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-quick-thick="18">Yan 18 mm</button>' +
        '<button type="button" class="tfs-btn tfs-btn-accent tfs-btn-sm" data-tfs-quick-thick="16">Yan 16 mm dene (18→16)</button>' +
        '</div>'
      : '') +
     '<h3 style="margin-top:16px">Parça Listesi</h3>' +
     '<div class="tfs-table-wrap"><table class="tfs-table" aria-label="Parça kesim boyutları">' +
      '<thead><tr><th scope="col">Kod</th><th scope="col">Parça</th><th scope="col">Adet</th><th scope="col">Net Ölçü</th><th scope="col">Malzeme</th></tr></thead>' +
      '<tbody>' + partsRows + '</tbody>' +
     '</table></div>' +
    '</section>' +

    '<section class="tfs-card" aria-label="3D dijital montaj ve yakın çekim">' +
     '<h3>3D Dijital Montaj & Yakın Çekim</h3>' +
     renderAssemblyPreviewSvg(p, state.ucboyutCtrl, gap) +
     gapBoxHtml +
     '<div class="tfs-btn-row" style="margin:10px 0">' +
      '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-cam="izometrik">İzometrik</button>' +
      '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-cam="on">Ön</button>' +
      '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-cam="ust">Üst</button>' +
      '<button type="button" class="tfs-btn tfs-btn-accent tfs-btn-sm" data-tfs-cam="yakin_bosluk">Yakın Boşluk</button>' +
      '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-step="back">◀ Adım</button>' +
      '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-step="forward">Adım ▶</button>' +
     '</div>' +
     '<div class="tfs-field">' +
      '<label for="tfs-explode-range">Patlatılmış Görünüm: %' + Math.round(((ucState && ucState.exploded) || 0) * 100) + '</label>' +
      '<input id="tfs-explode-range" type="range" min="0" max="100" step="10" value="' + Math.round(((ucState && ucState.exploded) || 0) * 100) + '" data-tfs-explode aria-label="Patlatılmış görünüm yüzdesi">' +
     '</div>' +
     '<p style="margin:10px 0 0;font-size:13.5px;font-weight:700;color:#1d4e3b" data-tfs-collision-status>' + esc(colSummary) + '</p>' +
     '<details class="tfs-details">' +
      '<summary>3D Görsel Hata Açıklamaları ve Donanım İşaretleri</summary>' +
      '<div class="tfs-details-body">' +
       renderUcboyutDetailsHtml() +
      '</div>' +
     '</details>' +
    '</section>' +
   '</div>';
  }

  function renderUcboyutDetailsHtml(){
   const mod = mods();
   if(!mod.ucboyut) return '<p style="margin:0;font-size:13px">3D yardımcı modülü yüklü değil.</p>';
   const rawErrs = mod.ucboyut.explainVisualErrors(state.project);
   const errs = Array.isArray(rawErrs) ? rawErrs : (rawErrs && Array.isArray(rawErrs.errors) ? rawErrs.errors : (rawErrs && Array.isArray(rawErrs.explanations) ? rawErrs.explanations : []));
   const rawHw = mod.ucboyut.buildHardwareMarkers(state.project);
   const hw = Array.isArray(rawHw) ? rawHw : (rawHw && Array.isArray(rawHw.markers) ? rawHw.markers : []);
   return '<ul style="margin:0 0 8px;padding-left:18px;font-size:13px">' +
    errs.map(e => '<li><strong>' + esc(e.title || e.code || 'Not') + ':</strong> ' + esc(e.explanation || e.message || e.detail || '') + '</li>').join('') +
    '</ul>' +
    '<p style="margin:0;font-size:12.5px;color:#3d574f">Veri güdümlü donanım işareti sayısı: <strong>' + hw.length + '</strong>' +
    (hw.some(h => h.representative) ? ' (doğrulanmamış olanlar temsili damgalıdır)' : '') + '.</p>';
  }

  function renderAtolyeTabHtml(){
   const p = state.project;
   const ws = state.workshopState || {};
   const route = state.lastRoute;
   const presets = [
    { id: 'bos_atolye', label: 'Boş Atölye' },
    { id: 'ev_cnc_yok', label: 'Ev (CNC Yok)' },
    { id: 'tam_atolye', label: 'Tam Atölye' }
   ];

   const wbCount = Array.isArray(ws.builtWorkbenches) ? ws.builtWorkbenches.filter(w => w && w.builtConfirmed).length : 0;
   const isTezgahProj = p.templateId === 'tezgah' || (p.meta && p.meta.role === 'ilk_tezgah');
   const wbConfirmedOnProject = !!(p.meta && p.meta.builtConfirmed);
   const wbReadyForCurrent = !!(route && route.workbenchReady);

   const statusLabels = {
    yapilabilir: 'Atölyemde Yapılabilir',
    disarida_hazirlat: 'Dışarıda Hazırlat',
    ek_bilgi_gerekli: 'Ek Bilgi Gerekli',
    uzman_destegi: 'Uzman Desteği'
   };

   const opsHtml = (route && Array.isArray(route.operations) && route.operations.length)
    ? '<ul class="tfs-op-list">' + route.operations.map(op =>
       '<li class="tfs-op-item is-' + esc(op.status) + '">' +
        '<div class="tfs-op-head"><strong>' + esc(op.title) + '</strong><span class="tfs-src-tag">' + esc(statusLabels[op.status] || op.status) + '</span></div>' +
        '<p style="margin:5px 0 0;font-size:13.5px">' + esc(op.reason) + (op.outsourcedCostTry > 0 ? ' (~' + esc(op.outsourcedCostTry) + ' ₺)' : '') + '</p>' +
        (op.safeAlternative ? '<p style="margin:4px 0 0;font-size:13px;color:#1d5940;font-weight:600">Güvenli seçenek: ' + esc(op.safeAlternative) + '</p>' : '') +
       '</li>'
      ).join('') + '</ul>'
    : '<p style="font-size:14px">Bu proje için değerlendirilecek operasyon listesi bulunmuyor.</p>';

   const safetyHtml = (route && Array.isArray(route.safetyWarnings) && route.safetyWarnings.length)
    ? '<div class="tfs-banner is-warn"><strong>Güvenlik Kalkanı Uyarıları:</strong><ul>' +
      route.safetyWarnings.map(w => '<li>' + esc(w.message) + '</li>').join('') +
      '</ul></div>'
    : '';

   return '<div class="tfs-grid-2">' +
    '<section class="tfs-card" aria-label="Atölye profili ve Atölyemi Kuruyorum yaşam döngüsü">' +
     '<h3>Atölyem Profili</h3>' +
     '<div class="tfs-btn-row" role="group" aria-label="Hazır atölye profilleri">' +
      presets.map(pr =>
       '<button type="button" class="tfs-btn tfs-btn-sm' + (ws.profileId === pr.id ? ' tfs-btn-primary' : '') + '" data-tfs-preset="' + esc(pr.id) + '" aria-pressed="' + (ws.profileId === pr.id ? 'true' : 'false') + '">' + esc(pr.label) + '</button>'
      ).join('') +
     '</div>' +
     '<div class="tfs-metrics">' +
      '<div class="tfs-metric"><small>Aktif Profil</small><strong style="font-size:15px">' + esc(ws.name || ws.profileId || '—') + '</strong></div>' +
      '<div class="tfs-metric" data-tfs-workbench-status><small>Çalışma Tezgâhı</small><strong style="font-size:16px">' + (wbReadyForCurrent ? 'Hazır (Onaylı)' : 'Hazır Değil') + '</strong><span class="tfs-sub">Envanterdeki onaylı tezgâh: ' + wbCount + '</span></div>' +
     '</div>' +

     '<div class="tfs-card tfs-card-dark" style="margin-top:12px" aria-label="Atölyemi Kuruyorum tezgâh onayı">' +
      '<h3>🛠 Atölyemi Kuruyorum · Tezgâh Yaşam Döngüsü</h3>' +
      '<p style="margin:0 0 10px;font-size:14px">' +
       (isTezgahProj
        ? (wbConfirmedOnProject
           ? 'İlk çalışma tezgâhınız onaylandı ve atölye envanterine eklendi. Artık sıradaki projede hazır kaynak olarak kullanılabilir.'
           : 'Henüz tamamlanmamış tezgâh, kendi yapım aşamasında hazır ekipman sayılmaz. Gerçek hayatta tamamladığınızda aşağıdan onaylayın.')
        : (wbReadyForCurrent
           ? 'Onaylı çalışma tezgâhınız bu proje için hazır kaynak (calisma_tezgahi) olarak kullanılabilir.'
           : 'Bu proje için onaylı bir çalışma tezgâhı henüz envanterde görünmüyor. Önce İlk Çalışma Tezgâhını tamamlayıp onaylayabilirsiniz.')) +
      '</p>' +
      '<div class="tfs-btn-row">' +
       (isTezgahProj
        ? '<button type="button" class="tfs-btn tfs-btn-accent" data-tfs-action="confirm-workbench"' + (wbConfirmedOnProject ? ' disabled' : '') + ' aria-label="Tezgâhı gerçek hayatta tamamladım">' +
          (wbConfirmedOnProject ? '✓ Tezgâh Envantere Eklendi' : '✓ Tezgâhı Gerçek Hayatta Tamamladım') +
          '</button>'
        : '') +
       '<button type="button" class="tfs-btn" data-tfs-action="start-workbench-shelf" aria-label="Yeni tezgâhımda duvar takım rafı başlat">▶ Yeni Tezgâhımda Duvar Takım Rafı Başlat</button>' +
      '</div>' +
     '</div>' +
    '</section>' +

    '<section class="tfs-card" aria-label="Kişisel üretim rotası">' +
     '<h3>Kişisel Üretim Rotası</h3>' +
     (route
      ? '<div class="tfs-metrics">' +
         '<div class="tfs-metric"><small>Yapılabilir</small><strong>' + esc(route.doableCount) + '</strong></div>' +
         '<div class="tfs-metric"><small>Dışarıda Hazırlat</small><strong>' + esc(route.outsourcedCount) + '</strong></div>' +
         '<div class="tfs-metric"><small>Dış Hizmet Tahmini</small><strong>' + esc(fmtTry(route.outsourcedCostTry)) + '</strong></div>' +
        '</div>'
      : '') +
     safetyHtml +
     opsHtml +
    '</section>' +
   '</div>';
  }

  function renderRaporTabHtml(){
   const mod = mods();
   const p = state.project;
   const readiness = state.lastReadiness || { ready: true, blockers: [] };
   const budget = state.lastBudget;
   const tl = state.lastTimeline;
   const cmp = state.lastModeCompare;

   // Kesin kesim listesi kilidi kontrolü (Örnek B vb.)
   let cutAndBudgetHtml = '';
   if(!readiness.ready){
    cutAndBudgetHtml = '<section class="tfs-card" aria-label="Kesim listesi kilitli">' +
     '<h3>Kesim Planı ve Bütçe</h3>' +
     '<div class="tfs-banner is-locked" role="alert" data-tfs-cutlist-blocked="true">' +
      '<strong>⛔ Kesin Kesim Planı ve Bütçe Kilitli</strong>' +
      '<p style="margin:6px 0">Ölçeksiz veya eksik doğrulamalı projede kesin kesim planı ve malzeme maliyeti uydurulmaz:</p>' +
      '<ul>' + (readiness.blockers || []).map(b => '<li>' + esc(b.message) + '</li>').join('') + '</ul>' +
      '<div class="tfs-btn-row" style="margin-top:10px">' +
       '<button type="button" class="tfs-btn tfs-btn-primary tfs-btn-sm" data-tfs-tab-jump="inceleme">Kaynak & İnceleme Adımına Dön</button>' +
      '</div>' +
     '</div>' +
    '</section>';
   }else{
    const cut2D = state.lastCut2D;
    const cut1D = state.lastCut1D;
    const sheetsHtml = (cut2D && Array.isArray(cut2D.sheets) && cut2D.sheets.length)
     ? '<p style="margin:6px 0;font-size:13.5px"><strong>2D Levha:</strong> ' + cut2D.sheetCount + ' plaka · Fire: %' + esc(fmtNum(cut2D.wastePct)) + ' · <em>' + esc(cut2D.algorithmLabel || 'Sezgisel 2D yerleşim (garantili optimum değildir)') + '</em></p>' +
       cut2D.sheets.slice(0, 2).map(s => renderFallback2DSheetSvg(s)).join('')
     : '';
    const barsHtml = (cut1D && Array.isArray(cut1D.bars) && cut1D.bars.length)
     ? '<p style="margin:10px 0 4px;font-size:13.5px"><strong>1D Kereste/Çubuk:</strong> ' + cut1D.barCount + ' çubuk · Fire: %' + esc(fmtNum(cut1D.wastePct)) + ' · <em>' + esc(cut1D.algorithmLabel || 'Sezgisel yerleşim (garantili optimum değildir)') + '</em></p>' +
       cut1D.bars.slice(0, 3).map(b => (mod.kesim && typeof mod.kesim.render1DBarSvg === 'function') ? mod.kesim.render1DBarSvg(b) : '').join('')
     : '';

    const diy = budget ? budget.diyCost : null;
    const ready = budget ? budget.readyAssemblyCost : null;
    const missingPrices = (budget && Array.isArray(budget.allMissingPriceItems)) ? budget.allMissingPriceItems : [];

    const budgetHtml = budget
     ? '<div class="tfs-metrics">' +
        '<div class="tfs-metric" data-tfs-budget="diy"><small>Kendin Yap (Sıfırdan)</small><strong>' + esc(fmtTry(diy.knownSubtotalTry)) + '</strong><span class="tfs-sub">' + (diy.isComplete ? 'Tam hesaplandı' : '+ eksik fiyatlı kalem var') + '</span></div>' +
        '<div class="tfs-metric" data-tfs-budget="ready"><small>Hazır Montaj (Kit)</small><strong>' + esc(fmtTry(ready.knownSubtotalTry)) + '</strong><span class="tfs-sub">' + (ready.isComplete ? 'Tam hesaplandı' : '+ eksik fiyatlı kalem var') + '</span></div>' +
       '</div>' +
       (missingPrices.length
        ? '<div class="tfs-banner is-warn" data-tfs-missing-prices="' + missingPrices.length + '">⚠ ' + missingPrices.length + ' kalemin birim fiyatı eksik (asla 0 ₺ sayılmaz): ' + missingPrices.map(x => esc(x.label)).join(', ') + '</div>'
        : '')
     : '<p style="font-size:13.5px">Bütçe motoru yüklü değil.</p>';

    cutAndBudgetHtml = '<section class="tfs-card" aria-label="Kesim planı ve bütçe">' +
     '<h3>Kesim Planı (1D / 2D Sezgisel) & Bütçe</h3>' +
     budgetHtml +
     sheetsHtml +
     barsHtml +
    '</section>';
   }

   // Süre simülasyonu & canlı kronometre
   const sw = state.stopwatch;
   const swElapsed = sw ? sw.getElapsedSeconds() : 0;
   const swState = sw ? sw.getState() : { running: false, paused: false };
   const opsForSw = (tl && Array.isArray(tl.timeline)) ? tl.timeline : [];

   const timelineHtml = '<section class="tfs-card" aria-label="Süre simülasyonu ve gerçek kronometre">' +
    '<h3>Süre Simülasyonu (Paralel Çizelge) & Kronometre</h3>' +
    (tl
     ? '<div class="tfs-metrics">' +
        '<div class="tfs-metric" data-tfs-time="iyimser"><small>İyimser (0,8×)</small><strong>' + esc(fmtNum(tl.iyimser.elapsedMin)) + ' dk</strong><span class="tfs-sub">İşçilik: ' + esc(fmtNum(tl.iyimser.laborMin)) + ' kişi-dk</span></div>' +
        '<div class="tfs-metric" data-tfs-time="tipik"><small>Tipik (1,0×)</small><strong>' + esc(fmtNum(tl.tipik.elapsedMin)) + ' dk</strong><span class="tfs-sub">İşçilik: ' + esc(fmtNum(tl.tipik.laborMin)) + ' kişi-dk</span></div>' +
        '<div class="tfs-metric" data-tfs-time="temkinli"><small>Temkinli (1,35×)</small><strong>' + esc(fmtNum(tl.temkinli.elapsedMin)) + ' dk</strong><span class="tfs-sub">İşçilik: ' + esc(fmtNum(tl.temkinli.laborMin)) + ' kişi-dk</span></div>' +
       '</div>' +
       (tl.hasMissingDurations
        ? '<div class="tfs-banner is-warn">⚠ ' + (tl.missingTimeOps ? tl.missingTimeOps.length : 1) + ' işlemin süresi belirsiz (0 dk sayılmaz).</div>'
        : '<p style="margin:6px 0;font-size:13.5px;color:#325046"><strong>Darboğaz:</strong> ' + esc(tl.darbogazText || 'Yok') + ' · <em>Kimyasal/tutkal bekleme süresi iyimser senaryoda kısaltılmaz.</em></p>') +
       (cmp && cmp.kutu_montaji && cmp.sifirdan_uretim
        ? '<p style="margin:4px 0;font-size:13px;color:#355148"><strong>Karşılaştırma:</strong> Hazır Montaj ~' + esc(fmtNum(cmp.kutu_montaji.elapsedMin)) + ' dk vs Sıfırdan Üretim ~' + esc(fmtNum(cmp.sifirdan_uretim.elapsedMin)) + ' dk.</p>'
        : '')
     : '<p style="font-size:13.5px">Süre motoru yüklü değil.</p>') +

    '<div class="tfs-stopwatch" role="region" aria-label="Canlı işlem kronometresi">' +
     '<span class="tfs-sw-clock" data-tfs-sw-clock aria-live="off">' + esc(fmtClock(swElapsed)) + '</span>' +
     '<select class="tfs-select" style="max-width:240px;min-height:38px;font-size:13px" data-tfs-sw-op aria-label="Kronometre için işlem seç">' +
      (opsForSw.length
       ? opsForSw.map(op => '<option value="' + esc(op.id) + '"' + (state.stopwatchOpId === op.id ? ' selected' : '') + '>' + esc(op.title || op.id) + '</option>').join('')
       : '<option value="genel-op">Genel Atölye İşlemi</option>') +
     '</select>' +
     '<div class="tfs-btn-row">' +
      (!swState.running
       ? '<button type="button" class="tfs-btn tfs-btn-accent tfs-btn-sm" data-tfs-sw="start">▶ Başlat</button>'
       : (swState.paused
          ? '<button type="button" class="tfs-btn tfs-btn-accent tfs-btn-sm" data-tfs-sw="resume">▶ Devam Et</button>'
          : '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-sw="pause">⏸ Duraklat</button>')) +
      (swState.running ? '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-sw="stop">⏹ Durdur & Kaydet</button>' : '') +
     '</div>' +
    '</div>' +

    '<h3 style="margin-top:14px">Kayıt, İş Föyü ve Dışa Aktarım</h3>' +
    '<div class="tfs-btn-row tfs-no-print">' +
     '<button type="button" class="tfs-btn tfs-btn-primary tfs-btn-sm" data-tfs-action="save-personal">💾 Kişisel Projelerime Kaydet</button>' +
     '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-action="clone-project">📋 Kopyala</button>' +
     '<button type="button" class="tfs-btn tfs-btn-sm" data-tfs-action="print-sheet">🖨 İş Föyü Yazdır</button>' +
     '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-action="export-json">⬇ JSON Dışa Aktar (Görselsiz)</button>' +
    '</div>' +

    '<details class="tfs-details">' +
     '<summary>Revizyon Geçmişi (' + (p.history ? p.history.length : 0) + ' kayıt)</summary>' +
     '<div class="tfs-details-body">' +
      '<ul style="margin:0;padding-left:18px;font-size:13px">' +
      (p.history || []).slice(-8).reverse().map(h =>
       '<li><strong>Rev ' + esc(h.revision) + '</strong> (' + esc(h.actor || 'sistem') + '): ' + esc(h.summary) + '</li>'
      ).join('') +
      '</ul>' +
     '</div>' +
    '</details>' +
   '</section>';

   return '<div class="tfs-grid-2">' + cutAndBudgetHtml + timelineHtml + '</div>';
  }

  // ---------------------------------------------------------------------------
  // 7. ANA RENDER DÖNGÜSÜ
  // ---------------------------------------------------------------------------
  function render(){
   if(state.unmounted) return;
   const p = state.project;
   const offline = !isOnline();
   const tabs = [
    { id: 'inceleme', label: '1. Kaynak & İnceleme' },
    { id: 'geometri', label: '2. Parametrik Ölçüler & 3D' },
    { id: 'atolye',   label: '3. Atölyem & Rota' },
    { id: 'rapor',    label: '4. Kesim, Bütçe, Süre & Rapor' }
   ];

   let panelHtml = '';
   if(state.activeTab === 'inceleme') panelHtml = renderIncelemeTabHtml();
   else if(state.activeTab === 'geometri') panelHtml = renderGeometriTabHtml();
   else if(state.activeTab === 'atolye') panelHtml = renderAtolyeTabHtml();
   else panelHtml = renderRaporTabHtml();

   const toastHtml = state.toast
    ? '<div class="tfs-toast' + (state.toast.kind === 'error' ? ' is-error' : (state.toast.kind === 'warn' ? ' is-warn' : '')) + '" role="' + (state.toast.kind === 'error' ? 'alert' : 'status') + '" aria-live="polite" data-tfs-toast>' +
       '<span>' + esc(state.toast.message) + '</span>' +
       '<button type="button" class="tfs-toast-close" data-tfs-action="dismiss-toast" aria-label="Bildirimi kapat">× Kapat</button>' +
      '</div>'
    : '';

   container.innerHTML =
    '<div class="tfs-root" data-tfs-studio="true" data-tfs-revision="' + esc(p.revision) + '">' +
     '<div class="tfs-topbar">' +
      '<div class="tfs-title-wrap">' +
       '<h2>' + esc(p.title) + '</h2>' +
       '<div class="tfs-meta-line">' +
        '<span class="tfs-rev-pill" data-tfs-rev-badge>Revizyon #' + esc(p.revision) + '</span>' +
        (p.isTrial ? '<span class="tfs-trial-pill" data-tfs-trial-badge>Deneme Modu · Kişisel Kayıtlardan İzole</span>' : '<span class="tfs-src-tag is-kullanici">Kişisel Proje</span>') +
        (offline ? '<span class="tfs-offline-pill" data-tfs-offline-badge>Çevrimdışı · Yerel Hesap Aktif</span>' : '') +
       '</div>' +
      '</div>' +
      '<div class="tfs-btn-row tfs-no-print">' +
       (typeof options.onBackToHero === 'function'
        ? '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-action="back-hero" aria-label="Başlangıç ekranına dön">← Giriş</button>'
        : '') +
       (p.isTrial
        ? '<button type="button" class="tfs-btn tfs-btn-subtle tfs-btn-sm" data-tfs-action="reset-trial" aria-label="Deneme örneğini sıfırla">↺ Deneme Örneğini Sıfırla</button>'
        : '') +
      '</div>' +
     '</div>' +

     renderSourceStripHtml() +
     toastHtml +

     '<div class="tfs-tabs" role="tablist" aria-label="Üretim stüdyosu adımları">' +
      tabs.map(t =>
       '<button type="button" role="tab" class="tfs-tab" id="tfs-tab-' + esc(t.id) + '" data-tfs-tab="' + esc(t.id) + '" aria-selected="' + (state.activeTab === t.id ? 'true' : 'false') + '" aria-controls="tfs-panel-' + esc(t.id) + '">' +
        esc(t.label) +
       '</button>'
      ).join('') +
     '</div>' +

     '<div id="tfs-panel-' + esc(state.activeTab) + '" role="tabpanel" aria-labelledby="tfs-tab-' + esc(state.activeTab) + '">' +
      panelHtml +
     '</div>' +

     '<details class="tfs-details tfs-no-print" style="margin-top:16px">' +
      '<summary>Klavye Kısayolları ve Erişilebilirlik</summary>' +
      '<div class="tfs-details-body" style="font-size:13px">' +
       '<p style="margin:0"><strong>Alt+1..4</strong>: Sekmeler arası geçiş · <strong>Esc</strong>: Bildirimi kapat · <strong>Tab / Shift+Tab</strong>: Tüm denetimlerde odak gezintisi.</p>' +
      '</div>' +
     '</details>' +
    '</div>';
  }

  // ---------------------------------------------------------------------------
  // 8. OLAY DİNLEYİCİLERİ (Delegated + Klavye + Kronometre)
  // ---------------------------------------------------------------------------
  function startStopwatchTicker(){
   stopStopwatchTicker();
   state.stopwatchTimerId = setInterval(() => {
    if(state.unmounted || !state.stopwatch) return;
    const clockEl = container.querySelector('[data-tfs-sw-clock]');
    if(clockEl) clockEl.textContent = fmtClock(state.stopwatch.getElapsedSeconds());
   }, 500);
  }

  function stopStopwatchTicker(){
   if(state.stopwatchTimerId !== null){
    clearInterval(state.stopwatchTimerId);
    state.stopwatchTimerId = null;
   }
  }

  function onClick(e){
   const target = e.target && e.target.closest ? e.target.closest('[data-tfs-tab],[data-tfs-tab-jump],[data-tfs-action],[data-tfs-example],[data-tfs-preset],[data-tfs-cam],[data-tfs-step],[data-tfs-quick-thick],[data-tfs-q-preset],[data-tfs-defer-q],[data-tfs-sw]') : null;
   if(!target) return;

   const tabId = target.getAttribute('data-tfs-tab') || target.getAttribute('data-tfs-tab-jump');
   if(tabId){
    state.activeTab = tabId;
    render();
    return;
   }

   const action = target.getAttribute('data-tfs-action');
   if(action === 'dismiss-toast'){ dismissToast(); return; }
   if(action === 'reset-trial'){ resetTrialExample(); return; }
   if(action === 'confirm-workbench'){ confirmWorkbenchBuilt(); return; }
   if(action === 'start-workbench-shelf'){ startWorkbenchShelfProject(); return; }
   if(action === 'save-personal'){ savePersonalProject(); return; }
   if(action === 'clone-project'){ cloneCurrentProject(); return; }
   if(action === 'print-sheet'){ printWorkSheet(); return; }
   if(action === 'export-json'){ triggerJsonDownload(); return; }
   if(action === 'back-hero'){ if(typeof options.onBackToHero === 'function') options.onBackToHero(); return; }

   const exKey = target.getAttribute('data-tfs-example');
   if(exKey){ loadExample(exKey); return; }

   const presetId = target.getAttribute('data-tfs-preset');
   if(presetId){ setWorkshopPreset(presetId); return; }

   const quickThick = target.getAttribute('data-tfs-quick-thick');
   if(quickThick){ updateMeasurementValue('yan_kalinlik', quickThick); return; }

   const qPreset = target.getAttribute('data-tfs-q-preset');
   if(qPreset){
    const val = target.getAttribute('data-tfs-val');
    answerUncertaintyQuestion(qPreset, val);
    return;
   }

   const deferQ = target.getAttribute('data-tfs-defer-q');
   if(deferQ){
    const mod = mods();
    if(mod.inceleme && typeof mod.inceleme.deferQuestion === 'function'){
     mod.inceleme.deferQuestion(state.project, deferQ, 'Kullanıcı erteledi');
     recomputeAll('Soru ertelendi: ' + deferQ, 'kullanici', true);
     showToast('Soru şimdilik ertelendi; kesin kesim kilidi belirsizlik kalkana kadar korunur.', 'warn');
    }
    return;
   }

   const cam = target.getAttribute('data-tfs-cam');
   if(cam && state.ucboyutCtrl && !state.ucboyutCtrl.isDisposed()){
    if(cam === 'yakin_bosluk' && typeof state.ucboyutCtrl.focusCloseUpGap === 'function'){
     state.ucboyutCtrl.focusCloseUpGap(762);
    }else{
     state.ucboyutCtrl.setCameraPreset(cam);
    }
    render();
    return;
   }

   const stepDir = target.getAttribute('data-tfs-step');
   if(stepDir && state.ucboyutCtrl && !state.ucboyutCtrl.isDisposed()){
    if(stepDir === 'forward') state.ucboyutCtrl.stepForward();
    else state.ucboyutCtrl.stepBack();
    render();
    return;
   }

   const swAction = target.getAttribute('data-tfs-sw');
   if(swAction && state.stopwatch){
    if(swAction === 'start'){
     state.stopwatch.start(state.stopwatchOpId || 'genel-op');
     startStopwatchTicker();
     render();
    }else if(swAction === 'pause'){
     state.stopwatch.pause();
     render();
    }else if(swAction === 'resume'){
     state.stopwatch.resume();
     render();
    }else if(swAction === 'stop'){
     stopStopwatchTicker();
     const res = state.stopwatch.stop();
     const mod = mods();
     if(mod.zaman && typeof mod.zaman.recordActualDuration === 'function'){
      mod.zaman.recordActualDuration(state.project, {
       opId: res.opId || state.stopwatchOpId || 'genel-op',
       actualMin: Math.max(1, res.actualMin || 0),
       pausedMin: res.pausedMin || 0
      });
     }
     recomputeAll('Gerçek işlem süresi kaydedildi', 'kullanici', true);
     showToast('Kronometre durduruldu: ' + fmtClock(res.activeSec) + ' (duraklatma hariç).', 'info');
    }
   }
  }

  function onChange(e){
   const el = e.target;
   if(!el || !el.getAttribute) return;

   if(el.hasAttribute('data-tfs-measure')){
    const fieldId = el.getAttribute('data-tfs-measure');
    updateMeasurementValue(fieldId, el.value);
    return;
   }
   if(el.hasAttribute('data-tfs-upload')){
    const file = el.files && el.files[0];
    if(file) handleLocalFileUpload(file);
    return;
   }
   if(el.hasAttribute('data-tfs-explode') && state.ucboyutCtrl && !state.ucboyutCtrl.isDisposed()){
    state.ucboyutCtrl.setExploded(Number(el.value) / 100);
    render();
    return;
   }
   if(el.hasAttribute('data-tfs-sw-op')){
    state.stopwatchOpId = el.value;
   }
  }

  function onSubmit(e){
   const form = e.target && e.target.closest ? e.target.closest('form[data-tfs-form]') : null;
   if(!form) return;
   e.preventDefault();
   if(form.getAttribute('data-tfs-form') === 'answer-question'){
    const qId = form.getAttribute('data-q-id');
    const inp = form.querySelector('[name="answerValue"]');
    answerUncertaintyQuestion(qId, inp ? inp.value : '');
   }
  }

  function onKeyDown(e){
   if(state.unmounted) return;
   if(e.key === 'Escape' && state.toast){
    dismissToast();
    return;
   }
   if(e.altKey && ['1', '2', '3', '4'].includes(e.key)){
    e.preventDefault();
    const map = { '1': 'inceleme', '2': 'geometri', '3': 'atolye', '4': 'rapor' };
    state.activeTab = map[e.key];
    render();
   }
  }

  function onNetChange(){
   if(!state.unmounted) render();
  }

  container.addEventListener('click', onClick);
  container.addEventListener('change', onChange);
  container.addEventListener('submit', onSubmit);
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('online', onNetChange);
  window.addEventListener('offline', onNetChange);

  // İlk hesaplama ve render
  recomputeAll('Stüdyo hazır', 'sistem', false);
  render();

  function unmount(){
   if(state.unmounted) return;
   state.unmounted = true;
   stopStopwatchTicker();
   container.removeEventListener('click', onClick);
   container.removeEventListener('change', onChange);
   container.removeEventListener('submit', onSubmit);
   document.removeEventListener('keydown', onKeyDown);
   window.removeEventListener('online', onNetChange);
   window.removeEventListener('offline', onNetChange);
   if(state.ucboyutCtrl && !state.ucboyutCtrl.isDisposed()){
    try{ state.ucboyutCtrl.dispose(); }catch(_){}
   }
   container.innerHTML = '';
  }

  return {
   getProject: () => deepClone(state.project),
   getState: () => ({
    activeTab: state.activeTab,
    revision: state.project.revision,
    isTrial: !!state.project.isTrial,
    readiness: state.lastReadiness ? deepClone(state.lastReadiness) : null,
    route: state.lastRoute ? deepClone(state.lastRoute) : null,
    budget: state.lastBudget ? deepClone(state.lastBudget) : null,
    timeline: state.lastTimeline ? deepClone(state.lastTimeline) : null,
    gapInfo: state.lastGapInfo ? deepClone(state.lastGapInfo) : null,
    toast: state.toast ? deepClone(state.toast) : null,
    unmounted: state.unmounted
   }),
   getRevision: () => state.project.revision,
   getWorkshopState: () => deepClone(state.workshopState),
   setTab: tabId => { state.activeTab = tabId; render(); },
   loadExample,
   resetTrialExample,
   updateMeasurement: updateMeasurementValue,
   answerQuestion: answerUncertaintyQuestion,
   setWorkshopPreset,
   confirmWorkbenchBuilt,
   startWorkbenchShelfProject,
   showToast,
   dismissToast,
   savePersonalProject,
   cloneProject: cloneCurrentProject,
   exportJsonWithoutImages: triggerJsonDownload,
   printWorkSheet,
   render,
   unmount
  };
 }

 return {
  VERSION,
  ensureStyles,
  renderTwoEntryHero,
  renderTwoEntryHeroHtml,
  mount,
  stripImagesFromExport,
  exportProjectJsonWithoutImages,
  computeSourceBadges
 };
})();
