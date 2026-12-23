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

  // 1. Sulu Bileme Makinesi (Wet Grinder): Su haznesi + geniş ıslak taş + deri honlama diski + krom destek çubuğu
  if (/sulu-bileme/.test(slug)) {
    place(motorGroup, beveledBox(0.38, 0.24, 0.26, mats.bodyMat, 0.028, 0.006), 0, 0.14, 0);
    place(motorGroup, beveledBox(0.42, 0.03, 0.3, mats.darkMetalMat, 0.015, 0.004), 0, 0.015, 0);
    addCoolingVents(motorGroup, [0, 0.14, 0.13], 5, 0.14, 0.012, 0.01, 0.022, mats.darkMetalMat, 'y');
    // Sol: Geniş ıslak bileme taşı + alt su haznesi
    const wetStone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 36), mats.tableMat);
    wetStone.rotation.z = Math.PI / 2;
    place(activeSpinner, wetStone, -0.23, 0.17, 0);
    // Sağ: Deri honlama diski
    const leatherWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 32), mats.rosewoodMat);
    leatherWheel.rotation.z = Math.PI / 2;
    place(activeSpinner, leatherWheel, 0.22, 0.17, 0);
    // Su haznesi (guardPivot)
    place(guardPivot, beveledBox(0.1, 0.11, 0.24, mats.guardMat, 0.016, 0.003), -0.23, 0.075, 0);
    // Krom üniversal bileme destek çubuğu (guideGroup)
    place(guideGroup, bentTube([[-0.28, 0.2, -0.11], [-0.28, 0.34, -0.11], [0.06, 0.34, -0.11], [0.06, 0.2, -0.11]], 0.01, mats.chromeMat), 0, 0, 0);
    place(primaryAdjustGroup, latheMesh([[0, 0], [0.022, 0], [0.022, 0.025], [0, 0.03]], mats.primaryCtrlMat), -0.28, 0.27, -0.11);
    place(secondaryAdjustGroup, latheMesh([[0, 0], [0.022, 0], [0.022, 0.025], [0, 0.03]], mats.secondaryCtrlMat), 0.06, 0.27, -0.11);
    place(powerGroup, beveledBox(0.06, 0.055, 0.03, mats.powerMat, 0.008, 0.002), 0.08, 0.14, 0.14);
    place(dustGroup, beveledBox(0.08, 0.04, 0.08, mats.dustMat, 0.01, 0.002), -0.23, 0.04, 0.12);
    return null;
  }

  // 2. Ahşap Tornası (Wood Lathe): Uzun çift yatak, fener mili, kalem dayama, punta + el çarkı
  if (/ahsap-tornasi/.test(slug)) {
    place(motorGroup, beveledBox(0.96, 0.05, 0.18, mats.castIronMat, 0.012, 0.003), 0, 0.06, 0);
    place(motorGroup, beveledBox(0.22, 0.24, 0.2, mats.bodyMat, 0.024, 0.005), -0.36, 0.2, 0);
    addCoolingVents(motorGroup, [-0.36, 0.2, 0.1], 4, 0.12, 0.012, 0.01, 0.022, mats.darkMetalMat, 'y');
    // Dönen iş parçası + ayna
    const spindle = latheMesh([[0, 0], [0.05, 0], [0.042, 0.12], [0.055, 0.25], [0.036, 0.38], [0.048, 0.5], [0, 0.5]], mats.woodHandleMat, 28);
    spindle.rotation.z = -Math.PI / 2;
    place(activeSpinner, spindle, -0.24, 0.23, 0);
    // Gezer punta (sağ)
    place(guardPivot, beveledBox(0.16, 0.22, 0.16, mats.darkMetalMat, 0.018, 0.004), 0.36, 0.19, 0);
    // Kalem dayama (tool rest)
    place(guideGroup, beveledBox(0.28, 0.04, 0.03, mats.chromeMat, 0.006, 0.002), 0.02, 0.21, 0.11);
    const wheel = latheMesh([[0, 0], [0.05, 0], [0.05, 0.015], [0.02, 0.028], [0, 0.028]], mats.primaryCtrlMat);
    wheel.rotation.z = Math.PI / 2;
    place(primaryAdjustGroup, wheel, 0.46, 0.23, 0);
    place(secondaryAdjustGroup, beveledBox(0.06, 0.08, 0.06, mats.secondaryCtrlMat, 0.01, 0.002), 0.02, 0.12, 0.09);
    place(powerGroup, beveledBox(0.075, 0.06, 0.035, mats.powerMat, 0.008, 0.002), -0.36, 0.16, 0.11);
    place(dustGroup, beveledBox(0.12, 0.04, 0.08, mats.dustMat, 0.01, 0.002), 0, 0.04, -0.1);
    return null;
  }

  // 3. Kızaklı Gönye Testeresi (Sliding Miter Saw): Döner dairesel alt tabla, çift krom kızak mili, mafsallı kafa
  if (/gonye-testeresi/.test(slug)) {
    place(motorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.05, 36), mats.castIronMat), 0, 0.03, 0.04);
    place(motorGroup, beveledBox(0.68, 0.04, 0.22, mats.tableMat, 0.014, 0.003), 0, 0.05, -0.02);
    // Çift krom kızak mili
    place(motorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 18), mats.chromeMat), -0.05, 0.24, -0.08).rotation.x = Math.PI / 2;
    place(motorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 18), mats.chromeMat), 0.05, 0.24, -0.08).rotation.x = Math.PI / 2;
    // Mafsallı motor kafası + üst D-kabza
    place(motorGroup, beveledBox(0.22, 0.18, 0.22, mats.bodyMat, 0.026, 0.005), 0.08, 0.34, 0.04);
    place(motorGroup, bentTube([[0, 0.36, 0.12], [0, 0.46, 0.24], [0, 0.36, 0.32]], 0.018, mats.rubberMat), 0, 0, 0);
    place(activeSpinner, createToothedBlade(0.145, 0.01, 32, mats.bladeMat, mats.bladeAccentMat, 'x'), -0.02, 0.26, 0.05);
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.032, 32, 1, false, 0, Math.PI * 1.1), mats.guardMat);
    guard.rotation.z = Math.PI / 2;
    place(guardPivot, guard, -0.02, 0.27, 0.05);
    place(guideGroup, beveledBox(0.62, 0.09, 0.03, mats.guideMat, 0.008, 0.002), 0, 0.1, -0.08);
    place(primaryAdjustGroup, beveledBox(0.055, 0.035, 0.16, mats.primaryCtrlMat, 0.01, 0.002), 0, 0.05, 0.31);
    place(secondaryAdjustGroup, beveledBox(0.05, 0.05, 0.05, mats.secondaryCtrlMat, 0.01, 0.002), 0, 0.24, -0.26);
    place(powerGroup, beveledBox(0.035, 0.05, 0.04, mats.powerMat, 0.008, 0.002), 0, 0.42, 0.24);
    const bag = latheMesh([[0, 0], [0.032, 0], [0.06, 0.08], [0.05, 0.18], [0, 0.21]], mats.canvasBagMat, 20);
    bag.rotation.x = -Math.PI / 2;
    place(dustGroup, bag, -0.02, 0.3, -0.14);
    return null;
  }

  // 4. Bant ve Disk Zımpara (Belt & Disc Sander)
  if (/bant-ve-disk/.test(slug)) {
    place(motorGroup, beveledBox(0.54, 0.18, 0.3, mats.castIronMat, 0.02, 0.005), 0, 0.09, 0);
    // Yatay zımpara bandı gövdesi
    place(motorGroup, beveledBox(0.46, 0.12, 0.16, mats.bodyMat, 0.024, 0.005), -0.06, 0.24, -0.04);
    place(activeSpinner, beveledBox(0.44, 0.03, 0.14, mats.abrasiveMat, 0.012, 0.002), -0.06, 0.31, -0.04);
    // Sağ yanda büyük zımpara diski + tabla
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 32), mats.abrasiveMat);
    disc.rotation.z = Math.PI / 2;
    place(activeSpinner, disc, 0.29, 0.22, 0.04);
    place(guideGroup, beveledBox(0.14, 0.024, 0.24, mats.tableMat, 0.008, 0.002), 0.37, 0.16, 0.04);
    place(guardPivot, beveledBox(0.08, 0.16, 0.14, mats.guardMat, 0.012, 0.003), 0.24, 0.24, 0.04);
    place(primaryAdjustGroup, beveledBox(0.05, 0.04, 0.05, mats.primaryCtrlMat, 0.01, 0.002), -0.28, 0.24, 0.05);
    place(secondaryAdjustGroup, beveledBox(0.04, 0.04, 0.04, mats.secondaryCtrlMat, 0.01, 0.002), 0.34, 0.11, 0.04);
    place(powerGroup, beveledBox(0.08, 0.06, 0.035, mats.powerMat, 0.008, 0.002), -0.06, 0.1, 0.16);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.1, 20), mats.dustMat), 0.22, 0.1, -0.16).rotation.x = Math.PI / 2;
    return null;
  }

  // 5. Salınımlı Silindir Zımpara (Oscillating Spindle Sander)
  if (/salinimli-silindir/.test(slug)) {
    place(motorGroup, beveledBox(0.42, 0.28, 0.42, mats.bodyMat, 0.028, 0.006), 0, 0.14, 0);
    place(motorGroup, beveledBox(0.48, 0.035, 0.48, mats.castIronMat, 0.018, 0.004), 0, 0.3, 0);
    place(activeSpinner, new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.18, 28), mats.abrasiveMat), 0, 0.4, 0);
    place(guardPivot, new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.012, 28), mats.darkMetalMat), 0, 0.32, 0);
    place(guideGroup, beveledBox(0.18, 0.025, 0.06, mats.guideMat, 0.008, 0.002), 0.15, 0.33, 0);
    place(primaryAdjustGroup, beveledBox(0.05, 0.04, 0.05, mats.primaryCtrlMat, 0.01, 0.002), -0.18, 0.2, 0.22);
    place(secondaryAdjustGroup, beveledBox(0.05, 0.04, 0.05, mats.secondaryCtrlMat, 0.01, 0.002), 0.18, 0.2, 0.22);
    place(powerGroup, beveledBox(0.085, 0.065, 0.035, mats.powerMat, 0.008, 0.002), 0, 0.18, 0.22);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.1, 20), mats.dustMat), 0, 0.14, -0.24).rotation.x = Math.PI / 2;
    return null;
  }

  // 6. Tezgâh Tipi Kıl Testere (Scroll Saw)
  if (/kil-testere/.test(slug)) {
    place(motorGroup, beveledBox(0.24, 0.12, 0.58, mats.castIronMat, 0.02, 0.004), 0, 0.06, 0);
    place(motorGroup, bentTube([[0, 0.12, -0.24], [0, 0.42, -0.24], [0, 0.42, 0.16]], 0.026, mats.bodyMat), 0, 0, 0);
    place(guideGroup, beveledBox(0.32, 0.03, 0.38, mats.tableMat, 0.016, 0.003), 0, 0.2, 0.12);
    place(activeSpinner, beveledBox(0.005, 0.22, 0.01, mats.bladeMat, 0.001, 0.001), 0, 0.29, 0.14);
    place(guardPivot, beveledBox(0.06, 0.08, 0.08, mats.guardMat, 0.01, 0.002), 0, 0.27, 0.14);
    place(primaryAdjustGroup, latheMesh([[0, 0], [0.025, 0], [0.025, 0.025], [0, 0.03]], mats.primaryCtrlMat), 0, 0.44, -0.22);
    place(secondaryAdjustGroup, beveledBox(0.05, 0.04, 0.04, mats.secondaryCtrlMat, 0.01, 0.002), 0.12, 0.16, 0.12);
    place(powerGroup, beveledBox(0.075, 0.06, 0.035, mats.powerMat, 0.008, 0.002), 0.12, 0.08, 0.18);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.08, 20), mats.dustMat), 0, 0.08, -0.3).rotation.x = Math.PI / 2;
    return null;
  }

  // 7. Şerit Testere
  if (/serit-testere/.test(slug)) {
    place(motorGroup, beveledBox(0.46, 0.06, 0.38, mats.castIronMat, 0.02, 0.005), 0, 0.03, 0);
    place(motorGroup, beveledBox(0.18, 0.96, 0.24, mats.bodyMat, 0.025, 0.006), -0.14, 0.54, 0);
    addCoolingVents(motorGroup, [-0.23, 0.42, 0], 5, 0.012, 0.014, 0.14, 0.028, mats.darkMetalMat, 'y');
    place(motorGroup, beveledBox(0.48, 0.036, 0.44, mats.castIronMat, 0.016, 0.004), 0.05, 0.48, 0);
    const topWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.045, 32), mats.bladeAccentMat);
    topWheel.rotation.x = Math.PI / 2;
    place(activeSpinner, topWheel, -0.02, 0.85, 0.05);
    place(activeSpinner, topWheel.clone(), -0.02, 0.23, 0.05);
    place(activeSpinner, beveledBox(0.006, 0.64, 0.016, mats.bladeMat, 0.002, 0.001), 0.12, 0.54, 0.05);
    place(guardPivot, beveledBox(0.075, 0.14, 0.085, mats.guardMat, 0.012, 0.003), 0.12, 0.62, 0.05);
    place(guideGroup, beveledBox(0.032, 0.065, 0.44, mats.guideMat, 0.008, 0.002), 0.21, 0.53, 0);
    place(primaryAdjustGroup, latheMesh([[0, 0], [0.042, 0], [0.042, 0.025], [0.018, 0.045], [0, 0.045]], mats.primaryCtrlMat), -0.02, 0.98, 0.04);
    place(secondaryAdjustGroup, beveledBox(0.04, 0.04, 0.05, mats.secondaryCtrlMat, 0.01, 0.002), 0.19, 0.42, 0.16);
    place(powerGroup, beveledBox(0.09, 0.075, 0.04, mats.powerMat, 0.01, 0.003), -0.14, 0.56, 0.13);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.11, 24), mats.dustMat), -0.14, 0.18, -0.15).rotation.x = Math.PI / 2;
    return null;
  }

  // 8. Planya / Kalınlık
  if (/planya|kalinlik/.test(slug)) {
    place(motorGroup, beveledBox(0.76, 0.24, 0.34, mats.darkMetalMat, 0.022, 0.005), 0, 0.12, 0);
    place(motorGroup, beveledBox(0.88, 0.038, 0.32, mats.tableMat, 0.012, 0.003), 0, 0.26, 0);
    place(motorGroup, beveledBox(0.3, 0.24, 0.38, mats.bodyMat, 0.028, 0.006), 0, 0.4, 0);
    addCoolingVents(motorGroup, [0, 0.42, 0.19], 6, 0.18, 0.012, 0.01, 0.024, mats.darkMetalMat, 'y');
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

  // 9. Sütunlu Matkap — tabla eğimi kafayı değil guideGroup'u döndürür; mil quill yukarı-aşağı
  if (/sutunlu-matkap/.test(slug)) {
    place(motorGroup, beveledBox(0.36, 0.05, 0.46, mats.castIronMat, 0.024, 0.005), 0, 0.025, 0);
    place(motorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.84, 28), mats.chromeMat), 0, 0.46, -0.12);
    place(motorGroup, beveledBox(0.24, 0.25, 0.4, mats.bodyMat, 0.03, 0.007), 0, 0.78, 0.02);
    addCoolingVents(motorGroup, [0.12, 0.79, -0.04], 5, 0.01, 0.014, 0.16, 0.026, mats.darkMetalMat, 'y');
    place(guideGroup, beveledBox(0.28, 0.03, 0.28, mats.tableMat, 0.015, 0.003), 0, 0.36, 0.06);
    place(activeSpinner, latheMesh([[0, 0], [0.028, 0], [0.03, 0.06], [0.02, 0.11], [0.007, 0.11], [0.007, 0.24], [0, 0.24]], mats.chromeMat), 0, 0.44, 0.12);
    place(guardPivot, beveledBox(0.12, 0.12, 0.12, mats.guardMat, 0.018, 0.003), 0, 0.51, 0.14);
    place(primaryAdjustGroup, bentTube([[0.12, 0.72, 0.08], [0.22, 0.72, 0.08], [0.26, 0.62, 0.14]], 0.012, mats.primaryCtrlMat), 0, 0, 0);
    place(secondaryAdjustGroup, beveledBox(0.05, 0.04, 0.04, mats.secondaryCtrlMat, 0.01, 0.002), 0.12, 0.34, -0.06);
    place(powerGroup, beveledBox(0.085, 0.065, 0.04, mats.powerMat, 0.01, 0.003), -0.11, 0.74, 0.16);
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.09, 20), mats.dustMat), 0, 0.36, -0.09).rotation.x = Math.PI / 2;

    const {activeHeadPivot, guardPivot: guard, guideGroup: tableGrp, primaryAdjustGroup: depthCrank, secondaryAdjustGroup: tiltKnob} = groups;
    let spinAngle = 0;

    return (state, dt, simFrame, workpieceGroup, boardOffcut) => {
      const primaryNorm = THREE.MathUtils.clamp(state.primaryParam / 100, 0, 1);
      const guideNorm = THREE.MathUtils.clamp(state.guideParam / 100, 0, 1);
      const running = Boolean(simFrame?.running);
      const speed = simFrame?.motorSpeedFactor ?? 0;

      activeHeadPivot.rotation.set(0, 0, 0);
      activeHeadPivot.position.set(0, -primaryNorm * 0.14, 0);

      tableGrp.rotation.set(
        THREE.MathUtils.degToRad(-state.secondaryParam),
        0,
        0
      );
      tableGrp.position.set((guideNorm - 0.5) * 0.08, 0.36, 0.06);

      guard.rotation.x = -THREE.MathUtils.degToRad(state.guardRaisedDeg);
      guard.position.y = THREE.MathUtils.clamp(state.guardRaisedDeg / 45, 0, 1) * 0.1;

      depthCrank.rotation.z = primaryNorm * 0.75;
      tiltKnob.rotation.x = THREE.MathUtils.degToRad(state.secondaryParam) * 0.35;

      if (running && speed > 0.05) {
        spinAngle += dt * 18 * speed;
      }
      activeSpinner.rotation.z = spinAngle;

      if (running && simFrame && simFrame.particleIntensity > 0.08 && workpieceGroup) {
        workpieceGroup.visible = true;
        workpieceGroup.position.set(0, 0.38, 0.06);
      } else if (workpieceGroup) {
        workpieceGroup.visible = false;
      }
    };
  }

  // 9b. Tezgâh Tipi Freze (Spindle Moulder / Router Table — Bosch GTS 254 düzeyinde endüstriyel PBR detay!)
  if (/tezgah-tipi-freze/.test(slug)) {
    const isHeavy = ctx.product.slug.includes('hf60');
    const mainTableW = isHeavy ? 0.62 : 0.48;
    const wingW = isHeavy ? 0.22 : 0.16;
    const tableD = isHeavy ? 0.48 : 0.42;
    const cabH = 0.38;

    // 4 kauçuk titreşim sönümleyici ayak + çelik taban şasisi
    const footCoords: Array<[number, number]> = [
      [-0.2, -0.17], [0.2, -0.17], [-0.2, 0.17], [0.2, 0.17],
    ];
    footCoords.forEach(([fx, fz]) => {
      place(motorGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.028, 18), mats.rubberMat), fx, 0.014, fz);
    });
    place(motorGroup, beveledBox(0.46, 0.024, 0.4, mats.darkMetalMat, 0.012, 0.003), 0, 0.036, 0);

    // Ana sac gövde kabini + ön servis paneli + yan soğutma menfezleri
    place(motorGroup, beveledBox(0.44, cabH, 0.38, mats.bodyMat, 0.022, 0.006), 0, 0.048 + cabH / 2, 0);
    place(motorGroup, beveledBox(0.36, cabH * 0.72, 0.014, mats.darkMetalMat, 0.01, 0.002), 0, 0.048 + cabH / 2, 0.19);
    addCoolingVents(motorGroup, [0.222, 0.24, 0], 6, 0.01, 0.014, 0.2, 0.028, mats.darkMetalMat, 'y');
    addCoolingVents(motorGroup, [-0.222, 0.24, 0], 6, 0.01, 0.014, 0.2, 0.028, mats.darkMetalMat, 'y');

    // Dökme demir hassas ana tabla + sol/sağ galvanizli çelik uzatma kanatları + gönye T-kanalı
    const tableY = 0.048 + cabH + 0.022;
    place(motorGroup, beveledBox(mainTableW, 0.04, tableD, mats.castIronMat, 0.012, 0.004), 0, tableY, 0);
    place(motorGroup, beveledBox(wingW, 0.028, tableD * 0.96, mats.tableMat, 0.008, 0.003), -(mainTableW / 2 + wingW / 2 - 0.004), tableY - 0.004, 0);
    place(motorGroup, beveledBox(wingW, 0.028, tableD * 0.96, mats.tableMat, 0.008, 0.003), mainTableW / 2 + wingW / 2 - 0.004, tableY - 0.004, 0);
    // T-kanalı (ön gönye kızağı oluğu) + iç içe 3 konsantrik boğaz halkası
    place(motorGroup, beveledBox(mainTableW + wingW * 1.9, 0.006, 0.018, mats.darkMetalMat, 0.002, 0.001), 0, tableY + 0.02, 0.13);
    [0.082, 0.056, 0.036].forEach((r, idx) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.005, 32), idx === 1 ? mats.primaryCtrlMat : mats.darkMetalMat);
      place(motorGroup, ring, 0, tableY + 0.021 + idx * 0.0005, 0);
    });

    // Hassas dikey freze mili + 4 kanatlı karbür profil bıçak kafası (activeSpinner)
    const spindleHead = new THREE.Group();
    place(spindleHead, latheMesh([[0, 0], [0.016, 0], [0.016, 0.095], [0.022, 0.1], [0, 0.105]], mats.chromeMat, 24), 0, 0, 0);
    place(spindleHead, new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.046, 28), mats.bladeMat), 0, 0.052, 0);
    // 4 adet karbür kesici kanat
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const wing = beveledBox(0.016, 0.042, 0.008, mats.bladeAccentMat, 0.002, 0.001);
      wing.position.set(Math.cos(a) * 0.044, 0.052, Math.sin(a) * 0.044);
      wing.rotation.y = -a;
      spindleHead.add(wing);
    }
    place(activeSpinner, spindleHead, 0, tableY + 0.02, 0);

    // Şeffaf polikarbonat üst koruyucu başlık + baskı tarağı (guardPivot)
    place(guardPivot, beveledBox(0.18, 0.095, 0.14, mats.guardMat, 0.016, 0.003), 0, tableY + 0.088, 0.02);
    place(guardPivot, beveledBox(0.14, 0.018, 0.05, mats.primaryCtrlMat, 0.006, 0.002), 0, tableY + 0.06, 0.1);

    // Çift parçalı anodize alüminyum güvenlik dayaması + mikrometre kilit topuzları (guideGroup)
    const fenceW = (mainTableW + wingW * 1.5) * 0.44;
    place(guideGroup, beveledBox(fenceW, 0.105, 0.028, mats.guideMat, 0.006, 0.002), -(fenceW / 2 + 0.055), tableY + 0.072, -0.085);
    place(guideGroup, beveledBox(fenceW, 0.105, 0.028, mats.guideMat, 0.006, 0.002), fenceW / 2 + 0.055, tableY + 0.072, -0.085);
    place(guideGroup, beveledBox(0.14, 0.115, 0.08, mats.darkMetalMat, 0.01, 0.002), 0, tableY + 0.076, -0.115);

    // Ön mil yüksekliği el çarkı + krom çevirme kolu (primaryAdjustGroup)
    const crankGroup = new THREE.Group();
    const wheel = latheMesh([[0, 0], [0.055, 0], [0.055, 0.016], [0.024, 0.028], [0, 0.028]], mats.primaryCtrlMat, 24);
    wheel.rotation.x = Math.PI / 2;
    crankGroup.add(wheel);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.045, 14), mats.chromeMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.04, 0, 0.032);
    crankGroup.add(knob);
    place(primaryAdjustGroup, crankGroup, 0.02, 0.25, 0.205);

    // Sağ üst dayama kilit kolu (secondaryAdjustGroup)
    place(secondaryAdjustGroup, latheMesh([[0, 0], [0.022, 0], [0.022, 0.026], [0.012, 0.04], [0, 0.04]], mats.secondaryCtrlMat), 0.19, tableY + 0.125, -0.11);

    // Ön manyetik NVR emniyet şalteri — Yeşil (I) / Kırmızı (O) gömme düğmeler (powerGroup)
    place(powerGroup, beveledBox(0.095, 0.075, 0.034, mats.darkMetalMat, 0.008, 0.002), -0.12, 0.26, 0.205);
    place(powerGroup, beveledBox(0.028, 0.026, 0.012, mats.powerMat, 0.004, 0.001), -0.14, 0.265, 0.224);
    place(powerGroup, beveledBox(0.028, 0.026, 0.016, mats.primaryCtrlMat, 0.004, 0.001), -0.1, 0.265, 0.226);

    // Arka Ø100 mm toz emiş çıkışı (dustGroup)
    place(dustGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.12, 24), mats.dustMat), 0, tableY + 0.075, -0.185).rotation.x = Math.PI / 2;
    return null;
  }

  // 10. Tezgâh Testeresi
  place(motorGroup, bentTube([[-0.34, 0.04, -0.26], [-0.34, 0.46, -0.26], [0.34, 0.46, -0.26], [0.34, 0.04, -0.26]], 0.018, mats.darkMetalMat), 0, 0, 0);
  place(motorGroup, bentTube([[-0.34, 0.04, 0.26], [-0.34, 0.46, 0.26], [0.34, 0.46, 0.26], [0.34, 0.04, 0.26]], 0.018, mats.darkMetalMat), 0, 0, 0);
  place(motorGroup, beveledBox(0.54, 0.26, 0.44, mats.bodyMat, 0.028, 0.006), 0, 0.34, 0);
  addCoolingVents(motorGroup, [0.27, 0.34, 0], 5, 0.01, 0.014, 0.22, 0.028, mats.darkMetalMat, 'y');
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
