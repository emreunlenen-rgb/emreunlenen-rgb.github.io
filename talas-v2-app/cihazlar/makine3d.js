window.TALAS = window.TALAS || {};

// TALAŞ V2 · 108 Cihaz İçin Prosedürel 3B Makine Stüdyosu Motoru
// Tüm 54 cihaz türünü (Bosch GTS 254 hero + 9 simülasyon profili) tek Three.js sahnesinde canlandırır.
// WebGL kapalıysa otomatik 2B teknik çizim / ürün kartı yedeği gösterir.
window.TALAS.makine3d = (function(){
 'use strict';

 const PROFILES = {
  rotary_blade_feed:    { label: 'Dairesel Bıçak Kesim Simülasyonu', verb: 'Kesimi Başlat', speed: 18 },
  continuous_band_feed: { label: 'Sürekli Şerit / Bant Hareketi', verb: 'Çalıştır ve İzle', speed: 14 },
  reciprocating_stroke: { label: 'İleri-Geri Strok Kesimi', verb: 'Çalıştır ve İzle', speed: 22 },
  high_speed_spindle:   { label: 'Yüksek Devirli Mil ve Dalma', verb: 'Çalıştır ve İzle', speed: 26 },
  rotary_drum_feed:     { label: 'Bıçak Tamburu ve Besleme', verb: 'Çalıştır ve İzle', speed: 18 },
  orbital_surface:      { label: 'Yörüngesel Yüzey Zımparalama', verb: 'Çalıştır ve İzle', speed: 20 },
  airflow_pneumatic:    { label: 'Hava Akışı ve Basınç Döngüsü', verb: 'Sistemi Çalıştır', speed: 16 },
  fastener_impulse:     { label: 'Emniyetli Sabitleme Döngüsü', verb: 'Döngüyü İzle', speed: 12 },
  precision_instrument: { label: 'Hassas Ölçüm / El Aleti Hareketi', verb: 'Hareketi Göster', speed: 8 }
 };

 function create(container, product, opts){
  const o = opts || {};
  const profKey = product.simulationProfile || 'precision_instrument';
  const prof = PROFILES[profKey] || PROFILES.precision_instrument;
  const pal = product.palette || { primary: '#005691', secondary: '#222629', accent: '#C8232C' };

  let disposed = false;
  let running = false;
  let xray = false;
  let animId = 0;
  let phaseT = 0;
  let highlightPart = null;

  // WebGL desteği kontrolü
  let renderer = null;
  try{
   if(window.THREE){
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
   }
  }catch(_){ renderer = null; }

  if(!renderer){
   const imgSrc = o.imageSrc || ('kilavuzlar/assets/images/cards/' + product.slug + '.svg');
   container.innerHTML =
    '<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;background:#161d19;color:#f4f0e8;text-align:center;gap:12px">' +
     '<img src="' + imgSrc + '" alt="' + product.fullName + '" style="max-width:340px;max-height:240px;object-fit:contain;border-radius:10px;background:#202a24;padding:12px">' +
     '<strong style="font-size:16px">' + product.fullName + ' · 2B Teknik Görünüm (WebGL Kapalı)</strong>' +
     '<span style="font-size:13px;color:#b8c7be">' + prof.label + ' · Parçaları sağ panelden inceleyebilirsin.</span>' +
    '</div>';
   return {
    setRunning: r => { running = !!r; if(o.onProgress) o.onProgress(running ? 100 : 0, running); },
    isRunning: () => running,
    setXRay: x => { xray = !!x; },
    isXRay: () => xray,
    highlightPart: id => { highlightPart = id; },
    resetCamera: () => {},
    dispose: () => { disposed = true; }
   };
  }

  container.innerHTML = '';
  const w = Math.max(320, container.clientWidth || 640);
  const h = Math.max(280, container.clientHeight || 420);
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.setClearColor(0x161c18, 1);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 200);

  // Aydınlatma
  scene.add(new THREE.AmbientLight(0xf6f1e6, 0.72));
  const dir = new THREE.DirectionalLight(0xfff7e8, 0.95);
  dir.position.set(6, 11, 8);
  dir.castShadow = true;
  scene.add(dir);
  const rim = new THREE.DirectionalLight(0xd5a15f, 0.35);
  rim.position.set(-7, 5, -6);
  scene.add(rim);

  // Atölye zemini + ızgara
  const floor = new THREE.Mesh(
   new THREE.PlaneGeometry(24, 24),
   new THREE.MeshStandardMaterial({ color: 0x1e2621, roughness: 0.92 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(16, 16, 0x3b4840, 0x26302a);
  grid.position.y = 0.005;
  scene.add(grid);

  // Ortak materyaller (marka paletine sadık)
  const matPrimary   = new THREE.MeshStandardMaterial({ color: pal.primary, roughness: 0.42, metalness: 0.18 });
  const matSecondary = new THREE.MeshStandardMaterial({ color: pal.secondary, roughness: 0.55, metalness: 0.25 });
  const matAccent    = new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.35, metalness: 0.12 });
  const matMetal     = new THREE.MeshStandardMaterial({ color: 0xcfd6da, roughness: 0.28, metalness: 0.78 });
  const matSteel     = new THREE.MeshStandardMaterial({ color: 0x8d999e, roughness: 0.36, metalness: 0.65 });
  const matGuard     = new THREE.MeshStandardMaterial({ color: 0x99d6ea, transparent: true, opacity: 0.42, roughness: 0.15 });
  const matWood      = new THREE.MeshStandardMaterial({ color: 0xd9a86c, roughness: 0.72 });
  const allMats = [matPrimary, matSecondary, matAccent, matMetal, matSteel];

  const root = new THREE.Group();
  scene.add(root);

  const partMeshes = {};
  const animated = { spinners: [], sliders: [], pistons: [], woodPiece: null };

  function addBox(gw, gh, gd, mat, x, y, z, partId){
   const m = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), mat);
   m.position.set(x, y, z);
   m.castShadow = true; m.receiveShadow = true;
   root.add(m);
   if(partId) partMeshes[partId] = m;
   return m;
  }
  function addCyl(rt, rb, ch, mat, x, y, z, rx, rz, partId){
   const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, ch, 28), mat);
   m.position.set(x, y, z);
   if(rx) m.rotation.x = rx;
   if(rz) m.rotation.z = rz;
   m.castShadow = true; m.receiveShadow = true;
   root.add(m);
   if(partId) partMeshes[partId] = m;
   return m;
  }

  // Arketip bazlı 3B makine inşası
  if(profKey === 'rotary_blade_feed'){
   // Tezgâh Testeresi / Gönye / Daire Testere (Bosch GTS 254 referans silueti)
   addBox(2.6, 1.4, 2.2, matSecondary, 0, 0.7, 0, 'stand');
   addBox(2.1, 0.9, 1.8, matPrimary, 0, 1.65, 0, 'motor');
   addBox(3.4, 0.14, 2.7, matMetal, 0, 2.15, 0, 'table');
   addBox(0.14, 0.28, 2.74, matSteel, 0.85, 2.36, 0, 'fence');
   addBox(0.32, 0.24, 0.12, matAccent, -1.05, 1.75, 0.96, 'switch');
   addCyl(0.22, 0.22, 0.12, matSecondary, 0, 1.55, 0.96, Math.PI / 2, 0, 'wheel');
   const blade = addCyl(0.62, 0.62, 0.04, matMetal, 0, 2.18, 0, 0, Math.PI / 2, 'blade');
   animated.spinners.push({ mesh: blade, axis: 'x' });
   addBox(0.03, 0.52, 0.22, matSteel, 0, 2.48, -0.52, 'riving');
   addBox(0.24, 0.34, 1.1, matGuard, 0, 2.58, 0.05, 'guard');
   addCyl(0.16, 0.16, 0.45, matSecondary, 0, 1.45, -1.15, Math.PI / 2, 0, 'dust');
   animated.woodPiece = addBox(0.7, 0.12, 1.5, matWood, 0.42, 2.28, 1.15, 'workpiece');
  }else if(profKey === 'continuous_band_feed'){
   // Şerit Testere / Bant Zımpara
   addBox(1.8, 0.24, 1.5, matSecondary, 0, 0.12, 0, 'stand');
   addBox(0.55, 3.3, 0.65, matPrimary, -0.6, 1.75, 0, 'motor');
   addBox(1.7, 0.14, 1.6, matMetal, 0.25, 1.65, 0, 'table');
   const wTop = addCyl(0.42, 0.42, 0.16, matAccent, -0.1, 3.05, 0.12, Math.PI / 2, 0, 'blade');
   const wBot = addCyl(0.42, 0.42, 0.16, matAccent, -0.1, 0.72, 0.12, Math.PI / 2, 0, 'wheel');
   animated.spinners.push({ mesh: wTop, axis: 'z' }, { mesh: wBot, axis: 'z' });
   addBox(0.03, 2.35, 0.06, matMetal, 0.3, 1.88, 0.12, 'riving');
   addBox(0.28, 0.36, 0.3, matGuard, 0.3, 2.12, 0.12, 'guard');
   addBox(0.22, 0.16, 0.12, matAccent, -0.6, 1.85, 0.36, 'switch');
   animated.woodPiece = addBox(0.6, 0.14, 1.1, matWood, 0.35, 1.79, 0.65, 'workpiece');
  }else if(profKey === 'high_speed_spindle'){
   // Freze / Sütunlu Matkap / Vidalama
   addBox(1.9, 0.18, 1.8, matSecondary, 0, 0.09, 0, 'table');
   addCyl(0.09, 0.09, 2.2, matMetal, -0.65, 1.2, 0, 0, 0, 'stand');
   addCyl(0.09, 0.09, 2.2, matMetal, 0.65, 1.2, 0, 0, 0, 'fence');
   const head = addCyl(0.52, 0.48, 1.05, matPrimary, 0, 1.72, 0, 0, 0, 'motor');
   const bit = addCyl(0.12, 0.08, 0.75, matMetal, 0, 0.92, 0, 0, 0, 'blade');
   animated.spinners.push({ mesh: bit, axis: 'y' });
   animated.pistons.push({ mesh: head, baseY: 1.72, amp: 0.24 }, { mesh: bit, baseY: 0.92, amp: 0.24 });
   addBox(0.24, 0.16, 0.16, matAccent, 0.48, 1.88, 0.35, 'switch');
   addBox(0.32, 0.22, 0.32, matGuard, 0, 0.65, 0.15, 'guard');
   animated.woodPiece = addBox(1.5, 0.16, 0.9, matWood, 0, 0.26, 0, 'workpiece');
  }else if(profKey === 'rotary_drum_feed'){
   // Planya / Kalınlık / Torna
   addBox(3.4, 1.2, 1.5, matSecondary, 0, 0.6, 0, 'stand');
   addBox(3.6, 0.16, 1.4, matMetal, 0, 1.28, 0, 'table');
   addBox(1.2, 0.82, 1.56, matPrimary, 0, 1.76, 0, 'motor');
   const drum = addCyl(0.24, 0.24, 1.32, matMetal, 0, 1.58, 0, Math.PI / 2, 0, 'blade');
   animated.spinners.push({ mesh: drum, axis: 'z' });
   addBox(0.95, 0.14, 1.25, matGuard, 0, 1.88, 0.18, 'guard');
   addBox(0.26, 0.22, 0.12, matAccent, -0.8, 1.58, 0.82, 'switch');
   animated.woodPiece = addBox(1.9, 0.16, 0.72, matWood, -0.95, 1.44, 0, 'workpiece');
  }else if(profKey === 'orbital_surface'){
   // Zımpara Makineleri
   addBox(2.4, 0.18, 1.6, matWood, 0, 0.09, 0, 'workpiece');
   const pad = addCyl(0.62, 0.62, 0.12, matSecondary, 0, 0.26, 0, 0, 0, 'blade');
   const body = addCyl(0.46, 0.56, 0.82, matPrimary, 0, 0.72, 0, 0, 0, 'motor');
   addCyl(0.22, 0.22, 0.65, matSecondary, 0.65, 0.55, 0, 0, Math.PI / 2, 'dust');
   addBox(0.22, 0.16, 0.16, matAccent, 0, 1.15, 0.2, 'switch');
   animated.spinners.push({ mesh: pad, axis: 'y' });
   animated.sliders.push({ mesh: body, baseX: 0, amp: 0.42 }, { mesh: pad, baseX: 0, amp: 0.42 });
  }else if(profKey === 'airflow_pneumatic'){
   // Talaş Emiş / Süpürge / Kompresör
   addBox(1.8, 0.16, 1.8, matSecondary, 0, 0.08, 0, 'stand');
   addCyl(0.75, 0.72, 1.45, matPrimary, 0, 0.88, 0, 0, 0, 'motor');
   const fan = addCyl(0.62, 0.62, 0.35, matMetal, 0, 1.78, 0, 0, 0, 'blade');
   addCyl(0.55, 0.55, 0.95, matGuard, 0, 2.42, 0, 0, 0, 'dust');
   addBox(0.24, 0.22, 0.14, matAccent, 0, 1.25, 0.78, 'switch');
   animated.spinners.push({ mesh: fan, axis: 'y' });
  }else{
   // Hassas Ölçüm / Sabitleme / El Aleti / Strok Kesim
   addBox(2.2, 0.16, 1.3, matWood, 0, 0.08, 0, 'workpiece');
   const body = addBox(1.6, 0.55, 0.48, matPrimary, 0, 0.68, 0, 'motor');
   const tool = addBox(0.14, 0.55, 0.08, matMetal, 0.65, 0.45, 0, 'blade');
   addBox(0.26, 0.18, 0.14, matAccent, -0.35, 0.98, 0, 'switch');
   addBox(0.45, 0.16, 0.54, matSecondary, -0.55, 0.38, 0, 'guard');
   animated.sliders.push({ mesh: body, baseX: 0, amp: 0.45 });
   animated.pistons.push({ mesh: tool, baseY: 0.45, amp: 0.18 });
  }

  // Orbit kamera kontrolleri
  let yaw = 0.72, pitch = 0.48, radius = 6.2;
  let dragging = false, lx = 0, ly = 0;

  function updateCam(){
   const cx = Math.sin(yaw) * Math.cos(pitch) * radius;
   const cy = Math.max(0.6, Math.sin(pitch) * radius + 1.1);
   const cz = Math.cos(yaw) * Math.cos(pitch) * radius;
   camera.position.set(cx, cy, cz);
   camera.lookAt(0, 1.25, 0);
  }
  updateCam();

  const dom = renderer.domElement;
  dom.style.cursor = 'grab';
  dom.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; dom.style.cursor = 'grabbing'; });
  window.addEventListener('pointerup', () => { dragging = false; dom.style.cursor = 'grab'; });
  window.addEventListener('pointermove', e => {
   if(!dragging || disposed) return;
   yaw -= (e.clientX - lx) * 0.008;
   pitch = Math.max(0.12, Math.min(1.25, pitch + (e.clientY - ly) * 0.006));
   lx = e.clientX; ly = e.clientY;
   updateCam();
  });
  dom.addEventListener('wheel', e => {
   e.preventDefault();
   radius = Math.max(3.2, Math.min(11.5, radius + e.deltaY * 0.004));
   updateCam();
  }, { passive: false });

  function applyHighlight(){
   Object.keys(partMeshes).forEach(k => {
    const m = partMeshes[k];
    if(!m || !m.material || !m.material.emissive) return;
    if(highlightPart && k === highlightPart){
     m.material.emissive.setHex(0x8a5b1e);
    }else{
     m.material.emissive.setHex(0x000000);
    }
   });
  }

  let lastTs = 0;
  function loop(ts){
   if(disposed) return;
   animId = requestAnimationFrame(loop);
   const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
   lastTs = ts;

   if(running){
    phaseT += dt;
    const norm = Math.min(1, (phaseT % 4.8) / 4.8);
    animated.spinners.forEach(s => { s.mesh.rotation[s.axis] += dt * prof.speed; });
    animated.pistons.forEach(p => { p.mesh.position.y = p.baseY + Math.sin(phaseT * 9) * p.amp; });
    animated.sliders.forEach(s => { s.mesh.position.x = s.baseX + Math.sin(phaseT * 3.2) * s.amp; });
    if(animated.woodPiece){
     if(profKey === 'rotary_drum_feed'){
      animated.woodPiece.position.x = -0.95 + norm * 1.9;
     }else if(profKey === 'rotary_blade_feed' || profKey === 'continuous_band_feed'){
      animated.woodPiece.position.z = 1.15 - norm * 2.1;
     }
    }
    if(o.onProgress) o.onProgress(Math.round(norm * 100), true);
   }else{
    if(!dragging) yaw += dt * 0.12;
    updateCam();
   }
   renderer.render(scene, camera);
  }
  animId = requestAnimationFrame(loop);

  return {
   setRunning: r => {
    running = !!r;
    if(running && window.TALAS && window.TALAS.ses) window.TALAS.ses.play('cut');
    if(!running && o.onProgress) o.onProgress(0, false);
   },
   isRunning: () => running,
   setXRay: x => {
    xray = !!x;
    allMats.forEach(m => { m.transparent = xray; m.opacity = xray ? 0.38 : 1; m.needsUpdate = true; });
   },
   isXRay: () => xray,
   highlightPart: id => { highlightPart = id; applyHighlight(); },
   resetCamera: () => { yaw = 0.72; pitch = 0.48; radius = 6.2; updateCam(); },
   dispose: () => {
    disposed = true;
    cancelAnimationFrame(animId);
    try{ renderer.dispose(); }catch(_){}
   }
  };
 }

 return { create, PROFILES };
})();
