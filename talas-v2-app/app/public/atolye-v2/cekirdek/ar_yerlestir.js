window.TALAS = window.TALAS || {};

// TALAŞ · 1:1 Gerçek Dünya AR (iOS Quick Look + Android Scene Viewer / WebXR) & Saf JS GLB Exporter
window.TALAS.arYerlestir = (function(){
 'use strict';

 const MODEL_VIEWER_SRC = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';
 let mvLoaded = false;

 function ensureModelViewer(){
  if(mvLoaded || (window.customElements && window.customElements.get('model-viewer'))){
   mvLoaded = true;
   return Promise.resolve();
  }
  return new Promise((resolve) => {
   const s = document.createElement('script');
   s.type = 'module';
   s.src = MODEL_VIEWER_SRC;
   s.onload = () => { mvLoaded = true; resolve(); };
   s.onerror = () => resolve();
   document.head.appendChild(s);
  });
 }

 // Three.js sahne grubunu item.dims (mm) üzerinden TAM 1:1 gerçek metre ölçeğinde binary glTF 2.0 (.glb) Blob'a dönüştürür
 function exportStageToGlbBlob(stageGroup, item){
  const T = window.THREE;
  if(!T || !stageGroup) return null;

  stageGroup.updateMatrixWorld(true);
  // Sadece gerçek katı mobilya parçalarının sınır kutusunu hesapla (yardımcı çizgi/okları hariç tut!)
  const box = new T.Box3();
  const solidMeshes = [];
  stageGroup.traverse(obj => {
   if(!obj.isMesh || !obj.visible || !obj.geometry) return;
   const posAttr = obj.geometry.attributes && obj.geometry.attributes.position;
   if(!posAttr || posAttr.count < 3) return;
   const matObj = Array.isArray(obj.material) ? obj.material[0] : obj.material;
   if(matObj && matObj.transparent && matObj.opacity < 0.15) return;
   box.expandByObject(obj);
   solidMeshes.push(obj);
  });
  if(box.isEmpty() || !solidMeshes.length) return null;
  const centerX = (box.min.x + box.max.x) * 0.5;
  const centerZ = (box.min.z + box.max.z) * 0.5;
  const minY = box.min.y;
  const sizeX = Math.max(0.001, box.max.x - box.min.x);
  const sizeY = Math.max(0.001, box.max.y - box.min.y);
  const sizeZ = Math.max(0.001, box.max.z - box.min.z);
  // Gerçek milimetrik ürün ölçülerine (item.dims.w/h/d mm -> metre) birebir 1:1 ölçekle!
  const scaleX = (item && item.dims && item.dims.w) ? (item.dims.w / 1000) / sizeX : 0.01;
  const scaleY = (item && item.dims && item.dims.h) ? (item.dims.h / 1000) / sizeY : 0.01;
  const scaleZ = (item && item.dims && item.dims.d) ? (item.dims.d / 1000) / sizeZ : 0.01;

  const meshes = [];
  const materials = [];
  const matKeyMap = {};
  const bufferChunks = [];
  const bufferViews = [];
  const accessors = [];
  let byteOffset = 0;

  function pushBuffer(typedArray, target){
   const raw = new Uint8Array(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
   const pad = (4 - (raw.byteLength % 4)) % 4;
   const padded = new Uint8Array(raw.byteLength + pad);
   padded.set(raw);
   const bvIndex = bufferViews.length;
   bufferViews.push({
    buffer: 0,
    byteOffset,
    byteLength: raw.byteLength,
    ...(target ? { target } : {})
   });
   bufferChunks.push(padded);
   byteOffset += padded.byteLength;
   return bvIndex;
  }

  const texColorCache = new WeakMap();
  function sampleMapColor(threeMat){
   if(!threeMat || !threeMat.map || !threeMat.map.image) return null;
   const img = threeMat.map.image;
   if(texColorCache.has(img)) return texColorCache.get(img);
   try{
    const c = document.createElement('canvas');
    c.width = 16; c.height = 16;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    let r = 0, g = 0, b = 0, n = 0;
    for(let i = 0; i < data.length; i += 4){
     r += data[i]; g += data[i+1]; b += data[i+2]; n++;
    }
    if(n > 0){
     const lin = {
      r: Math.pow((r / n) / 255, 2.2),
      g: Math.pow((g / n) / 255, 2.2),
      b: Math.pow((b / n) / 255, 2.2)
     };
     texColorCache.set(img, lin);
     return lin;
    }
   }catch(_){}
   return null;
  }

  function getMatIndex(threeMat){
   const base = (threeMat && threeMat.color) ? threeMat.color : { r: 0.72, g: 0.54, b: 0.34 };
   const texCol = sampleMapColor(threeMat);
   const col = texCol
    ? { r: base.r * texCol.r, g: base.g * texCol.g, b: base.b * texCol.b }
    : (base.r > 0.96 && base.g > 0.96 && base.b > 0.96 && threeMat && threeMat.map
       ? { r: 0.54, g: 0.31, b: 0.14 } : base);
   const rough = (threeMat && typeof threeMat.roughness === 'number') ? threeMat.roughness : 0.62;
   const metal = (threeMat && typeof threeMat.metalness === 'number') ? threeMat.metalness : 0.06;
   const key = col.r.toFixed(2) + '_' + col.g.toFixed(2) + '_' + col.b.toFixed(2) + '_' + rough.toFixed(2);
   if(key in matKeyMap) return matKeyMap[key];
   const idx = materials.length;
   materials.push({
    pbrMetallicRoughness: {
     baseColorFactor: [col.r, col.g, col.b, 1.0],
     metallicFactor: metal,
     roughnessFactor: rough
    }
   });
   matKeyMap[key] = idx;
   return idx;
  }

  const vTmp = new T.Vector3();
  const nTmp = new T.Vector3();
  const normMat = new T.Matrix3();

  stageGroup.traverse(obj => {
   if(!obj.isMesh || !obj.visible || !obj.geometry) return;
   const geo = obj.geometry;
   const posAttr = geo.attributes && geo.attributes.position;
   if(!posAttr || posAttr.count < 3) return;
   const matObj = Array.isArray(obj.material) ? obj.material[0] : obj.material;
   if(matObj && matObj.transparent && matObj.opacity < 0.15) return; // Görünmez grabZone'ları atla

   const mWorld = obj.matrixWorld;
   normMat.getNormalMatrix(mWorld);
   const count = posAttr.count;
   const posArr = new Float32Array(count * 3);
   const nrmArr = new Float32Array(count * 3);
   const nrmAttr = geo.attributes.normal;

   let minX = Infinity, minY2 = Infinity, minZ = Infinity;
   let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

   for(let i = 0; i < count; i++){
    vTmp.fromBufferAttribute(posAttr, i).applyMatrix4(mWorld);
    const px = (vTmp.x - centerX) * scaleX;
    const py = (vTmp.y - minY) * scaleY;
    const pz = (vTmp.z - centerZ) * scaleZ;
    posArr[i * 3] = px; posArr[i * 3 + 1] = py; posArr[i * 3 + 2] = pz;
    if(px < minX) minX = px; if(py < minY2) minY2 = py; if(pz < minZ) minZ = pz;
    if(px > maxX) maxX = px; if(py > maxY) maxY = py; if(pz > maxZ) maxZ = pz;

    if(nrmAttr){
     nTmp.fromBufferAttribute(nrmAttr, i).applyMatrix3(normMat).normalize();
     nrmArr[i * 3] = nTmp.x; nrmArr[i * 3 + 1] = nTmp.y; nrmArr[i * 3 + 2] = nTmp.z;
    }else{
     nrmArr[i * 3] = 0; nrmArr[i * 3 + 1] = 1; nrmArr[i * 3 + 2] = 0;
    }
   }

   const posBv = pushBuffer(posArr, 34962);
   const posAcc = accessors.length;
   accessors.push({
    bufferView: posBv, componentType: 5126, count, type: 'VEC3',
    min: [minX, minY2, minZ], max: [maxX, maxY, maxZ]
   });

   const nrmBv = pushBuffer(nrmArr, 34962);
   const nrmAcc = accessors.length;
   accessors.push({
    bufferView: nrmBv, componentType: 5126, count, type: 'VEC3'
   });

   const prim = {
    attributes: { POSITION: posAcc, NORMAL: nrmAcc },
    material: getMatIndex(matObj)
   };

   if(geo.index){
    const idxCount = geo.index.count;
    const idxArr = new Uint32Array(idxCount);
    for(let i = 0; i < idxCount; i++) idxArr[i] = geo.index.getX(i);
    const idxBv = pushBuffer(idxArr, 34963);
    const idxAcc = accessors.length;
    accessors.push({ bufferView: idxBv, componentType: 5125, count: idxCount, type: 'SCALAR' });
    prim.indices = idxAcc;
   }

   meshes.push({ primitives: [prim] });
  });

  if(!meshes.length) return null;

  const gltf = {
   asset: { version: '2.0', generator: 'TALAS 1:1 WebAR Exporter' },
   scene: 0,
   scenes: [{ nodes: meshes.map((_, i) => i) }],
   nodes: meshes.map((_, i) => ({ mesh: i })),
   meshes,
   materials,
   bufferViews,
   accessors,
   buffers: [{ byteLength: byteOffset }]
  };

  const jsonStr = JSON.stringify(gltf);
  const enc = new TextEncoder();
  const jsonRaw = enc.encode(jsonStr);
  const jsonPad = (4 - (jsonRaw.byteLength % 4)) % 4;
  const jsonChunkLen = jsonRaw.byteLength + jsonPad;

  const totalLen = 12 + 8 + jsonChunkLen + 8 + byteOffset;
  const out = new ArrayBuffer(totalLen);
  const dv = new DataView(out);
  const u8 = new Uint8Array(out);

  // GLB Header
  dv.setUint32(0, 0x46546C67, true); // 'glTF'
  dv.setUint32(4, 2, true);          // version 2
  dv.setUint32(8, totalLen, true);

  // JSON chunk
  dv.setUint32(12, jsonChunkLen, true);
  dv.setUint32(16, 0x4E4F534A, true); // 'JSON'
  u8.set(jsonRaw, 20);
  for(let i = 0; i < jsonPad; i++) u8[20 + jsonRaw.byteLength + i] = 0x20;

  // BIN chunk
  const binOff = 20 + jsonChunkLen;
  dv.setUint32(binOff, byteOffset, true);
  dv.setUint32(binOff + 4, 0x004E4942, true); // 'BIN\0'
  let p = binOff + 8;
  for(const ch of bufferChunks){
   u8.set(ch, p);
   p += ch.byteLength;
  }

  return new Blob([out], { type: 'model/gltf-binary' });
 }

 function openArModal(item, activeScene){
  if(!item || !activeScene || !activeScene.stage) return;
  const blob = exportStageToGlbBlob(activeScene.stage, item);
  if(!blob){
   alert('3B model henüz sahnede oluşmadı.');
   return;
  }
  const glbUrl = URL.createObjectURL(blob);
  const wM = (item.dims.w / 1000).toFixed(2);
  const dM = (item.dims.d / 1000).toFixed(2);
  const hM = (item.dims.h / 1000).toFixed(2);
  const mobileDeepLink = 'https://emreunlenen.com/talas/atolye-v2/index.html?ar=' + encodeURIComponent(item.id);
  const qrImgUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=8&data=' + encodeURIComponent(mobileDeepLink);

  let dlg = document.getElementById('talas-ar-dialog');
  if(!dlg){
   dlg = document.createElement('dialog');
   dlg.id = 'talas-ar-dialog';
   dlg.style.cssText = 'border:1px solid #d5a15f;border-radius:14px;background:#19201c;color:#f4f0e8;padding:18px;max-width:760px;width:94vw;max-height:92vh;overflow:auto';
   document.body.appendChild(dlg);
  }

  dlg.innerHTML =
   '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px">' +
    '<div>' +
     '<small style="color:#d5a15f;font-family:monospace">1:1 GERÇEK ÖLÇEK (' + wM + ' × ' + dM + ' × ' + hM + ' m) · WEBAR (iOS &amp; ANDROID)</small>' +
     '<h3 style="margin:2px 0 0;color:#fff">' + item.name + ' (' + item.dims.w + ' × ' + item.dims.d + ' × ' + item.dims.h + ' mm)</h3>' +
    '</div>' +
    '<button type="button" class="btn-dark" id="ar-close-btn">Kapat ×</button>' +
   '</div>' +
   '<div style="display:grid;grid-template-columns:1fr 220px;gap:14px;align-items:stretch">' +
    '<div style="background:#eae3d5;border-radius:10px;overflow:hidden;min-height:320px;position:relative">' +
     '<model-viewer id="talas-mv" src="' + glbUrl + '" alt="' + item.name + '" ar ar-modes="webxr scene-viewer quick-look" ar-scale="fixed" camera-controls auto-rotate shadow-intensity="1" style="width:100%;height:340px;background:#eae3d5">' +
      '<button slot="ar-button" style="position:absolute;bottom:14px;left:50%;transform:translateX(-50%);background:#222321;color:#f4f0e8;border:2px solid #d5a15f;border-radius:99px;padding:10px 18px;font-weight:700;cursor:pointer;white-space:nowrap">📱 Odanda Yerleştir (1:1 AR)</button>' +
     '</model-viewer>' +
    '</div>' +
    '<div style="background:#212924;border:1px solid #38463d;border-radius:10px;padding:12px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;gap:10px">' +
     '<div style="font-size:12px;color:#d6e3da"><strong>Cep Telefonundan Aç</strong><br>Kameranı okut, ürünü 1:1 gerçek boyutunda odana yerleştir:</div>' +
     '<img src="' + qrImgUrl + '" alt="AR QR Kodu" width="164" height="164" style="border-radius:8px;background:#fff;padding:4px">' +
     '<a href="' + glbUrl + '" download="' + item.id + '.glb" class="btn-dark" style="width:100%;text-align:center;text-decoration:none;font-size:12px">⬇ 3B Modeli İndir (.glb)</a>' +
    '</div>' +
   '</div>' +
   '<p style="margin:10px 0 0;font-size:12px;color:#b8c7be">iPhone (Safari · AR Quick Look) ve Android (Chrome · Scene Viewer) cihazlarda hiçbir uygulama indirmeden gerçek zemine tam milimetrik 1:1 ölçekte yerleştirilir.</p>';

  ensureModelViewer();
  dlg.querySelector('#ar-close-btn').addEventListener('click', () => {
   dlg.close();
   URL.revokeObjectURL(glbUrl);
  });
  if(!dlg.open) dlg.showModal();
 }

 return {
  exportStageToGlbBlob,
  openArModal
 };
})();
