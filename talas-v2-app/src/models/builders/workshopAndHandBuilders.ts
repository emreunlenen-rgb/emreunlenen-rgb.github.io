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
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 24), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, 0, rz);
  parent.add(m);
  return m;
}

export function buildWorkshopAndHandTool(ctx: BuilderContext): CustomAnimator | null {
  const slug = ctx.product.typeSlug;
  const {mats, groups} = ctx;
  const {motorGroup, activeSpinner, guardPivot, guideGroup, primaryAdjustGroup, secondaryAdjustGroup, powerGroup, dustGroup} = groups;

  if (/talas-emis|supurge|filtreleme|kompresor|yikama/.test(slug)) {
    addBox(motorGroup, 0.44, 0.05, 0.44, mats.darkMetalMat, 0, 0.03, 0);
    addCyl(motorGroup, 0.18, 0.17, 0.4, mats.bodyMat, 0, 0.26, 0);
    addCyl(activeSpinner, 0.14, 0.14, 0.08, mats.chromeMat, 0, 0.48, 0);
    addCyl(dustGroup, 0.16, 0.16, 0.34, mats.canvasBagMat, 0, 0.68, 0);
    addBox(guardPivot, 0.08, 0.08, 0.08, mats.guardMat, 0.18, 0.34, 0);
    addCyl(guideGroup, 0.035, 0.035, 0.24, mats.dustMat, 0.22, 0.26, 0.1, Math.PI / 3, 0);
    addCyl(primaryAdjustGroup, 0.035, 0.035, 0.03, mats.primaryCtrlMat, 0, 0.44, 0.18, Math.PI / 2, 0);
    addBox(secondaryAdjustGroup, 0.04, 0.04, 0.04, mats.secondaryCtrlMat, -0.14, 0.44, 0.12);
    addBox(powerGroup, 0.07, 0.06, 0.04, mats.powerMat, 0, 0.36, 0.19);
    return null;
  }

  if (/manuel-rende/.test(slug)) {
    addBox(motorGroup, 0.1, 0.04, 0.44, mats.castIronMat, 0, 0.02, 0);
    addBox(activeSpinner, 0.08, 0.18, 0.012, mats.bladeMat, 0, 0.1, 0.02);
    activeSpinner.rotation.x = -0.7;
    addCyl(guardPivot, 0.028, 0.032, 0.09, mats.rosewoodMat, 0, 0.08, 0.15);
    addBox(guideGroup, 0.04, 0.14, 0.07, mats.rosewoodMat, 0, 0.1, -0.15);
    addCyl(primaryAdjustGroup, 0.022, 0.022, 0.02, mats.brassMat, 0, 0.1, -0.06, Math.PI / 2, 0);
    addBox(secondaryAdjustGroup, 0.02, 0.08, 0.015, mats.brassMat, 0, 0.14, -0.02);
    addBox(powerGroup, 0.06, 0.02, 0.06, mats.brassMat, 0, 0.05, 0.06);
    addBox(dustGroup, 0.06, 0.02, 0.04, mats.darkMetalMat, 0, 0.04, 0.02);
    return null;
  }

  // Measuring tools, clamps, jigs, Japanese saw, chisels
  addBox(motorGroup, 0.46, 0.06, 0.14, mats.bodyMat, 0, 0.06, 0);
  addBox(activeSpinner, 0.28, 0.015, 0.09, mats.bladeMat, 0.22, 0.06, 0);
  addBox(guardPivot, 0.12, 0.09, 0.12, mats.guardMat, -0.12, 0.08, 0);
  addBox(guideGroup, 0.06, 0.14, 0.16, mats.guideMat, 0.04, 0.09, 0);
  addCyl(primaryAdjustGroup, 0.03, 0.03, 0.08, mats.primaryCtrlMat, -0.18, 0.12, 0);
  addBox(secondaryAdjustGroup, 0.05, 0.05, 0.05, mats.secondaryCtrlMat, 0.08, 0.12, 0.08);
  addBox(powerGroup, 0.05, 0.03, 0.05, mats.powerMat, -0.04, 0.1, 0.06);
  addBox(dustGroup, 0.04, 0.04, 0.04, mats.woodHandleMat, -0.25, 0.06, 0);
  return null;
}
