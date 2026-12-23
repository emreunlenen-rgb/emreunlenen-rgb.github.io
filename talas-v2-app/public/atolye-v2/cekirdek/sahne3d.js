window.TALAS = window.TALAS || {};

window.TALAS.sahne3d = (function(){
 const T = window.THREE;

 // Modül düzeyinde önbellekli fotorealistik PBR ahşap doku üreticisi (map + bumpMap + roughnessMap)
 const PBR_WOOD_CACHE = {};

 function hash2(ix, iy, seed){
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
 }
 function smoothNoise(x, y, seed){
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
 }
 function fbm(x, y, seed){
  return smoothNoise(x, y, seed) * 0.56 + smoothNoise(x * 2.1, y * 2.1, seed + 17) * 0.28 + smoothNoise(x * 4.3, y * 4.3, seed + 31) * 0.16;
 }

 function buildRealisticWoodTextures(key, cfg, aniso){
  if(PBR_WOOD_CACHE[key]) return PBR_WOOD_CACHE[key];
  const W = 512, H = 256;
  const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
  const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
  const cRgh = document.createElement('canvas'); cRgh.width = W; cRgh.height = H;
  const gCol = cCol.getContext('2d'), gBmp = cBmp.getContext('2d'), gRgh = cRgh.getContext('2d');
  const iCol = gCol.createImageData(W, H), iBmp = gBmp.createImageData(W, H), iRgh = gRgh.createImageData(W, H);
  const dCol = iCol.data, dBmp = iBmp.data, dRgh = iRgh.data;

  const [r1, g1, b1] = cfg.early;
  const [r2, g2, b2] = cfg.late;
  const [rp, gp, bp] = cfg.pore;
  const seed = cfg.seed || 11;
  const ringFreq = cfg.freq || 11;
  const warpAmt = cfg.warp || 2.1;
  const poreAmp = cfg.poreAmp || 0.22;
  const kx = cfg.knotX || 0.68, ky = cfg.knotY || 0.38, kr = cfg.knotR || 0.085;

  for(let y = 0; y < H; y++){
   const v = y / H;
   for(let x = 0; x < W; x++){
    const u = x / W;
    // Katedral yillik halka kivrimi + hafif budak sapmasi
    const dx = (u - kx) * 1.4, dy = (v - ky);
    const kDist = Math.hypot(dx, dy);
    const knotPull = kDist < kr * 2.6 ? Math.exp(-(kDist * kDist) / (kr * kr * 1.1)) * 1.55 : 0;
    const knotCore = kDist < kr * 0.72 ? (1 - kDist / (kr * 0.72)) : 0;

    const w1 = fbm(u * 2.2, v * 5.2, seed);
    const fine = smoothNoise(u * 26, v * 130, seed + 53);
    const poreN = smoothNoise(u * 18, v * 210, seed + 89);
    const pore = poreN > (1 - poreAmp) ? (poreN - (1 - poreAmp)) / poreAmp : 0;
    const ray = cfg.rays ? (smoothNoise(u * 48, v * 14, seed + 121) > 0.76 ? 0.14 : 0) : 0;

    // Gercek ahsap halka profili (yumusak acik erken odun -> keskin koyu gec odun)
    const phase = (v * ringFreq + w1 * warpAmt + knotPull + Math.sin(u * Math.PI * 2) * 0.35);
    const frac = phase - Math.floor(phase);
    const ring = Math.pow(Math.sin(frac * Math.PI), 2.1);
    const toneVar = (fbm(u * 1.4, v * 1.6, seed + 7) - 0.5) * 20;

    const mix = Math.min(1, ring * 0.85 + knotCore * 0.88 + fine * 0.14);
    let r = r1 + (r2 - r1) * mix + toneVar + ray * 26;
    let g = g1 + (g2 - g1) * mix + toneVar * 0.85 + ray * 20;
    let b = b1 + (b2 - b1) * mix + toneVar * 0.65 + ray * 12;

    if(pore > 0){
     const pm = pore * 0.65;
     r = r * (1 - pm) + rp * pm;
     g = g * (1 - pm) + gp * pm;
     b = b * (1 - pm) + bp * pm;
    }

    const idx = (y * W + x) * 4;
    dCol[idx] = Math.max(0, Math.min(255, r));
    dCol[idx + 1] = Math.max(0, Math.min(255, g));
    dCol[idx + 2] = Math.max(0, Math.min(255, b));
    dCol[idx + 3] = 255;

    // Mikro kabartma (bumpMap): gec odun hafif yuksek, acik gozenekler cukur
    const hVal = Math.max(0, Math.min(255, Math.round(135 + ring * 44 + (fine - 0.5) * 30 - pore * 95 - knotCore * 30)));
    dBmp[idx] = dBmp[idx + 1] = dBmp[idx + 2] = hVal; dBmp[idx + 3] = 255;

    // Saten yagli cila puruzlulugu (roughnessMap): gec odun daha ipeksi, gozenekler daha mat
    const rghVal = Math.max(55, Math.min(240, Math.round((cfg.baseRough || 150) - ring * 34 + pore * 62 + (fine - 0.5) * 18)));
    dRgh[idx] = dRgh[idx + 1] = dRgh[idx + 2] = rghVal; dRgh[idx + 3] = 255;
   }
  }
  gCol.putImageData(iCol, 0, 0);
  gBmp.putImageData(iBmp, 0, 0);
  gRgh.putImageData(iRgh, 0, 0);

  const map = new T.CanvasTexture(cCol); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = aniso;
  const bumpMap = new T.CanvasTexture(cBmp); bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping; bumpMap.anisotropy = aniso;
  const roughnessMap = new T.CanvasTexture(cRgh); roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping; roughnessMap.anisotropy = aniso;
  const pack = { map, bumpMap, roughnessMap };
  PBR_WOOD_CACHE[key] = pack;
  return pack;
 }

 function buildRealisticEndGrain(key, early, late, aniso){
  if(PBR_WOOD_CACHE[key]) return PBR_WOOD_CACHE[key];
  const S = 256;
  const cCol = document.createElement('canvas'); cCol.width = S; cCol.height = S;
  const cBmp = document.createElement('canvas'); cBmp.width = S; cBmp.height = S;
  const gCol = cCol.getContext('2d'), gBmp = cBmp.getContext('2d');
  const iCol = gCol.createImageData(S, S), iBmp = gBmp.createImageData(S, S);
  const dCol = iCol.data, dBmp = iBmp.data;
  for(let y = 0; y < S; y++){
   for(let x = 0; x < S; x++){
    const dx = (x - S * 0.5) / S, dy = (y - S * 1.05) / S;
    const rad = Math.hypot(dx, dy) * 26 + fbm(x / 40, y / 40, 77) * 1.4;
    const f = rad - Math.floor(rad);
    const ring = Math.pow(Math.sin(f * Math.PI), 2.4);
    const ang = Math.atan2(dy, dx);
    const ray = Math.pow(0.5 + 0.5 * Math.sin(ang * 44), 6) * 0.22;
    const mix = Math.min(1, ring * 0.85 + ray);
    const idx = (y * S + x) * 4;
    dCol[idx] = Math.max(0, Math.min(255, early[0] + (late[0] - early[0]) * mix));
    dCol[idx + 1] = Math.max(0, Math.min(255, early[1] + (late[1] - early[1]) * mix));
    dCol[idx + 2] = Math.max(0, Math.min(255, early[2] + (late[2] - early[2]) * mix));
    dCol[idx + 3] = 255;
    const bv = Math.max(0, Math.min(255, Math.round(128 + ring * 45 - ray * 40)));
    dBmp[idx] = dBmp[idx + 1] = dBmp[idx + 2] = bv; dBmp[idx + 3] = 255;
   }
  }
  gCol.putImageData(iCol, 0, 0); gBmp.putImageData(iBmp, 0, 0);
  const map = new T.CanvasTexture(cCol); map.colorSpace = T.SRGBColorSpace; map.anisotropy = aniso;
  const bumpMap = new T.CanvasTexture(cBmp); bumpMap.anisotropy = aniso;
  const pack = { map, bumpMap };
  PBR_WOOD_CACHE[key] = pack;
  return pack;
 }

 function create(container){
  const api = {
   ready: false,
   webgl: false,
   mode: 1, // 0: Atolye, 1: Tezgah, 2: Ustten
   angle: 0.42,
   elev: 0.48,
   dist: 245,
   target: null,
   stage: null,
   mats: {},
   scene: null,
   cam: null,
   renderer: null,
   dispose: () => {},
   clearStage: () => {},
   render: () => {},
   setMode: () => {},
   focus: () => {},
   zoomBy: () => {},
   moveStep: () => {},
   box: () => null,
   cyl: () => null,
   line: () => null,
   dimArrow: () => null,
   makeDraggable: () => {},
   burstSawdust: () => {},
   pulseSnap: () => {},
   animateSawPass: () => {},
   setXRay: () => {},
   isXRay: () => false,
   setMeasureMode: () => {},
   clearMeasure: () => {},
   isMeasureMode: () => false,
   resetCamera: () => {},
   setWoodOverride: () => {},
   getWoodOverride: () => null,
   setCallouts: () => {},
   setCalloutsVisible: () => {},
   getCallouts: () => [],
   setFallbackInfo: () => {}
  };

  let callouts = [];
  let measureCallout = null;
  let calloutsVisible = true;
  const calloutLayer = document.createElement('div');
  calloutLayer.className = 'ws-callouts';
  calloutLayer.setAttribute('aria-hidden', 'true');
  container.appendChild(calloutLayer);

  function escTxt(s){
   return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function rebuildCalloutDom(){
   const allList = measureCallout ? callouts.concat([measureCallout]) : callouts;
   calloutLayer.hidden = !calloutsVisible && !measureCallout;
   if((!calloutsVisible && !measureCallout) || !allList.length){
    calloutLayer.innerHTML = '';
    return;
   }
   const visibleList = calloutsVisible ? allList : (measureCallout ? [measureCallout] : []);
   calloutLayer.innerHTML = visibleList.map((c, i) =>
    '<div class="ws-callout tone-'+(c.tone || 'info')+'" data-cidx="'+i+'">' +
     '<strong>'+escTxt(c.title)+'</strong>' +
     (c.sub ? '<span>'+escTxt(c.sub)+'</span>' : '') +
    '</div>'
   ).join('');
  }

  function updateCalloutPositions(camera){
   const visibleList = calloutsVisible ? (measureCallout ? callouts.concat([measureCallout]) : callouts) : (measureCallout ? [measureCallout] : []);
   if(!visibleList.length) return;
   const w = container.clientWidth || 480;
   const h = container.clientHeight || 300;
   const nodes = calloutLayer.children;
   const placed = [];

   for(let i = 0; i < visibleList.length; i++){
    const el = nodes[i];
    if(!el) continue;
    const item = visibleList[i];
    let px = w * 0.5, py = h * 0.5, visible = true;

    if(camera && T && Array.isArray(item.pos)){
     const v = new T.Vector3(item.pos[0], item.pos[1], item.pos[2]).project(camera);
     if(v.z < -1 || v.z > 1){
      visible = false;
     }else{
      px = (v.x * 0.5 + 0.5) * w;
      py = (-v.y * 0.5 + 0.5) * h;
      if(px < -40 || px > w + 40 || py < -20 || py > h + 40) visible = false;
     }
    }else{
     // 2D yedek gorunum yerlesimi
     px = w * (0.18 + ((i * 0.24) % 0.72));
     py = h * (0.34 + Math.floor(i / 3) * 0.24);
    }

    if(!visible){
     el.style.display = 'none';
     continue;
    }

    // Kenar tasmasi ve kucuk ekranda cakisma engelleme
    const padX = Math.min(96, w * 0.24);
    px = Math.max(padX, Math.min(w - padX, px));
    py = Math.max(48, Math.min(h - 34, py));
    for(const prev of placed){
     if(Math.abs(prev.x - px) < 105 && Math.abs(prev.y - py) < 34){
      py = Math.max(42, prev.y - 38);
     }
    }
    placed.push({ x: px, y: py });
    el.style.display = 'flex';
    el.style.left = px.toFixed(1) + 'px';
    el.style.top = py.toFixed(1) + 'px';
   }
  }

  api.setCallouts = list => {
   callouts = Array.isArray(list) ? list : [];
   rebuildCalloutDom();
   updateCalloutPositions(api.cam);
  };
  api.setCalloutsVisible = vis => {
   calloutsVisible = !!vis;
   rebuildCalloutDom();
   updateCalloutPositions(api.cam);
  };
  api.getCallouts = () => callouts.slice();

  let fallbackText = '';
  let fallbackCanvas = null;
  let fallbackShapes = [];

  function drawFallback(){
   if(!fallbackCanvas) return;
   const w = Math.max(240, container.clientWidth || 480);
   const h = Math.max(200, container.clientHeight || 300);
   if(fallbackCanvas.width !== w || fallbackCanvas.height !== h){
    fallbackCanvas.width = w; fallbackCanvas.height = h;
   }
   const g = fallbackCanvas.getContext('2d');
   g.fillStyle = '#182620';
   g.fillRect(0, 0, w, h);

   // İnce teknik çizim ızgarası
   g.strokeStyle = 'rgba(200,220,210,0.08)';
   g.lineWidth = 1;
   for(let gx = 0; gx < w; gx += 28){ g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx, h); g.stroke(); }
   for(let gy = 0; gy < h; gy += 28){ g.beginPath(); g.moveTo(0, gy); g.lineTo(w, gy); g.stroke(); }

   // 2B üstten ortografik parça & tezgâh projeksiyonu
   if(fallbackShapes.length){
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    fallbackShapes.forEach(s => {
     minX = Math.min(minX, s.x - s.w / 2);
     maxX = Math.max(maxX, s.x + s.w / 2);
     minZ = Math.min(minZ, s.z - s.d / 2);
     maxZ = Math.max(maxZ, s.z + s.d / 2);
    });
    const spanX = Math.max(40, maxX - minX);
    const spanZ = Math.max(40, maxZ - minZ);
    const pad = 54;
    const sc = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    fallbackShapes.forEach(s => {
     const rx = w / 2 + (s.x - cx - s.w / 2) * sc;
     const ry = h / 2 + (s.z - cz - s.d / 2) * sc;
     const rw = Math.max(2, s.w * sc);
     const rh = Math.max(2, s.d * sc);
     g.fillStyle = s.color;
     g.fillRect(rx, ry, rw, rh);
     g.strokeStyle = 'rgba(245,238,220,0.45)';
     g.lineWidth = 1;
     g.strokeRect(rx, ry, rw, rh);
    });
   }

   // Temiz durum rozeti
   g.fillStyle = 'rgba(18,32,26,0.9)';
   g.fillRect(14, 14, 240, 28);
   g.strokeStyle = '#5a786b';
   g.strokeRect(14, 14, 240, 28);
   g.fillStyle = '#f5d48c';
   g.font = 'bold 12px monospace';
   g.fillText('2B Teknik Çizim Modu · WebGL kapalı', 24, 32);

   if(fallbackText){
    g.fillStyle = '#d6e3da';
    g.font = '12.5px system-ui';
    const lines = String(fallbackText).split('\n').slice(0, 4);
    lines.forEach((ln, idx) => g.fillText(ln, 20, h - 18 - (lines.length - 1 - idx) * 18));
   }
  }

  let renderer = null;
  if(T){
   try{
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'default' });
   }catch(_){
    renderer = null;
   }
  }

  if(!renderer){
   fallbackCanvas = document.createElement('canvas');
   fallbackCanvas.className = 'stage-canvas';
   container.prepend(fallbackCanvas);
   api.ready = true;
   api.webgl = false;
   api.clearStage = () => { fallbackShapes = []; };
   api.box = (x, y, z, w, h, d, mat) => {
    const col = mat && mat.color && typeof mat.color.getStyle === 'function' ? mat.color.getStyle() : '#c99b62';
    fallbackShapes.push({ x: Number(x) || 0, z: Number(z) || 0, w: Math.max(1, Number(w) || 4), d: Math.max(1, Number(d) || 4), color: col });
    return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0 } };
   };
   api.cyl = (x, y, z, rt, rb, h, mat) => {
    const r = Math.max(Number(rt) || 2, Number(rb) || 2) * 2;
    const col = mat && mat.color && typeof mat.color.getStyle === 'function' ? mat.color.getStyle() : '#d8b47c';
    fallbackShapes.push({ x: Number(x) || 0, z: Number(z) || 0, w: r, d: r, color: col });
    return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0 } };
   };
   api.line = (p1, p2, color) => {
    const x = ((p1[0] || 0) + (p2[0] || 0)) / 2;
    const z = ((p1[2] || 0) + (p2[2] || 0)) / 2;
    const w = Math.max(1.5, Math.abs((p2[0] || 0) - (p1[0] || 0)));
    const d = Math.max(1.5, Math.abs((p2[2] || 0) - (p1[2] || 0)));
    fallbackShapes.push({ x, z, w, d, color: '#' + (Number(color) || 0xf5bc55).toString(16).padStart(6, '0') });
    return null;
   };
   api.setFallbackInfo = text => { fallbackText = text; drawFallback(); };
   api.render = () => { drawFallback(); updateCalloutPositions(null); };
   const ro = new ResizeObserver(() => { drawFallback(); updateCalloutPositions(null); });
   ro.observe(container);
   api.dispose = () => { ro.disconnect(); fallbackCanvas.remove(); calloutLayer.remove(); };
   drawFallback();
   return api;
  }

  const scene = new T.Scene();
  scene.background = new T.Color(0x1f272c);
  const cam = new T.PerspectiveCamera(44, 1, 2.5, 2800);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  if(T.ACESFilmicToneMapping) renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  if(T.SRGBColorSpace) renderer.outputColorSpace = T.SRGBColorSpace;
  const maxAniso = Math.min(8, renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 4);
  const canvas = renderer.domElement;
  canvas.className = 'stage-canvas';
  container.prepend(canvas);

  function makeWoodMat(key, cfg){
   const tex = buildRealisticWoodTextures(key, cfg, maxAniso);
   return new T.MeshStandardMaterial({
    map: tex.map,
    bumpMap: tex.bumpMap,
    bumpScale: cfg.bumpScale || 0.24,
    roughnessMap: tex.roughnessMap,
    roughness: 0.82,
    metalness: 0.02
   });
  }

  function makeEndGrainMat(key, early, late){
   const tex = buildRealisticEndGrain(key, early, late, maxAniso);
   return new T.MeshStandardMaterial({
    map: tex.map,
    bumpMap: tex.bumpMap,
    bumpScale: 0.32,
    roughness: 0.86,
    metalness: 0.01
   });
  }

  // Yuksek kontrastli mat kesim mati dokusu (soguk antrasit/arduvaz + ince mm izgarasi — gercek ahsap parcalar one cikar!)
  function makeCuttingMat(){
   const a = document.createElement('canvas');
   a.width = 1024; a.height = 512;
   const g = a.getContext('2d');
   g.fillStyle = '#243137';
   g.fillRect(0, 0, 1024, 512);
   g.strokeStyle = 'rgba(130, 175, 180, 0.14)';
   g.lineWidth = 1;
   for(let x = 0; x <= 1024; x += 16){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
   for(let y = 0; y <= 512; y += 16){ g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
   g.strokeStyle = 'rgba(155, 205, 205, 0.28)';
   g.lineWidth = 1.5;
   for(let x = 0; x <= 1024; x += 80){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
   for(let y = 0; y <= 512; y += 80){ g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
   g.strokeStyle = 'rgba(200, 225, 225, 0.42)';
   g.lineWidth = 3;
   g.strokeRect(10, 10, 1004, 492);
   const tex = new T.CanvasTexture(a);
   tex.colorSpace = T.SRGBColorSpace;
   tex.anisotropy = maxAniso;
   return new T.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.04 });
  }

  const mats = {
   pine: makeWoodMat('pine_pbr', { early: [232, 194, 134], late: [178, 126, 66], pore: [125, 82, 38], freq: 9, warp: 2.3, poreAmp: 0.14, bumpScale: 0.22, baseRough: 162, seed: 13, knotX: 0.72, knotY: 0.36, knotR: 0.095 }),
   oak: makeWoodMat('oak_pbr', { early: [198, 146, 86], late: [132, 86, 42], pore: [74, 44, 18], freq: 12, warp: 2.0, poreAmp: 0.26, rays: true, bumpScale: 0.30, baseRough: 152, seed: 29, knotX: 0.28, knotY: 0.62, knotR: 0.07 }),
   dark: makeWoodMat('walnut_pbr', { early: [122, 78, 50], late: [66, 38, 22], pore: [34, 18, 10], freq: 11, warp: 2.4, poreAmp: 0.24, bumpScale: 0.28, baseRough: 136, seed: 47, knotX: 0.64, knotY: 0.44, knotR: 0.075 }),
   birch: makeWoodMat('birch_pbr', { early: [236, 212, 174], late: [196, 160, 114], pore: [148, 114, 76], freq: 13, warp: 1.6, poreAmp: 0.12, rays: true, bumpScale: 0.18, baseRough: 142, seed: 61, knotX: 0.82, knotY: 0.24, knotR: 0.05 }),
   endGrain: makeEndGrainMat('eg_light', [186, 136, 78], [118, 72, 34]),
   endGrainDark: makeEndGrainMat('eg_dark', [102, 62, 38], [52, 28, 15]),
   edgeLine: new T.LineBasicMaterial({ color: 0x26180d, transparent: true, opacity: 0.16 }),
   floor: new T.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.92, metalness: 0.05 }),
   bench: makeCuttingMat(),
   benchFrame: new T.MeshStandardMaterial({ color: 0x1b2428, roughness: 0.65, metalness: 0.35 }),
   steel: new T.MeshStandardMaterial({ color: 0xc2ccd1, roughness: 0.3, metalness: 0.78 }),
   darkMetal: new T.MeshStandardMaterial({ color: 0x1e272b, roughness: 0.48, metalness: 0.55 }),
   kerf: new T.MeshStandardMaterial({ color: 0xeb4821, transparent: true, opacity: 0.58 }),
   cutLine: new T.MeshBasicMaterial({ color: 0xff441f }),
   ghost: new T.MeshStandardMaterial({ color: 0x57d6a3, transparent: true, opacity: 0.28, depthWrite: false }),
   ghostTarget: new T.MeshStandardMaterial({ color: 0xffd166, transparent: true, opacity: 0.34, depthWrite: false }),
   ok: new T.MeshStandardMaterial({ color: 0x3fb87e, roughness: 0.45 }),
   warn: new T.MeshStandardMaterial({ color: 0xf5bc55, roughness: 0.45 }),
   bad: new T.MeshStandardMaterial({ color: 0xe24d2b, roughness: 0.45 }),
   ruler: new T.MeshStandardMaterial({ color: 0xf6ce52, roughness: 0.38, metalness: 0.25 }),
   datum: new T.MeshStandardMaterial({ color: 0x2ea072, roughness: 0.42 }),
   grabZone: new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false })
  };

  const colorCache = {};
  function getMat(c){
   if(c && c.isMaterial) return c;
   if(typeof c === 'string' && mats[c]) return mats[c];
   if(!colorCache[c]) colorCache[c] = new T.MeshStandardMaterial({ color: c, roughness: 0.65 });
   return colorCache[c];
  }

  const woodMatSet = new Set([mats.pine, mats.oak, mats.dark, mats.birch]);
  let xrayOn = false;

  function setXRay(on){
   xrayOn = !!on;
   [mats.pine, mats.oak, mats.dark, mats.birch, mats.endGrain, mats.endGrainDark].forEach(m => {
    m.transparent = xrayOn;
    m.opacity = xrayOn ? 0.28 : 1.0;
    m.depthWrite = !xrayOn;
    m.needsUpdate = true;
   });
   render();
  }

  function addBox(x, y, z, w, h, d, c, parent){
   const mat = Array.isArray(c)
    ? c.map(m => (m && m.isMaterial ? m : getMat(m)))
    : getMat(c);
   const bw = Math.max(0.05, w), bh = Math.max(0.05, h), bd = Math.max(0.05, d);
   const geo = new T.BoxGeometry(bw, bh, bd);
   const isStagePart = !!(parent && parent !== scene);
   let finalMat = mat;
   // Ahsap is parcalarinda kesilen uclara otomatik uc damari (end-grain) uygula!
   if(isStagePart && !Array.isArray(mat) && woodMatSet.has(mat) && Math.min(bw, bh, bd) >= 0.8){
    const eg = mat === mats.dark ? mats.endGrainDark : mats.endGrain;
    if(bw >= bd && bw >= bh){
     finalMat = [eg, eg, mat, mat, mat, mat];
    }else if(bd > bw && bd >= bh){
     finalMat = [mat, mat, mat, mat, eg, eg];
    }else{
     finalMat = [mat, mat, eg, eg, mat, mat];
    }
   }
   const mesh = new T.Mesh(geo, finalMat);
   mesh.position.set(x, y, z);
   mesh.castShadow = true;
   mesh.receiveShadow = true;
   // Teknik cizim netligi icin kati is parcalarina ince koyu kenar konturu ekle
   const mat0 = Array.isArray(finalMat) ? finalMat[0] : finalMat;
   if(isStagePart && mat0 && !mat0.transparent && Math.max(bw, bh, bd) >= 2.2){
    const edges = new T.LineSegments(new T.EdgesGeometry(geo), mats.edgeLine);
    edges.userData.isEdgeOutline = true;
    mesh.add(edges);
   }
   (parent || scene).add(mesh);
   return mesh;
  }

  function addDimArrow(p1, p2, color, parent){
   const grp = new T.Group();
   const col = color || 0xf6ce52;
   addLine(p1, p2, col, grp);
   // Iki ucta dik uzatma tiki (|◄────►|)
   const dx = p2[0] - p1[0], dz = p2[2] - p1[2];
   const len = Math.hypot(dx, dz) || 1;
   const nx = (-dz / len) * 2.2, nz = (dx / len) * 2.2;
   addLine([p1[0] - nx, p1[1], p1[2] - nz], [p1[0] + nx, p1[1], p1[2] + nz], col, grp);
   addLine([p2[0] - nx, p2[1], p2[2] - nz], [p2[0] + nx, p2[1], p2[2] + nz], col, grp);
   (parent || stage).add(grp);
   return grp;
  }

  function addCyl(x, y, z, rTop, rBot, h, c, parent, segs){
   const mesh = new T.Mesh(new T.CylinderGeometry(rTop, rBot, Math.max(0.05, h), segs || 20), getMat(c));
   mesh.position.set(x, y, z);
   mesh.castShadow = true;
   mesh.receiveShadow = true;
   (parent || scene).add(mesh);
   return mesh;
  }

  function addLine(p1, p2, color, parent){
   const geo = new T.BufferGeometry().setFromPoints([
    new T.Vector3(p1[0], p1[1], p1[2]),
    new T.Vector3(p2[0], p2[1], p2[2])
   ]);
   const mat = new T.LineBasicMaterial({ color: color || 0xffd18c });
   const ln = new T.Line(geo, mat);
   (parent || scene).add(ln);
   return ln;
  }

  // Gercekci studyo aydinlatmasi (sicak ana gun isigi + soguk yan dolgu isigi — ahsap gozeneklerini vurgular)
  scene.add(new T.HemisphereLight(0xfff9ee, 0x3b484f, 1.12));
  const sun = new T.DirectionalLight(0xfff1d6, 2.25);
  sun.position.set(-240, 410, 230);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -460, right: 460, top: 460, bottom: -460, far: 1200 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.6;
  scene.add(sun);
  const rimLight = new T.DirectionalLight(0xd9ecff, 0.62);
  rimLight.position.set(280, 240, -190);
  scene.add(rimLight);

  // Atolye odasi (soguk mat zemin & arka plan — sicak ahsap parcalar goz yormadan one cikar)
  // Akilli duvar gizleme: kamera hangi tarafa donerse o duvar otomatik gizlenir, gorusu kesmez!
  const studioFloor = addBox(0, -2, 0, 840, 4, 620, mats.floor);
  const wallBackGroup = new T.Group();
  scene.add(wallBackGroup);
  addBox(0, 150, -302, 844, 300, 5, 0x27363b, wallBackGroup);
  const wallLeft = addBox(-422, 150, 0, 5, 300, 600, 0x2e3c42);
  const wallRight = addBox(422, 150, 0, 5, 300, 600, 0x2e3c42);
  for(let i = -4; i <= 4; i++) addBox(i * 98, 150, -296, 7, 300, 8, mats.benchFrame, wallBackGroup);
  const winMat = new T.MeshBasicMaterial({ color: 0xdbe9ed });
  for(let i = 0; i < 4; i++) for(let j = 0; j < 2; j++) addBox(-330 + i * 44, 140 + j * 64, -288, 40, 60, 4, winMat, wallBackGroup);
  for(const x of [-260, 0, 260]){
   addBox(x, 85, -245, 213, 9, 70, mats.benchFrame, wallBackGroup);
   for(const s of [-1, 1]) addBox(x + 90 * s, 41, -220, 12, 82, 12, mats.darkMetal, wallBackGroup);
  }
  for(let i = 0; i < 6; i++) addBox(250, 94 + i * 8, -241, 155 + (i % 3) * 20, 7, 42, i % 2 ? mats.oak : mats.pine, wallBackGroup);
  addBox(0, 163, -284, 200, 120, 5, mats.benchFrame, wallBackGroup);
  for(let i = -4; i <= 4; i++){
   addBox(i * 21, 153, -276, 5, 48, 6, mats.oak, wallBackGroup);
   addBox(i * 21, 179, -276, 16, 10 + (i % 3) * 4, 8, mats.steel, wallBackGroup);
  }

  // Ana tezgah: koyu antrasit celik govde + yuksek kontrastli olcekli mat kesim yuzeyi
  const benchStart=scene.children.length;
  addBox(0, 76, 0, 286, 8, 126, mats.bench);
  addBox(0, 75.2, 63.4, 288, 9.6, 1.4, mats.benchFrame);
  addBox(0, 75.2, -63.4, 288, 9.6, 1.4, mats.benchFrame);
  for(const x of [-126, 126]) for(const z of [-49, 49]) addBox(x, 36, z, 13, 72, 13, mats.benchFrame);
  addBox(0, 22, 0, 260, 6, 100, mats.benchFrame);
  // Sol ve sag uzatma destek sehpalari (uzun kereste destegi)
  for(const sx of [-166, 166]){
   addBox(sx, 77.5, 0, 14, 4, 62, mats.darkMetal);
   addBox(sx, 39, 0, 6, 74, 8, mats.darkMetal);
   addBox(sx, 2, 0, 22, 4, 58, mats.darkMetal);
  }

  const benchParts=scene.children.slice(benchStart);
  const BENCH_SURFACE_Y = 80;
  api.getBenchSurfaceY = () => BENCH_SURFACE_Y;
  api.showBench=on=>benchParts.forEach(m=>m.visible=on);
  const stage = new T.Group();
  api.yuz=window.TALAS.yuz(T,stage,canvas,cam,render);
  const fxGroup = new T.Group();
  const measureGroup = new T.Group();
  scene.add(stage, fxGroup, measureGroup);

  // 3D Talas Parcaciklari, Manyetik Oturma Halkasi ve Canli Kesim Bicagi Gecis Animasyonu
  let fxParticles = [];
  let fxRings = [];
  let fxSweeps = [];
  let fxRaf = 0;

  function stepFx(){
   let alive = false;
   for(let i = fxSweeps.length - 1; i >= 0; i--){
    const sw = fxSweeps[i];
    sw.t += 0.065;
    if(sw.t >= 1){
     fxGroup.remove(sw.mesh);
     sw.mesh.geometry.dispose();
     fxSweeps.splice(i, 1);
     continue;
    }
    alive = true;
    sw.mesh.position.z = sw.z1 + (sw.z2 - sw.z1) * sw.t;
    sw.mesh.rotation.x += 0.65;
    // Temas-tabanlı talaş emisyonu: bıçak yalnız ahşap sınırları [woodZMin, woodZMax] içindeyken
    // temas noktasından ve ilerleme yönünden partikül çıkarır; temas bitince kesilir!
    const zNow = sw.mesh.position.z;
    if(zNow >= sw.woodZMin && zNow <= sw.woodZMax && sw.emitTick++ % 2 === 0){
     burstSawdust([sw.x, sw.y + 0.8, zNow], 4, null, sw.feedDir);
    }
   }
   for(let i = fxParticles.length - 1; i >= 0; i--){
    const p = fxParticles[i];
    p.life -= 0.028;
    if(p.life <= 0){
     fxGroup.remove(p.mesh);
     p.mesh.geometry.dispose();
     fxParticles.splice(i, 1);
     continue;
    }
    alive = true;
    p.vy -= 0.14;
    p.mesh.position.x += p.vx;
    p.mesh.position.y = Math.max(80.4, p.mesh.position.y + p.vy);
    p.mesh.position.z += p.vz;
    if(p.mesh.position.y <= 80.45){ p.vx *= 0.6; p.vz *= 0.6; p.vy = 0; }
    p.mesh.rotation.x += 0.15;
    p.mesh.rotation.z += 0.12;
    p.mesh.scale.setScalar(Math.max(0.1, p.life));
   }
   for(let i = fxRings.length - 1; i >= 0; i--){
    const r = fxRings[i];
    r.life -= 0.045;
    if(r.life <= 0){
     fxGroup.remove(r.mesh);
     r.mesh.geometry.dispose();
     r.mesh.material.dispose();
     fxRings.splice(i, 1);
     continue;
    }
    alive = true;
    const sc = 1 + (1 - r.life) * 2.4;
    r.mesh.scale.set(sc, sc, 1);
    r.mesh.material.opacity = r.life * 0.85;
   }
   render();
   if(alive){
    fxRaf = requestAnimationFrame(stepFx);
   }else{
    fxRaf = 0;
   }
  }

  function kickFx(){
   if(!fxRaf) fxRaf = requestAnimationFrame(stepFx);
  }

  function burstSawdust(pos, count, colorHex, feedDir){
   const n = Math.min(28, count || 18);
   const mat = getMat(colorHex || 0xf3cf8a);
   const dirZ = typeof feedDir === 'number' ? feedDir : 0;
   for(let i = 0; i < n; i++){
    const sz = 0.45 + Math.random() * 0.65;
    const m = new T.Mesh(new T.BoxGeometry(sz, sz * 0.45, sz * 0.8), mat);
    m.position.set(pos[0] + (Math.random() - 0.5) * 1.5, pos[1] + 1, pos[2] + (Math.random() - 0.5) * 1.5);
    fxGroup.add(m);
    fxParticles.push({
     mesh: m,
     vx: (Math.random() - 0.5) * 1.3,
     vy: 0.9 + Math.random() * 1.5,
     vz: dirZ * (0.85 + Math.random() * 1.0) + (Math.random() - 0.5) * 1.1,
     life: 0.85 + Math.random() * 0.45
    });
   }
   kickFx();
  }

  function pulseSnap(pos, colorHex){
   const geo = new T.RingGeometry(2.5, 4.2, 28);
   const mat = new T.MeshBasicMaterial({ color: colorHex || 0x45d48a, side: T.DoubleSide, transparent: true, opacity: 0.85 });
   const ring = new T.Mesh(geo, mat);
   ring.rotation.x = -Math.PI / 2;
   ring.position.set(pos[0], Math.max(80.6, pos[1]), pos[2]);
   fxGroup.add(ring);
   fxRings.push({ mesh: ring, life: 1 });
   kickFx();
  }

  function animateSawPass(x, y, z1, z2, angleDeg, woodZMin, woodZMax){
   const disc = new T.Mesh(new T.CylinderGeometry(7.2, 7.2, 0.35, 24), mats.steel);
   disc.rotation.z = Math.PI / 2;
   disc.rotation.y = ((angleDeg || 90) - 90) * Math.PI / 180;
   disc.position.set(x, y + 4.5, z1);
   fxGroup.add(disc);
   const zLo = Number.isFinite(Number(woodZMin)) ? Number(woodZMin) : Math.min(z1, z2) + 2;
   const zHi = Number.isFinite(Number(woodZMax)) ? Number(woodZMax) : Math.max(z1, z2) - 2;
   const feedDir = z2 >= z1 ? 1 : -1;
   fxSweeps.push({ mesh: disc, x, y, z1, z2, woodZMin: zLo, woodZMax: zHi, feedDir, emitTick: 0, t: 0 });
   kickFx();
  }

  // 3D Iki Nokta Lazer Serit Metre (1 birim = 10 mm)
  let measureMode = false;
  let measurePoints = [];
  let defaultPreset = { x: 0, y: 96, z: 0, dist: 245, angle: 0.42, elev: 0.48 };
  let woodOverride = null;

  function clearMeasure(){
   measurePoints = [];
   measureCallout = null;
   measureGroup.traverse(o => {
    if(o.geometry) o.geometry.dispose();
    if(o.material && o.material.isLineBasicMaterial) o.material.dispose();
   });
   measureGroup.clear();
   rebuildCalloutDom();
   render();
  }

  function setMeasureMode(on){
   measureMode = !!on;
   if(!measureMode) clearMeasure();
   canvas.style.cursor = measureMode ? 'crosshair' : 'grab';
  }

  function pickMeasurePoint(clientX, clientY){
   pointerToRay(clientX, clientY);
   const hits = raycaster.intersectObjects(stage.children, true);
   let pt = null;
   if(hits.length){
    pt = hits[0].point.clone();
   }else{
    const benchPlane = new T.Plane(new T.Vector3(0, 1, 0), -80);
    const out = new T.Vector3();
    if(raycaster.ray.intersectPlane(benchPlane, out)) pt = out;
   }
   if(!pt) return;
   if(measurePoints.length >= 2) clearMeasure();
   measurePoints.push(pt);
   addBox(pt.x, pt.y + 0.6, pt.z, 1.4, 1.4, 1.4, mats.ruler, measureGroup);
   if(window.TALAS.ses) window.TALAS.ses.play('tick');

   if(measurePoints.length === 2){
    const a = measurePoints[0], b = measurePoints[1];
    addLine([a.x, a.y + 0.8, a.z], [b.x, b.y + 0.8, b.z], 0xffd15c, measureGroup);
    const dxMm = Math.abs(b.x - a.x) * 10;
    const dyMm = Math.abs(b.y - a.y) * 10;
    const dzMm = Math.abs(b.z - a.z) * 10;
    const distMm = Math.hypot(dxMm, dyMm, dzMm);
    const angDeg = Math.abs(Math.atan2(b.z - a.z, b.x - a.x) * 180 / Math.PI);
    const normAng = angDeg > 90 ? 180 - angDeg : angDeg;
    measureCallout = {
     pos: [(a.x + b.x) / 2, Math.max(a.y, b.y) + 6, (a.z + b.z) / 2],
     title: '📏 ' + distMm.toFixed(1).replace('.', ',') + ' mm · ' + normAng.toFixed(1).replace('.', ',') + '°',
     sub: 'Δx ' + Math.round(dxMm) + ' · Δz ' + Math.round(dzMm) + ' mm',
     tone: 'info'
    };
    rebuildCalloutDom();
   }
   render();
  }

  // 3D Raycast Surukle-Birak & Birlesim Motoru
  const raycaster = new T.Raycaster();
  const ndc = new T.Vector2();
  const draggables = []; // { obj, cfg }
  let activeDrag = null; // { entry, plane, startScreen, lastWorld, moved }

  function makeDraggable(obj, cfg){
   if(!obj) return;
   const c = cfg || {};
   obj.userData.dragCfg = c;
   const entry = { obj, cfg: c };
   draggables.push(entry);
   // Eger sahne redraw sirasinda ayni kimlikli surukleme aktifse baglantiyi kesmeden surdur!
   if(activeDrag && c.id && activeDrag.entry && activeDrag.entry.cfg && activeDrag.entry.cfg.id === c.id){
    activeDrag.entry = entry;
   }
  }

  function pointerToRay(clientX, clientY){
   const r = canvas.getBoundingClientRect();
   ndc.x = ((clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
   ndc.y = -((clientY - r.top) / Math.max(1, r.height)) * 2 + 1;
   raycaster.setFromCamera(ndc, cam);
  }

  function hitDraggable(clientX, clientY){
   if(!draggables.length) return null;
   pointerToRay(clientX, clientY);
   const roots = draggables.map(d => d.obj);
   const hits = raycaster.intersectObjects(roots, true);
   if(!hits.length) return null;
   let cur = hits[0].object;
   while(cur){
    const found = draggables.find(d => d.obj === cur);
    if(found) return { entry: found, hit: hits[0] };
    cur = cur.parent;
   }
   return null;
  }

  function makeDragPlane(cfg, hitPoint){
   const kind = cfg.plane || 'xz';
   if(kind === 'xy'){
    const zVal = typeof cfg.planeConst === 'number' ? cfg.planeConst : hitPoint.z;
    return new T.Plane(new T.Vector3(0, 0, 1), -zVal);
   }
   if(kind === 'yz'){
    const xVal = typeof cfg.planeConst === 'number' ? cfg.planeConst : hitPoint.x;
    return new T.Plane(new T.Vector3(1, 0, 0), -xVal);
   }
   const yVal = typeof cfg.planeConst === 'number' ? cfg.planeConst : hitPoint.y;
   return new T.Plane(new T.Vector3(0, 1, 0), -yVal);
  }

  const eye = new T.Vector3(0, 163, 250);
  let yaw = 0, pitch = -0.26;
  const target = new T.Vector3(0, 96, 0);

  function render(){
   const scale = Math.max(1, 1.38 / Math.max(0.4, cam.aspect));
   if(api.mode === 1){
    const d = api.dist * scale;
    cam.position.set(
     target.x + d * Math.sin(api.angle) * Math.cos(api.elev),
     target.y + d * Math.sin(api.elev),
     target.z + d * Math.cos(api.angle) * Math.cos(api.elev)
    );
    cam.lookAt(target);
   }else if(api.mode === 2){
    const h = Math.max(210, api.dist * 1.18) * scale;
    cam.position.set(target.x, target.y + h, target.z + 24);
    cam.lookAt(target);
   }else{
    cam.position.copy(eye);
    cam.rotation.set(pitch, yaw, 0, 'YXZ');
   }
   // Akilli duvar & tavan kirisi gizleme: kamera duvarin arkasina veya ust bakisa gecince otomatik sakla
   const isTop = api.mode === 2;
   const inWorkshop = backdropMode === 'workshop';
   studioFloor.visible = !inWorkshop;
   wallLeft.visible = !inWorkshop && !isTop && cam.position.x > -175;
   wallRight.visible = !inWorkshop && !isTop && cam.position.x < 175;
   wallBackGroup.visible = !inWorkshop && !isTop && cam.position.z > -115;
   if(scandiRoom && scandiRoom.visible && scandiRoom.userData.cutaway){
    const c = scandiRoom.userData.cutaway;
    const highView = isTop || cam.position.y > 205 || api.elev > 0.56;
    c.backWall.visible = !isTop && cam.position.z > -95;
    c.leftWall.visible = !isTop && cam.position.x > -130;
    c.rightWall.visible = !isTop && cam.position.x < 130;
    c.ceilingBeams.visible = !highView && cam.position.z > -80;
   }
   api.yuz.draw(()=>renderer.render(scene, cam));
   updateCalloutPositions(cam);
  }

  function resize(){
   const w = Math.max(100, container.clientWidth);
   const h = Math.max(100, container.clientHeight);
   cam.aspect = w / h;
   cam.updateProjectionMatrix();
   renderer.setSize(w, h, false);
   render();
  }

  let resizeRaf = 0;
  function scheduleResize(){
   if(resizeRaf) cancelAnimationFrame(resizeRaf);
   resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; resize(); });
  }

  const ro = new ResizeObserver(scheduleResize);
  ro.observe(container);

  function clearStage(){
   api.yuz.reset();
   draggables.length = 0;
   // Surukleme sirasinda sahne yeniden cizilirse aktif suruklemeyi koparma (sadece pointerup'ta biter)!
   if(activeDrag && (!activeDrag.entry || !activeDrag.entry.cfg || !activeDrag.entry.cfg.id)){
    activeDrag = null;
   }
   stage.traverse(obj => {
    if(obj.geometry) obj.geometry.dispose();
    if(obj.material && obj.material.isLineBasicMaterial && obj.material !== mats.edgeLine){
     obj.material.dispose();
    }
   });
   stage.clear();
  }

  function setMode(m){
   api.mode = m;
   render();
  }

  function focus(opts){
   if(opts){
    defaultPreset = Object.assign({}, defaultPreset, opts);
    if(typeof opts.x === 'number') target.x = opts.x;
    if(typeof opts.y === 'number') target.y = opts.y;
    if(typeof opts.z === 'number') target.z = opts.z;
    if(typeof opts.dist === 'number') api.dist = opts.dist;
    if(typeof opts.angle === 'number') api.angle = opts.angle;
    if(typeof opts.elev === 'number') api.elev = opts.elev;
   }
   render();
  }

  function resetCamera(){
   api.mode = 1;
   target.set(defaultPreset.x, defaultPreset.y, defaultPreset.z);
   api.dist = defaultPreset.dist;
   api.angle = defaultPreset.angle;
   api.elev = defaultPreset.elev;
   render();
  }

  function zoomBy(delta){
   api.dist = T.MathUtils.clamp(api.dist + delta, 90, 480);
   render();
  }

  function moveStep(dirIdx){
   if(api.mode !== 0) return;
   const a = yaw + [Math.PI / 2, 0, Math.PI, -Math.PI / 2][dirIdx];
   const nx = eye.x - 22 * Math.sin(a);
   const nz = eye.z - 22 * Math.cos(a);
   if(Math.abs(nx) < 395 && nz < 285 && nz > -195 && (Math.abs(nx) > 158 || Math.abs(nz) > 78)){
    eye.set(nx, 163, nz);
    render();
   }
  }

  // Fare + Dokunma (tek parmak dondur, iki parmak yakinlastir) + Tekerlek (render duzeltildi!)
  const pointers = new Map();
  let lastPinch = null;

  canvas.addEventListener('pointerdown', e => {
   pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
   try{ canvas.setPointerCapture(e.pointerId); }catch(_){}
   if(pointers.size === 2){
    activeDrag = null;
    const pts = Array.from(pointers.values());
    lastPinch = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    return;
   }
   if(measureMode && api.mode !== 0){
    pickMeasurePoint(e.clientX, e.clientY);
    return;
   }
   if(api.mode !== 0){
    const picked = api.yuz.enabled()?null:hitDraggable(e.clientX, e.clientY);
    if(picked){
     const plane = makeDragPlane(picked.entry.cfg, picked.hit.point);
     const worldPt = new T.Vector3();
     raycaster.ray.intersectPlane(plane, worldPt);
     activeDrag = {
      pointerId: e.pointerId,
      entry: picked.entry,
      plane,
      startScreen: { x: e.clientX, y: e.clientY },
      startWorld: worldPt.clone(),
      lastWorld: worldPt.clone(),
      moved: false
     };
     canvas.style.cursor = 'grabbing';
     if(typeof picked.entry.cfg.onDragStart === 'function'){
      picked.entry.cfg.onDragStart(worldPt, picked.hit);
     }
    }
   }
  });

  function dropPointer(e){
   if(activeDrag && activeDrag.pointerId === e.pointerId){
    const d = activeDrag;
    activeDrag = null;
    canvas.style.cursor = 'grab';
    if(!d.moved && typeof d.entry.cfg.onClick === 'function'){
     d.entry.cfg.onClick(d.lastWorld);
    }else if(typeof d.entry.cfg.onDragEnd === 'function'){
     d.entry.cfg.onDragEnd(d.lastWorld);
    }
   }
   pointers.delete(e.pointerId);
   if(pointers.size < 2) lastPinch = null;
  }
  canvas.addEventListener('pointerup', dropPointer);
  canvas.addEventListener('pointercancel', dropPointer);
  canvas.addEventListener('lostpointercapture', dropPointer);

  canvas.addEventListener('pointermove', e => {
   if(!pointers.has(e.pointerId)){
    // Hover imleci: suruklenebilir parca uzerinde 'move' imleci goster
    if(api.mode !== 0 && draggables.length){
     const h = hitDraggable(e.clientX, e.clientY);
     canvas.style.cursor = h ? (h.entry.cfg.cursor || 'move') : 'grab';
    }
    return;
   }

   if(activeDrag && activeDrag.pointerId === e.pointerId){
    const distPx = Math.hypot(e.clientX - activeDrag.startScreen.x, e.clientY - activeDrag.startScreen.y);
    if(distPx > 4) activeDrag.moved = true;
    pointerToRay(e.clientX, e.clientY);
    const worldPt = new T.Vector3();
    if(raycaster.ray.intersectPlane(activeDrag.plane, worldPt)){
     const delta = worldPt.clone().sub(activeDrag.lastWorld);
     activeDrag.lastWorld.copy(worldPt);
     if(typeof activeDrag.entry.cfg.onDrag === 'function'){
      activeDrag.entry.cfg.onDrag(worldPt, delta, activeDrag.startWorld);
     }
    }
    return;
   }

   const prev = pointers.get(e.pointerId);
   const dx = (e.clientX - prev.x) * 0.008;
   const dy = (e.clientY - prev.y) * 0.008;
   pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

   if(pointers.size === 2){
    const pts = Array.from(pointers.values());
    const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if(lastPinch !== null){
     zoomBy((lastPinch - d) * 0.7);
    }
    lastPinch = d;
    return;
   }

   if(api.mode === 1){
    api.angle -= dx;
    api.elev = T.MathUtils.clamp(api.elev + dy, 0.06, 1.44);
    render();
   }else if(api.mode === 0){
    yaw -= dx;
    pitch = T.MathUtils.clamp(pitch - dy, -1.35, 1.15);
    render();
   }
  });

  canvas.addEventListener('wheel', e => {
   if(api.mode === 1 || api.mode === 2){
    e.preventDefault();
    zoomBy(e.deltaY * 0.25);
   }
  }, { passive: false });

  function onKey(e){
   if(e.target && e.target.matches('input,select,textarea')) return;
   try{ if(localStorage.getItem('talas.shortcuts.1') === '0') return; }catch(_){}
   const k = e.key.toLowerCase();
   if(k === 'r'){ e.preventDefault(); resetCamera(); return; }
   if(k === 'escape' && measureMode){ e.preventDefault(); clearMeasure(); return; }
   const map = { a: 0, arrowleft: 0, w: 1, arrowup: 1, s: 2, arrowdown: 2, d: 3, arrowright: 3 };
   if(k in map && api.mode === 0){
    e.preventDefault();
    moveStep(map[k]);
   }
  }
  window.addEventListener('keydown', onKey);

  api.ready = true;
  api.webgl = true;
  api.scene = scene;
  api.cam = cam;
  api.renderer = renderer;
  api.stage = stage;
  api.mats = mats;
  api.target = target;
  api.render = render;
  api.clearStage = clearStage;
  api.setMode = setMode;
  api.focus = focus;
  api.zoomBy = zoomBy;
  api.moveStep = moveStep;
  api.box = addBox;
  api.cyl = addCyl;
  api.line = addLine;
  api.dimArrow = addDimArrow;
  api.makeDraggable = makeDraggable;
  api.burstSawdust = burstSawdust;
  api.pulseSnap = pulseSnap;
  api.animateSawPass = animateSawPass;
  api.setXRay = setXRay;
  api.isXRay = () => xrayOn;
  api.setMeasureMode = setMeasureMode;
  api.clearMeasure = clearMeasure;
  api.isMeasureMode = () => measureMode;
  api.resetCamera = resetCamera;
  let backdropMode = 'studio';
  let scandiRoom = null;

  function buildScandinavianWorkshop3D(){
   const grp = new T.Group();
   grp.name = 'scandi_workshop_room';
   const backWall = new T.Group();
   const leftWall = new T.Group();
   const rightWall = new T.Group();
   const ceilingBeams = new T.Group();
   grp.add(backWall, leftWall, rightWall, ceilingBeams);
   grp.userData.cutaway = { backWall, leftWall, rightWall, ceilingBeams };

   const wallMat = new T.MeshStandardMaterial({ color: 0xeee8dc, roughness: 0.94, metalness: 0.01 });
   // Yumuşak İskandinav mat beton / açık taş zemin dokusu (Z-fighting sıfır, yüksek okunabilirlik)
   const fc = document.createElement('canvas');
   fc.width = 512; fc.height = 512;
   const fg = fc.getContext('2d');
   fg.fillStyle = '#ddd6c8';
   fg.fillRect(0, 0, 512, 512);
   for(let i = 0; i < 1800; i++){
    const sx = (i * 97) % 512, sy = (i * 193) % 512;
    fg.fillStyle = i % 2 ? 'rgba(255,252,245,0.22)' : 'rgba(140,130,115,0.09)';
    fg.fillRect(sx, sy, 3, 3);
   }
   fg.strokeStyle = 'rgba(130, 122, 108, 0.14)';
   fg.lineWidth = 2;
   for(let p = 0; p <= 512; p += 128){
    fg.beginPath(); fg.moveTo(p, 0); fg.lineTo(p, 512); fg.stroke();
    fg.beginPath(); fg.moveTo(0, p); fg.lineTo(512, p); fg.stroke();
   }
   const floorTex = new T.CanvasTexture(fc);
   floorTex.colorSpace = T.SRGBColorSpace;
   floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping;
   floorTex.repeat.set(6, 6);
   floorTex.anisotropy = maxAniso;
   const floorMat = new T.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.92,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2
   });
   const beamMat = new T.MeshStandardMaterial({ color: 0x262c29, roughness: 0.58, metalness: 0.35 });
   const glassMat = new T.MeshBasicMaterial({ color: 0xf7f9f4 });

   function rmBox(x, y, z, w, h, d, mat, parent, rz){
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if(rz) m.rotation.z = rz;
    m.receiveShadow = true;
    (parent || grp).add(m);
    return m;
   }

   // Geniş sıcak mat taş atölye zemini (üst yüzeyi y = -0.25 — mobilya ayaklarıyla çakışmaz)
   rmBox(0, -2.25, 0, 960, 4, 960, floorMat, grp);

   // Arka duvar (krem sıcak sıva) + kolonlar + raflar + konsol + keresteler (kamera arkaya geçince otomatik gizlenir)
   rmBox(0, 190, -340, 860, 380, 10, wallMat, backWall);
   [-280, 0, 280].forEach(x => {
    rmBox(x, 190, -330, 12, 380, 12, beamMat, backWall);
   });
   rmBox(-40, 185, -322, 210, 5, 28, mats.oak, backWall);
   rmBox(-40, 230, -322, 210, 5, 28, mats.oak, backWall);
   rmBox(-100, 198, -322, 55, 20, 18, mats.birch, backWall);
   rmBox(-10, 195, -322, 42, 14, 16, mats.dark, backWall);
   rmBox(42, 240, -322, 68, 15, 18, mats.pine, backWall);
   rmBox(-40, 82, -308, 220, 6, 52, mats.oak, backWall);
   rmBox(-142, 40, -308, 8, 80, 48, beamMat, backWall);
   rmBox(62, 40, -308, 8, 80, 48, beamMat, backWall);
   rmBox(250, 95, -322, 14, 190, 5, mats.pine, backWall, 0.08);
   rmBox(272, 105, -320, 16, 210, 5, mats.oak, backWall, 0.06);
   rmBox(295, 90, -321, 13, 180, 5, mats.dark, backWall, 0.05);
   rmBox(316, 100, -322, 15, 200, 5, mats.birch, backWall, 0.07);

   // Sağ duvar (kamera sağa geçince otomatik gizlenir)
   rmBox(420, 190, 0, 10, 380, 860, wallMat, rightWall);

   // Sol duvar (gün ışığı pencereli — kamera sola geçince otomatik gizlenir, çakışmasız cam ve kayıtlar)
   rmBox(-420, 32, 0, 10, 64, 860, wallMat, leftWall);
   rmBox(-420, 355, 0, 10, 50, 860, wallMat, leftWall);
   rmBox(-420, 192, -315, 10, 260, 220, wallMat, leftWall);
   rmBox(-420, 192, 315, 10, 260, 220, wallMat, leftWall);
   rmBox(-424, 192, 0, 2, 260, 410, glassMat, leftWall);
   for(let z = -180; z <= 180; z += 60) rmBox(-414, 192, z, 5, 258, 4, beamMat, leftWall);
   for(let y = 95; y <= 290; y += 65) rmBox(-414, y, 0, 5, 4, 408, beamMat, leftWall);

   // Siyah çelik tavan kirişleri (yüksek tavan y=378 + üst bakışta/yüksek açıda otomatik gizlenir!)
   rmBox(0, 378, -330, 840, 12, 12, beamMat, ceilingBeams);
   rmBox(0, 378, -120, 840, 10, 10, beamMat, ceilingBeams);

   // Sıcak gün ışığı dolgu ışığı (sol pencereden içeri doğru)
   const sun = new T.DirectionalLight(0xfff6e5, 0.65);
   sun.position.set(-280, 220, 40);
   grp.add(sun);

   return grp;
  }

  api.setBackdropMode = mode => {
   backdropMode = mode === 'workshop' ? 'workshop' : 'studio';
   if(backdropMode === 'workshop'){
    if(!scandiRoom){
     scandiRoom = buildScandinavianWorkshop3D();
     scene.add(scandiRoom);
    }
    scandiRoom.visible = true;
    scene.background = new T.Color(0xeae3d5);
    if(scene.fog) scene.fog = new T.Fog(0xeae3d5, 680, 1350);
   }else{
    if(scandiRoom) scandiRoom.visible = false;
    scene.background = new T.Color(0x19201c);
    if(scene.fog) scene.fog = new T.Fog(0x19201c, 420, 960);
   }
   render();
  };
  api.getBackdropMode = () => backdropMode;
  api.setWoodOverride = name => { woodOverride = (name && mats[name]) ? name : null; };
  api.getWoodOverride = () => woodOverride;
  api.dispose = () => {
   if(fxRaf) cancelAnimationFrame(fxRaf);
   window.removeEventListener('keydown', onKey);
   ro.disconnect();
   clearMeasure();
   clearStage();
   api.yuz.dispose();
   renderer.dispose();
   canvas.remove();
   calloutLayer.remove();
  };

  resize();
  return api;
 }

 return { create };
})();
