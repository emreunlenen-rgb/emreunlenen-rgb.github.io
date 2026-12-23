import type {FurnitureModel} from '../../data/furnitureCatalog';
import type {PartInstance, Vec3} from './types';

const MM_SCALE = 0.001;

export function sceneScaleFromMm(mm: number): number {
  return mm * MM_SCALE;
}

/** Rectilinear masa (TM-01, TM-02 ön/arka kayıt) parça örneklerini mm koordinatında üretir. */
export function buildRectMasaInstances(model: FurnitureModel): PartInstance[] {
  const d = model.dims;
  const W = d.w;
  const D = d.d;
  const H = d.h;
  const topT = d.topT ?? 28;
  const legB = d.legB ?? 55;
  const overhang = d.overhang ?? 45;
  const splayDeg = d.splayDeg ?? 0;
  const legH = H - topT;
  const lx = W / 2 - overhang - legB / 2;
  const lz = D / 2 - overhang - legB / 2;
  const railPart = model.parts.find((p) => /^K01/i.test(p.kod));
  const railH = railPart?.kalinlik ?? 20;
  const railY = legH - railH / 2;

  const splayRad = (splayDeg * Math.PI) / 180;
  const splayDx = Math.sin(splayRad) * legH;

  const legPositions: Array<{id: string; x: number; z: number; label: string}> = [
    {id: 'A01-SO', x: -(lx - splayDx * 0.35), z: -(lz - splayDx * 0.35), label: 'Sol ön ayak'},
    {id: 'A01-SA', x: lx - splayDx * 0.35, z: -(lz - splayDx * 0.35), label: 'Sağ ön ayak'},
    {id: 'A01-AO', x: -(lx - splayDx * 0.35), z: lz - splayDx * 0.35, label: 'Sol arka ayak'},
    {id: 'A01-AA', x: lx - splayDx * 0.35, z: lz - splayDx * 0.35, label: 'Sağ arka ayak'},
  ];

  const instances: PartInstance[] = [];
  const railWood = model.woodMat === 'oak' ? 'dark' : 'oak';

  legPositions.forEach((leg, i) => {
    const outward: Vec3 = {
      x: leg.x === 0 ? 0 : Math.sign(leg.x),
      y: -0.55,
      z: leg.z === 0 ? 0 : Math.sign(leg.z),
    };
  instances.push({
      id: leg.id,
      partCode: 'A01',
      label: leg.label,
      quantityIndex: i,
      size: {x: legB, y: legH, z: legB},
      position: {x: leg.x, y: legH / 2, z: leg.z},
      rotation: {x: 0, y: 0, z: 0},
      grain: 'along_y',
      materialKey: model.woodMat,
      explodeDir: normalize(outward),
      explodeDistanceMm: 320,
      appearsInStep: leg.z < 0 ? 2 : 3,
      dependencies: [],
      connectionNote: model.parts.find((p) => p.kod === 'A01')?.baglanti || '',
      validation: model.parts.some((p) => p.kod === 'A01') ? 'verified' : 'missing_data',
    });
  });

  const k02 = model.parts.find((p) => p.kod === 'K02');
  const k02Len = k02?.boy ?? 500;
  const k02W = k02?.en ?? 75;
  instances.push({
    id: 'K02-SOL',
    partCode: 'K02',
    label: 'Kısa kayıt (sol)',
    quantityIndex: 0,
    size: {x: k02W, y: railH, z: k02Len},
    position: {x: -lx, y: railY, z: 0},
    rotation: {x: 0, y: 0, z: 0},
    grain: 'along_z',
    materialKey: railWood,
    explodeDir: {x: -1, y: 0.05, z: 0},
    explodeDistanceMm: 280,
    appearsInStep: 2,
    dependencies: ['A01-SO', 'A01-AO'],
    connectionNote: k02?.baglanti || '',
    validation: k02 ? 'verified' : 'missing_data',
  });

  instances.push({
    id: 'K02-SAG',
    partCode: 'K02',
    label: 'Kısa kayıt (sağ)',
    quantityIndex: 1,
    size: {x: k02W, y: railH, z: k02Len},
    position: {x: lx, y: railY, z: 0},
    rotation: {x: 0, y: 0, z: 0},
    grain: 'along_z',
    materialKey: railWood,
    explodeDir: {x: 1, y: 0.05, z: 0},
    explodeDistanceMm: 280,
    appearsInStep: 3,
    dependencies: ['A01-SA', 'A01-AA'],
    connectionNote: k02?.baglanti || '',
    validation: k02 ? 'verified' : 'missing_data',
  });

  const k01 = model.parts.find((p) => p.kod === 'K01');
  const k01Len = k01?.boy ?? W - 2 * overhang - legB;
  const k01W = k01?.en ?? 75;
  instances.push({
    id: 'K01-ON',
    partCode: 'K01',
    label: 'Uzun kayıt (ön)',
    quantityIndex: 0,
    size: {x: k01Len, y: railH, z: k01W},
    position: {x: 0, y: railY, z: -lz},
    rotation: {x: 0, y: 0, z: 0},
    grain: 'along_x',
    materialKey: railWood,
    explodeDir: {x: 0, y: 0.04, z: -1},
    explodeDistanceMm: 300,
    appearsInStep: 4,
    dependencies: ['K02-SOL', 'K02-SAG'],
    connectionNote: k01?.baglanti || '',
    validation: k01 ? 'verified' : 'missing_data',
  });
  instances.push({
    id: 'K01-ARKA',
    partCode: 'K01',
    label: 'Uzun kayıt (arka)',
    quantityIndex: 1,
    size: {x: k01Len, y: railH, z: k01W},
    position: {x: 0, y: railY, z: lz},
    rotation: {x: 0, y: 0, z: 0},
    grain: 'along_x',
    materialKey: railWood,
    explodeDir: {x: 0, y: 0.04, z: 1},
    explodeDistanceMm: 300,
    appearsInStep: 5,
    dependencies: ['K01-ON'],
    connectionNote: k01?.baglanti || '',
    validation: k01 ? 'verified' : 'missing_data',
  });

  const k03 = model.parts.find((p) => p.kod === 'K03');
  const k03L = k03?.boy ?? 120;
  const k03W = k03?.en ?? 55;
  const k03T = k03?.kalinlik ?? 24;
  const corners: Array<{id: string; x: number; z: number; rot: number}> = [
    {id: 'K03-SO', x: -lx * 0.72, z: -lz * 0.72, rot: Math.PI / 4},
    {id: 'K03-SA', x: lx * 0.72, z: -lz * 0.72, rot: -Math.PI / 4},
    {id: 'K03-AO', x: -lx * 0.72, z: lz * 0.72, rot: -Math.PI / 4},
    {id: 'K03-AA', x: lx * 0.72, z: lz * 0.72, rot: Math.PI / 4},
  ];
  corners.forEach((c, i) => {
    const dir = normalize({x: c.x, y: 0.12, z: c.z});
    instances.push({
      id: c.id,
      partCode: 'K03',
      label: `Köşe takozu ${i + 1}`,
      quantityIndex: i,
      size: {x: k03L * 0.55, y: k03T, z: k03W},
      position: {x: c.x, y: railY - 2, z: c.z},
      rotation: {x: 0, y: c.rot, z: 0},
      grain: 'along_x',
      materialKey: railWood,
      explodeDir: dir,
      explodeDistanceMm: 240,
      appearsInStep: 6,
      dependencies: ['K01-ARKA'],
      connectionNote: k03?.baglanti || '',
      validation: k03 ? 'verified' : 'missing_data',
    });
  });

  const p01 = model.parts.find((p) => p.kod === 'P01');
  instances.push({
    id: 'P01',
    partCode: 'P01',
    label: p01?.ad || 'Masa tablası',
    quantityIndex: 0,
    size: {x: W, y: topT, z: D},
    position: {x: 0, y: legH + topT / 2, z: 0},
    rotation: {x: 0, y: 0, z: 0},
    grain: 'along_x',
    materialKey: model.woodMat,
    explodeDir: {x: 0, y: 1, z: 0},
    explodeDistanceMm: 450,
    appearsInStep: 9,
    dependencies: ['K03-SO', 'K03-SA', 'K03-AO', 'K03-AA'],
    connectionNote: p01?.baglanti || '',
    validation: p01 ? 'verified' : 'missing_data',
  });

  return instances;
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return {x: v.x / len, y: v.y / len, z: v.z / len};
}

export function explodedOffset(inst: PartInstance, factor01: number): Vec3 {
  const f = Math.max(0, Math.min(1, factor01));
  const d = inst.explodeDistanceMm * f;
  return {
    x: inst.explodeDir.x * d,
    y: inst.explodeDir.y * d,
    z: inst.explodeDir.z * d,
  };
}

export function instanceWorldPosition(inst: PartInstance, explode01: number): Vec3 {
  const off = explodedOffset(inst, explode01);
  return {
    x: inst.position.x + off.x,
    y: inst.position.y + off.y,
    z: inst.position.z + off.z,
  };
}