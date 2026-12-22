import * as THREE from 'three';
import {
  addCoolingVents,
  beveledBox,
  bentTube,
  latheMesh,
  type BuilderContext,
  type CustomAnimator,
} from '../geometryHelpers';

function place(parent: THREE.Object3D, mesh: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function buildWorkshopAndHandTool(ctx: BuilderContext): CustomAnimator | null {
  const slug = ctx.product.typeSlug;
  const {mats, groups} = ctx;
  const {motorGroup, activeSpinner, guardPivot, guideGroup, primaryAdjustGroup, secondaryAdjustGroup, powerGroup, dustGroup} = groups;

  if (/talas-emis|supurge|filtreleme|kompresor|yikama/.test(slug)) {
    place(motorGroup, beveledBox(0.46, 0.045, 0.46, mats.darkMetalMat, 0.025, 0.005), 0, 0.025, 0);
    place(motorGroup, latheMesh([[0, 0], [0.175, 0], [0.185, 0.2], [0.17, 0.4], [0, 0.4]], mats.bodyMat, 32), 0, 0.05, 0);
    addCoolingVents(motorGroup, [0, 0.34, 0.18], 4, 0.12, 0.012, 0.01, 0.022, mats.darkMetalMat, 'y');
    place(activeSpinner, new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.075, 28), mats.chromeMat), 0, 0.48, 0);
    place(dustGroup, latheMesh([[0, 0], [0.155, 0], [0.165, 0.16], [0.155, 0.34], [0.06, 0.38], [0, 0.38]], mats.canvasBagMat, 28), 0, 0.52, 0);
    place(guardPivot, beveledBox(0.08, 0.08, 0.08, mats.guardMat, 0.015, 0.003), 0.18, 0.34, 0);
    place(guideGroup, bentTube([[0.17, 0.24, 0.04], [0.27, 0.26, 0.1], [0.3, 0.16, 0.22]], 0.028, mats.dustMat), 0, 0, 0);
    place(primaryAdjustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 20), mats.primaryCtrlMat), 0, 0.44, 0.18).rotation.x = Math.PI / 2;
    place(secondaryAdjustGroup, beveledBox(0.04, 0.04, 0.04, mats.secondaryCtrlMat, 0.01, 0.002), -0.14, 0.44, 0.12);
    place(powerGroup, beveledBox(0.075, 0.06, 0.04, mats.powerMat, 0.01, 0.003), 0, 0.36, 0.19);
    return null;
  }

  if (/manuel-rende/.test(slug)) {
    place(motorGroup, beveledBox(0.095, 0.038, 0.44, mats.castIronMat, 0.012, 0.003), 0, 0.02, 0);
    const iron = beveledBox(0.075, 0.18, 0.01, mats.bladeMat, 0.003, 0.001);
    iron.rotation.x = -0.7;
    place(activeSpinner, iron, 0, 0.1, 0.02);
    place(guardPivot, latheMesh([[0, 0], [0.02, 0], [0.032, 0.045], [0.026, 0.085], [0, 0.095]], mats.rosewoodMat, 24), 0, 0.04, 0.15);
    place(guideGroup, bentTube([[0, 0.04, -0.13], [0, 0.11, -0.16], [0, 0.17, -0.19]], 0.022, mats.rosewoodMat), 0, 0, 0);
    place(primaryAdjustGroup, latheMesh([[0, 0], [0.024, 0], [0.024, 0.015], [0.014, 0.025], [0, 0.025]], mats.brassMat, 20), 0, 0.09, -0.06).rotation.x = Math.PI / 2;
    place(secondaryAdjustGroup, beveledBox(0.018, 0.08, 0.014, mats.brassMat, 0.004, 0.001), 0, 0.14, -0.02);
    place(powerGroup, beveledBox(0.062, 0.02, 0.062, mats.brassMat, 0.008, 0.002), 0, 0.05, 0.06);
    place(dustGroup, beveledBox(0.062, 0.02, 0.04, mats.darkMetalMat, 0.006, 0.002), 0, 0.04, 0.02);
    return null;
  }

  // Sculpted Japanese Ryoba saw / chisels / digital calipers / clamps / dowel jigs
  place(motorGroup, beveledBox(0.46, 0.052, 0.12, mats.bodyMat, 0.016, 0.004), 0, 0.055, 0);
  place(activeSpinner, beveledBox(0.32, 0.008, 0.095, mats.bladeMat, 0.003, 0.001), 0.24, 0.055, 0);
  place(guardPivot, beveledBox(0.11, 0.085, 0.11, mats.guardMat, 0.016, 0.003), -0.12, 0.075, 0);
  place(guideGroup, beveledBox(0.055, 0.13, 0.15, mats.guideMat, 0.012, 0.003), 0.04, 0.085, 0);
  place(primaryAdjustGroup, latheMesh([[0, 0], [0.024, 0], [0.026, 0.05], [0.018, 0.08], [0, 0.08]], mats.primaryCtrlMat, 20), -0.18, 0.09, 0);
  place(secondaryAdjustGroup, beveledBox(0.048, 0.048, 0.048, mats.secondaryCtrlMat, 0.012, 0.002), 0.08, 0.11, 0.08);
  place(powerGroup, beveledBox(0.048, 0.028, 0.048, mats.powerMat, 0.008, 0.002), -0.04, 0.095, 0.06);
  const handle = latheMesh([[0, 0], [0.016, 0], [0.022, 0.1], [0.02, 0.22], [0.014, 0.26], [0, 0.26]], mats.woodHandleMat, 22);
  handle.rotation.z = Math.PI / 2;
  place(dustGroup, handle, -0.16, 0.055, 0);
  return null;
}
