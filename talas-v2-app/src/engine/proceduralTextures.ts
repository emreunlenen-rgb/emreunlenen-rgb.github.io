import * as THREE from 'three';

export interface ProceduralTextureBundle {
  brushedAluminumMap: THREE.CanvasTexture;
  ripScaleMap: THREE.CanvasTexture;
  bevelScaleMap: THREE.CanvasTexture;
  boschBadgeMap: THREE.CanvasTexture;
  sawBladeMap: THREE.CanvasTexture;
  miterScaleMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  birchWoodMap: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createBoschGts254Textures(maxAnisotropy: number): ProceduralTextureBundle {
  // 1. Brushed Cast Aluminum Tabletop Texture
  const alumCanvas = document.createElement('canvas');
  alumCanvas.width = 512;
  alumCanvas.height = 512;
  const actx = alumCanvas.getContext('2d')!;
  actx.fillStyle = '#C7CCD1';
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const y = Math.random() * 512;
    const alpha = 0.02 + Math.random() * 0.05;
    actx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(70,76,84,${alpha})`;
    actx.fillRect(0, y, 512, 1 + Math.random() * 1.5);
  }
  // Subtle machined seam lines
  actx.strokeStyle = 'rgba(60,65,72,0.16)';
  actx.lineWidth = 2;
  actx.strokeRect(4, 4, 504, 504);
  const brushedAluminumMap = finalizeColorTexture(alumCanvas, maxAnisotropy, 1, 1);

  // 2. Front Metric Rip Fence Scale (0 - 550 mm)
  const scaleCanvas = document.createElement('canvas');
  scaleCanvas.width = 1024;
  scaleCanvas.height = 128;
  const sctx = scaleCanvas.getContext('2d')!;
  sctx.fillStyle = '#1D2023';
  sctx.fillRect(0, 0, 1024, 128);
  // Subtle brushed aluminum upper trim
  sctx.fillStyle = '#B7BDC3';
  sctx.fillRect(0, 0, 1024, 14);
  sctx.fillStyle = '#D69A4A';
  sctx.fillRect(0, 114, 1024, 14);

  // Metric ticks from 0 to 550 mm (origin aligned near blade)
  const pxPerMm = 940 / 550;
  const startX = 42;
  sctx.strokeStyle = '#F4F0E8';
  sctx.fillStyle = '#F4F0E8';
  sctx.font = '600 22px "IBM Plex Mono", monospace';
  sctx.textAlign = 'center';
  for (let mm = 0; mm <= 550; mm += 5) {
    const x = startX + mm * pxPerMm;
    const isMajor = mm % 50 === 0;
    const isMid = mm % 10 === 0;
    const tickH = isMajor ? 42 : isMid ? 28 : 16;
    sctx.lineWidth = isMajor ? 2.5 : 1.4;
    sctx.beginPath();
    sctx.moveTo(x, 18);
    sctx.lineTo(x, 18 + tickH);
    sctx.stroke();
    if (isMajor) {
      sctx.fillText(String(mm), x, 92);
    }
  }
  sctx.fillStyle = '#C8232C';
  sctx.font = '700 18px sans-serif';
  sctx.fillText('mm', 1000, 92);
  const ripScaleMap = finalizeColorTexture(scaleCanvas, maxAnisotropy);

  // 3. Front Bevel Angle Arc Scale (0° to 45°)
  const bevelCanvas = document.createElement('canvas');
  bevelCanvas.width = 512;
  bevelCanvas.height = 256;
  const bctx = bevelCanvas.getContext('2d')!;
  bctx.fillStyle = '#232629';
  bctx.fillRect(0, 0, 512, 256);
  // Metallic bevel plate arc
  bctx.strokeStyle = '#D5D9DD';
  bctx.lineWidth = 3;
  bctx.beginPath();
  bctx.arc(256, 220, 175, Math.PI * 1.15, Math.PI * 1.85);
  bctx.stroke();

  bctx.fillStyle = '#F4F0E8';
  bctx.font = '600 24px "IBM Plex Mono", monospace';
  bctx.textAlign = 'center';
  for (let deg = 0; deg <= 45; deg += 5) {
    const t = deg / 45;
    const angle = Math.PI * 1.5 - t * (Math.PI * 0.34);
    const rOuter = 172;
    const rInner = deg % 15 === 0 ? 136 : 152;
    bctx.strokeStyle = deg === 0 || deg === 45 ? '#D69A4A' : '#F4F0E8';
    bctx.lineWidth = deg % 15 === 0 ? 3.5 : 1.8;
    bctx.beginPath();
    bctx.moveTo(256 + Math.cos(angle) * rInner, 220 + Math.sin(angle) * rInner);
    bctx.lineTo(256 + Math.cos(angle) * rOuter, 220 + Math.sin(angle) * rOuter);
    bctx.stroke();
    if (deg % 15 === 0) {
      bctx.fillText(`${deg}°`, 256 + Math.cos(angle) * 112, 228 + Math.sin(angle) * 112);
    }
  }
  const bevelScaleMap = finalizeColorTexture(bevelCanvas, maxAnisotropy);

  // 4. Bosch GTS 254 Professional Front Nameplate
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 512;
  badgeCanvas.height = 160;
  const nctx = badgeCanvas.getContext('2d')!;
  nctx.fillStyle = '#004A7C';
  nctx.fillRect(0, 0, 512, 160);
  // Subtle molded recess border
  nctx.strokeStyle = 'rgba(255,255,255,0.22)';
  nctx.lineWidth = 4;
  nctx.strokeRect(8, 8, 496, 144);
  // Iconic red accent stripe
  nctx.fillStyle = '#C8232C';
  nctx.fillRect(24, 34, 12, 92);
  nctx.fillStyle = '#F4F0E8';
  nctx.font = '800 52px "Plus Jakarta Sans", sans-serif';
  nctx.fillText('BOSCH', 52, 82);
  nctx.fillStyle = '#D8E3EC';
  nctx.font = '600 28px "IBM Plex Mono", monospace';
  nctx.fillText('GTS 254 Professional', 54, 122);
  const boschBadgeMap = finalizeColorTexture(badgeCanvas, maxAnisotropy);

  // 5. 254mm 24T Circular Saw Blade Face Texture
  const bladeCanvas = document.createElement('canvas');
  bladeCanvas.width = 512;
  bladeCanvas.height = 512;
  const blctx = bladeCanvas.getContext('2d')!;
  blctx.fillStyle = '#B8BFC6';
  blctx.fillRect(0, 0, 512, 512);
  // Concentric steel lathe shimmer
  for (let r = 36; r < 252; r += 3) {
    blctx.strokeStyle = r % 6 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(55,60,66,0.16)';
    blctx.lineWidth = 1.5;
    blctx.beginPath();
    blctx.arc(256, 256, r, 0, Math.PI * 2);
    blctx.stroke();
  }
  // Bosch blue technical print ring
  blctx.strokeStyle = '#005691';
  blctx.lineWidth = 6;
  blctx.beginPath();
  blctx.arc(256, 256, 148, 0, Math.PI * 2);
  blctx.stroke();
  // Technical specs printed on blade face
  blctx.fillStyle = '#1E2226';
  blctx.font = '700 20px "IBM Plex Mono", monospace';
  blctx.textAlign = 'center';
  blctx.fillText('254 × 30 mm · 24T HM', 256, 178);
  blctx.font = '600 16px "IBM Plex Mono", monospace';
  blctx.fillText('n max 4300 min⁻¹ · WOOD', 256, 344);
  // Laser expansion slots
  blctx.strokeStyle = '#2B2E31';
  blctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    blctx.beginPath();
    blctx.moveTo(256 + Math.cos(a) * 168, 256 + Math.sin(a) * 168);
    blctx.lineTo(256 + Math.cos(a) * 238, 256 + Math.sin(a) * 238);
    blctx.stroke();
  }
  const sawBladeMap = finalizeColorTexture(bladeCanvas, maxAnisotropy);

  // 6. Miter Gauge Protractor Dial (-60° to +60°)
  const miterCanvas = document.createElement('canvas');
  miterCanvas.width = 256;
  miterCanvas.height = 128;
  const mctx = miterCanvas.getContext('2d')!;
  mctx.fillStyle = '#C9CED3';
  mctx.fillRect(0, 0, 256, 128);
  mctx.strokeStyle = '#222321';
  mctx.fillStyle = '#222321';
  mctx.font = '600 16px "IBM Plex Mono", monospace';
  mctx.textAlign = 'center';
  for (let deg = -60; deg <= 60; deg += 15) {
    const rad = ((deg - 90) * Math.PI) / 180;
    mctx.lineWidth = deg === 0 ? 3 : 1.5;
    mctx.beginPath();
    mctx.moveTo(128 + Math.cos(rad) * 86, 118 + Math.sin(rad) * 86);
    mctx.lineTo(128 + Math.cos(rad) * 108, 118 + Math.sin(rad) * 108);
    mctx.stroke();
    if (deg % 30 === 0) {
      mctx.fillText(`${Math.abs(deg)}°`, 128 + Math.cos(rad) * 68, 122 + Math.sin(rad) * 68);
    }
  }
  const miterScaleMap = finalizeColorTexture(miterCanvas, maxAnisotropy);

  // 7. Soft Radial Contact Shadow Plane
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shctx = shadowCanvas.getContext('2d')!;
  const grad = shctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(18, 19, 17, 0.56)');
  grad.addColorStop(0.55, 'rgba(18, 19, 17, 0.24)');
  grad.addColorStop(1, 'rgba(18, 19, 17, 0.0)');
  shctx.fillStyle = grad;
  shctx.fillRect(0, 0, 256, 256);
  const contactShadowMap = finalizeColorTexture(shadowCanvas, maxAnisotropy);

  // 8. Warm Birch Plywood Wood-Grain Texture (for animated cutting workpiece)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const wctx = woodCanvas.getContext('2d')!;
  wctx.fillStyle = '#DFC59C';
  wctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const width = 1 + Math.random() * 3.2;
    const alpha = 0.04 + Math.random() * 0.08;
    wctx.fillStyle = i % 3 === 0 ? `rgba(121,84,59,${alpha})` : `rgba(182,145,98,${alpha})`;
    wctx.fillRect(x, 0, width, 512);
  }
  const birchWoodMap = finalizeColorTexture(woodCanvas, maxAnisotropy);

  return {
    brushedAluminumMap,
    ripScaleMap,
    bevelScaleMap,
    boschBadgeMap,
    sawBladeMap,
    miterScaleMap,
    contactShadowMap,
    birchWoodMap,
    dispose() {
      brushedAluminumMap.dispose();
      ripScaleMap.dispose();
      bevelScaleMap.dispose();
      boschBadgeMap.dispose();
      sawBladeMap.dispose();
      miterScaleMap.dispose();
      contactShadowMap.dispose();
      birchWoodMap.dispose();
    },
  };
}
