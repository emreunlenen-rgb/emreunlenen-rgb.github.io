window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 04: Parametrik Mobilya Şablonları ve Kısıt Çözücü
// 6 ürün ailesi (raf, kutu, cerceve, cekmece, masa, tezgah) tek Project.parts[] & Project.measurements{} sözleşmesini paylaşır.
window.TALAS.final.geometri = (function(){
 const EPS = 1e-6;
 const UNVERIFIED_STAMP = 'Eğitim senaryosu — doğrulanmamış';
 const DEFAULT_WALK_CLEARANCE_MM = 600;
 const CRITICAL_WALK_CLEARANCE_MM = 300;
 const TEZGAH_NO_STRENGTH_TEXT = 'Ölçüler eğitim örneğidir; yük/taşıma dayanımı veya yapısal mukavemet iddiası içermez. Gerçek imalat öncesi usta kontrolü önerilir.';

 function getS(){
  return window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme;
 }

 function round2(n){
  if(n === null || n === undefined || !Number.isFinite(Number(n))) return null;
  const r = Number(Number(n).toFixed(2));
  return Object.is(r, -0) ? 0 : r;
 }

 function getVal(M, key){
  const m = M && M[key];
  if(!m || m.valueMm === null || m.valueMm === undefined) return null;
  if(m.source === 'bilinmiyor') return null;
  const n = Number(m.valueMm);
  return Number.isFinite(n) ? n : null;
 }

 function ensureMeasurement(M, cfg){
  const S = getS();
  if(!M[cfg.id]){
   M[cfg.id] = S.createMeasurement(cfg);
  }else{
   const cur = M[cfg.id];
   if(!cur.label && cfg.label) cur.label = cfg.label;
   if(cfg.formula !== undefined && cur.source === 'hesap') cur.formula = cfg.formula;
   if(Array.isArray(cfg.dependsOn) && (!Array.isArray(cur.dependsOn) || !cur.dependsOn.length)){
    cur.dependsOn = cfg.dependsOn.slice();
   }
  }
  return M[cfg.id];
 }

 function setDerived(M, id, value, formula, dependsOn, label, extra){
  const S = getS();
  const prev = M[id];
  const rounded = value === null || value === undefined ? null : round2(value);
  if(!prev){
   M[id] = S.createMeasurement(Object.assign({
    id,
    label: label || id,
    valueMm: rounded,
    source: rounded === null ? 'bilinmiyor' : 'hesap',
    formula: formula || null,
    dependsOn: Array.isArray(dependsOn) ? dependsOn.slice() : []
   }, extra || {}));
   return { changed: true, measurement: M[id] };
  }
  const prevVal = prev.valueMm;
  const prevSrc = prev.source;
  prev.formula = formula || prev.formula || null;
  if(Array.isArray(dependsOn)) prev.dependsOn = dependsOn.slice();
  if(label && !prev.label) prev.label = label;
  prev.valueMm = rounded;
  prev.source = rounded === null ? 'bilinmiyor' : 'hesap';
  const changed = prevVal !== prev.valueMm || prevSrc !== prev.source;
  return { changed, measurement: prev };
 }

 function isScaleVerified(project){
  const meta = (project && project.meta) || {};
  return meta.verifiedScale === true && !meta.unscaledPhoto && !meta.perspectiveUnverified;
 }

 // -------------------------------------------------------------------------
 // 1. TOPOLOJİK DFS BAĞIMLILIK DÖNGÜSÜ TESPİTİ (detectCycle)
 // -------------------------------------------------------------------------
 function detectCycle(measurementsOrProject){
  const M = (measurementsOrProject && measurementsOrProject.measurements && typeof measurementsOrProject.measurements === 'object')
   ? measurementsOrProject.measurements
   : (measurementsOrProject && typeof measurementsOrProject === 'object' ? measurementsOrProject : {});

  const keys = Object.keys(M);
  const state = {}; // 0: unvisited, 1: visiting, 2: visited
  const stack = [];
  const cycles = [];
  const order = [];
  const seenSig = {};

  function dfs(u){
   state[u] = 1;
   stack.push(u);
   const m = M[u];
   const deps = m && Array.isArray(m.dependsOn) ? m.dependsOn : [];
   for(let i = 0; i < deps.length; i++){
    const v = deps[i];
    if(!Object.prototype.hasOwnProperty.call(M, v)) continue;
    if(state[v] === 1){
     const idx = stack.indexOf(v);
     const path = stack.slice(idx).concat(v);
     const sig = path.join('->');
     if(!seenSig[sig]){
      seenSig[sig] = true;
      cycles.push(path);
     }
    }else if(!state[v]){
     dfs(v);
    }
   }
   stack.pop();
   state[u] = 2;
   order.push(u); // u'nun bağımlılıkları u'dan önce order'a girer
  }

  for(let i = 0; i < keys.length; i++){
   if(!state[keys[i]]) dfs(keys[i]);
  }

  return {
   hasCycle: cycles.length > 0,
   cycle: cycles.length ? cycles[0].slice() : [],
   cycles: cycles.map(c => c.slice()),
   order: cycles.length ? [] : order
  };
 }

 // -------------------------------------------------------------------------
 // 2. GÜVENLİ ARİTMETİK FORMÜL ÇÖZÜCÜ (eval/Function kullanmaz)
 // -------------------------------------------------------------------------
 function evaluateFormula(expr, scope){
  if(!expr || typeof expr !== 'string') return { ok: false, value: null, reason: 'empty' };
  const normalized = expr.replace(/×/g, '*').replace(/−/g, '-').replace(/÷/g, '/');
  const tokens = [];
  let i = 0;
  while(i < normalized.length){
   const ch = normalized[i];
   if(/\s/.test(ch)){ i++; continue; }
   if(/[0-9.]/.test(ch)){
    let numStr = '';
    while(i < normalized.length && /[0-9.]/.test(normalized[i])) numStr += normalized[i++];
    const num = Number(numStr);
    if(!Number.isFinite(num)) return { ok: false, value: null, reason: 'bad_number' };
    tokens.push({ type: 'num', val: num });
    continue;
   }
   if(/[a-zA-Z_]/.test(ch)){
    let id = '';
    while(i < normalized.length && /[a-zA-Z0-9_]/.test(normalized[i])) id += normalized[i++];
    tokens.push({ type: 'id', val: id });
    continue;
   }
   if('+-*/(),'.indexOf(ch) !== -1){
    tokens.push({ type: 'op', val: ch });
    i++;
    continue;
   }
   return { ok: false, value: null, reason: 'unexpected_char' };
  }

  let pos = 0;
  let divZero = false;
  let missingRef = false;

  function peek(){ return tokens[pos] || null; }
  function consume(){ return tokens[pos++] || null; }

  function parseExpr(){
   let left = parseTerm();
   while(peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')){
    const op = consume().val;
    const right = parseTerm();
    if(left === null || right === null) left = null;
    else left = op === '+' ? (left + right) : (left - right);
   }
   return left;
  }

  function parseTerm(){
   let left = parseUnary();
   while(peek() && peek().type === 'op' && (peek().val === '*' || peek().val === '/')){
    const op = consume().val;
    const right = parseUnary();
    if(left === null || right === null){ left = null; continue; }
    if(op === '/'){
     if(Math.abs(right) < EPS){ divZero = true; left = null; }
     else left = left / right;
    }else{
     left = left * right;
    }
   }
   return left;
  }

  function parseUnary(){
   if(peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')){
    const op = consume().val;
    const val = parseUnary();
    if(val === null) return null;
    return op === '-' ? -val : val;
   }
   return parsePrimary();
  }

  function parsePrimary(){
   const t = peek();
   if(!t) return null;
   if(t.type === 'num'){ consume(); return t.val; }
   if(t.type === 'op' && t.val === '('){
    consume();
    const val = parseExpr();
    if(peek() && peek().type === 'op' && peek().val === ')') consume();
    return val;
   }
   if(t.type === 'id'){
    consume();
    if(peek() && peek().type === 'op' && peek().val === '('){
     consume();
     const args = [];
     if(!(peek() && peek().type === 'op' && peek().val === ')')){
      args.push(parseExpr());
      while(peek() && peek().type === 'op' && peek().val === ','){
       consume();
       args.push(parseExpr());
      }
     }
     if(peek() && peek().type === 'op' && peek().val === ')') consume();
     if(args.some(a => a === null)) return null;
     if(t.val === 'hypot') return Math.hypot.apply(Math, args);
     if(t.val === 'abs') return Math.abs(args[0]);
     if(t.val === 'sqrt') return args[0] < 0 ? null : Math.sqrt(args[0]);
     if(t.val === 'min') return Math.min.apply(Math, args);
     if(t.val === 'max') return Math.max.apply(Math, args);
     return null;
    }
    if(Object.prototype.hasOwnProperty.call(scope, t.val) && scope[t.val] !== null){
     return scope[t.val];
    }
    missingRef = true;
    return null;
   }
   return null;
  }

  const out = parseExpr();
  if(divZero) return { ok: false, value: null, reason: 'div_zero' };
  if(missingRef || out === null || !Number.isFinite(out)) return { ok: false, value: null, reason: 'missing_dep' };
  return { ok: true, value: round2(out), reason: null };
 }

 // -------------------------------------------------------------------------
 // 3. DOĞRULANMAMIŞ PERSPEKTİF PİKSEL ORANI REDDİ
 // -------------------------------------------------------------------------
 function convertPixelRatioToMm(project, pxValue, pxPerMm, targetMeasurementId){
  const p = project || { meta: {}, issues: [], measurements: {} };
  p.meta = p.meta || {};
  p.issues = Array.isArray(p.issues) ? p.issues : [];

  if(!isScaleVerified(p)){
   p.meta.pixelRatioAttempted = true;
   if(targetMeasurementId && p.measurements && p.measurements[targetMeasurementId]){
    p.measurements[targetMeasurementId].valueMm = null;
    p.measurements[targetMeasurementId].source = 'bilinmiyor';
   }
   const issue = {
    id: 'iss-pixel-refused-' + (targetMeasurementId || 'olcek'),
    code: 'perspektif_piksel_reddedildi',
    severity: 'uyari',
    field: targetMeasurementId || 'olcek',
    text: 'Doğrulanmamış perspektif piksel oranı gerçek mm ölçüsüne dönüştürülemez. Önce doğrulanmış ölçek referansı girin.'
   };
   if(!p.issues.some(x => x.code === issue.code && x.field === issue.field)){
    p.issues.push(issue);
   }
   return { ok: false, refused: true, valueMm: null, issue };
  }

  const px = Number(pxValue);
  const ratio = Number(pxPerMm);
  if(!Number.isFinite(px) || !Number.isFinite(ratio) || ratio <= 0){
   return { ok: false, refused: true, valueMm: null, error: 'Geçersiz piksel veya ölçek oranı.' };
  }
  const mm = round2(px / ratio);
  if(targetMeasurementId && p.measurements && p.measurements[targetMeasurementId]){
   p.measurements[targetMeasurementId].valueMm = mm;
   p.measurements[targetMeasurementId].source = 'hesap';
  }
  return { ok: true, refused: false, valueMm: mm };
 }

 // -------------------------------------------------------------------------
 // 4. ŞABLON TANIMLARI (6 ÜRÜN AİLESİ)
 // -------------------------------------------------------------------------
 const TEMPLATES = {
  raf: {
   id: 'raf',
   name: 'İki Yanlı Raf',
   summary: 'Yan paneller arası veya geçmeli kanallı raf sistemi.',
   defaultMaterial: 'mdf_lam',
   requiredBaseKeys: ['dis_en', 'dis_boy', 'derinlik', 'raf_adet', 'raf_net_en']
  },
  kutu: {
   id: 'kutu',
   name: 'Kavelalı Kutu',
   summary: 'Kör delik derinliği, duvar kırılma ve kavela dip kontrolü.',
   defaultMaterial: 'kayin_masif',
   requiredBaseKeys: ['dis_en', 'derinlik', 'dis_boy', 't', 'l', 'a', 'p', 'd2']
  },
  cerceve: {
   id: 'cerceve',
   name: 'Gönyeli Resim Çerçevesi',
   summary: '45° gönye çıtalar, iç açıklık ve hedef dış çapraz (AC = BD).',
   defaultMaterial: 'mese_masif',
   requiredBaseKeys: ['w', 'h', 't', 'kalinlik', 'innerW', 'innerH', 'diagonal_target']
  },
  cekmece: {
   id: 'cekmece',
   name: 'Çekmece Kutusu',
   summary: 'Gövde iç açıklığı, iki yan ray boşluğu ve ara ön/arka parça hesabı.',
   defaultMaterial: 'hus_kontrplak',
   requiredBaseKeys: ['w', 'r', 't', 'derinlik', 'yukseklik', 'boxW', 'frontW']
  },
  masa: {
   id: 'masa',
   name: 'Çalışma Masası',
   summary: 'Tabla, kare ayaklar, taşma payı, uzun/kısa kayıtlar ve ayak merkezi.',
   defaultMaterial: 'mese_masif',
   requiredBaseKeys: ['w', 'd', 'h', 't', 'b', 'e', 'legLen', 'longRail', 'shortRail', 'legCenter']
  },
  tezgah: {
   id: 'tezgah',
   name: 'Atölyemi Kuruyorum · Çalışma Tezgâhı',
   summary: 'Boş atölye alanına sığma, yürüme payı ve eğitim amaçlı ilk tezgâh kesim planı.',
   defaultMaterial: 'hus_kontrplak',
   requiredBaseKeys: ['alan_en', 'alan_derinlik', 'dis_en', 'derinlik', 'dis_boy', 'tabla_kalinlik', 'ayak_kesit', 'tasma', 'ayak_boyu', 'uzun_kayit', 'kisa_kayit', 'alt_raf_en']
  }
 };

 function getTemplates(){
  return Object.keys(TEMPLATES).map(k => Object.assign({}, TEMPLATES[k]));
 }

 // -------------------------------------------------------------------------
 // 5. ŞABLON PROJE FABRİKALARI
 // -------------------------------------------------------------------------
 function buildMeasurementMap(defs, overrides){
  const S = getS();
  const ov = overrides || {};
  const map = {};
  defs.forEach(def => {
   const cfg = Object.assign({}, def);
   if(Object.prototype.hasOwnProperty.call(ov, def.id)){
    const oVal = ov[def.id];
    if(oVal && typeof oVal === 'object' && !Array.isArray(oVal)){
     Object.assign(cfg, oVal);
    }else{
     cfg.valueMm = oVal;
     if(oVal === null) cfg.source = 'bilinmiyor';
     else if(cfg.source === 'bilinmiyor') cfg.source = 'kullanici';
    }
   }
   map[def.id] = S.createMeasurement(cfg);
  });
  return map;
 }

 function createTemplateProject(templateId, opts){
  const S = getS();
  const o = opts || {};
  const vals = o.values || {};
  const isTrial = o.isTrial !== undefined ? !!o.isTrial : false;
  let proj;

  if(templateId === 'raf'){
   const shelfMount = o.shelfMount || (o.meta && o.meta.shelfMount) || 'arada';
   const mat = o.material || 'mdf_lam';
   const measurements = buildMeasurementMap([
    { id: 'dis_en', label: 'Dış genişlik', valueMm: 800, source: 'belge', minMm: 200, maxMm: 2600 },
    { id: 'dis_boy', label: 'Dış yükseklik', valueMm: 900, source: 'belge', minMm: 200, maxMm: 2600 },
    { id: 'derinlik', label: 'Derinlik', valueMm: 280, source: 'belge', minMm: 120, maxMm: 800 },
    { id: 'yan_kalinlik', label: 'Yan panel kalınlığı', valueMm: 18, source: 'belge', minMm: 8, maxMm: 50 },
    { id: 'toplam_bosluk', label: 'Toplam montaj boşluğu', valueMm: 2, source: 'varsayim', minMm: 0, maxMm: 20 },
    { id: 'kanal_derinligi', label: 'Geçme / kanal derinliği', valueMm: null, source: 'bilinmiyor', minMm: 0, maxMm: 30 },
    { id: 'raf_adet', label: 'Raf adedi', valueMm: 3, originalUnit: 'adet', source: 'belge', minMm: 1, maxMm: 12 },
    { id: 'raf_net_en', label: 'Raf net boyu', valueMm: null, source: 'hesap', formula: 'dis_en - 2*yan_kalinlik - toplam_bosluk', dependsOn: ['dis_en', 'yan_kalinlik', 'toplam_bosluk'], minMm: 50, maxMm: 2500 },
    { id: 'delik_derinligi', label: 'Kör delik derinliği', valueMm: null, source: 'bilinmiyor', minMm: 5, maxMm: 40 }
   ], vals);
   proj = S.createProject({
    id: o.id,
    title: o.title || 'İki Yanlı Raf (Parametrik)',
    templateId: 'raf',
    isTrial,
    measurements,
    parts: [
     S.createPart({ id: 'P01', name: 'Yan Panel', quantity: 2, material: mat, netSizeMm: { length: 900, width: 280, thickness: 18 }, edges: ['on'] }),
     S.createPart({ id: 'P02', name: 'Ara Raf', quantity: 3, material: mat, netSizeMm: { length: 762, width: 278, thickness: 18 }, edges: ['on'] })
    ],
    joints: [{ id: 'j-raf-1', type: shelfMount === 'gecmeli' ? 'gecmeli_kanal' : 'kavela', parts: ['P01', 'P02'], verified: false }],
    meta: Object.assign({ shelfMount, material: mat }, o.meta || {})
   });
  }else if(templateId === 'kutu'){
   const mat = o.material || 'kayin_masif';
   const measurements = buildMeasurementMap([
    { id: 'dis_en', label: 'Kutu dış genişliği', valueMm: 260, source: 'kullanici', minMm: 80, maxMm: 1200 },
    { id: 'derinlik', label: 'Kutu dış derinliği', valueMm: 160, source: 'kullanici', minMm: 80, maxMm: 800 },
    { id: 'dis_boy', label: 'Kutu yüksekliği', valueMm: 120, source: 'kullanici', minMm: 40, maxMm: 600 },
    { id: 't', label: 'Yan kalınlık (t)', valueMm: 18, source: 'kullanici', minMm: 10, maxMm: 45 },
    { id: 'l', label: 'Kavela boyu (l)', valueMm: 30, source: 'kullanici', minMm: 15, maxMm: 100 },
    { id: 'a', label: 'İlk giriş derinliği (a)', valueMm: 18, source: 'kullanici', minMm: 5, maxMm: 60 },
    { id: 'p', label: 'Tutkal payı (p)', valueMm: 2, source: 'varsayim', minMm: 0, maxMm: 10 },
    { id: 'kavela_adet', label: 'Kavela adedi', valueMm: 4, originalUnit: 'adet', source: 'kullanici', minMm: 2, maxMm: 24 },
    { id: 'merkez_x', label: 'Yandan merkez (t/2)', valueMm: null, source: 'hesap', formula: 't / 2', dependsOn: ['t'], minMm: 4, maxMm: 25 },
    { id: 'd2', label: 'İkinci delik derinliği (d2)', valueMm: null, source: 'hesap', formula: 'l - a + p', dependsOn: ['l', 'a', 'p'], minMm: 5, maxMm: 60 }
   ], vals);
   if(vals.wall_limit !== undefined){
    measurements.wall_limit = S.createMeasurement({ id: 'wall_limit', label: 'Duvar delme sınırı', valueMm: vals.wall_limit, source: 'kullanici', minMm: 6, maxMm: 60 });
   }
   proj = S.createProject({
    id: o.id,
    title: o.title || 'Kavelalı Kutu (Parametrik)',
    templateId: 'kutu',
    isTrial,
    measurements,
    parts: [
     S.createPart({ id: 'P01', name: 'Ön / Arka Kutu Duvarı', quantity: 2, material: mat, netSizeMm: { length: 260, width: 120, thickness: 18 } }),
     S.createPart({ id: 'P02', name: 'İç Yan Duvar', quantity: 2, material: mat, netSizeMm: { length: 124, width: 120, thickness: 18 } }),
     S.createPart({ id: 'P03', name: 'Alt Taban', quantity: 1, material: 'hus_kontrplak', netSizeMm: { length: 224, width: 124, thickness: 6 } })
    ],
    joints: [{ id: 'j-kutu-1', type: 'kavela', parts: ['P01', 'P02'], verified: false }],
    meta: Object.assign({ material: mat }, o.meta || {})
   });
  }else if(templateId === 'cerceve'){
   const mat = o.material || 'mese_masif';
   const measurements = buildMeasurementMap([
    { id: 'w', label: 'Dış genişlik (w)', valueMm: 400, source: 'kullanici', minMm: 100, maxMm: 2400 },
    { id: 'h', label: 'Dış yükseklik (h)', valueMm: 300, source: 'kullanici', minMm: 100, maxMm: 2400 },
    { id: 't', label: 'Çıta profil eni (t)', valueMm: 25, source: 'kullanici', minMm: 10, maxMm: 160 },
    { id: 'kalinlik', label: 'Çıta kalınlığı', valueMm: 18, source: 'kullanici', minMm: 8, maxMm: 60 },
    { id: 'innerW', label: 'İç açıklık genişliği', valueMm: null, source: 'hesap', formula: 'w - 2*t', dependsOn: ['w', 't'], minMm: 20, maxMm: 2300 },
    { id: 'innerH', label: 'İç açıklık yüksekliği', valueMm: null, source: 'hesap', formula: 'h - 2*t', dependsOn: ['h', 't'], minMm: 20, maxMm: 2300 },
    { id: 'diagonal_target', label: 'Hedef dış çapraz (AC = BD)', valueMm: null, source: 'hesap', formula: 'hypot(w, h)', dependsOn: ['w', 'h'], minMm: 100, maxMm: 3500 }
   ], vals);
   proj = S.createProject({
    id: o.id,
    title: o.title || 'Gönyeli Resim Çerçevesi (Parametrik)',
    templateId: 'cerceve',
    isTrial,
    measurements,
    parts: [
     S.createPart({ id: 'P01', name: 'Yatay Çıta (Üst / Alt)', quantity: 2, material: mat, netSizeMm: { length: 400, width: 25, thickness: 18 }, angleLeftDeg: 45, angleRightDeg: 45 }),
     S.createPart({ id: 'P02', name: 'Dikey Çıta (Sol / Sağ)', quantity: 2, material: mat, netSizeMm: { length: 300, width: 25, thickness: 18 }, angleLeftDeg: 45, angleRightDeg: 45 })
    ],
    joints: [{ id: 'j-cerceve-1', type: 'gonye_45', parts: ['P01', 'P02'], angleDeg: 45, verified: false }],
    meta: Object.assign({ material: mat }, o.meta || {})
   });
  }else if(templateId === 'cekmece'){
   const mat = o.material || 'hus_kontrplak';
   const measurements = buildMeasurementMap([
    { id: 'w', label: 'Gövde iç açıklığı (w)', valueMm: 615, source: 'kullanici', minMm: 150, maxMm: 1400 },
    { id: 'r', label: 'Tek taraf ray boşluğu (r)', valueMm: 12.5, source: 'kullanici', minMm: 5, maxMm: 35 },
    { id: 't', label: 'Çekmece yan kalınlığı (t)', valueMm: 18, source: 'kullanici', minMm: 10, maxMm: 30 },
    { id: 'derinlik', label: 'Çekmece derinliği', valueMm: 450, source: 'kullanici', minMm: 200, maxMm: 750 },
    { id: 'yukseklik', label: 'Çekmece yan yüksekliği', valueMm: 140, source: 'kullanici', minMm: 60, maxMm: 350 },
    { id: 'cekmece_adet', label: 'Çekmece adedi', valueMm: 1, originalUnit: 'adet', source: 'kullanici', minMm: 1, maxMm: 10 },
    { id: 'boxW', label: 'Çekmece kutusu dış eni', valueMm: null, source: 'hesap', formula: 'w - 2*r', dependsOn: ['w', 'r'], minMm: 100, maxMm: 1350 },
    { id: 'frontW', label: 'Ara ön / arka parça boyu', valueMm: null, source: 'hesap', formula: 'boxW - 2*t', dependsOn: ['boxW', 't'], minMm: 60, maxMm: 1300 }
   ], vals);
   proj = S.createProject({
    id: o.id,
    title: o.title || 'Çekmece Kutusu (Parametrik)',
    templateId: 'cekmece',
    isTrial,
    measurements,
    parts: [
     S.createPart({ id: 'P01', name: 'Çekmece Yan Paneli', quantity: 2, material: mat, netSizeMm: { length: 450, width: 140, thickness: 18 } }),
     S.createPart({ id: 'P02', name: 'Çekmece Ön / Arka Ara Parça', quantity: 2, material: mat, netSizeMm: { length: 554, width: 140, thickness: 18 } }),
     S.createPart({ id: 'P03', name: 'Çekmece Alt Tabanı', quantity: 1, material: 'hus_kontrplak', netSizeMm: { length: 590, width: 450, thickness: 6 } })
    ],
    joints: [{ id: 'j-cekmece-1', type: 'ray_ve_kutu', parts: ['P01', 'P02'], verified: false }],
    meta: Object.assign({ material: mat }, o.meta || {})
   });
  }else if(templateId === 'masa'){
   const mat = o.material || 'mese_masif';
   const measurements = buildMeasurementMap([
    { id: 'w', label: 'Tabla boyu (w)', valueMm: 1420, source: 'kullanici', minMm: 600, maxMm: 2800 },
    { id: 'd', label: 'Tabla eni / derinlik (d)', valueMm: 735, source: 'kullanici', minMm: 400, maxMm: 1400 },
    { id: 'h', label: 'Toplam yükseklik (h)', valueMm: 762, source: 'kullanici', minMm: 350, maxMm: 1100 },
    { id: 't', label: 'Tabla kalınlığı (t)', valueMm: 32, source: 'kullanici', minMm: 16, maxMm: 80 },
    { id: 'b', label: 'Kare ayak kesiti (b)', valueMm: 65, source: 'kullanici', minMm: 35, maxMm: 140 },
    { id: 'e', label: 'Tabla kenar taşması (e)', valueMm: 45, source: 'kullanici', minMm: 0, maxMm: 200 },
    { id: 'kayit_en', label: 'Kayıt genişliği', valueMm: 90, source: 'varsayim', minMm: 40, maxMm: 160 },
    { id: 'kayit_kalinlik', label: 'Kayıt kalınlığı', valueMm: 18, source: 'varsayim', minMm: 12, maxMm: 45 },
    { id: 'legLen', label: 'Ayak net boyu', valueMm: null, source: 'hesap', formula: 'h - t', dependsOn: ['h', 't'], minMm: 200, maxMm: 1050 },
    { id: 'longRail', label: 'Uzun kayıt boyu', valueMm: null, source: 'hesap', formula: 'w - 2*(e + b)', dependsOn: ['w', 'e', 'b'], minMm: 100, maxMm: 2600 },
    { id: 'shortRail', label: 'Kısa kayıt boyu', valueMm: null, source: 'hesap', formula: 'd - 2*(e + b)', dependsOn: ['d', 'e', 'b'], minMm: 100, maxMm: 1200 },
    { id: 'legCenter', label: 'Ayak delik merkezi (b/2)', valueMm: null, source: 'hesap', formula: 'b / 2', dependsOn: ['b'], minMm: 15, maxMm: 75 }
   ], vals);
   proj = S.createProject({
    id: o.id,
    title: o.title || 'Çalışma Masası (Parametrik)',
    templateId: 'masa',
    isTrial,
    measurements,
    parts: [
     S.createPart({ id: 'P01', name: 'Masa Tablası', quantity: 1, material: mat, netSizeMm: { length: 1420, width: 735, thickness: 32 } }),
     S.createPart({ id: 'A01', name: 'Taşıyıcı Ayak', quantity: 4, material: mat, netSizeMm: { length: 730, width: 65, thickness: 65 } }),
     S.createPart({ id: 'K01', name: 'Uzun Kayıt (Ön / Arka)', quantity: 2, material: mat, netSizeMm: { length: 1200, width: 90, thickness: 18 } }),
     S.createPart({ id: 'K02', name: 'Kısa Kayıt (Sol / Sağ)', quantity: 2, material: mat, netSizeMm: { length: 515, width: 90, thickness: 18 } })
    ],
    joints: [{ id: 'j-masa-1', type: 'kavela_kayit_ayak', parts: ['A01', 'K01', 'K02'], verified: false }],
    meta: Object.assign({ material: mat }, o.meta || {})
   });
  }else if(templateId === 'tezgah'){
   const topMat = o.material || 'hus_kontrplak';
   const frameMat = o.frameMaterial || 'cam_masif';
   const measurements = buildMeasurementMap([
    { id: 'alan_en', label: 'Atölye boş alan genişliği', valueMm: 2600, source: 'kullanici', minMm: 1200, maxMm: 12000 },
    { id: 'alan_derinlik', label: 'Atölye boş alan derinliği', valueMm: 2100, source: 'kullanici', minMm: 1200, maxMm: 12000 },
    { id: 'dis_en', label: 'Tezgâh tabla boyu', valueMm: 1500, source: 'varsayim', minMm: 800, maxMm: 3000 },
    { id: 'derinlik', label: 'Tezgâh tabla eni', valueMm: 700, source: 'varsayim', minMm: 450, maxMm: 1200 },
    { id: 'dis_boy', label: 'Tezgâh yüksekliği', valueMm: 850, source: 'varsayim', minMm: 700, maxMm: 1050 },
    { id: 'tabla_kalinlik', label: 'Tabla kalınlığı (2 kat lamine)', valueMm: 36, source: 'varsayim', minMm: 18, maxMm: 80 },
    { id: 'ayak_kesit', label: 'Ayak kesiti (kare dikme)', valueMm: 70, source: 'varsayim', minMm: 45, maxMm: 120 },
    { id: 'tasma', label: 'Tabla kenar taşması', valueMm: 50, source: 'varsayim', minMm: 0, maxMm: 150 },
    { id: 'ayak_boyu', label: 'Ayak net boyu', valueMm: null, source: 'hesap', formula: 'dis_boy - tabla_kalinlik', dependsOn: ['dis_boy', 'tabla_kalinlik'], minMm: 500, maxMm: 1000 },
    { id: 'uzun_kayit', label: 'Uzun kayıt boyu', valueMm: null, source: 'hesap', formula: 'dis_en - 2*(tasma + ayak_kesit)', dependsOn: ['dis_en', 'tasma', 'ayak_kesit'], minMm: 300, maxMm: 2800 },
    { id: 'kisa_kayit', label: 'Kısa kayıt boyu', valueMm: null, source: 'hesap', formula: 'derinlik - 2*(tasma + ayak_kesit)', dependsOn: ['derinlik', 'tasma', 'ayak_kesit'], minMm: 200, maxMm: 1000 },
    { id: 'alt_raf_en', label: 'Alt takım rafı boyu', valueMm: null, source: 'hesap', formula: 'uzun_kayit', dependsOn: ['uzun_kayit'], minMm: 300, maxMm: 2800 }
   ], vals);
   proj = S.createProject({
    id: o.id,
    title: o.title || 'Atölyemi Kuruyorum · Çalışma Tezgâhı',
    templateId: 'tezgah',
    isTrial,
    measurements,
    parts: [
     S.createPart({ id: 'P01', name: 'Tezgâh Üst Tablası (2 kat lamine)', quantity: 2, material: topMat, netSizeMm: { length: 1500, width: 700, thickness: 18 }, edges: ['on', 'arka', 'sol', 'sag'] }),
     S.createPart({ id: 'A01', name: 'Tezgâh Taşıyıcı Ayak', quantity: 4, material: frameMat, netSizeMm: { length: 814, width: 70, thickness: 70 } }),
     S.createPart({ id: 'K01', name: 'Uzun Alt/Üst Kayıt', quantity: 4, material: frameMat, netSizeMm: { length: 1260, width: 90, thickness: 35 } }),
     S.createPart({ id: 'K02', name: 'Kısa Yan Kayıt', quantity: 4, material: frameMat, netSizeMm: { length: 460, width: 90, thickness: 35 } }),
     S.createPart({ id: 'P02', name: 'Alt Alet Rafı', quantity: 1, material: topMat, netSizeMm: { length: 1260, width: 460, thickness: 18 }, edges: ['on'] })
    ],
    joints: [{ id: 'j-tz-1', type: 'kavela_ve_civata', parts: ['A01', 'K01', 'K02'], verified: false, representative: true, note: 'Eğitim temsili bağlantı; yapısal dayanım iddiası içermez.' }],
    assumptions: [
     { id: 'asm-tezgah-egitim', text: TEZGAH_NO_STRENGTH_TEXT, severity: 'uyari' }
    ],
    meta: Object.assign({
     scenario: 'atolyemi_kuruyorum',
     educationalOnly: true,
     noStructuralClaim: true,
     loadClaim: false,
     minWalkClearanceMm: DEFAULT_WALK_CLEARANCE_MM,
     material: topMat,
     frameMaterial: frameMat
    }, o.meta || {})
   });
  }else{
   throw new Error('Bilinmeyen şablon kimliği: ' + templateId);
  }

  return solve(proj);
 }

 // -------------------------------------------------------------------------
 // 6. PARÇA GÜNCELLEME YARDIMCISI
 // -------------------------------------------------------------------------
 function upsertPart(project, cfg){
  const S = getS();
  project.parts = Array.isArray(project.parts) ? project.parts : [];
  let p = project.parts.find(x => x.id === cfg.id);
  if(!p){
   p = S.createPart(cfg);
   project.parts.push(p);
   return p;
  }
  if(cfg.name) p.name = cfg.name;
  if(cfg.quantity !== undefined && cfg.quantity !== null) p.quantity = Math.max(1, Math.round(Number(cfg.quantity) || 1));
  if(cfg.material) p.material = cfg.material;
  if(cfg.netSizeMm){
   p.netSizeMm = {
    length: cfg.netSizeMm.length === null || cfg.netSizeMm.length === undefined ? null : round2(cfg.netSizeMm.length),
    width: cfg.netSizeMm.width === null || cfg.netSizeMm.width === undefined ? null : round2(cfg.netSizeMm.width),
    thickness: cfg.netSizeMm.thickness === null || cfg.netSizeMm.thickness === undefined ? null : round2(cfg.netSizeMm.thickness)
   };
  }
  if(cfg.angleLeftDeg !== undefined) p.angleLeftDeg = cfg.angleLeftDeg;
  if(cfg.angleRightDeg !== undefined) p.angleRightDeg = cfg.angleRightDeg;
  if(Array.isArray(cfg.holes)) p.holes = cfg.holes;
  return p;
 }

 function upsertJoint(project, cfg){
  project.joints = Array.isArray(project.joints) ? project.joints : [];
  let j = project.joints.find(x => x.id === cfg.id);
  if(!j){
   j = Object.assign({}, cfg);
   project.joints.push(j);
   return j;
  }
  Object.assign(j, cfg);
  return j;
 }

 // -------------------------------------------------------------------------
 // 7. ŞABLONA ÖZEL PARAMETRİK ÇÖZÜCÜLER
 // -------------------------------------------------------------------------
 function solveRaf(project, issues, unknownRequired, derivedChanged){
  const M = project.measurements;
  const meta = project.meta;
  const mount = meta.shelfMount === 'gecmeli' ? 'gecmeli' : 'arada';
  const thkKey = M.yan_kalinlik ? 'yan_kalinlik' : (M.panel_kalinlik ? 'panel_kalinlik' : 'yan_kalinlik');
  ensureMeasurement(M, { id: thkKey, label: 'Yan panel kalınlığı', valueMm: null, source: 'bilinmiyor', minMm: 8, maxMm: 50 });
  ensureMeasurement(M, { id: 'toplam_bosluk', label: 'Toplam montaj boşluğu', valueMm: null, source: 'bilinmiyor', minMm: 0, maxMm: 20 });
  ensureMeasurement(M, { id: 'kanal_derinligi', label: 'Geçme / kanal derinliği', valueMm: null, source: 'bilinmiyor', minMm: 0, maxMm: 30 });

  const disEn = getVal(M, 'dis_en');
  const disBoy = getVal(M, 'dis_boy');
  const der = getVal(M, 'derinlik');
  const kal = getVal(M, thkKey);
  const bosluk = getVal(M, 'toplam_bosluk');
  const kanal = getVal(M, 'kanal_derinligi');
  const rafAdet = getVal(M, 'raf_adet');
  const delikDer = getVal(M, 'delik_derinligi');
  const delikCap = getVal(M, 'delik_capi');

  const reqKeys = ['dis_en', 'dis_boy', 'derinlik', thkKey, 'raf_adet'];
  if(mount === 'gecmeli') reqKeys.push('kanal_derinligi');
  else reqKeys.push('toplam_bosluk');

  // Raf net en hesabi — gecmeli durumda arada formulu ASLA uygulanmaz!
  let rafNetEn = null;
  if(mount === 'gecmeli'){
   const formula = 'dis_en - 2*(' + thkKey + ' - kanal_derinligi)';
   const deps = ['dis_en', thkKey, 'kanal_derinligi'];
   if(kanal !== null && kal !== null && kanal >= kal){
    issues.push({
     id: 'iss-raf-kanal-tasar',
     code: 'kanal_tasar',
     severity: 'kritik',
     field: 'kanal_derinligi',
     text: 'Geçme kanal derinliği (' + kanal + ' mm), yan panel kalınlığına (' + kal + ' mm) eşit veya ondan büyük — panel delinir!'
    });
   }
   if(kanal === null || kanal <= 0){
    const r = setDerived(M, 'raf_net_en', null, formula, deps, 'Raf net boyu');
    if(r.changed) derivedChanged.add('raf_net_en');
    issues.push({
     id: 'iss-raf-gecmeli-kilit',
     code: 'gecmeli_formul_durdu',
     severity: 'kritik',
     field: 'kanal_derinligi',
     text: 'Raf geçmeli (kanallı) seçili: yanlar arası "dis_en - 2×kalınlık - boşluk" formülü uygulanmadı. Net raf boyu için geçerli kanal derinliği (> 0 mm) girin.'
    });
   }else if(disEn !== null && kal !== null){
    rafNetEn = round2(disEn - 2 * (kal - kanal));
    const r = setDerived(M, 'raf_net_en', rafNetEn, formula, deps, 'Raf net boyu');
    if(r.changed) derivedChanged.add('raf_net_en');
   }else{
    const r = setDerived(M, 'raf_net_en', null, formula, deps, 'Raf net boyu');
    if(r.changed) derivedChanged.add('raf_net_en');
   }
  }else{
   const formula = 'dis_en - 2*' + thkKey + ' - toplam_bosluk';
   const deps = ['dis_en', thkKey, 'toplam_bosluk'];
   if(disEn !== null && kal !== null && bosluk !== null){
    rafNetEn = round2(disEn - 2 * kal - bosluk);
    const r = setDerived(M, 'raf_net_en', rafNetEn, formula, deps, 'Raf net boyu');
    if(r.changed) derivedChanged.add('raf_net_en');
    if(bosluk < 0 || rafNetEn + 2 * kal > disEn + EPS){
     issues.push({
      id: 'iss-raf-cakisma',
      code: 'parca_cakismasi',
      severity: 'kritik',
      field: 'toplam_bosluk',
      text: 'Raf boyu yan panellerle çakışıyor (negatif boşluk veya raf + 2×yan kalınlığı dış enden büyük).'
     });
    }
   }else{
    const r = setDerived(M, 'raf_net_en', null, formula, deps, 'Raf net boyu');
    if(r.changed) derivedChanged.add('raf_net_en');
   }
  }

  reqKeys.push('raf_net_en');
  reqKeys.forEach(k => {
   if(getVal(M, k) === null) unknownRequired.add(k);
  });

  // Delik derinligi / cap tasma kontrolu
  if(delikDer !== null && kal !== null && delikDer >= kal){
   issues.push({
    id: 'iss-raf-delik-tasma',
    code: 'delik_tasmasi',
    severity: 'kritik',
    field: 'delik_derinligi',
    text: 'Kör delik derinliği (' + delikDer + ' mm) yan panel kalınlığını (' + kal + ' mm) delip geçiyor!'
   });
  }
  if(delikCap !== null && kal !== null && delikCap >= kal - 4){
   issues.push({
    id: 'iss-raf-delik-cap',
    code: 'uyumsuz_delik',
    severity: 'uyari',
    field: 'delik_capi',
    text: 'Delik çapı (Ø' + delikCap + ' mm) panel kalınlığına (' + kal + ' mm) göre fazla büyük; kenar duvarı zayıflar.'
   });
  }

  // Parca ve baglanti guncelleme
  const mat = meta.material || (project.parts[0] && project.parts[0].material) || 'mdf_lam';
  const rafDepth = der !== null ? round2(der - 2) : null;
  const p01Holes = delikDer !== null ? [{ id: 'h-yan', face: 'ic', depth: delikDer, diameter: delikCap || 8 }] : [];

  upsertPart(project, {
   id: 'P01',
   name: 'Yan Panel',
   quantity: 2,
   material: mat,
   netSizeMm: { length: disBoy, width: der, thickness: kal },
   holes: p01Holes
  });
  upsertPart(project, {
   id: 'P02',
   name: mount === 'gecmeli' ? 'Geçmeli Raf' : 'Ara Raf',
   quantity: rafAdet !== null && rafAdet > 0 ? rafAdet : 1,
   material: mat,
   netSizeMm: { length: getVal(M, 'raf_net_en'), width: rafDepth, thickness: kal }
  });

  upsertJoint(project, {
   id: (project.joints && project.joints[0] && project.joints[0].id) || 'j-raf-1',
   type: mount === 'gecmeli' ? 'gecmeli_kanal' : 'kavela',
   parts: ['P01', 'P02'],
   shelfMount: mount,
   channelDepthMm: mount === 'gecmeli' ? kanal : null,
   holeDepthMm: delikDer
  });
 }

 function solveKutu(project, issues, unknownRequired, derivedChanged){
  const M = project.measurements;
  const meta = project.meta;

  const disEn = getVal(M, 'dis_en');
  const der = getVal(M, 'derinlik');
  const disBoy = getVal(M, 'dis_boy');
  const t = getVal(M, 't');
  const l = getVal(M, 'l');
  const a = getVal(M, 'a');
  const p = getVal(M, 'p');
  const wallLimitExplicit = getVal(M, 'wall_limit');

  const merkezX = t !== null ? round2(t / 2) : null;
  if(setDerived(M, 'merkez_x', merkezX, 't / 2', ['t'], 'Yandan merkez (t/2)').changed){
   derivedChanged.add('merkez_x');
  }

  // d2 hesabi: kullanici ozellikle manuel d2 girmediyse l - a + p'den turet
  let d2 = null;
  const manualD2 = M.d2 && (M.d2.source === 'kullanici' || M.d2.source === 'belge') && M.d2.valueMm !== null;
  if(manualD2){
   d2 = getVal(M, 'd2');
  }else if(l !== null && a !== null && p !== null){
   d2 = round2(l - a + p);
   if(setDerived(M, 'd2', d2, 'l - a + p', ['l', 'a', 'p'], 'İkinci delik derinliği (d2)').changed){
    derivedChanged.add('d2');
   }
  }else{
   if(setDerived(M, 'd2', null, 'l - a + p', ['l', 'a', 'p'], 'İkinci delik derinliği (d2)').changed){
    derivedChanged.add('d2');
   }
  }

  ['dis_en', 'derinlik', 'dis_boy', 't', 'l', 'a', 'p', 'd2'].forEach(k => {
   if(getVal(M, k) === null) unknownRequired.add(k);
  });

  // Duvar kirilma (breakthrough) kontrolu: d2 >= wallLimit
  const wallLimit = wallLimitExplicit !== null ? wallLimitExplicit : t;
  if(d2 !== null && wallLimit !== null && d2 >= wallLimit){
   issues.push({
    id: 'iss-kutu-wall-breakthrough',
    code: 'delik_tasmasi',
    severity: 'kritik',
    field: 'd2',
    text: 'İkinci delik derinliği d2 (' + d2 + ' mm) duvar sınırına (' + wallLimit + ' mm) eşit veya büyük — karşı yüz delinir!'
   });
  }else if(d2 !== null && wallLimit !== null && (wallLimit - d2) < 2){
   issues.push({
    id: 'iss-kutu-ince-cidar',
    code: 'ince_duvar_payi',
    severity: 'uyari',
    field: 'd2',
    text: 'Kalan duvar payı çok ince (' + round2(wallLimit - d2) + ' mm). En az 2 mm bırakılması önerilir.'
   });
  }

  // Kavela dipte kalma (bottoming) kontrolu: a + d2 <= l
  if(a !== null && d2 !== null && l !== null && (a + d2) <= l + EPS){
   issues.push({
    id: 'iss-kutu-bottoming',
    code: 'dipte_kalan_kavela',
    severity: 'kritik',
    field: 'd2',
    text: 'Kavela dipte kalıyor (a + d2 = ' + round2(a + d2) + ' mm <= kavela boyu ' + l + ' mm): tutkal payı yok, eklem tam kapanmaz!'
   });
  }

  const icEn = (disEn !== null && t !== null) ? round2(disEn - 2 * t) : null;
  const icDer = (der !== null && t !== null) ? round2(der - 2 * t) : null;
  if((icEn !== null && icEn <= 0) || (icDer !== null && icDer <= 0)){
   issues.push({
    id: 'iss-kutu-cakisma',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 't',
    text: 'Kutu yan duvar kalınlıkları dış ölçüleri aşıyor (iç boşluk sıfır veya negatif).'
   });
  }

  const mat = meta.material || (project.parts[0] && project.parts[0].material) || 'kayin_masif';
  upsertPart(project, {
   id: 'P01',
   name: 'Ön / Arka Kutu Duvarı',
   quantity: 2,
   material: mat,
   netSizeMm: { length: disEn, width: disBoy, thickness: t },
   holes: d2 !== null ? [{ id: 'h-yan', face: 'ic', x: merkezX, depth: d2, diameter: 8 }] : []
  });
  upsertPart(project, {
   id: 'P02',
   name: 'İç Yan Duvar',
   quantity: 2,
   material: mat,
   netSizeMm: { length: icDer, width: disBoy, thickness: t },
   holes: a !== null ? [{ id: 'h-uc', face: 'uc', x: merkezX, depth: a, diameter: 8 }] : []
  });
  upsertPart(project, {
   id: 'P03',
   name: 'Alt Taban',
   quantity: 1,
   material: 'hus_kontrplak',
   netSizeMm: { length: icEn, width: icDer, thickness: 6 }
  });

  upsertJoint(project, {
   id: (project.joints && project.joints[0] && project.joints[0].id) || 'j-kutu-1',
   type: 'kavela',
   parts: ['P01', 'P02'],
   dowelLengthMm: l,
   entryDepthMm: a,
   secondDepthMm: d2,
   glueGapMm: p,
   wallLimitMm: wallLimit
  });
 }

 function solveCerceve(project, issues, unknownRequired, derivedChanged){
  const M = project.measurements;
  const meta = project.meta;

  const w = getVal(M, 'w');
  const h = getVal(M, 'h');
  const t = getVal(M, 't');
  const kal = getVal(M, 'kalinlik');

  const innerW = (w !== null && t !== null) ? round2(w - 2 * t) : null;
  const innerH = (h !== null && t !== null) ? round2(h - 2 * t) : null;
  const diag = (w !== null && h !== null && w > 0 && h > 0) ? round2(Math.hypot(w, h)) : null;

  if(setDerived(M, 'innerW', innerW, 'w - 2*t', ['w', 't'], 'İç açıklık genişliği').changed) derivedChanged.add('innerW');
  if(setDerived(M, 'innerH', innerH, 'h - 2*t', ['h', 't'], 'İç açıklık yüksekliği').changed) derivedChanged.add('innerH');
  if(setDerived(M, 'diagonal_target', diag, 'hypot(w, h)', ['w', 'h'], 'Hedef dış çapraz (AC = BD)').changed) derivedChanged.add('diagonal_target');

  ['w', 'h', 't', 'kalinlik', 'innerW', 'innerH', 'diagonal_target'].forEach(k => {
   if(getVal(M, k) === null) unknownRequired.add(k);
  });

  if(innerW !== null && innerW <= 0){
   issues.push({
    id: 'iss-cerceve-ic-en',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'innerW',
    text: 'Çerçeve iç genişliği (' + innerW + ' mm) sıfır veya negatif — dikey çıtalar çakışıyor!'
   });
  }
  if(innerH !== null && innerH <= 0){
   issues.push({
    id: 'iss-cerceve-ic-boy',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'innerH',
    text: 'Çerçeve iç yüksekliği (' + innerH + ' mm) sıfır veya negatif — yatay çıtalar çakışıyor!'
   });
  }

  const mat = meta.material || (project.parts[0] && project.parts[0].material) || 'mese_masif';
  upsertPart(project, {
   id: 'P01',
   name: 'Yatay Çıta (Üst / Alt)',
   quantity: 2,
   material: mat,
   netSizeMm: { length: w, width: t, thickness: kal },
   angleLeftDeg: 45,
   angleRightDeg: 45
  });
  upsertPart(project, {
   id: 'P02',
   name: 'Dikey Çıta (Sol / Sağ)',
   quantity: 2,
   material: mat,
   netSizeMm: { length: h, width: t, thickness: kal },
   angleLeftDeg: 45,
   angleRightDeg: 45
  });

  upsertJoint(project, {
   id: (project.joints && project.joints[0] && project.joints[0].id) || 'j-cerceve-1',
   type: 'gonye_45',
   parts: ['P01', 'P02'],
   angleDeg: 45,
   diagonalTargetMm: diag
  });
 }

 function solveCekmece(project, issues, unknownRequired, derivedChanged){
  const M = project.measurements;
  const meta = project.meta;

  const w = getVal(M, 'w');
  const r = getVal(M, 'r');
  const t = getVal(M, 't');
  const der = getVal(M, 'derinlik');
  const yuk = getVal(M, 'yukseklik');
  const adet = getVal(M, 'cekmece_adet') || 1;

  const boxW = (w !== null && r !== null) ? round2(w - 2 * r) : null;
  const frontW = (boxW !== null && t !== null) ? round2(boxW - 2 * t) : null;

  if(setDerived(M, 'boxW', boxW, 'w - 2*r', ['w', 'r'], 'Çekmece kutusu dış eni').changed) derivedChanged.add('boxW');
  if(setDerived(M, 'frontW', frontW, 'boxW - 2*t', ['boxW', 't'], 'Ara ön / arka parça boyu').changed) derivedChanged.add('frontW');

  ['w', 'r', 't', 'derinlik', 'yukseklik', 'boxW', 'frontW'].forEach(k => {
   if(getVal(M, k) === null) unknownRequired.add(k);
  });

  if(r !== null && r <= 0){
   issues.push({
    id: 'iss-cekmece-ray-sifir',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'r',
    text: 'Ray boşluğu (' + r + ' mm) sıfır veya negatif — çekmece gövdeye sürter veya sıkışır!'
   });
  }
  if(boxW !== null && boxW <= 0){
   issues.push({
    id: 'iss-cekmece-box-neg',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'boxW',
    text: 'Çekmece kutu eni (' + boxW + ' mm) sıfır veya negatif — ray boşlukları gövde açıklığını aşıyor!'
   });
  }
  if(frontW !== null && frontW <= 0){
   issues.push({
    id: 'iss-cekmece-front-neg',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'frontW',
    text: 'Çekmece ara ön/arka parça boyu (' + frontW + ' mm) sıfır veya negatif — yan paneller çakışıyor!'
   });
  }

  const mat = meta.material || (project.parts[0] && project.parts[0].material) || 'hus_kontrplak';
  const count = Math.max(1, Math.round(adet));
  upsertPart(project, {
   id: 'P01',
   name: 'Çekmece Yan Paneli',
   quantity: 2 * count,
   material: mat,
   netSizeMm: { length: der, width: yuk, thickness: t }
  });
  upsertPart(project, {
   id: 'P02',
   name: 'Çekmece Ön / Arka Ara Parça',
   quantity: 2 * count,
   material: mat,
   netSizeMm: { length: frontW, width: yuk, thickness: t }
  });
  upsertPart(project, {
   id: 'P03',
   name: 'Çekmece Alt Tabanı',
   quantity: count,
   material: 'hus_kontrplak',
   netSizeMm: { length: boxW, width: der, thickness: 6 }
  });

  upsertJoint(project, {
   id: (project.joints && project.joints[0] && project.joints[0].id) || 'j-cekmece-1',
   type: 'ray_ve_kutu',
   parts: ['P01', 'P02'],
   slideClearanceEachMm: r,
   boxWidthMm: boxW
  });
 }

 function solveMasa(project, issues, unknownRequired, derivedChanged){
  const M = project.measurements;
  const meta = project.meta;

  const w = getVal(M, 'w');
  const d = getVal(M, 'd');
  const h = getVal(M, 'h');
  const t = getVal(M, 't');
  const b = getVal(M, 'b');
  const e = getVal(M, 'e');
  const kayitEn = getVal(M, 'kayit_en') !== null ? getVal(M, 'kayit_en') : 90;
  const kayitKal = getVal(M, 'kayit_kalinlik') !== null ? getVal(M, 'kayit_kalinlik') : 18;

  const legLen = (h !== null && t !== null) ? round2(h - t) : null;
  const longRail = (w !== null && e !== null && b !== null) ? round2(w - 2 * (e + b)) : null;
  const shortRail = (d !== null && e !== null && b !== null) ? round2(d - 2 * (e + b)) : null;
  const legCenter = b !== null ? round2(b / 2) : null;

  if(setDerived(M, 'legLen', legLen, 'h - t', ['h', 't'], 'Ayak net boyu').changed) derivedChanged.add('legLen');
  if(setDerived(M, 'longRail', longRail, 'w - 2*(e + b)', ['w', 'e', 'b'], 'Uzun kayıt boyu').changed) derivedChanged.add('longRail');
  if(setDerived(M, 'shortRail', shortRail, 'd - 2*(e + b)', ['d', 'e', 'b'], 'Kısa kayıt boyu').changed) derivedChanged.add('shortRail');
  if(setDerived(M, 'legCenter', legCenter, 'b / 2', ['b'], 'Ayak delik merkezi (b/2)').changed) derivedChanged.add('legCenter');

  ['w', 'd', 'h', 't', 'b', 'e', 'legLen', 'longRail', 'shortRail', 'legCenter'].forEach(k => {
   if(getVal(M, k) === null) unknownRequired.add(k);
  });

  if(e !== null && e < 0){
   issues.push({
    id: 'iss-masa-tasma-neg',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'e',
    text: 'Tabla taşma payı (' + e + ' mm) negatif — ayaklar tabla dışına taşıyor!'
   });
  }
  if(longRail !== null && longRail <= 0){
   issues.push({
    id: 'iss-masa-uzun-kayit',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'longRail',
    text: 'Uzun kayıt boyu (' + longRail + ' mm) sıfır veya negatif — taşma ve ayak kesitleri uzun kenarda çakışıyor!'
   });
  }
  if(shortRail !== null && shortRail <= 0){
   issues.push({
    id: 'iss-masa-kisa-kayit',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'shortRail',
    text: 'Kısa kayıt boyu (' + shortRail + ' mm) sıfır veya negatif — taşma ve ayak kesitleri kısa kenarda çakışıyor!'
   });
  }
  if(legLen !== null && kayitEn >= legLen){
   issues.push({
    id: 'iss-masa-kayit-yukseklik',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'kayit_en',
    text: 'Kayıt genişliği (' + kayitEn + ' mm) ayak boyuna (' + legLen + ' mm) eşit veya ondan büyük!'
   });
  }
  if(b !== null && kayitKal > b){
   issues.push({
    id: 'iss-masa-kayit-kalinlik',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'kayit_kalinlik',
    text: 'Kayıt kalınlığı (' + kayitKal + ' mm) ayak kesitinden (' + b + ' mm) kalın olamaz!'
   });
  }

  const mat = meta.material || (project.parts[0] && project.parts[0].material) || 'mese_masif';
  upsertPart(project, {
   id: 'P01',
   name: 'Masa Tablası',
   quantity: 1,
   material: mat,
   netSizeMm: { length: w, width: d, thickness: t }
  });
  upsertPart(project, {
   id: 'A01',
   name: 'Taşıyıcı Ayak',
   quantity: 4,
   material: mat,
   netSizeMm: { length: legLen, width: b, thickness: b }
  });
  upsertPart(project, {
   id: 'K01',
   name: 'Uzun Kayıt (Ön / Arka)',
   quantity: 2,
   material: mat,
   netSizeMm: { length: longRail, width: kayitEn, thickness: kayitKal }
  });
  upsertPart(project, {
   id: 'K02',
   name: 'Kısa Kayıt (Sol / Sağ)',
   quantity: 2,
   material: mat,
   netSizeMm: { length: shortRail, width: kayitEn, thickness: kayitKal }
  });

  upsertJoint(project, {
   id: (project.joints && project.joints[0] && project.joints[0].id) || 'j-masa-1',
   type: 'kavela_kayit_ayak',
   parts: ['A01', 'K01', 'K02'],
   legCenterMm: legCenter,
   overhangMm: e
  });
 }

 function solveTezgah(project, issues, unknownRequired, derivedChanged){
  const M = project.measurements;
  const meta = project.meta;

  // Egitim ornegi & sifir yapisal/yuk dayanimi iddiasi damgasi
  meta.educationalOnly = true;
  meta.noStructuralClaim = true;
  meta.loadClaim = false;
  project.assumptions = Array.isArray(project.assumptions) ? project.assumptions : [];
  const hasNoStrengthNote = project.assumptions.some(a => a && /dayanım|mukavemet|yük/i.test(String(a.text || '')));
  if(!hasNoStrengthNote){
   project.assumptions.push({
    id: 'asm-tezgah-egitim',
    text: TEZGAH_NO_STRENGTH_TEXT,
    severity: 'uyari'
   });
  }

  const alanEn = getVal(M, 'alan_en');
  const alanDer = getVal(M, 'alan_derinlik');
  const disEn = getVal(M, 'dis_en');
  const der = getVal(M, 'derinlik');
  const disBoy = getVal(M, 'dis_boy');
  const tablaKal = getVal(M, 'tabla_kalinlik');
  const ayakKesit = getVal(M, 'ayak_kesit');
  const tasma = getVal(M, 'tasma');
  const minWalk = getVal(M, 'yurume_payi') !== null
   ? getVal(M, 'yurume_payi')
   : (typeof meta.minWalkClearanceMm === 'number' ? meta.minWalkClearanceMm : DEFAULT_WALK_CLEARANCE_MM);

  const ayakBoyu = (disBoy !== null && tablaKal !== null) ? round2(disBoy - tablaKal) : null;
  const uzunKayit = (disEn !== null && tasma !== null && ayakKesit !== null) ? round2(disEn - 2 * (tasma + ayakKesit)) : null;
  const kisaKayit = (der !== null && tasma !== null && ayakKesit !== null) ? round2(der - 2 * (tasma + ayakKesit)) : null;
  const altRafEn = uzunKayit;

  if(setDerived(M, 'ayak_boyu', ayakBoyu, 'dis_boy - tabla_kalinlik', ['dis_boy', 'tabla_kalinlik'], 'Ayak net boyu').changed) derivedChanged.add('ayak_boyu');
  if(setDerived(M, 'uzun_kayit', uzunKayit, 'dis_en - 2*(tasma + ayak_kesit)', ['dis_en', 'tasma', 'ayak_kesit'], 'Uzun kayıt boyu').changed) derivedChanged.add('uzun_kayit');
  if(setDerived(M, 'kisa_kayit', kisaKayit, 'derinlik - 2*(tasma + ayak_kesit)', ['derinlik', 'tasma', 'ayak_kesit'], 'Kısa kayıt boyu').changed) derivedChanged.add('kisa_kayit');
  if(setDerived(M, 'alt_raf_en', altRafEn, 'uzun_kayit', ['uzun_kayit'], 'Alt takım rafı boyu').changed) derivedChanged.add('alt_raf_en');

  ['alan_en', 'alan_derinlik', 'dis_en', 'derinlik', 'dis_boy', 'tabla_kalinlik', 'ayak_kesit', 'tasma', 'ayak_boyu', 'uzun_kayit', 'kisa_kayit', 'alt_raf_en'].forEach(k => {
   if(getVal(M, k) === null) unknownRequired.add(k);
  });

  // Atolye alanina sigma ve guvenli yurume payi kontrolu
  if(alanEn !== null && disEn !== null){
   const diffEn = round2(alanEn - disEn);
   if(diffEn < 0){
    issues.push({
     id: 'iss-tezgah-oda-en',
     code: 'oda_tasmasi',
     severity: 'kritik',
     field: 'dis_en',
     text: 'Tezgâh boyu (' + disEn + ' mm) atölye boş alan genişliğinden (' + alanEn + ' mm) büyük — atölyeye sığmıyor!'
    });
   }else if(diffEn < CRITICAL_WALK_CLEARANCE_MM){
    issues.push({
     id: 'iss-tezgah-yurume-en-kritik',
     code: 'yurume_payi_yetersiz',
     severity: 'kritik',
     field: 'alan_en',
     text: 'Tezgâh yanlarında kalan yürüme payı (' + diffEn + ' mm) güvenli minimumun (' + minWalk + ' mm) çok altında!'
    });
   }else if(diffEn < minWalk){
    issues.push({
     id: 'iss-tezgah-yurume-en-uyari',
     code: 'yurume_payi_dar',
     severity: 'uyari',
     field: 'alan_en',
     text: 'Tezgâh yan çalışma/yürüme payı dar (' + diffEn + ' mm < önerilen ' + minWalk + ' mm).'
    });
   }
  }
  if(alanDer !== null && der !== null){
   const diffDer = round2(alanDer - der);
   if(diffDer < 0){
    issues.push({
     id: 'iss-tezgah-oda-der',
     code: 'oda_tasmasi',
     severity: 'kritik',
     field: 'derinlik',
     text: 'Tezgâh derinliği (' + der + ' mm) atölye boş alan derinliğinden (' + alanDer + ' mm) büyük — atölyeye sığmıyor!'
    });
   }else if(diffDer < CRITICAL_WALK_CLEARANCE_MM){
    issues.push({
     id: 'iss-tezgah-yurume-der-kritik',
     code: 'yurume_payi_yetersiz',
     severity: 'kritik',
     field: 'alan_derinlik',
     text: 'Tezgâh önünde kalan çalışma/yürüme derinliği (' + diffDer + ' mm) güvenli minimumun (' + minWalk + ' mm) çok altında!'
    });
   }else if(diffDer < minWalk){
    issues.push({
     id: 'iss-tezgah-yurume-der-uyari',
     code: 'yurume_payi_dar',
     severity: 'uyari',
     field: 'alan_derinlik',
     text: 'Tezgâh ön çalışma/yürüme payı dar (' + diffDer + ' mm < önerilen ' + minWalk + ' mm).'
    });
   }
  }

  if(tasma !== null && tasma < 0){
   issues.push({
    id: 'iss-tezgah-tasma-neg',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'tasma',
    text: 'Tabla taşma payı (' + tasma + ' mm) negatif olamaz!'
   });
  }
  if(uzunKayit !== null && uzunKayit <= 0){
   issues.push({
    id: 'iss-tezgah-uzun-kayit',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'uzun_kayit',
    text: 'Tezgâh uzun kayıt boyu (' + uzunKayit + ' mm) sıfır veya negatif!'
   });
  }
  if(kisaKayit !== null && kisaKayit <= 0){
   issues.push({
    id: 'iss-tezgah-kisa-kayit',
    code: 'parca_cakismasi',
    severity: 'kritik',
    field: 'kisa_kayit',
    text: 'Tezgâh kısa kayıt boyu (' + kisaKayit + ' mm) sıfır veya negatif!'
   });
  }

  const topMat = meta.material || 'hus_kontrplak';
  const frameMat = meta.frameMaterial || 'cam_masif';
  const singleLayerThk = tablaKal !== null ? round2(tablaKal / 2) : null;

  upsertPart(project, {
   id: 'P01',
   name: 'Tezgâh Üst Tablası (2 kat lamine)',
   quantity: 2,
   material: topMat,
   netSizeMm: { length: disEn, width: der, thickness: singleLayerThk }
  });
  upsertPart(project, {
   id: 'A01',
   name: 'Tezgâh Taşıyıcı Ayak',
   quantity: 4,
   material: frameMat,
   netSizeMm: { length: ayakBoyu, width: ayakKesit, thickness: ayakKesit }
  });
  upsertPart(project, {
   id: 'K01',
   name: 'Uzun Alt/Üst Kayıt',
   quantity: 4,
   material: frameMat,
   netSizeMm: { length: uzunKayit, width: 90, thickness: 35 }
  });
  upsertPart(project, {
   id: 'K02',
   name: 'Kısa Yan Kayıt',
   quantity: 4,
   material: frameMat,
   netSizeMm: { length: kisaKayit, width: 90, thickness: 35 }
  });
  upsertPart(project, {
   id: 'P02',
   name: 'Alt Alet Rafı',
   quantity: 1,
   material: topMat,
   netSizeMm: { length: altRafEn, width: kisaKayit, thickness: 18 }
  });

  upsertJoint(project, {
   id: (project.joints && project.joints[0] && project.joints[0].id) || 'j-tz-1',
   type: 'kavela_ve_civata',
   parts: ['A01', 'K01', 'K02'],
   overhangMm: tasma,
   representative: true
  });
 }

 // -------------------------------------------------------------------------
 // 8. ANA ÇÖZÜCÜ: solve(project)
 // -------------------------------------------------------------------------
 function solve(project){
  if(!project || typeof project !== 'object') return project;
  project.measurements = project.measurements && typeof project.measurements === 'object' ? project.measurements : {};
  project.parts = Array.isArray(project.parts) ? project.parts : [];
  project.joints = Array.isArray(project.joints) ? project.joints : [];
  project.assumptions = Array.isArray(project.assumptions) ? project.assumptions : [];
  project.approvals = Array.isArray(project.approvals) ? project.approvals : [];
  project.meta = project.meta && typeof project.meta === 'object' ? project.meta : {};

  const M = project.measurements;
  const meta = project.meta;
  const issues = [];
  const unknownRequired = new Set();
  const changedIds = new Set();
  const prevSnap = meta._lastSolvedSnapshot || null;

  // A. Onceki cozumden veya onay kayitlarindan degisen yukari yonlu olculeri tespit et
  if(prevSnap && prevSnap.measurements){
   Object.keys(M).forEach(id => {
    const cur = M[id];
    const old = prevSnap.measurements[id];
    if(old && (old.valueMm !== cur.valueMm || old.source !== cur.source)){
     changedIds.add(id);
    }
   });
   if(prevSnap.shelfMount !== undefined && prevSnap.shelfMount !== meta.shelfMount){
    changedIds.add('raf_net_en');
   }
  }else if(project.approvals.length){
   // Ilk solve oncesi onaylanmis ama sonradan degeri/kaynagi degistirilmis olculeri yakala
   const latestApproval = {};
   project.approvals.forEach(ap => {
    if(ap && ap.targetType === 'measurement' && ap.targetId) latestApproval[ap.targetId] = ap;
   });
   Object.keys(latestApproval).forEach(id => {
    const ap = latestApproval[id];
    const cur = M[id];
    if(cur && (cur.valueMm !== ap.valueMm || cur.source !== ap.sourceAtApproval)){
     changedIds.add(id);
    }
   });
  }

  // B. Dogrulanmamis perspektif piksel orani girisimlerini reddet
  const scaleOk = isScaleVerified(project);
  if(!scaleOk){
   let pixelBlocked = false;
   Object.keys(M).forEach(id => {
    const m = M[id];
    if(!m) return;
    const isPixelAttempt = m.originalUnit === 'px' ||
     m.source === 'piksel' ||
     m.fromPerspectivePixel === true ||
     m.pixelRatio !== undefined ||
     /piksel|pixel|\bpx\b/i.test(String(m.formula || ''));
    if(isPixelAttempt){
     m.valueMm = null;
     m.source = 'bilinmiyor';
     pixelBlocked = true;
     issues.push({
      id: 'iss-pixel-' + id,
      code: 'perspektif_piksel_reddedildi',
      severity: 'uyari',
      field: id,
      text: (m.label || id) + ': doğrulanmamış perspektif piksel oranı gerçek mm ölçüsüne çevrilmedi.'
     });
    }
   });
   if(!pixelBlocked && (meta.unscaledPhoto || meta.pixelRatioAttempted || meta.perspectivePixelRatio !== undefined)){
    issues.push({
     id: 'iss-pixel-olcek',
     code: 'perspektif_piksel_reddedildi',
     severity: 'uyari',
     field: 'olcek',
     text: 'Fotoğrafta doğrulanmış ölçek yok; perspektif piksel oranından mutlak mm ölçüsü türetilmesi reddedildi.'
    });
   }
  }

  // C. Bagimlilik dongusu tespiti (Topolojik DFS)
  const cycleRes = detectCycle(M);
  if(cycleRes.hasCycle){
   cycleRes.cycles.forEach((cyc, idx) => {
    issues.push({
     id: 'iss-cycle-' + idx,
     code: 'bagimlilik_dongusu',
     severity: 'kritik',
     field: cyc[0],
     cycle: cyc.slice(),
     text: 'Ölçü bağımlılık döngüsü tespit edildi: ' + cyc.join(' → ') + '. Döngü çözülmeden hesaplama yapılamaz.'
    });
   });
  }

  // D. Sablon tabanli parametrik cozum (dongu yoksa)
  const templateDerivedIds = new Set();
  if(!cycleRes.hasCycle){
   const tid = project.templateId;
   if(tid === 'raf'){
    solveRaf(project, issues, unknownRequired, changedIds);
    templateDerivedIds.add('raf_net_en');
   }else if(tid === 'kutu'){
    solveKutu(project, issues, unknownRequired, changedIds);
    templateDerivedIds.add('merkez_x');
    templateDerivedIds.add('d2');
   }else if(tid === 'cerceve'){
    solveCerceve(project, issues, unknownRequired, changedIds);
    templateDerivedIds.add('innerW');
    templateDerivedIds.add('innerH');
    templateDerivedIds.add('diagonal_target');
   }else if(tid === 'cekmece'){
    solveCekmece(project, issues, unknownRequired, changedIds);
    templateDerivedIds.add('boxW');
    templateDerivedIds.add('frontW');
   }else if(tid === 'masa'){
    solveMasa(project, issues, unknownRequired, changedIds);
    templateDerivedIds.add('legLen');
    templateDerivedIds.add('longRail');
    templateDerivedIds.add('shortRail');
    templateDerivedIds.add('legCenter');
   }else if(tid === 'tezgah'){
    solveTezgah(project, issues, unknownRequired, changedIds);
    templateDerivedIds.add('ayak_boyu');
    templateDerivedIds.add('uzun_kayit');
    templateDerivedIds.add('kisa_kayit');
    templateDerivedIds.add('alt_raf_en');
   }

   // E. Ozel / ek turetilmis formulleri topolojik sirada hesapla
   const scope = {};
   Object.keys(M).forEach(k => { scope[k] = getVal(M, k); });
   cycleRes.order.forEach(id => {
    if(templateDerivedIds.has(id)) return;
    const m = M[id];
    if(!m || !m.formula) return;
    if(m.source !== 'hesap' && m.source !== 'bilinmiyor') return;
    if(/piksel|pixel|\bpx\b/i.test(m.formula) && !scaleOk) return;
    const ev = evaluateFormula(m.formula, scope);
    if(ev.ok){
     const prevV = m.valueMm;
     const prevS = m.source;
     m.valueMm = ev.value;
     m.source = 'hesap';
     scope[id] = ev.value;
     if(prevV !== m.valueMm || prevS !== m.source) changedIds.add(id);
    }else if(ev.reason === 'div_zero'){
     m.valueMm = null;
     m.source = 'bilinmiyor';
     issues.push({
      id: 'iss-divzero-' + id,
      code: 'sifira_bolme',
      severity: 'kritik',
      field: id,
      text: (m.label || id) + ' formülünde sıfıra bölme hatası.'
     });
    }else{
     const prevV = m.valueMm;
     m.valueMm = null;
     m.source = 'bilinmiyor';
     scope[id] = null;
     if(prevV !== null) changedIds.add(id);
    }
   });
  }

  // F. Onay gecersiz kilma (Approval Invalidation): yukari yonlu degisimi tum bagimli olculere yay!
  if(changedIds.size > 0){
   const dependentsOf = {};
   Object.keys(M).forEach(id => {
    const deps = M[id] && Array.isArray(M[id].dependsOn) ? M[id].dependsOn : [];
    deps.forEach(dep => {
     if(!dependentsOf[dep]) dependentsOf[dep] = [];
     dependentsOf[dep].push(id);
    });
   });
   const queue = Array.from(changedIds);
   while(queue.length){
    const curId = queue.shift();
    const children = dependentsOf[curId] || [];
    children.forEach(chId => {
     if(!changedIds.has(chId)){
      changedIds.add(chId);
      queue.push(chId);
     }
    });
   }
   changedIds.forEach(id => {
    const m = M[id];
    if(m && m.reviewState === 'onaylandi'){
     m.reviewState = 'gozden_gecir';
    }
   });
  }

  // G. Genel parca kontrolleri: negatif/sifir olcu ve delik derinligi kirilma kontrolu
  project.parts.forEach(p => {
   const sz = (p && p.netSizeMm) || {};
   [['length', 'boy'], ['width', 'en'], ['thickness', 'kalınlık']].forEach(([prop, trLabel]) => {
    const v = sz[prop];
    if(v !== null && v !== undefined && Number.isFinite(Number(v)) && Number(v) <= 0){
     issues.push({
      id: 'iss-part-neg-' + p.id + '-' + prop,
      code: 'negatif_veya_sifir_olcu',
      severity: 'kritik',
      field: p.id + '.' + prop,
      text: p.id + ' (' + p.name + ') parçasının ' + trLabel + ' ölçüsü (' + v + ' mm) sıfır veya negatif!'
     });
    }
   });
   if(Array.isArray(p.holes)){
    p.holes.forEach((h, hi) => {
     if(!h || h.depth === null || h.depth === undefined) return;
     const isEndGrain = h.face === 'uc';
     const axisLimit = isEndGrain ? sz.length : sz.thickness;
     if(axisLimit !== null && axisLimit !== undefined && Number(axisLimit) > 0 && Number(h.depth) >= Number(axisLimit)){
      const alreadyReported = issues.some(x => x.code === 'delik_tasmasi');
      if(!alreadyReported){
       issues.push({
        id: 'iss-hole-break-' + p.id + '-' + hi,
        code: 'delik_tasmasi',
        severity: 'kritik',
        field: p.id + '.holes',
        text: p.id + ' parçasındaki delik derinliği (' + h.depth + ' mm) ' + (isEndGrain ? 'parça boyunu' : 'parça kalınlığını') + ' (' + axisLimit + ' mm) delip geçiyor!'
       });
      }
     }
    });
   }
  });

  // H. Olcu sinir ve negatif/sifir denetimi + zorunlu eksik olcu bildirimi
  Object.keys(M).forEach(id => {
   const m = M[id];
   if(!m) return;
   const v = getVal(M, id);
   if(v !== null){
    if(v < 0 && m.minMm !== null && m.minMm >= 0){
     if(!issues.some(x => x.field === id && x.severity === 'kritik')){
      issues.push({
       id: 'iss-neg-' + id,
       code: 'negatif_veya_sifir_olcu',
       severity: 'kritik',
       field: id,
       text: (m.label || id) + ' (' + v + ' mm) negatif olamaz!'
      });
     }
    }else if((m.minMm !== null && v < m.minMm) || (m.maxMm !== null && v > m.maxMm)){
     issues.push({
      id: 'iss-range-' + id,
      code: 'sinir_disi',
      severity: 'uyari',
      field: id,
      text: (m.label || id) + ' (' + v + ' ' + (m.originalUnit || 'mm') + ') beklenen aralık (' + (m.minMm !== null ? m.minMm : '-') + '–' + (m.maxMm !== null ? m.maxMm : '-') + ') dışında.'
     });
    }
   }else if(unknownRequired.has(id)){
    if(!issues.some(x => x.field === id && (x.code === 'eksik_olcu' || x.code === 'gecmeli_formul_durdu'))){
     issues.push({
      id: 'iss-missing-' + id,
      code: 'eksik_olcu',
      severity: 'uyari',
      field: id,
      text: 'Zorunlu ölçü eksik veya doğrulanmamış: ' + (m.label || id) + '.'
     });
    }
   }
  });

  // I. cutListReady ve damga kontrolu
  const hasCritical = issues.some(i => i.severity === 'kritik');
  const hasUnknownReq = unknownRequired.size > 0;
  const cutListReady = !hasCritical && !hasUnknownReq && !cycleRes.hasCycle && !meta.unscaledPhoto;

  project.issues = issues;
  meta.cutListReady = cutListReady;
  meta.unknownRequired = Array.from(unknownRequired);
  meta.hasCycle = cycleRes.hasCycle;

  if(cutListReady){
   meta.scenarioLabel = project.templateId === 'tezgah'
    ? 'Doğrulanmış kesim ölçüleri (eğitim örneği — yapısal dayanım iddiası yoktur)'
    : 'Doğrulanmış kesim ölçüleri';
  }else{
   meta.scenarioLabel = UNVERIFIED_STAMP;
  }

  // Son cozum anlik goruntusunu kaydet (sonraki degisim/onay gecersiz kilma icin)
  const snapM = {};
  Object.keys(M).forEach(k => {
   snapM[k] = { valueMm: M[k].valueMm, source: M[k].source };
  });
  meta._lastSolvedSnapshot = {
   measurements: snapM,
   shelfMount: meta.shelfMount,
   material: meta.material
  };

  return project;
 }

 // -------------------------------------------------------------------------
 // 9. PARAMETRİK GÜNCELLEME YARDIMCILARI (Ölçü, Geçme, Malzeme)
 // -------------------------------------------------------------------------
 function updateMeasurement(project, mId, valueMm, newSource, opts){
  const S = getS();
  const res = S.updateMeasurement(project, mId, valueMm, newSource, opts);
  if(res.ok) solve(project);
  return res;
 }

 function setShelfMount(project, mountType){
  if(!project) return project;
  project.meta = project.meta || {};
  project.meta.shelfMount = mountType === 'gecmeli' ? 'gecmeli' : 'arada';
  return solve(project);
 }

 function setMaterial(project, material, frameMaterial){
  if(!project) return project;
  project.meta = project.meta || {};
  if(material) project.meta.material = material;
  if(frameMaterial) project.meta.frameMaterial = frameMaterial;
  return solve(project);
 }

 // -------------------------------------------------------------------------
 // 10. 6 ÜRÜN AİLESİ × (1 GEÇERLİ + 1 ÇELİŞKİLİ) = 12 ÖRNEK (getProductExamples)
 // -------------------------------------------------------------------------
 function getProductExamples(filterTemplateId){
  const list = [
   // 1. RAF
   {
    id: 'ex-raf-gecerli',
    templateId: 'raf',
    valid: true,
    kind: 'gecerli',
    title: 'İki Yanlı Raf · Geçerli (800 mm · 18 mm yan → 762 mm)',
    summary: 'Yan paneller arası standart 2 mm boşluklu raf kesim planı.',
    project: createTemplateProject('raf', {
     id: 'ex-raf-gecerli',
     title: 'İki Yanlı Raf · Geçerli Örnek',
     isTrial: true,
     shelfMount: 'arada',
     values: { dis_en: 800, dis_boy: 900, derinlik: 280, yan_kalinlik: 18, toplam_bosluk: 2, raf_adet: 3 }
    })
   },
   {
    id: 'ex-raf-celiskili',
    templateId: 'raf',
    valid: false,
    kind: 'celiskili',
    title: 'İki Yanlı Raf · Çelişkili (Kanal ve Kör Delik Paneli Deliyor)',
    summary: 'Geçmeli kanal derinliği (20 mm) ve kör delik derinliği (22 mm) 18 mm yan paneli delip geçer.',
    project: createTemplateProject('raf', {
     id: 'ex-raf-celiskili',
     title: 'İki Yanlı Raf · Çelişkili Örnek',
     isTrial: true,
     shelfMount: 'gecmeli',
     values: { dis_en: 800, dis_boy: 900, derinlik: 280, yan_kalinlik: 18, kanal_derinligi: 20, delik_derinligi: 22, raf_adet: 3 }
    })
   },

   // 2. KUTU
   {
    id: 'ex-kutu-gecerli',
    templateId: 'kutu',
    valid: true,
    kind: 'gecerli',
    title: 'Kavelalı Kutu · Geçerli (t=18, l=30, a=18, p=2 → d2=14 mm)',
    summary: 'Kavela ikinci delik derinliği duvar sınırının altında ve 2 mm tutkal payı güvenli.',
    project: createTemplateProject('kutu', {
     id: 'ex-kutu-gecerli',
     title: 'Kavelalı Kutu · Geçerli Örnek',
     isTrial: true,
     values: { dis_en: 260, derinlik: 160, dis_boy: 120, t: 18, l: 30, a: 18, p: 2, kavela_adet: 4 }
    })
   },
   {
    id: 'ex-kutu-celiskili',
    templateId: 'kutu',
    valid: false,
    kind: 'celiskili',
    title: 'Kavelalı Kutu · Çelişkili (d2=24 mm >= 18 mm Duvar Delinmesi)',
    summary: '40 mm kavela 18 mm yan duvara girdiğinde d2=24 mm ile karşı yüzü delip çıkar.',
    project: createTemplateProject('kutu', {
     id: 'ex-kutu-celiskili',
     title: 'Kavelalı Kutu · Çelişkili Örnek',
     isTrial: true,
     values: { dis_en: 240, derinlik: 160, dis_boy: 120, t: 18, l: 40, a: 18, p: 2, kavela_adet: 4 }
    })
   },

   // 3. CERCEVE
   {
    id: 'ex-cerceve-gecerli',
    templateId: 'cerceve',
    valid: true,
    kind: 'gecerli',
    title: 'Resim Çerçevesi · Geçerli (400×300 · t=25 → İç 350×250 · Çapraz 500)',
    summary: '45° gönyeli çıtalar ve tam 500 mm hedef dış çapraz.',
    project: createTemplateProject('cerceve', {
     id: 'ex-cerceve-gecerli',
     title: 'Resim Çerçevesi · Geçerli Örnek',
     isTrial: true,
     values: { w: 400, h: 300, t: 25, kalinlik: 18 }
    })
   },
   {
    id: 'ex-cerceve-celiskili',
    templateId: 'cerceve',
    valid: false,
    kind: 'celiskili',
    title: 'Resim Çerçevesi · Çelişkili (Çıta Eni 65 mm → Negatif İç Açıklık)',
    summary: '120×100 mm dış ölçüde 65 mm çıta kullanıldığında iç açıklık negatif çıkar ve çıtalar çakışır.',
    project: createTemplateProject('cerceve', {
     id: 'ex-cerceve-celiskili',
     title: 'Resim Çerçevesi · Çelişkili Örnek',
     isTrial: true,
     values: { w: 120, h: 100, t: 65, kalinlik: 18 }
    })
   },

   // 4. CEKMECE
   {
    id: 'ex-cekmece-gecerli',
    templateId: 'cekmece',
    valid: true,
    kind: 'gecerli',
    title: 'Çekmece Kutusu · Geçerli (w=615, r=12,5, t=18 → Kutu 590 · Ön 554)',
    summary: 'İki yan 12,5 mm ray boşluğu ve 18 mm yan panellerle tam uyumlu çekmece kutusu.',
    project: createTemplateProject('cekmece', {
     id: 'ex-cekmece-gecerli',
     title: 'Çekmece Kutusu · Geçerli Örnek',
     isTrial: true,
     values: { w: 615, r: 12.5, t: 18, derinlik: 450, yukseklik: 140, cekmece_adet: 3 }
    })
   },
   {
    id: 'ex-cekmece-celiskili',
    templateId: 'cekmece',
    valid: false,
    kind: 'celiskili',
    title: 'Çekmece Kutusu · Çelişkili (Dar Gövde → Negatif Ara Ön Parça)',
    summary: '60 mm gövde açıklığında 15 mm ray ve 18 mm yan panel ile ön parça -6 mm çıkar.',
    project: createTemplateProject('cekmece', {
     id: 'ex-cekmece-celiskili',
     title: 'Çekmece Kutusu · Çelişkili Örnek',
     isTrial: true,
     values: { w: 60, r: 15, t: 18, derinlik: 450, yukseklik: 140, cekmece_adet: 1 }
    })
   },

   // 5. MASA
   {
    id: 'ex-masa-gecerli',
    templateId: 'masa',
    valid: true,
    kind: 'gecerli',
    title: 'Çalışma Masası · Geçerli (1420×735×762 · Ayak 65 · Taşma 45)',
    summary: 'Ayak boyu 730 mm, uzun kayıt 1200 mm, kısa kayıt 515 mm ve ayak merkezi 32,5 mm.',
    project: createTemplateProject('masa', {
     id: 'ex-masa-gecerli',
     title: 'Çalışma Masası · Geçerli Örnek',
     isTrial: true,
     values: { w: 1420, d: 735, h: 762, t: 32, b: 65, e: 45, kayit_en: 90, kayit_kalinlik: 18 }
    })
   },
   {
    id: 'ex-masa-celiskili',
    templateId: 'masa',
    valid: false,
    kind: 'celiskili',
    title: 'Çalışma Masası · Çelişkili (Kısa Kenarda Ayaklar Çakışıyor)',
    summary: '260 mm derinlikte 80 mm ayak ve 60 mm taşma ile kısa kayıt -20 mm çıkar.',
    project: createTemplateProject('masa', {
     id: 'ex-masa-celiskili',
     title: 'Çalışma Masası · Çelişkili Örnek',
     isTrial: true,
     values: { w: 1000, d: 260, h: 750, t: 40, b: 80, e: 60, kayit_en: 90, kayit_kalinlik: 18 }
    })
   },

   // 6. TEZGAH
   {
    id: 'ex-tezgah-gecerli',
    templateId: 'tezgah',
    valid: true,
    kind: 'gecerli',
    title: 'Atölyemi Kuruyorum Tezgâh · Geçerli (Alan 2600×2100 · Tezgâh 1500×700)',
    summary: 'Boş atölye alanına güvenli yürüme payıyla sığan, dayanım iddiası içermeyen eğitim örneği.',
    project: createTemplateProject('tezgah', {
     id: 'ex-tezgah-gecerli',
     title: 'Atölyemi Kuruyorum · Geçerli Tezgâh',
     isTrial: true,
     values: { alan_en: 2600, alan_derinlik: 2100, dis_en: 1500, derinlik: 700, dis_boy: 850, tabla_kalinlik: 36, ayak_kesit: 70, tasma: 50 }
    })
   },
   {
    id: 'ex-tezgah-celiskili',
    templateId: 'tezgah',
    valid: false,
    kind: 'celiskili',
    title: 'Atölyemi Kuruyorum Tezgâh · Çelişkili (Atölye Alanından Taşıyor)',
    summary: '1800 mm tezgâh 1400 mm genişliğindeki atölye boş alanına sığmıyor.',
    project: createTemplateProject('tezgah', {
     id: 'ex-tezgah-celiskili',
     title: 'Atölyemi Kuruyorum · Odaya Sığmayan Tezgâh',
     isTrial: true,
     values: { alan_en: 1400, alan_derinlik: 1200, dis_en: 1800, derinlik: 750, dis_boy: 850, tabla_kalinlik: 36, ayak_kesit: 70, tasma: 50 }
    })
   }
  ];

  if(filterTemplateId){
   return list.filter(item => item.templateId === filterTemplateId);
  }
  return list;
 }

 return {
  UNVERIFIED_STAMP,
  DEFAULT_WALK_CLEARANCE_MM,
  TEZGAH_NO_STRENGTH_TEXT,
  TEMPLATES,
  getTemplates,
  createTemplateProject,
  solve,
  detectCycle,
  evaluateFormula,
  convertPixelRatioToMm,
  updateMeasurement,
  setShelfMount,
  setMaterial,
  getProductExamples
 };
})();
