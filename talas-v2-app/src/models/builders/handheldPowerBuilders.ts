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

export function buildHandheldPowerTool(ctx: BuilderContext): CustomAnimator | null {
  const slug = ctx.product.typeSlug;
  const isHandheld =
    /daire-testere|dalma-testere|dekupaj|tilki-kuyrugu|salinimli-cok-amacli|freze|el-planyasi|matkap|vidalama|gravur|zimpara|avuc-taslama|civi-tabancasi|zimba-tabancasi|puskurtme|sicak-hava|tutkal-tabancasi|zincir-testere/.test(
      slug
    );
  if (!isHandheld) return null;

  const {mats, groups} = ctx;
  const {motorGroup, activeSpinner, guardPivot, guideGroup, primaryAdjustGroup, secondaryAdjustGroup, powerGroup, dustGroup} = groups;

  if (/matkap|vidalama/.test(slug)) {
    addBox(motorGroup, 0.14, 0.08, 0.11, mats.darkMetalMat, 0, 0.04, 0);
    addBox(motorGroup, 0.075, 0.24, 0.085, mats.rubberMat, 0, 0.18, 0.02);
    addCyl(motorGroup, 0.075, 0.08, 0.28, mats.bodyMat, 0, 0.34, 0, Math.PI / 2, 0);
    addCyl(activeSpinner, 0.042, 0.052, 0.1, mats.darkMetalMat, 0, 0.34, 0.19, Math.PI / 2, 0);
    addCyl(activeSpinner, 0.01, 0.01, 0.16, mats.chromeMat, 0, 0.34, 0.31, Math.PI / 2, 0);
    addCyl(guardPivot, 0.055, 0.055, 0.03, mats.primaryCtrlMat, 0, 0.34, 0.13, Math.PI / 2, 0);
    addBox(guideGroup, 0.02, 0.02, 0.22, mats.chromeMat, 0.07, 0.34, 0.2);
    addBox(primaryAdjustGroup, 0.05, 0.025, 0.06, mats.primaryCtrlMat, 0, 0.42, 0.02);
    addBox(secondaryAdjustGroup, 0.04, 0.04, 0.04, mats.secondaryCtrlMat, 0, 0.26, 0.07);
    addBox(powerGroup, 0.035, 0.06, 0.04, mats.powerMat, 0, 0.25, 0.08);
    addCyl(dustGroup, 0.025, 0.025, 0.05, mats.dustMat, 0, 0.34, -0.15, Math.PI / 2, 0);
    return null;
  }

  if (/freze/.test(slug)) {
    addCyl(motorGroup, 0.16, 0.16, 0.035, mats.darkMetalMat, 0, 0.02, 0);
    addCyl(motorGroup, 0.014, 0.014, 0.34, mats.chromeMat, -0.11, 0.2, 0);
    addCyl(motorGroup, 0.014, 0.014, 0.34, mats.chromeMat, 0.11, 0.2, 0);
    addCyl(motorGroup, 0.095, 0.09, 0.22, mats.bodyMat, 0, 0.3, 0);
    addCyl(motorGroup, 0.035, 0.035, 0.12, mats.rubberMat, -0.16, 0.2, 0, 0, Math.PI / 2);
    addCyl(motorGroup, 0.035, 0.035, 0.12, mats.rubberMat, 0.16, 0.2, 0, 0, Math.PI / 2);
    addCyl(activeSpinner, 0.022, 0.014, 0.11, mats.bladeMat, 0, 0.12, 0);
    addBox(guardPivot, 0.12, 0.07, 0.1, mats.guardMat, 0, 0.08, 0.08);
    addBox(guideGroup, 0.24, 0.04, 0.025, mats.guideMat, 0, 0.05, 0.2);
    addCyl(primaryAdjustGroup, 0.03, 0.03, 0.08, mats.primaryCtrlMat, -0.08, 0.32, 0.08);
    addBox(secondaryAdjustGroup, 0.04, 0.04, 0.04, mats.secondaryCtrlMat, 0.08, 0.38, 0.04);
    addBox(powerGroup, 0.04, 0.06, 0.04, mats.powerMat, 0.15, 0.24, 0.04);
    addCyl(dustGroup, 0.03, 0.03, 0.09, mats.dustMat, 0, 0.08, -0.16, Math.PI / 2, 0);
    return null;
  }

  if (/zimpara/.test(slug)) {
    addCyl(activeSpinner, 0.13, 0.13, 0.025, mats.abrasiveMat, 0, 0.02, 0);
    addCyl(motorGroup, 0.095, 0.11, 0.18, mats.bodyMat, 0, 0.13, 0);
    addBox(motorGroup, 0.14, 0.07, 0.16, mats.rubberMat, 0, 0.24, 0.02);
    addBox(guardPivot, 0.04, 0.05, 0.06, mats.guardMat, 0, 0.06, 0.12);
    addBox(guideGroup, 0.04, 0.03, 0.12, mats.guideMat, 0, 0.03, 0);
    addCyl(primaryAdjustGroup, 0.025, 0.025, 0.02, mats.primaryCtrlMat, 0, 0.26, -0.06);
    addBox(secondaryAdjustGroup, 0.03, 0.03, 0.03, mats.secondaryCtrlMat, 0.07, 0.18, 0.04);
    addBox(powerGroup, 0.045, 0.035, 0.04, mats.powerMat, 0, 0.24, 0.1);
    addCyl(dustGroup, 0.055, 0.04, 0.18, mats.canvasBagMat, 0, 0.12, -0.18, Math.PI / 2, 0);
    return null;
  }

  // Circular saw / plunge saw / jigsaw / multi-tool / nailer
  addBox(motorGroup, 0.28, 0.025, 0.42, mats.tableMat, 0, 0.02, 0);
  addBox(motorGroup, 0.18, 0.2, 0.26, mats.bodyMat, -0.04, 0.16, -0.02);
  addBox(motorGroup, 0.07, 0.12, 0.22, mats.rubberMat, -0.04, 0.3, -0.05);
  addCyl(activeSpinner, 0.13, 0.13, 0.012, mats.bladeMat, 0.09, 0.12, 0.04, 0, Math.PI / 2);
  addCyl(guardPivot, 0.145, 0.145, 0.035, mats.guardMat, 0.09, 0.14, 0.04, 0, Math.PI / 2);
  addBox(guideGroup, 0.03, 0.03, 0.42, mats.guideMat, 0.18, 0.04, 0);
  addCyl(primaryAdjustGroup, 0.03, 0.03, 0.04, mats.primaryCtrlMat, -0.08, 0.14, 0.16, Math.PI / 2, 0);
  addBox(secondaryAdjustGroup, 0.04, 0.04, 0.04, mats.secondaryCtrlMat, 0.02, 0.1, -0.16);
  addBox(powerGroup, 0.04, 0.05, 0.04, mats.powerMat, -0.04, 0.26, 0.04);
  addCyl(dustGroup, 0.03, 0.03, 0.1, mats.dustMat, 0.09, 0.16, -0.16, Math.PI / 2, 0);
  return null;
}
