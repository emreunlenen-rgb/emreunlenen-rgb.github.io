import * as THREE from 'three';

/** Hafif kenar yumuşatması için basit rounded box (köşe projeksiyonu). */
export function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 6, 6, 6);
  const pos = geo.attributes.position;
  const hw = width / 2;
  const hh = height / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.35, hh * 0.35, hd * 0.35);
  const iw = Math.max(0.001, hw - r);
  const ih = Math.max(0.001, hh - r);
  const id = Math.max(0.001, hd - r);
  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    let vz = pos.getZ(i);
    const qx = Math.max(Math.abs(vx) - iw, 0);
    const qy = Math.max(Math.abs(vy) - ih, 0);
    const qz = Math.max(Math.abs(vz) - id, 0);
    const len = Math.hypot(qx, qy, qz);
    if (len > 1e-6) {
      const s = r / len;
      vx = Math.sign(vx) * (iw + qx * s);
      vy = Math.sign(vy) * (ih + qy * s);
      vz = Math.sign(vz) * (id + qz * s);
    }
    pos.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  return geo;
}