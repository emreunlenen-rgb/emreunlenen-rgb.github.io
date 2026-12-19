window.TALAS = window.TALAS || {};

window.TALAS.sahne3d = (function(){
 const T = window.THREE;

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

  function drawFallback(){
   if(!fallbackCanvas) return;
   const w = Math.max(240, container.clientWidth || 480);
   const h = Math.max(200, container.clientHeight || 300);
   if(fallbackCanvas.width !== w || fallbackCanvas.height !== h){
    fallbackCanvas.width = w; fallbackCanvas.height = h;
   }
   const g = fallbackCanvas.getContext('2d');
   g.fillStyle = '#26332c';
   g.fillRect(0, 0, w, h);
   g.strokeStyle = '#7b8c80';
   g.strokeRect(14, 14, w - 28, h - 28);
   g.fillStyle = '#f5eedc';
   g.font = 'bold 14px monospace';
   g.fillText('TALAŞ 3D Tezgâh (2D Yedek Görünüm)', 26, 40);
   g.font = '13px system-ui';
   const lines = String(fallbackText || 'Sahne hazır.').split('\n');
   lines.forEach((ln, idx) => g.fillText(ln, 26, 68 + idx * 20));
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
   api.setFallbackInfo = text => { fallbackText = text; drawFallback(); };
   api.render = () => { drawFallback(); updateCalloutPositions(null); };
   const ro = new ResizeObserver(() => { drawFallback(); updateCalloutPositions(null); });
   ro.observe(container);
   api.dispose = () => { ro.disconnect(); fallbackCanvas.remove(); calloutLayer.remove(); };
   drawFallback();
   return api;
  }

  const scene = new T.Scene();
  scene.background = new T.Color(0x212a2f);
  const cam = new T.PerspectiveCamera(44, 1, 0.5, 4500);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'stage-canvas';
  container.prepend(canvas);

  function makeGrain(color, streakDark, streakLight){
   const a = document.createElement('canvas');
   a.width = 512; a.height = 256;
   const g = a.getContext('2d');
   g.fillStyle = color;
   g.fillRect(0, 0, 512, 256);
   let seed = 1337;
   const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
   for(let i = 0; i < 900; i++){
    const y = rnd() * 256;
    g.strokeStyle = i % 2 ? (streakDark || '#401d0b28') : (streakLight || '#fff6d61e');
    g.lineWidth = 0.6 + rnd() * 1.8;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(170, y + Math.sin(y / 11) * 10, 320, y - 8, 512, y + 3);
    g.stroke();
   }
   const tex = new T.CanvasTexture(a);
   tex.colorSpace = T.SRGBColorSpace;
   return new T.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.03 });
  }

  // Yuksek kontrastli mat kesim mati dokusu (soguk antrasit/arduvaz + ince mm izgarasi — ahsap parcalar net secilir!)
  function makeCuttingMat(){
   const a = document.createElement('canvas');
   a.width = 1024; a.height = 512;
   const g = a.getContext('2d');
   g.fillStyle = '#243137';
   g.fillRect(0, 0, 1024, 512);
   // Ince 1 cm izgara
   g.strokeStyle = 'rgba(130, 175, 180, 0.14)';
   g.lineWidth = 1;
   for(let x = 0; x <= 1024; x += 16){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
   for(let y = 0; y <= 512; y += 16){ g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
   // Kalin 5 cm ana izgara
   g.strokeStyle = 'rgba(155, 205, 205, 0.28)';
   g.lineWidth = 1.5;
   for(let x = 0; x <= 1024; x += 80){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
   for(let y = 0; y <= 512; y += 80){ g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
   // Dis cerceve cizgisi
   g.strokeStyle = 'rgba(200, 225, 225, 0.42)';
   g.lineWidth = 3;
   g.strokeRect(10, 10, 1004, 492);
   const tex = new T.CanvasTexture(a);
   tex.colorSpace = T.SRGBColorSpace;
   return new T.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.04 });
  }

  // Kesilen uc damari (End-Grain) prosedurel dokusu — kesim yuzeylerini ve kavela uclarini belirginlestirir
  function makeEndGrain(baseCol){
   const a = document.createElement('canvas');
   a.width = 256; a.height = 256;
   const g = a.getContext('2d');
   g.fillStyle = baseCol || '#a8703b';
   g.fillRect(0, 0, 256, 256);
   g.strokeStyle = 'rgba(42, 18, 6, 0.34)';
   for(let r = 14; r < 240; r += 16){
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(128, 250, r, Math.PI, Math.PI * 2);
    g.stroke();
   }
   const tex = new T.CanvasTexture(a);
   tex.colorSpace = T.SRGBColorSpace;
   return new T.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.02 });
  }

  const mats = {
   pine: makeGrain('#f0c684'),
   oak: makeGrain('#d99b52'),
   dark: makeGrain('#875034'),
   birch: makeGrain('#f5dfb4'),
   endGrain: makeEndGrain('#b07842'),
   endGrainDark: makeEndGrain('#5d3420'),
   edgeLine: new T.LineBasicMaterial({ color: 0x162127, transparent: true, opacity: 0.44 }),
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
   datum: new T.MeshStandardMaterial({ color: 0x2ea072, roughness: 0.42 })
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
   const mat = getMat(c);
   const bw = Math.max(0.05, w), bh = Math.max(0.05, h), bd = Math.max(0.05, d);
   const geo = new T.BoxGeometry(bw, bh, bd);
   const isStagePart = !!(parent && parent !== scene);
   let finalMat = mat;
   // Ahsap is parcalarinda kesilen uclara otomatik uc damari (end-grain) uygula!
   if(isStagePart && woodMatSet.has(mat) && Math.min(bw, bh, bd) >= 0.8){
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
   if(isStagePart && !mat.transparent && Math.max(bw, bh, bd) >= 2.2){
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

  // Isiklar
  scene.add(new T.HemisphereLight(0xfff8e6, 0xffd1a2, 1.45));
  const sun = new T.DirectionalLight(0xffedc8, 2.2);
  sun.position.set(-260, 410, 210);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -460, right: 460, top: 460, bottom: -460, far: 1200 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0003;
  scene.add(sun);

  // Atolye odasi (soguk mat zemin & arka plan — sicak ahsap parcalar goz yormadan one cikar)
  // Akilli duvar gizleme: kamera hangi tarafa donerse o duvar otomatik gizlenir, gorusu kesmez!
  addBox(0, -2, 0, 840, 4, 620, mats.floor);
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

  const stage = new T.Group();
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

  function burstSawdust(pos, count, colorHex){
   const n = Math.min(28, count || 18);
   const mat = getMat(colorHex || 0xf3cf8a);
   for(let i = 0; i < n; i++){
    const sz = 0.45 + Math.random() * 0.65;
    const m = new T.Mesh(new T.BoxGeometry(sz, sz * 0.45, sz * 0.8), mat);
    m.position.set(pos[0] + (Math.random() - 0.5) * 2, pos[1] + 1, pos[2] + (Math.random() - 0.5) * 4);
    fxGroup.add(m);
    fxParticles.push({
     mesh: m,
     vx: (Math.random() - 0.5) * 1.4,
     vy: 0.9 + Math.random() * 1.6,
     vz: (Math.random() - 0.5) * 1.4,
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

  function animateSawPass(x, y, z1, z2, angleDeg){
   const disc = new T.Mesh(new T.CylinderGeometry(7.2, 7.2, 0.35, 24), mats.steel);
   disc.rotation.z = Math.PI / 2;
   disc.rotation.y = ((angleDeg || 90) - 90) * Math.PI / 180;
   disc.position.set(x, y + 4.5, z1);
   fxGroup.add(disc);
   fxSweeps.push({ mesh: disc, z1, z2, t: 0 });
   burstSawdust([x, y + 1.5, (z1 + z2) / 2], 24);
   kickFx();
  }

  // 3D Iki Nokta Lazer Serit Metre (1 birim = 10 mm)
  let measureMode = false;
  let measurePoints = [];
  let measureCallout = null;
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
   obj.userData.dragCfg = cfg || {};
   draggables.push({ obj, cfg: cfg || {} });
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
   // Akilli duvar gizleme: kamera yan veya arka duvarin arkasına gecince duvarlari otomatik sakla
   const isTop = api.mode === 2;
   wallLeft.visible = !isTop && cam.position.x > -175;
   wallRight.visible = !isTop && cam.position.x < 175;
   wallBackGroup.visible = !isTop && cam.position.z > -115;
   renderer.render(scene, cam);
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
   draggables.length = 0;
   activeDrag = null;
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
    const picked = hitDraggable(e.clientX, e.clientY);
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
  api.setWoodOverride = name => { woodOverride = (name && mats[name]) ? name : null; };
  api.getWoodOverride = () => woodOverride;
  api.dispose = () => {
   if(fxRaf) cancelAnimationFrame(fxRaf);
   window.removeEventListener('keydown', onKey);
   ro.disconnect();
   clearMeasure();
   clearStage();
   renderer.dispose();
   canvas.remove();
   calloutLayer.remove();
  };

  resize();
  return api;
 }

 return { create };
})();
