import * as THREE from 'three';
import type {ProductEntry} from '../data/catalog';
import type {UniversalMachineState} from '../data/universalCurriculum';
import type {SimulationFrame} from '../engine/machineSimulationEngine';

export interface MachineMaterials {
  bodyMat: THREE.MeshStandardMaterial;
  darkMetalMat: THREE.MeshStandardMaterial;
  rubberMat: THREE.MeshStandardMaterial;
  tableMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  inoxMat: THREE.MeshStandardMaterial;
  castIronMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  rosewoodMat: THREE.MeshStandardMaterial;
  woodHandleMat: THREE.MeshStandardMaterial;
  canvasBagMat: THREE.MeshStandardMaterial;
  bladeMat: THREE.MeshStandardMaterial;
  bladeAccentMat: THREE.MeshStandardMaterial;
  guardMat: THREE.MeshStandardMaterial;
  primaryCtrlMat: THREE.MeshStandardMaterial;
  secondaryCtrlMat: THREE.MeshStandardMaterial;
  guideMat: THREE.MeshStandardMaterial;
  guideLockMat: THREE.MeshStandardMaterial;
  powerMat: THREE.MeshStandardMaterial;
  powerGreenMat: THREE.MeshStandardMaterial;
  dustMat: THREE.MeshStandardMaterial;
  laserGreenMat: THREE.MeshBasicMaterial;
  laserRedMat: THREE.MeshBasicMaterial;
  heatGlowMat: THREE.MeshStandardMaterial;
  abrasiveMat: THREE.MeshStandardMaterial;
}

export interface BuilderGroups {
  root: THREE.Group;
  motorGroup: THREE.Group;
  tiltAssembly: THREE.Group;
  activeHeadPivot: THREE.Group;
  activeSpinner: THREE.Group;
  guardPivot: THREE.Group;
  guideGroup: THREE.Group;
  primaryAdjustGroup: THREE.Group;
  secondaryAdjustGroup: THREE.Group;
  powerGroup: THREE.Group;
  dustGroup: THREE.Group;
}

export type CustomAnimator = (
  state: UniversalMachineState,
  dt: number,
  simFrame: SimulationFrame | undefined,
  workpieceGroup: THREE.Group,
  boardOffcut: THREE.Mesh
) => void;

export interface BuilderContext {
  product: ProductEntry;
  mats: MachineMaterials;
  groups: BuilderGroups;
  birchWoodMap: THREE.Texture;
  isSoftwareGl: boolean;
  addDisposable: (res: {dispose: () => void}) => void;
}

/**
 * Creates a rounded, beveled industrial enclosure mesh centered at origin.
 * Eliminates harsh sharp-edged "Minecraft" box primitives.
 */
export function createBeveledBoxGeo(
  width: number,
  height: number,
  depth: number,
  cornerRadius = 0.014,
  bevelSize = 0.004
): THREE.ExtrudeGeometry {
  const r = Math.min(cornerRadius, width * 0.42, height * 0.42);
  const w = Math.max(0.004, width - bevelSize * 2);
  const h = Math.max(0.004, height - bevelSize * 2);
  const d = Math.max(0.004, depth - bevelSize * 2);
  const hw = w / 2;
  const hh = h / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.center();
  return geo;
}

export function beveledBox(
  width: number,
  height: number,
  depth: number,
  mat: THREE.Material,
  cornerRadius = 0.014,
  bevelSize = 0.004
): THREE.Mesh {
  return new THREE.Mesh(createBeveledBoxGeo(width, height, depth, cornerRadius, bevelSize), mat);
}

/**
 * Creates a smooth curved tubular component (roll-cage frame, D-handle, flexible hose, wire).
 */
export function bentTube(
  pts: Array<[number, number, number]>,
  radius: number,
  mat: THREE.Material,
  tubularSegments = 24,
  radialSegments = 10
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  return new THREE.Mesh(geo, mat);
}

/**
 * Creates a sculpted rotationally symmetric component (wood handle, nozzle, tapered motor, handwheel).
 */
export function latheMesh(
  pts: Array<[number, number]>,
  mat: THREE.Material,
  segments = 24
): THREE.Mesh {
  const vecs = pts.map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  return new THREE.Mesh(geo, mat);
}

/**
 * Creates an industrial carbide-tipped circular saw blade with hub and tooth ring.
 */
