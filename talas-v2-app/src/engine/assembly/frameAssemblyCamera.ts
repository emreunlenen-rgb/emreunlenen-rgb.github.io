import * as THREE from 'three';
import type {AssemblyProject} from './types';
import {instanceWorldPosition, sceneScaleFromMm} from './layoutMasaRect';

export function visibleAssemblyBoundsMm(
  project: AssemblyProject,
  stepIndex: number,
  explode01: number
): {center: THREE.Vector3; radius: number} | null {
  const box = new THREE.Box3();
  let any = false;
  for (const inst of project.instances) {
    if (stepIndex > 0 && inst.appearsInStep > stepIndex) continue;
    const pos = instanceWorldPosition(inst, explode01);
    const hx = inst.size.x * 0.5;
    const hy = inst.size.y * 0.5;
    const hz = inst.size.z * 0.5;
    box.expandByPoint(
      new THREE.Vector3(sceneScaleFromMm(pos.x - hx), sceneScaleFromMm(pos.y - hy), sceneScaleFromMm(pos.z - hz))
    );
    box.expandByPoint(
      new THREE.Vector3(sceneScaleFromMm(pos.x + hx), sceneScaleFromMm(pos.y + hy), sceneScaleFromMm(pos.z + hz))
    );
    any = true;
  }
  if (!any || box.isEmpty()) return null;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const radius = Math.max(size.x, size.y, size.z) * 0.55;
  return {center, radius: Math.max(radius, 0.08)};
}

/** Orbit hedefi ve mesafesini görünür montaja sığdırır; açılar adım kamerasından alınır. */
export function fitOrbitToAssembly(opts: {
  project: AssemblyProject;
  stepIndex: number;
  explode01: number;
  camera: THREE.PerspectiveCamera;
  azimuth: number;
  elevation: number;
}): {target: THREE.Vector3; dist: number; theta: number; phi: number} {
  const bounds = visibleAssemblyBoundsMm(opts.project, opts.stepIndex, opts.explode01);
  const groundY = sceneScaleFromMm(Math.min(40, opts.project.dims.topT ?? 28));
  const target =
    bounds?.center.clone() ??
    new THREE.Vector3(0, sceneScaleFromMm(opts.project.dims.h * 0.45), 0);
  if (target.y < groundY) target.y = groundY;

  const aspect = Math.max(0.4, opts.camera.aspect);
  const vFov = (opts.camera.fov * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const r = bounds?.radius ?? sceneScaleFromMm(Math.max(opts.project.dims.w, opts.project.dims.d, opts.project.dims.h) * 0.35);
  const margin = 1.42;
  const distV = (r / Math.tan(vFov / 2)) * margin;
  const distH = (r / Math.tan(hFov / 2)) * margin;
  const dist = Math.max(distV, distH, 0.45);

  return {
    target,
    dist,
    theta: opts.azimuth,
    phi: opts.elevation,
  };
}