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
    place(motorGroup, beveledBox(0.46, 0.06, 0.38, mats.castIronMat, 0.02, 0.005), 0, 0.03, 0);
    place(motorGroup, beveledBox(0.18, 0.96, 0.24, mats.bodyMat, 0.025, 0.006), -0.14, 0.54, 0);
    addCoolingVents(motorGroup, [-0.23, 0.42, 0], 5, 0.012, 0.014, 0.14, 0.028, 'y', mats.darkMetalMat);
    place(motorGroup, beveledBox(0.48, 0.036, 0.44, mats.castIronMat, 0.016, 0.004), 0.05, 0.48, 0);
    const topWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.045, 32), mats.bladeAccentMat);
    topWheel.rotation.x = Math.PI / 2;
    place(activeSpinner, topWheel, -0.02, 0.85, 0.05);
    const botWheel = topWheel.clone();
    place(activeSpinner, botWheel, -0.02, 0.23, 0.05);
    place(activeSpinner, beveledBox(0.006, 0.64, 0.016, mats.bladeMat, 0.002, 0.001), 0.12, 0.54, 0.05);
    place(guardPivot, beveledBox(0.075, 0.14, 0.085, mats.guardMat, 0.012, 0.003), 0.12, 0.62, 0.05);
    place(guideGroup, beveledBox(0.032, 0.065, 0.44, mats.guideMat, 0.008, 0.002), 0.21, 0.53, 0);
    place(primaryAdjustGroup, latheMesh([[0, 0], [0.042, 0], [0.042, 0.025], [0.018, 0.045], [0, 0.045]], mats.primaryCtrlMat), -0.02, 0.98, 0.04);
    place(secondaryAdjustGroup, beveledBox(0.04, 0.04, 0.05, mats.secondaryCtrlMat, 0.01, 0.002), 0.19, 0.42, 0.16);
    place(powerGroup, beveledBox(0.09, 0.075, 0.04, mats.powerMat, 0.01, 0.003), -0.14, 0.56, 0.13);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.11, 24), mats.dustMat), -0.14, 0.18, -0.15).rotation.x = Math.PI / 2;
    return null;
  }

  if (/planya|kalinlik/.test(slug)) {
    place(motorGroup, beveledBox(0.76, 0.24, 0.34, mats.darkMetalMat, 0.022, 0.005), 0, 0.12, 0);
    place(motorGroup, beveledBox(0.88, 0.038, 0.32, mats.tableMat, 0.012, 0.003), 0, 0.26, 0);
    place(motorGroup, beveledBox(0.3, 0.24, 0.38, mats.bodyMat, 0.028, 0.006), 0, 0.4, 0);
    addCoolingVents(motorGroup, [0, 0.42, 0.19], 6, 0.18, 0.012, 0.01, 0.024, 'y', mats.darkMetalMat);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.31, 32), mats.chromeMat);
    drum.rotation.x = Math.PI / 2;
    place(activeSpinner, drum, 0, 0.33, 0);
    place(guardPivot, beveledBox(0.24, 0.028, 0.28, mats.guardMat, 0.01, 0.003), 0, 0.42, 0.05);
    place(guideGroup, beveledBox(0.46, 0.1, 0.028, mats.guideMat, 0.008, 0.002), 0, 0.34, -0.13);
    place(primaryAdjustGroup, bentTube([[0, 0.52, 0], [0, 0.58, 0], [0.09, 0.58, 0], [0.09, 0.63, 0]], 0.012, mats.primaryCtrlMat), 0, 0, 0);
    place(secondaryAdjustGroup, beveledBox(0.05, 0.04, 0.04, mats.secondaryCtrlMat, 0.01, 0.002), -0.34, 0.2, 0.17);
    place(powerGroup, beveledBox(0.095, 0.075, 0.04, mats.powerMat, 0.01, 0.003), -0.22, 0.18, 0.18);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.054, 0.12, 24), mats.dustMat), 0, 0.38, -0.24).rotation.x = Math.PI / 2;
    return null;
  }

  if (/sutunlu-matkap/.test(slug)) {
    place(motorGroup, beveledBox(0.36, 0.05, 0.46, mats.castIronMat, 0.024, 0.005), 0, 0.025, 0);
    place(motorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.84, 28), mats.chromeMat), 0, 0.46, -0.12);
    place(motorGroup, beveledBox(0.24, 0.25, 0.4, mats.bodyMat, 0.03, 0.007), 0, 0.78, 0.02);
    addCoolingVents(motorGroup, [0.12, 0.79, -0.04], 5, 0.01, 0.014, 0.16, 0.026, 'y', mats.darkMetalMat);
    place(guideGroup, beveledBox(0.28, 0.03, 0.28, mats.tableMat, 0.015, 0.003), 0, 0.36, 0.06);
    place(activeSpinner, latheMesh([[0, 0], [0.028, 0], [0.03, 0.06], [0.02, 0.11], [0.007, 0.11], [0.007, 0.24], [0, 0.24]], mats.chromeMat), 0, 0.44, 0.12);
    place(guardPivot, beveledBox(0.12, 0.12, 0.12, mats.guardMat, 0.018, 0.003), 0, 0.51, 0.14);
    place(primaryAdjustGroup, bentTube([[0.12, 0.72, 0.08], [0.22, 0.72, 0.08], [0.26, 0.62, 0.14]], 0.012, mats.primaryCtrlMat), 0, 0, 0);
    place(secondaryAdjustGroup, beveledBox(0.05, 0.04, 0.04, mats.secondaryCtrlMat, 0.01, 0.002), 0.12, 0.34, -0.06);
    place(powerGroup, beveledBox(0.085, 0.065, 0.04, mats.powerMat, 0.01, 0.003), -0.11, 0.74, 0.16);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.09, 20), mats.dustMat), 0, 0.36, -0.09).rotation.x = Math.PI / 2;
    return null;
  }

  // Default stationary saw / miter saw / bench router / lathe / sander with real toothed blade & tubular roll-cage
  place(motorGroup, bentTube([[-0.34, 0.04, -0.26], [-0.34, 0.46, -0.26], [0.34, 0.46, -0.26], [0.34, 0.04, -0.26]], 0.018, mats.darkMetalMat), 0, 0, 0);
  place(motorGroup, bentTube([[-0.34, 0.04, 0.26], [-0.34, 0.46, 0.26], [0.34, 0.46, 0.26], [0.34, 0.04, 0.26]], 0.018, mats.darkMetalMat), 0, 0, 0);
  place(motorGroup, beveledBox(0.54, 0.26, 0.44, mats.bodyMat, 0.028, 0.006), 0, 0.34, 0);
  addCoolingVents(motorGroup, [0.27, 0.34, 0], 5, 0.01, 0.014, 0.22, 0.028, 'y', mats.darkMetalMat);
  place(motorGroup, beveledBox(0.84, 0.042, 0.62, mats.tableMat, 0.016, 0.004), 0, 0.5, 0);
  place(activeSpinner, createToothedBlade(0.16, 0.012, 32, mats.bladeMat, mats.bladeAccentMat, 'x'), 0, 0.53, 0);
  place(guardPivot, beveledBox(0.068, 0.1, 0.3, mats.guardMat, 0.018, 0.004), 0, 0.62, 0.02);
  place(guideGroup, beveledBox(0.042, 0.075, 0.64, mats.guideMat, 0.01, 0.003), 0.23, 0.56, 0);
  const wheel = latheMesh([[0, 0], [0.065, 0], [0.065, 0.018], [0.03, 0.032], [0, 0.032]], mats.primaryCtrlMat);
  wheel.rotation.x = Math.PI / 2;
  place(primaryAdjustGroup, wheel, 0, 0.34, 0.24);
  place(secondaryAdjustGroup, beveledBox(0.05, 0.04, 0.03, mats.secondaryCtrlMat, 0.01, 0.002), 0.19, 0.34, 0.24);
  place(powerGroup, beveledBox(0.1, 0.08, 0.04, mats.powerMat, 0.012, 0.003), -0.23, 0.36, 0.25);
  place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.05, 0.12, 24), mats.dustMat), 0, 0.33, -0.3).rotation.x = Math.PI / 2;
  return null;
}
