import * as THREE from 'three';
import type {BuilderContext, CustomAnimator} from '../geometryHelpers';

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function addCyl(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 28), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, 0, rz);
  parent.add(m);
  return m;
}

export function buildStationaryMachine(ctx: BuilderContext): CustomAnimator | null {
  const slug = ctx.product.typeSlug;
  const isStationary =
    /tezgah-testeresi|gonye-testeresi|serit-testere|kil-testere|planya|kalinlik|sutunlu-matkap|tezgah-tipi-freze|ahsap-tornasi|bant-ve-disk|salinimli-silindir|sulu-bileme/.test(
      slug
    );
  if (!isStationary) return null;

  const {mats, groups} = ctx;
  const {motorGroup, activeSpinner, guardPivot, guideGroup, primaryAdjustGroup, secondaryAdjustGroup, powerGroup, dustGroup} = groups;

  if (/serit-testere/.test(slug)) {
    addBox(motorGroup, 0.44, 0.08, 0.36, mats.darkMetalMat, 0, 0.04, 0);
    addBox(motorGroup, 0.16, 0.96, 0.22, mats.bodyMat, -0.14, 0.54, 0);
    addBox(motorGroup, 0.46, 0.04, 0.42, mats.castIronMat, 0.04, 0.48, 0);
    addCyl(activeSpinner, 0.14, 0.14, 0.05, mats.bladeAccentMat, -0.02, 0.86, 0.04, Math.PI / 2, 0);
    addCyl(activeSpinner, 0.14, 0.14, 0.05, mats.bladeAccentMat, -0.02, 0.24, 0.04, Math.PI / 2, 0);
    addBox(activeSpinner, 0.008, 0.64, 0.018, mats.bladeMat, 0.11, 0.55, 0.04);
    addBox(guardPivot, 0.08, 0.14, 0.09, mats.guardMat, 0.11, 0.62, 0.04);
    addBox(guideGroup, 0.03, 0.06, 0.42, mats.guideMat, 0.2, 0.53, 0);
    addCyl(primaryAdjustGroup, 0.04, 0.04, 0.04, mats.primaryCtrlMat, -0.02, 0.98, 0.04, Math.PI / 2, 0);
    addCyl(secondaryAdjustGroup, 0.035, 0.035, 0.04, mats.secondaryCtrlMat, 0.18, 0.42, 0.16, 0, Math.PI / 2);
    addBox(powerGroup, 0.08, 0.07, 0.04, mats.powerMat, -0.14, 0.56, 0.12);
    addCyl(dustGroup, 0.04, 0.04, 0.1, mats.dustMat, -0.14, 0.18, -0.15, Math.PI / 2, 0);
    return null;
  }

  if (/planya|kalinlik/.test(slug)) {
    addBox(motorGroup, 0.78, 0.26, 0.34, mats.darkMetalMat, 0, 0.13, 0);
    addBox(motorGroup, 0.86, 0.04, 0.32, mats.tableMat, 0, 0.28, 0);
    addBox(motorGroup, 0.28, 0.22, 0.36, mats.bodyMat, 0, 0.4, 0);
    addCyl(activeSpinner, 0.055, 0.055, 0.3, mats.bladeMat, 0, 0.34, 0, Math.PI / 2, 0);
    addBox(guardPivot, 0.24, 0.03, 0.26, mats.guardMat, 0, 0.42, 0.06);
    addBox(guideGroup, 0.44, 0.1, 0.03, mats.guideMat, 0, 0.35, -0.13);
    addCyl(primaryAdjustGroup, 0.05, 0.05, 0.03, mats.primaryCtrlMat, 0, 0.53, 0);
    addCyl(secondaryAdjustGroup, 0.035, 0.035, 0.04, mats.secondaryCtrlMat, -0.34, 0.22, 0.17, Math.PI / 2, 0);
    addBox(powerGroup, 0.09, 0.07, 0.04, mats.powerMat, -0.22, 0.22, 0.18);
    addCyl(dustGroup, 0.05, 0.05, 0.12, mats.dustMat, 0, 0.38, -0.22, Math.PI / 2, 0);
    return null;
  }

  if (/sutunlu-matkap/.test(slug)) {
    addBox(motorGroup, 0.34, 0.05, 0.44, mats.castIronMat, 0, 0.025, 0);
    addCyl(motorGroup, 0.032, 0.032, 0.82, mats.chromeMat, 0, 0.45, -0.12);
    addBox(motorGroup, 0.22, 0.24, 0.38, mats.bodyMat, 0, 0.78, 0.02);
    addBox(guideGroup, 0.26, 0.03, 0.26, mats.tableMat, 0, 0.36, 0.06);
    addCyl(activeSpinner, 0.028, 0.018, 0.14, mats.chromeMat, 0, 0.58, 0.12);
    addCyl(activeSpinner, 0.008, 0.008, 0.14, mats.bladeMat, 0, 0.46, 0.12);
    addBox(guardPivot, 0.12, 0.12, 0.12, mats.guardMat, 0, 0.5, 0.14);
    addCyl(primaryAdjustGroup, 0.06, 0.06, 0.04, mats.primaryCtrlMat, 0.14, 0.72, 0.08, 0, Math.PI / 2);
    addCyl(secondaryAdjustGroup, 0.04, 0.04, 0.04, mats.secondaryCtrlMat, 0.12, 0.34, -0.06, 0, Math.PI / 2);
    addBox(powerGroup, 0.08, 0.06, 0.04, mats.powerMat, -0.11, 0.74, 0.14);
    addCyl(dustGroup, 0.03, 0.03, 0.08, mats.dustMat, 0, 0.36, -0.08, Math.PI / 2, 0);
    return null;
  }

  // Default stationary saw / miter saw / bench router / lathe / sander
  addBox(motorGroup, 0.64, 0.32, 0.52, mats.darkMetalMat, 0, 0.16, 0);
  addBox(motorGroup, 0.52, 0.2, 0.44, mats.bodyMat, 0, 0.38, 0);
  addBox(motorGroup, 0.84, 0.04, 0.62, mats.tableMat, 0, 0.5, 0);
  addCyl(activeSpinner, 0.16, 0.16, 0.014, mats.bladeMat, 0, 0.53, 0, 0, Math.PI / 2);
  addBox(guardPivot, 0.07, 0.1, 0.3, mats.guardMat, 0, 0.62, 0.02);
  addBox(guideGroup, 0.04, 0.08, 0.64, mats.guideMat, 0.22, 0.56, 0);
  addCyl(primaryAdjustGroup, 0.06, 0.06, 0.03, mats.primaryCtrlMat, 0, 0.36, 0.24, Math.PI / 2, 0);
  addCyl(secondaryAdjustGroup, 0.04, 0.04, 0.03, mats.secondaryCtrlMat, 0.18, 0.36, 0.24, Math.PI / 2, 0);
  addBox(powerGroup, 0.1, 0.08, 0.04, mats.powerMat, -0.24, 0.38, 0.25);
  addCyl(dustGroup, 0.045, 0.045, 0.12, mats.dustMat, 0, 0.34, -0.3, Math.PI / 2, 0);
  return null;
}
