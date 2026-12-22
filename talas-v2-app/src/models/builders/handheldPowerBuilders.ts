import * as THREE from 'three';
import {
  addCoolingVents,
  beveledBox,
  bentTube,
  createToothedBlade,
  latheMesh,
  type BuilderContext,
  type CustomAnimator,
} from '../geometryHelpers';

function place(parent: THREE.Object3D, mesh: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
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
    place(motorGroup, beveledBox(0.145, 0.075, 0.115, mats.darkMetalMat, 0.018, 0.004), 0, 0.04, 0);
    const grip = beveledBox(0.068, 0.24, 0.082, mats.rubberMat, 0.022, 0.005);
    grip.rotation.x = -0.14;
    place(motorGroup, grip, 0, 0.18, 0.02);
    const barrel = latheMesh([[0, -0.14], [0.066, -0.14], [0.078, -0.05], [0.074, 0.08], [0.056, 0.14], [0, 0.14]], mats.bodyMat, 28);
    barrel.rotation.x = Math.PI / 2;
    place(motorGroup, barrel, 0, 0.34, 0);
    addCoolingVents(motorGroup, [0.074, 0.34, -0.04], 4, 0.008, 0.012, 0.07, 0.022, 'y', mats.darkMetalMat);
    const chuck = latheMesh([[0, 0], [0.048, 0], [0.046, 0.06], [0.034, 0.1], [0.008, 0.1], [0.008, 0.25], [0, 0.25]], mats.chromeMat, 24);
    chuck.rotation.x = Math.PI / 2;
    place(activeSpinner, chuck, 0, 0.34, 0.14);
    const torqueRing = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.056, 0.036, 28), mats.primaryCtrlMat);
    torqueRing.rotation.x = Math.PI / 2;
    place(guardPivot, torqueRing, 0, 0.34, 0.12);
    place(guideGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 14), mats.chromeMat), 0.07, 0.34, 0.2).rotation.x = Math.PI / 2;
    place(primaryAdjustGroup, beveledBox(0.05, 0.024, 0.065, mats.primaryCtrlMat, 0.008, 0.002), 0, 0.42, 0.02);
    place(secondaryAdjustGroup, beveledBox(0.045, 0.032, 0.036, mats.secondaryCtrlMat, 0.008, 0.002), 0, 0.27, 0.065);
    place(powerGroup, beveledBox(0.032, 0.055, 0.042, mats.powerMat, 0.008, 0.002), 0, 0.24, 0.08);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.05, 18), mats.dustMat), 0, 0.34, -0.16).rotation.x = Math.PI / 2;
    return null;
  }

  if (/freze/.test(slug)) {
    place(motorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.032, 36), mats.castIronMat), 0, 0.018, 0);
    place(motorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 18), mats.chromeMat), -0.11, 0.2, 0);
    place(motorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 18), mats.chromeMat), 0.11, 0.2, 0);
    place(motorGroup, latheMesh([[0, 0], [0.086, 0], [0.096, 0.06], [0.092, 0.18], [0.072, 0.22], [0, 0.22]], mats.bodyMat, 28), 0, 0.19, 0);
    place(motorGroup, bentTube([[-0.11, 0.18, 0], [-0.19, 0.19, 0.02], [-0.21, 0.24, 0.02]], 0.022, mats.rubberMat), 0, 0, 0);
    place(motorGroup, bentTube([[0.11, 0.18, 0], [0.19, 0.19, 0.02], [0.21, 0.24, 0.02]], 0.022, mats.rubberMat), 0, 0, 0);
    place(activeSpinner, latheMesh([[0, 0], [0.018, 0], [0.018, 0.05], [0.01, 0.07], [0.014, 0.11], [0, 0.11]], mats.chromeMat, 20), 0, 0.07, 0);
    place(guardPivot, beveledBox(0.12, 0.075, 0.1, mats.guardMat, 0.02, 0.003), 0, 0.08, 0.085);
    place(guideGroup, beveledBox(0.26, 0.042, 0.024, mats.guideMat, 0.008, 0.002), 0, 0.05, 0.2);
    place(primaryAdjustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 18), mats.primaryCtrlMat), -0.07, 0.31, 0.07);
    place(secondaryAdjustGroup, beveledBox(0.04, 0.04, 0.04, mats.secondaryCtrlMat, 0.01, 0.002), 0.07, 0.38, 0.04);
    place(powerGroup, beveledBox(0.042, 0.055, 0.04, mats.powerMat, 0.01, 0.002), 0.15, 0.23, 0.04);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.1, 20), mats.dustMat), 0, 0.08, -0.16).rotation.x = Math.PI / 2;
    return null;
  }

  if (/zimpara/.test(slug)) {
    place(activeSpinner, new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.022, 36), mats.abrasiveMat), 0, 0.015, 0);
    place(motorGroup, latheMesh([[0, 0], [0.115, 0], [0.095, 0.09], [0.105, 0.16], [0.08, 0.2], [0, 0.2]], mats.bodyMat, 28), 0, 0.03, 0);
    place(motorGroup, beveledBox(0.15, 0.068, 0.17, mats.rubberMat, 0.028, 0.006), 0, 0.24, 0.02);
    place(guardPivot, beveledBox(0.045, 0.05, 0.06, mats.guardMat, 0.012, 0.002), 0, 0.06, 0.12);
    place(guideGroup, beveledBox(0.04, 0.03, 0.12, mats.guideMat, 0.008, 0.002), 0, 0.03, 0);
    place(primaryAdjustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 20), mats.primaryCtrlMat), 0, 0.27, -0.06);
    place(secondaryAdjustGroup, beveledBox(0.032, 0.032, 0.032, mats.secondaryCtrlMat, 0.008, 0.002), 0.075, 0.18, 0.04);
    place(powerGroup, beveledBox(0.048, 0.036, 0.042, mats.powerMat, 0.01, 0.002), 0, 0.24, 0.1);
    const bag = latheMesh([[0, 0], [0.036, 0], [0.062, 0.07], [0.056, 0.16], [0.02, 0.2], [0, 0.2]], mats.canvasBagMat, 22);
    bag.rotation.x = -Math.PI / 2;
    place(dustGroup, bag, 0, 0.12, -0.09);
    return null;
  }

  // Circular saw / plunge saw / jigsaw / multi-tool with toothed blade & curved D-handle
  place(motorGroup, beveledBox(0.28, 0.022, 0.42, mats.tableMat, 0.014, 0.003), 0, 0.015, 0);
  place(motorGroup, beveledBox(0.18, 0.19, 0.26, mats.bodyMat, 0.028, 0.006), -0.04, 0.15, -0.02);
  addCoolingVents(motorGroup, [-0.13, 0.15, -0.02], 4, 0.008, 0.012, 0.14, 0.024, 'y', mats.darkMetalMat);
  place(motorGroup, bentTube([[-0.04, 0.22, -0.14], [-0.04, 0.34, -0.1], [-0.04, 0.34, 0.06], [-0.04, 0.22, 0.1]], 0.022, mats.rubberMat), 0, 0, 0);
  place(activeSpinner, createToothedBlade(0.135, 0.01, 28, mats.bladeMat, mats.bladeAccentMat, 'x'), 0.095, 0.12, 0.04);
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.036, 32, 1, false, 0, Math.PI * 1.15), mats.guardMat);
  guard.rotation.z = Math.PI / 2;
  place(guardPivot, guard, 0.095, 0.135, 0.04);
  place(guideGroup, beveledBox(0.028, 0.028, 0.42, mats.guideMat, 0.008, 0.002), 0.185, 0.038, 0);
  place(primaryAdjustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 20), mats.primaryCtrlMat), -0.08, 0.14, 0.16).rotation.x = Math.PI / 2;
  place(secondaryAdjustGroup, beveledBox(0.042, 0.042, 0.042, mats.secondaryCtrlMat, 0.01, 0.002), 0.02, 0.1, -0.16);
  place(powerGroup, beveledBox(0.036, 0.05, 0.04, mats.powerMat, 0.008, 0.002), -0.04, 0.27, 0.02);
  place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.1, 20), mats.dustMat), 0.095, 0.16, -0.16).rotation.x = Math.PI / 2;
  return null;
}