export function createToothedBlade(
  radius: number,
  thickness: number,
  teethCount: number,
  steelMat: THREE.Material,
  hubMat: THREE.Material,
  axis: 'x' | 'z' = 'x'
): THREE.Group {
  const group = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 36), steelMat);
  if (axis === 'x') disc.rotation.z = Math.PI / 2;
  else disc.rotation.x = Math.PI / 2;
  group.add(disc);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, thickness * 2.3, 20),
    hubMat
  );
  if (axis === 'x') hub.rotation.z = Math.PI / 2;
  else hub.rotation.x = Math.PI / 2;
  group.add(hub);

  const toothGeo = new THREE.BoxGeometry(
    axis === 'x' ? thickness * 1.45 : radius * 0.11,
    radius * 0.12,
    axis === 'x' ? radius * 0.08 : thickness * 1.45
  );
  for (let i = 0; i < teethCount; i++) {
    const a = (i / teethCount) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, steelMat);
    if (axis === 'x') {
      t.position.set(0, Math.cos(a) * (radius + radius * 0.03), Math.sin(a) * (radius + radius * 0.03));
      t.rotation.x = a;
    } else {
      t.position.set(Math.cos(a) * (radius + radius * 0.03), Math.sin(a) * (radius + radius * 0.03), 0);
      t.rotation.z = a;
    }
    group.add(t);
  }
  return group;
}

/**
 * Adds recessed louver vents to motor housings for industrial realism.
 */
export function addCoolingVents(
  parent: THREE.Object3D,
  center: [number, number, number],
  count: number,
  slotW: number,
  slotH: number,
  slotD: number,
  spacing: number,
  mat: THREE.Material,
  spreadAxis: 'x' | 'y' | 'z' = 'z'
) {
  const geo = new THREE.BoxGeometry(slotW, slotH, slotD);
  const start = -((count - 1) * spacing) / 2;
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(
      center[0] + (spreadAxis === 'x' ? start + i * spacing : 0),
      center[1] + (spreadAxis === 'y' ? start + i * spacing : 0),
      center[2] + (spreadAxis === 'z' ? start + i * spacing : 0)
    );
    parent.add(m);
  }
}

/**
 * Creates a detailed 18V cordless slide-on battery pack.
 */
export function createSlideBattery(
  bodyMat: THREE.Material,
  darkMat: THREE.Material,
  accentMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const pack = beveledBox(0.145, 0.068, 0.092, darkMat, 0.012, 0.004);
  g.add(pack);
  const trim = beveledBox(0.148, 0.02, 0.095, bodyMat, 0.008, 0.002);
  trim.position.y = -0.016;
  g.add(trim);
  const latch = beveledBox(0.026, 0.022, 0.044, accentMat, 0.004, 0.002);
  latch.position.set(0.068, 0.014, 0);
  g.add(latch);
  const rails = beveledBox(0.1, 0.014, 0.072, darkMat, 0.004, 0.002);
  rails.position.y = 0.038;
  g.add(rails);
  return g;
}

/**
 * Generates a crisp procedural CanvasTexture for LCD displays, pressure gauges, or brand plates.
 */
export function createDisplayTexture(
  title: string,
  valueText: string,
  bgHex: string,
  fgHex: string,
  accentHex = '#D69A4A'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(title, 16, 36);
    ctx.fillStyle = fgHex;
    ctx.font = 'bold 46px monospace';
    ctx.fillText(valueText, 16, 98);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a circular dial pressure gauge mesh with procedural dial markings.
 */
export function createPressureGauge(
  radius: number,
  caseMat: THREE.Material,
  addDisposable: (r: {dispose: () => void}) => void
): THREE.Group {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, radius * 0.55, 22),
    caseMat
  );
  housing.rotation.x = Math.PI / 2;
  g.add(housing);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F2F3EE';
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222321';
    ctx.lineWidth = 4;
    ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.strokeStyle = i >= 8 ? '#C41E28' : '#222321';
      ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40);
      ctx.lineTo(64 + Math.cos(a) * 53, 64 + Math.sin(a) * 53);
      ctx.stroke();
    }
    ctx.strokeStyle = '#C41E28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(94, 42);
    ctx.stroke();
    ctx.fillStyle = '#222321';
    ctx.beginPath();
    ctx.arc(64, 64, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  addDisposable(tex);
  const faceMat = new THREE.MeshStandardMaterial({map: tex, roughness: 0.25, metalness: 0.05});
  const face = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.88, 22), faceMat);
  face.position.z = radius * 0.285;
  g.add(face);
  return g;
}
