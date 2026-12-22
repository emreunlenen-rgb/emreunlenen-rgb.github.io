import * as THREE from 'three';
import type {Gts254MachineState} from '../data/boschGts254';
import type {SimulationFrame} from '../engine/machineSimulationEngine';
import type {ProceduralTextureBundle} from '../engine/proceduralTextures';

export interface BoschGts254Rig {
  root: THREE.Group;
  interactiveRoots: Map<string, THREE.Object3D>;
  selectableMeshes: THREE.Mesh[];
  applyKinematics: (state: Gts254MachineState, delta: number, simFrame?: SimulationFrame) => void;
  setHighlight: (selectedPartId: string | null, relatedPartIds: string[], hoveredPartId: string | null) => void;
  setTechnicalWireframe: (enabled: boolean) => void;
  dispose: () => void;
}

const AMBER_SELECT = new THREE.Color('#D69A4A');
const SAGE_RELATED = new THREE.Color('#87917F');
const HOVER_TINT = new THREE.Color('#E8B974');
const BLACK_COLOR = new THREE.Color('#000000');

function createSawBladeGeometry(): THREE.ExtrudeGeometry {
  const outerR = 0.127; // 254 mm diameter -> 127 mm radius
  const rootR = 0.116;
  const teeth = 24;
  const shape = new THREE.Shape();

  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const aTip = ((i + 0.25) / teeth) * Math.PI * 2;
    const aBack = ((i + 0.62) / teeth) * Math.PI * 2;
    const aGullet = ((i + 0.84) / teeth) * Math.PI * 2;

    const x0 = Math.cos(a0) * rootR;
    const y0 = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);

    shape.lineTo(Math.cos(aTip) * outerR, Math.sin(aTip) * outerR);
    shape.lineTo(Math.cos(aBack) * (outerR - 0.004), Math.sin(aBack) * (outerR - 0.004));
    shape.lineTo(Math.cos(aGullet) * (rootR - 0.003), Math.sin(aGullet) * (rootR - 0.003));
  }
  shape.closePath();

  // 30 mm center arbor hole
  const arborHole = new THREE.Path();
  arborHole.absarc(0, 0, 0.015, 0, Math.PI * 2, false);
  shape.holes.push(arborHole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0026,
    bevelEnabled: true,
    bevelThickness: 0.0005,
    bevelSize: 0.0004,
    bevelSegments: 1,
    curveSegments: 16,
  });
  geo.center();
  // Normalize planar UVs so circular saw blade texture maps cleanly across the disk
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) / (outerR * 2) + 0.5;
    uvs[i * 2 + 1] = pos.getY(i) / (outerR * 2) + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

function createRivingKnifeGeometry(): THREE.ExtrudeGeometry {
  // Curved stainless steel fin sitting closely behind the 254 mm saw blade
  const shape = new THREE.Shape();
  shape.moveTo(-0.02, -0.09);
  shape.lineTo(0.01, -0.09);
  shape.quadraticCurveTo(0.032, -0.01, 0.018, 0.085);
  shape.lineTo(0.002, 0.118);
  shape.lineTo(-0.024, 0.112);
  shape.quadraticCurveTo(0.002, 0.01, -0.02, -0.09);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0024,
    bevelEnabled: true,
    bevelThickness: 0.0004,
    bevelSize: 0.0004,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

function createPushStickGeometry(): THREE.ExtrudeGeometry {
  // Ergonomic notched woodworking push stick silhouette
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.28, 0);
  shape.lineTo(0.30, 0.026);
  shape.lineTo(0.27, 0.034);
  shape.lineTo(0.26, 0.016); // push heel notch
  shape.lineTo(0.09, 0.038);
  shape.lineTo(0.04, 0.115);
  shape.lineTo(-0.012, 0.105);
  shape.lineTo(0.025, 0.032);
  shape.lineTo(0, 0.018);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createGuardHoodGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.145, 0);
  shape.lineTo(-0.115, 0.045);
  shape.quadraticCurveTo(0.0, 0.072, 0.132, 0.042);
  shape.lineTo(0.165, 0.005);
  shape.lineTo(0.145, -0.004);
  shape.lineTo(-0.145, -0.004);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function buildBoschGts254(
  textures: ProceduralTextureBundle,
  isSoftwareGl: boolean
): BoschGts254Rig {
  const root = new THREE.Group();
  root.name = 'bosch_gts_254_root';

  const interactiveRoots = new Map<string, THREE.Object3D>();
  const selectableMeshes: THREE.Mesh[] = [];
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };

  // --- Physically-Based Material Library (varied roughness & metalness) ---
  const matBoschBlue = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#005691',
      roughness: 0.42,
      metalness: 0.08,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
    })
  );
  const matBoschDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#202326',
      roughness: 0.56,
      metalness: 0.14,
    })
  );
  const matSteelStand = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#25272A',
      roughness: 0.62,
      metalness: 0.38,
    })
  );
  const matRubber = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#171819',
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const matAluminumTable = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D2D7DC',
      map: textures.brushedAluminumMap,
      roughness: 0.28,
      metalness: 0.84,
    })
  );
  const matSatinAluminum = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#DCE0E4',
      roughness: 0.24,
      metalness: 0.88,
    })
  );
  const matChromeRod = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E4E8EC',
      roughness: 0.15,
      metalness: 0.94,
    })
  );
  const matBoschRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C8232C',
      roughness: 0.38,
      metalness: 0.06,
    })
  );
  const matSwitchGreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1D7D47',
      roughness: 0.42,
      metalness: 0.05,
    })
  );
  const matToolSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B8C0C8',
      roughness: 0.22,
      metalness: 0.92,
    })
  );
  const matSawBlade = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D5DCE2',
      map: textures.sawBladeMap,
      roughness: 0.24,
      metalness: 0.9,
    })
  );
  const matPolycarbonateGuard = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#E5EEF5',
      roughness: 0.1,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.82,
      thickness: 0.015,
      ior: 1.56,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.92,
      depthWrite: false,
    })
  );
  const matRipScale = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.ripScaleMap,
      roughness: 0.42,
      metalness: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const matBevelScale = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.bevelScaleMap,
      roughness: 0.36,
      metalness: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const matBoschBadge = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.boschBadgeMap,
      roughness: 0.35,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const matMiterDial = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.miterScaleMap,
      roughness: 0.32,
      metalness: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const matPushStick = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D98E2B',
      roughness: 0.48,
      metalness: 0.04,
    })
  );

  // Clone material per interactive part so highlighting one part never colors unrelated meshes
  function makeInteractiveGroup(partId: string): THREE.Group {
    const grp = new THREE.Group();
    grp.name = `part_${partId.replace(/-/g, '_')}`;
    grp.userData.partId = partId;
    interactiveRoots.set(partId, grp);
    return grp;
  }

  function registerInteractiveMesh(mesh: THREE.Mesh, partId: string) {
    // Clone material so emissive highlight is isolated to this part
    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map((m) => trackMat(m.clone()));
    } else {
      mesh.material = trackMat(mesh.material.clone());
    }
    mesh.userData.partId = partId;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.layers.enable(1); // Raycaster layer 1 for crisp, fast picking
    selectableMeshes.push(mesh);
    return mesh;
  }

  // =========================================================================
  // 1. CONTACT SHADOW PLANE (grounded at y = 0.001)
  // =========================================================================
  const contactPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.55, 1.35)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      })
    )
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.set(0.06, 0.001, 0);
  root.add(contactPlane);

  // =========================================================================
  // 2. TUBULAR STEEL OPEN STAND (y = 0 to y = 0.54)
  // =========================================================================
  const standGroup = new THREE.Group();
  standGroup.name = 'stand_group';
  root.add(standGroup);

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.59, 16));
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.028, 0.024, 16));
  const legConfigs: Array<{top: [number, number, number]; bot: [number, number, number]}> = [
    {top: [-0.23, 0.55, 0.22], bot: [-0.31, 0.012, 0.29]},
    {top: [0.23, 0.55, 0.22], bot: [0.31, 0.012, 0.29]},
    {top: [-0.23, 0.55, -0.22], bot: [-0.31, 0.012, -0.29]},
    {top: [0.23, 0.55, -0.22], bot: [0.31, 0.012, -0.29]},
  ];

  const upVec = new THREE.Vector3(0, 1, 0);
  legConfigs.forEach(({top, bot}) => {
    const vTop = new THREE.Vector3(...top);
    const vBot = new THREE.Vector3(...bot);
    const mid = vTop.clone().add(vBot).multiplyScalar(0.5);
    const dir = vTop.clone().sub(vBot);
    const leg = new THREE.Mesh(legGeo, matSteelStand);
    leg.position.copy(mid);
    leg.scale.y = dir.length() / 0.59;
    leg.quaternion.setFromUnitVectors(upVec, dir.clone().normalize());
    leg.castShadow = true;
    leg.receiveShadow = true;
    standGroup.add(leg);

    // Molded rubber anti-slip leveling foot grounded at y = 0
    const foot = new THREE.Mesh(footGeo, matRubber);
    foot.position.set(bot[0], 0.012, bot[2]);
    foot.castShadow = true;
    foot.receiveShadow = true;
    standGroup.add(foot);
  });

  // Lower horizontal tubular cross-braces
  const braceHGeoX = trackGeo(new THREE.BoxGeometry(0.56, 0.024, 0.024));
  const braceHGeoZ = trackGeo(new THREE.BoxGeometry(0.024, 0.024, 0.52));
  [0.255, -0.255].forEach((z) => {
    const b = new THREE.Mesh(braceHGeoX, matSteelStand);
    b.position.set(0, 0.22, z);
    b.castShadow = true;
    standGroup.add(b);
  });
  [-0.275, 0.275].forEach((x) => {
    const b = new THREE.Mesh(braceHGeoZ, matSteelStand);
    b.position.set(x, 0.22, 0);
    b.castShadow = true;
    standGroup.add(b);
  });

  // Upper mounting collar frame under the blue housing
  const upperFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.50, 0.028, 0.48)), matSteelStand);
  upperFrame.position.set(0, 0.545, 0);
  upperFrame.castShadow = true;
  standGroup.add(upperFrame);

  // Instanced hex bolts on stand & housing (24 bolts -> 1 draw call!)
  const boltGeo = trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 6));
  const boltInst = new THREE.InstancedMesh(boltGeo, matChromeRod, 24);
  const dummy = new THREE.Object3D();
  let bi = 0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const y of [0.22, 0.545, 0.81]) {
        dummy.position.set(sx * 0.248, y, sz * 0.242);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        boltInst.setMatrixAt(bi++, dummy.matrix);
      }
      for (const y of [0.22, 0.545, 0.81]) {
        dummy.position.set(sx * 0.254, y, sz * 0.228);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.updateMatrix();
        boltInst.setMatrixAt(bi++, dummy.matrix);
      }
    }
  }
  boltInst.instanceMatrix.needsUpdate = true;
  boltInst.computeBoundingSphere();
  standGroup.add(boltInst);

  // =========================================================================
  // 3. MOLDED BOSCH BLUE HOUSING & INTERNAL MOTOR ASSEMBLY (y = 0.55 to 0.83)
  // =========================================================================
  const housingGroup = new THREE.Group();
  housingGroup.name = 'housing_group';
  root.add(housingGroup);

  // Sculpted chamfered Bosch blue chassis
  const chassisShape = new THREE.Shape();
  chassisShape.moveTo(-0.25, -0.13);
  chassisShape.lineTo(0.25, -0.13);
  chassisShape.lineTo(0.27, 0.13);
  chassisShape.lineTo(-0.27, 0.13);
  chassisShape.closePath();

  const chassisGeo = trackGeo(
    new THREE.ExtrudeGeometry(chassisShape, {
      depth: 0.49,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    })
  );
  chassisGeo.center();
  const chassisMesh = new THREE.Mesh(chassisGeo, matBoschBlue);
  chassisMesh.position.set(0, 0.695, 0);
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  housingGroup.add(chassisMesh);

  // Recessed dark graphite front control bezel
  const frontBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.19, 0.024)), matBoschDark);
  frontBezel.position.set(0.02, 0.69, 0.254);
  frontBezel.castShadow = true;
  housingGroup.add(frontBezel);

  // Bosch GTS 254 Front Nameplate
  const badgePlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 0.056)), matBoschBadge);
  badgePlane.position.set(0.145, 0.77, 0.268);
  housingGroup.add(badgePlane);

  // Side molded ventilation louvers (InstancedMesh: 24 slats across left & right sides)
  const louverGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.012, 0.18));
  const louverInst = new THREE.InstancedMesh(louverGeo, matBoschDark, 16);
  let li = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 8; row++) {
      dummy.position.set(side * 0.272, 0.63 + row * 0.022, -0.04);
      dummy.rotation.set(0, 0, side * 0.06);
      dummy.updateMatrix();
      louverInst.setMatrixAt(li++, dummy.matrix);
    }
  }
  louverInst.instanceMatrix.needsUpdate = true;
  louverInst.computeBoundingSphere();
  housingGroup.add(louverInst);

  // Side recessed carry handles
  for (const side of [-1, 1]) {
    const handleBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.024, 0.16)), matRubber);
    handleBar.position.set(side * 0.285, 0.785, 0.06);
    handleBar.castShadow = true;
    housingGroup.add(handleBar);
  }

  // Internal 1800W Motor Cylinder (revealed in Exploded View!)
  const motorCoreGroup = new THREE.Group();
  motorCoreGroup.position.set(-0.07, 0.71, -0.02);
  const motorBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.18, 24)), matBoschDark);
  motorBody.rotation.z = Math.PI / 2;
  motorCoreGroup.add(motorBody);
  const copperRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.032, 24)),
    trackMat(new THREE.MeshStandardMaterial({color: '#B87333', roughness: 0.35, metalness: 0.85}))
  );
  copperRing.rotation.z = Math.PI / 2;
  motorCoreGroup.add(copperRing);
  housingGroup.add(motorCoreGroup);

  // =========================================================================
  // 4. CAST ALUMINUM TABLETOP (top face at y = 0.86)
  // =========================================================================
  const tabletopGroup = new THREE.Group();
  tabletopGroup.name = 'tabletop_group';
  root.add(tabletopGroup);

  // Main aluminum table slab (left + right panels leaving a clean central recess for the throat plate)
  const mainTableLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.032, 0.56)), matAluminumTable);
  mainTableLeft.position.set(-0.16, 0.844, 0);
  mainTableLeft.castShadow = true;
  mainTableLeft.receiveShadow = true;
  tabletopGroup.add(mainTableLeft);

  const mainTableRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.032, 0.56)), matAluminumTable);
  mainTableRight.position.set(0.16, 0.844, 0);
  mainTableRight.castShadow = true;
  mainTableRight.receiveShadow = true;
  tabletopGroup.add(mainTableRight);

  const tableFrontBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.032, 0.12)), matAluminumTable);
  tableFrontBridge.position.set(0, 0.844, 0.22);
  tableFrontBridge.receiveShadow = true;
  tabletopGroup.add(tableFrontBridge);

  const tableRearBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.032, 0.12)), matAluminumTable);
  tableRearBridge.position.set(0, 0.844, -0.22);
  tableRearBridge.receiveShadow = true;
  tabletopGroup.add(tableRearBridge);

  // Dual recessed Miter T-slots (left & right of blade)
  [-0.175, 0.175].forEach((xSlot) => {
    const slotMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.022, 0.004, 0.562)),
      matBoschDark
    );
    slotMesh.position.set(xSlot, 0.859, 0);
    tabletopGroup.add(slotMesh);
  });

  // Front & rear extruded rip fence guide rails
  const frontRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.044, 0.024)), matSatinAluminum);
  frontRail.position.set(0, 0.838, 0.292);
  frontRail.castShadow = true;
  tabletopGroup.add(frontRail);

  const frontScaleStrip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.56, 0.034)), matRipScale);
  frontScaleStrip.position.set(0.005, 0.838, 0.305);
  tabletopGroup.add(frontScaleStrip);

  const rearRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.036, 0.02)), matSatinAluminum);
  rearRail.position.set(0, 0.84, -0.29);
  tabletopGroup.add(rearRail);

  // =========================================================================
  // 5. TELESCOPIC RIGHT TABLE EXTENSION (part_table_extension)
  // =========================================================================
  const tableExtGroup = makeInteractiveGroup('table-extension');
  root.add(tableExtGroup);

  const extPlate = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.032, 0.56)), matAluminumTable),
    'table-extension'
  );
  extPlate.position.set(0.335, 0.844, 0);
  tableExtGroup.add(extPlate);

  // Right outer rail cap (Bosch dark trim)
  const extEdgeTrim = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.046, 0.58)), matBoschBlue),
    'table-extension'
  );
  extEdgeTrim.position.set(0.395, 0.842, 0);
  tableExtGroup.add(extEdgeTrim);

  // Dual steel telescoping guide tubes
  [0.265, -0.265].forEach((zTube) => {
    const tube = registerInteractiveMesh(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.42, 16)), matChromeRod),
      'table-extension'
    );
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0.18, 0.818, zTube);
    tableExtGroup.add(tube);
  });

  // Extended front rail segment
  const extFrontRail = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.044, 0.024)), matSatinAluminum),
    'table-extension'
  );
  extFrontRail.position.set(0.35, 0.838, 0.292);
  tableExtGroup.add(extFrontRail);

  // =========================================================================
  // 6. THROAT PLATE (part_throat_plate)
  // =========================================================================
  const throatPlateGroup = makeInteractiveGroup('throat-plate');
  root.add(throatPlateGroup);

  const throatBase = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.078, 0.008, 0.315)), matBoschRed),
    'throat-plate'
  );
  throatBase.position.set(0, 0.858, 0);
  throatPlateGroup.add(throatBase);

  // Dark kerf slot cut down the center of the throat plate
  const kerfSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.009, 0.265)), matRubber);
  kerfSlot.position.set(0, 0.8595, 0);
  throatPlateGroup.add(kerfSlot);

  // =========================================================================
  // 7. COUPLED BLADE + RIVING KNIFE + POLYCARBONATE GUARD ASSEMBLY
  // =========================================================================
  const bevelPivot = new THREE.Group();
  bevelPivot.name = 'bevel_pivot';
  bevelPivot.position.set(0, 0.86, 0); // Exact tabletop kerf pivot!
  root.add(bevelPivot);

  const liftCarriage = new THREE.Group();
  liftCarriage.name = 'lift_carriage';
  bevelPivot.add(liftCarriage);

  // 7A. 254 mm Circular Saw Blade (part_saw_blade)
  const bladeGroup = makeInteractiveGroup('saw-blade');
  liftCarriage.add(bladeGroup);

  const bladeDisk = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(createSawBladeGeometry()), matSawBlade),
    'saw-blade'
  );
  // Rotate so blade plane runs along Z (cutting direction)
  bladeDisk.rotation.y = Math.PI / 2;
  bladeGroup.add(bladeDisk);

  // Center arbor flange & locking hex nut
  const arborFlange = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 24)), matBoschDark),
    'saw-blade'
  );
  arborFlange.rotation.z = Math.PI / 2;
  bladeGroup.add(arborFlange);

  const arborNut = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 6)), matChromeRod),
    'saw-blade'
  );
  arborNut.rotation.z = Math.PI / 2;
  bladeGroup.add(arborNut);

  // 7B. Riving Knife (part_riving_knife) — moves in lockstep with blade height & bevel!
  const rivingKnifeGroup = makeInteractiveGroup('riving-knife');
  rivingKnifeGroup.position.set(0, 0.028, -0.144);
  liftCarriage.add(rivingKnifeGroup);

  const rivingMesh = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(createRivingKnifeGeometry()), matToolSteel),
    'riving-knife'
  );
  rivingMesh.rotation.y = Math.PI / 2;
  rivingKnifeGroup.add(rivingMesh);

  // 7C. Transparent Polycarbonate Blade Guard (part_blade_guard) — pivoted on riving knife top!
  const guardPivot = new THREE.Group();
  guardPivot.position.set(0, 0.138, -0.135);
  liftCarriage.add(guardPivot);

  const guardGroup = makeInteractiveGroup('blade-guard');
  guardPivot.add(guardGroup);

  const guardHood = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(createGuardHoodGeometry()), matPolycarbonateGuard),
    'blade-guard'
  );
  guardHood.rotation.y = Math.PI / 2;
  guardHood.position.set(0, -0.025, 0.138);
  guardHood.renderOrder = 6;
  guardGroup.add(guardHood);

  // Guard mounting hinge bracket & quick-release pin
  const guardHinge = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.022, 0.04)), matBoschDark),
    'blade-guard'
  );
  guardHinge.position.set(0, 0.0, 0.0);
  guardGroup.add(guardHinge);

  // Front red anti-contact tip stripe on polycarbonate hood
  const guardFrontTip = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.01, 0.032)), matBoschRed),
    'blade-guard'
  );
  guardFrontTip.position.set(0, -0.022, 0.285);
  guardGroup.add(guardFrontTip);

  // =========================================================================
  // 8. RIP FENCE ASSEMBLY (part_rip_fence)
  // =========================================================================
  const ripFenceGroup = makeInteractiveGroup('rip-fence');
  root.add(ripFenceGroup);

  // Long extruded satin aluminum fence rail
  const fenceBar = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.056, 0.59)), matSatinAluminum),
    'rip-fence'
  );
  fenceBar.position.set(0.023, 0.892, 0.0);
  ripFenceGroup.add(fenceBar);

  // Dark Bosch guide face insert on fence
  const fenceFace = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.044, 0.585)), matBoschDark),
    'rip-fence'
  );
  fenceFace.position.set(-0.001, 0.892, 0);
  ripFenceGroup.add(fenceFace);

  // Heavy front clamping carriage riding on the front scale rail
  const fenceHead = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.068, 0.062)), matBoschDark),
    'rip-fence'
  );
  fenceHead.position.set(0.024, 0.862, 0.302);
  ripFenceGroup.add(fenceHead);

  // Magnifying cursor hairline over the scale
  const fenceCursor = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.024, 0.01)), matBoschRed),
    'rip-fence'
  );
  fenceCursor.position.set(-0.002, 0.842, 0.312);
  ripFenceGroup.add(fenceCursor);

  // Eccentric Cam-Lock Handle (pivots up/down smoothly when locked/unlocked!)
  const fenceCamPivot = new THREE.Group();
  fenceCamPivot.position.set(0.024, 0.858, 0.336);
  ripFenceGroup.add(fenceCamPivot);

  const fenceCamHandle = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.018, 0.082)), matBoschRed),
    'rip-fence'
  );
  fenceCamHandle.position.set(0, -0.006, 0.036);
  fenceCamPivot.add(fenceCamHandle);

  // Rear rail hook
  const fenceRearClamp = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.052, 0.048, 0.032)), matBoschDark),
    'rip-fence'
  );
  fenceRearClamp.position.set(0.023, 0.86, -0.296);
  ripFenceGroup.add(fenceRearClamp);

  // =========================================================================
  // 9. MITER GAUGE (part_miter_gauge) — slides in left T-slot
  // =========================================================================
  const miterGaugeGroup = makeInteractiveGroup('miter-gauge');
  miterGaugeGroup.position.set(-0.175, 0.862, 0.08);
  root.add(miterGaugeGroup);

  const miterBar = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.008, 0.32)), matToolSteel),
    'miter-gauge'
  );
  miterBar.position.set(0, 0.001, -0.04);
  miterGaugeGroup.add(miterBar);

  const miterHeadPivot = new THREE.Group();
  miterHeadPivot.position.set(0, 0.008, 0.075);
  miterGaugeGroup.add(miterHeadPivot);

  const miterDial = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.01, 24, 1, false, -Math.PI / 2, Math.PI)), matMiterDial),
    'miter-gauge'
  );
  miterDial.position.set(0, 0.004, 0);
  miterHeadPivot.add(miterDial);

  const miterFenceFace = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.044, 0.016)), matSatinAluminum),
    'miter-gauge'
  );
  miterFenceFace.position.set(0, 0.024, 0.016);
  miterHeadPivot.add(miterFenceFace);

  const miterKnob = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.014, 0.046, 16)), matRubber),
    'miter-gauge'
  );
  miterKnob.position.set(0, 0.032, 0.046);
  miterHeadPivot.add(miterKnob);

  // =========================================================================
  // 10. FRONT HEIGHT HANDWHEEL (part_height_handwheel)
  // =========================================================================
  const heightWheelGroup = makeInteractiveGroup('height-handwheel');
  heightWheelGroup.position.set(0.0, 0.675, 0.276);
  root.add(heightWheelGroup);

  const wheelSpinPivot = new THREE.Group();
  heightWheelGroup.add(wheelSpinPivot);

  const wheelRim = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.058, 0.009, 14, 32)), matBoschDark),
    'height-handwheel'
  );
  wheelSpinPivot.add(wheelRim);

  const wheelHub = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.028, 20)), matBoschDark),
    'height-handwheel'
  );
  wheelHub.rotation.x = Math.PI / 2;
  wheelSpinPivot.add(wheelHub);

  // 3 spokes
  for (let s = 0; s < 3; s++) {
    const spoke = registerInteractiveMesh(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.058, 0.01)), matBoschDark),
      'height-handwheel'
    );
    const a = (s * Math.PI * 2) / 3;
    spoke.position.set(Math.sin(a) * 0.028, Math.cos(a) * 0.028, 0);
    spoke.rotation.z = -a;
    wheelSpinPivot.add(spoke);
  }

  // Red-tipped folding crank handle
  const crankHandle = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.042, 14)), matBoschRed),
    'height-handwheel'
  );
  crankHandle.rotation.x = Math.PI / 2;
  crankHandle.position.set(0, 0.056, 0.024);
  wheelSpinPivot.add(crankHandle);

  // =========================================================================
  // 11. BEVEL LOCK LEVER & GRADUATED ARC SCALE (part_bevel_lock)
  // =========================================================================
  const bevelLockGroup = makeInteractiveGroup('bevel-lock');
  bevelLockGroup.position.set(0.0, 0.675, 0.268);
  root.add(bevelLockGroup);

  const bevelArcPlate = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 0.09)), matBevelScale),
    'bevel-lock'
  );
  bevelArcPlate.position.set(-0.01, 0.055, 0.0);
  bevelLockGroup.add(bevelArcPlate);

  const bevelLeverPivot = new THREE.Group();
  bevelLeverPivot.position.set(0.072, -0.022, 0.01);
  bevelLockGroup.add(bevelLeverPivot);

  const bevelLeverArm = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.018, 0.016)), matBoschRed),
    'bevel-lock'
  );
  bevelLeverArm.position.set(0.026, 0, 0);
  bevelLeverPivot.add(bevelLeverArm);

  const bevelPointer = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.008, 0.022, 12)), matBoschRed),
    'bevel-lock'
  );
  bevelPointer.position.set(0, 0.062, 0.008);
  bevelLockGroup.add(bevelPointer);

  // =========================================================================
  // 12. MAGNETIC SAFETY SWITCH (part_safety_switch)
  // =========================================================================
  const switchGroup = makeInteractiveGroup('safety-switch');
  switchGroup.position.set(-0.185, 0.72, 0.278);
  root.add(switchGroup);

  const switchHousing = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.088, 0.118, 0.044)), matBoschDark),
    'safety-switch'
  );
  switchGroup.add(switchHousing);

  const greenStartBtn = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.024, 0.014)), matSwitchGreen),
    'safety-switch'
  );
  greenStartBtn.position.set(-0.018, 0.026, 0.022);
  switchGroup.add(greenStartBtn);

  const redStopBtn = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.024, 0.014)), matBoschRed),
    'safety-switch'
  );
  redStopBtn.position.set(0.018, 0.026, 0.022);
  switchGroup.add(redStopBtn);

  // Wide hinged red emergency paddle cover
  const emergencyPaddlePivot = new THREE.Group();
  emergencyPaddlePivot.position.set(0, -0.005, 0.025);
  switchGroup.add(emergencyPaddlePivot);

  const emergencyPaddle = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.072, 0.056, 0.012)), matBoschRed),
    'safety-switch'
  );
  emergencyPaddle.position.set(0, -0.024, 0.006);
  emergencyPaddlePivot.add(emergencyPaddle);

  // =========================================================================
  // 13. SIDE-MOUNTED PUSH STICK (part_push_stick)
  // =========================================================================
  const pushStickGroup = makeInteractiveGroup('push-stick');
  root.add(pushStickGroup);

  const pushStickMesh = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(createPushStickGeometry()), matPushStick),
    'push-stick'
  );
  pushStickGroup.add(pushStickMesh);

  // Storage clip mounted on left housing wall
  const pushClip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.032, 0.05)), matBoschDark);
  pushClip.position.set(-0.278, 0.695, -0.04);
  housingGroup.add(pushClip);

  // =========================================================================
  // 14. REAR 35 mm DUST EXTRACTION PORT (part_dust_port)
  // =========================================================================
  const dustPortGroup = makeInteractiveGroup('dust-port');
  dustPortGroup.position.set(0.0, 0.645, -0.268);
  root.add(dustPortGroup);

  const dustBaseFlange = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.048, 0.03, 24)), matBoschDark),
    'dust-port'
  );
  dustBaseFlange.rotation.x = Math.PI / 2;
  dustPortGroup.add(dustBaseFlange);

  const dustNozzle = registerInteractiveMesh(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.088, 24)), matRubber),
    'dust-port'
  );
  dustNozzle.rotation.x = Math.PI / 2;
  dustNozzle.position.set(0, 0, -0.045);
  dustPortGroup.add(dustNozzle);

  // =========================================================================
  // 15. ANIMATED WOOD WORKPIECE & SAWDUST PARTICLE EMITTER (LIVE "DENE" RUN)
  // =========================================================================
  const matBirchWood = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E5CEAA',
      map: textures.birchWoodMap,
      roughness: 0.78,
      metalness: 0.0,
    })
  );
  const matSawdust = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E4C796',
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const workpieceGroup = new THREE.Group();
  workpieceGroup.name = 'simulation_workpiece_group';
  workpieceGroup.visible = false;
  root.add(workpieceGroup);

  // Main board resting flush against the rip fence (right side of blade)
  const boardKeeper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.118, 0.02, 0.36)), matBirchWood);
  boardKeeper.castShadow = true;
  boardKeeper.receiveShadow = true;
  workpieceGroup.add(boardKeeper);

  // Left offcut strip that cleanly separates after passing the saw blade
  const boardOffcut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.02, 0.36)), matBirchWood);
  boardOffcut.castShadow = true;
  boardOffcut.receiveShadow = true;
  workpieceGroup.add(boardOffcut);

  // 48 Instanced golden birch sawdust particles (1 draw call, zero GC in render loop!)
  const PARTICLE_COUNT = 48;
  const sawdustInst = new THREE.InstancedMesh(
    trackGeo(new THREE.DodecahedronGeometry(0.0038, 0)),
    matSawdust,
    PARTICLE_COUNT
  );
  sawdustInst.frustumCulled = false;
  sawdustInst.visible = false;
  root.add(sawdustInst);

  // Deterministic per-particle trajectories radiating backward toward the dust chute
  const particleSeeds = Array.from({length: PARTICLE_COUNT}, (_, i) => ({
    phaseOffset: (i / PARTICLE_COUNT) * 1.0,
    spreadX: ((i % 7) - 3) * 0.009,
    liftY: 0.018 + (i % 5) * 0.012,
    speedZ: 0.24 + (i % 6) * 0.045,
    scale: 0.65 + (i % 4) * 0.25,
  }));

  // Pre-allocated vectors for zero-GC kinematics
  const _dockedPos = new THREE.Vector3(-0.292, 0.695, -0.02);
  const _activePos = new THREE.Vector3();
  const _particleDummy = new THREE.Object3D();

  // =========================================================================
  // SMOOTH KINEMATICS STATE (frame-rate independent damping)
  // =========================================================================
  const anim = {
    bladeHeight: 42,
    bladeTilt: 0,
    fenceX: 160,
    fenceCamAngle: 0,
    tableExt: 0,
    guardDeg: 0,
    miterAngle: 0,
    miterSlide: 0,
    pushStickDemo: 0,
    exploded: 0,
    bladeSpin: 0,
    dustClock: 0,
  };

  function applyKinematics(state: Gts254MachineState, delta: number, simFrame?: SimulationFrame) {
    const dt = Math.min(delta, 0.05);
    const k = 9.5;
    const isSimActive = Boolean(simFrame && simFrame.phase !== 'idle');

    anim.bladeHeight = THREE.MathUtils.damp(anim.bladeHeight, state.bladeHeightMm, k, dt);
    anim.bladeTilt = THREE.MathUtils.damp(anim.bladeTilt, state.bladeTiltDeg, k, dt);
    const maxFenceReach = Math.min(545, 280 + state.tableExtensionMm);
    const targetFenceMm = Math.min(state.fencePositionMm, maxFenceReach);
    anim.fenceX = THREE.MathUtils.damp(anim.fenceX, targetFenceMm, k, dt);
    anim.fenceCamAngle = THREE.MathUtils.damp(anim.fenceCamAngle, state.fenceLocked ? 0.15 : -0.85, k, dt);
    anim.tableExt = THREE.MathUtils.damp(anim.tableExt, state.tableExtensionMm, k, dt);
    anim.miterAngle = THREE.MathUtils.damp(anim.miterAngle, state.miterAngleDeg, k, dt);
    anim.miterSlide = THREE.MathUtils.damp(anim.miterSlide, state.miterSlideMm, k, dt);
    anim.exploded = THREE.MathUtils.damp(anim.exploded, state.explodedFactor, k * 0.85, dt);

    // Dynamic polycarbonate guard lift when animated wood board passes underneath
    let simGuardBoostDeg = 0;
    let simPushStickFactor = state.pushStickDocked ? 0 : 1;

    if (isSimActive && simFrame) {
      workpieceGroup.visible = true;
      const p = simFrame.operationProgress;
      // Smooth ease-in-out feed travel from front of table (+0.34) to outfeed (-0.36)
      const smoothP = p * p * (3 - 2 * p);
      const boardZ = THREE.MathUtils.lerp(0.36, -0.34, smoothP);

      const fenceXWorld = Math.max(0.055, anim.fenceX * 0.001);
      const keeperWidth = Math.min(0.24, Math.max(0.048, fenceXWorld - 0.003));
      const boardThickness = state.bladeTiltDeg > 20 ? 0.03 : 0.018;

      boardKeeper.scale.set(keeperWidth / 0.118, boardThickness / 0.02, 1);
      boardKeeper.position.set(fenceXWorld - keeperWidth / 2 - 0.002, 0.86 + boardThickness / 2, boardZ);

      // Left offcut strip gently separates laterally once past the blade center
      const sepProgress = THREE.MathUtils.clamp((smoothP - 0.45) / 0.4, 0, 1);
      const offcutDrift = sepProgress * 0.022;
      boardOffcut.scale.set(1, boardThickness / 0.02, 1);
      boardOffcut.position.set(-0.037 - offcutDrift, 0.86 + boardThickness / 2, boardZ);
      boardOffcut.rotation.y = sepProgress * 0.05;

      // Guard rides smoothly over wood board when leading/trailing edge is under guard hood
      if (boardZ < 0.28 && boardZ > -0.24) {
        const contactT = Math.sin(THREE.MathUtils.clamp((0.28 - boardZ) / 0.52, 0, 1) * Math.PI);
        simGuardBoostDeg = contactT * 19;
      }

      // Engage push stick automatically on narrow rips (<= 135 mm) during live run!
      if (targetFenceMm <= 135 && simFrame.phase === 'operating') {
        simPushStickFactor = 1;
      }

      // Sawdust particle spray from kerf toward rear extraction port
      if (simFrame.particleIntensity > 0.04) {
        sawdustInst.visible = true;
        anim.dustClock += dt * 2.4;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const seed = particleSeeds[i];
          const life = (anim.dustClock + seed.phaseOffset) % 1;
          const px = seed.spreadX * (0.4 + life * 1.4);
          const py = 0.875 + seed.liftY * Math.sin(life * Math.PI) - life * life * 0.07;
          const pz = 0.02 - life * seed.speedZ;
          const s = seed.scale * (1 - life * 0.65) * simFrame.particleIntensity;
          _particleDummy.position.set(px, py, pz);
          _particleDummy.rotation.set(life * 5, life * 4, life * 3);
          _particleDummy.scale.setScalar(Math.max(0.001, s));
          _particleDummy.updateMatrix();
          sawdustInst.setMatrixAt(i, _particleDummy.matrix);
        }
        sawdustInst.instanceMatrix.needsUpdate = true;
      } else {
        sawdustInst.visible = false;
      }
    } else {
      workpieceGroup.visible = false;
      sawdustInst.visible = false;
    }

    anim.guardDeg = THREE.MathUtils.damp(
      anim.guardDeg,
      Math.max(state.guardRaisedDeg, simGuardBoostDeg),
      k * 1.1,
      dt
    );
    anim.pushStickDemo = THREE.MathUtils.damp(anim.pushStickDemo, simPushStickFactor, k * 0.7, dt);

    // 1. Blade vertical lift (0 mm -> fully recessed below table, 80 mm -> max 80mm above y=0.86)
    const bladeCenterOffset = -0.127 + anim.bladeHeight * 0.001;
    liftCarriage.position.y = bladeCenterOffset;

    // 2. Blade + riving knife + guard tilt around Z (0° to 45° left)
    const tiltRad = THREE.MathUtils.degToRad(anim.bladeTilt);
    bevelPivot.rotation.z = tiltRad;

    // 3. Guard hinge pivot
    guardPivot.rotation.x = -THREE.MathUtils.degToRad(anim.guardDeg);

    // 4. Handwheel rotation tracks height mechanically; bevel pointer tracks tilt
    wheelSpinPivot.rotation.z = -(anim.bladeHeight / 80) * Math.PI * 6;
    bevelLeverPivot.rotation.z = tiltRad * 0.65;
    bevelPointer.position.x = -Math.sin(tiltRad) * 0.055;

    // 5. Right telescopic table extension (0 to 265 mm -> 0 to 0.265 m)
    tableExtGroup.position.x = anim.tableExt * 0.001;

    // 6. Rip fence position & eccentric cam-lock lever
    ripFenceGroup.position.x = anim.fenceX * 0.001 + anim.exploded * 0.18;
    fenceCamPivot.rotation.x = anim.fenceCamAngle;

    // 7. Miter gauge slide & protractor rotation
    miterGaugeGroup.position.z = 0.08 + anim.miterSlide * 0.001;
    miterHeadPivot.rotation.y = THREE.MathUtils.degToRad(anim.miterAngle);

    // 8. Push stick: docked on left housing vs active demonstration / pushing board!
    const pushZ =
      isSimActive && simFrame && simFrame.phase === 'operating'
        ? THREE.MathUtils.lerp(0.5, -0.15, simFrame.operationProgress * simFrame.operationProgress * (3 - 2 * simFrame.operationProgress))
        : 0.16;
    _activePos.set(Math.max(0.04, anim.fenceX * 0.001 - 0.025), 0.905, pushZ);
    pushStickGroup.position.lerpVectors(_dockedPos, _activePos, anim.pushStickDemo);
    pushStickGroup.rotation.set(
      0,
      THREE.MathUtils.lerp(Math.PI / 2, -Math.PI / 2, anim.pushStickDemo),
      THREE.MathUtils.lerp(0.14, 0, anim.pushStickDemo)
    );

    // 9. Emergency switch paddle feedback
    const motorActive = state.powerOn || Boolean(simFrame && simFrame.motorSpeedFactor > 0.05);
    emergencyPaddlePivot.rotation.x = motorActive ? -0.25 : 0.05;

    // 10. Gentle exploded-view separation (never clips, reveals internal motor & throat plate!)
    const ex = anim.exploded;
    tabletopGroup.position.y = ex * 0.13;
    throatPlateGroup.position.y = ex * 0.25;
    guardGroup.position.y = ex * 0.19;
    ripFenceGroup.position.y = ex * 0.21;
    miterGaugeGroup.position.y = 0.862 + ex * 0.24;
    tableExtGroup.position.y = ex * 0.13;
    standGroup.position.y = -ex * 0.08;
    dustPortGroup.position.z = -0.268 - ex * 0.12;
    motorCoreGroup.position.y = 0.71 - ex * 0.02;
    motorCoreGroup.position.x = -0.07 - ex * 0.05;

    // Blade spin driven smoothly by universal MachineSimulationEngine or inspection power switch
    const spinRate =
      simFrame && simFrame.motorSpeedFactor > 0
        ? simFrame.motorSpeedFactor * 36
        : state.powerOn
        ? 18
        : 0;
    if (spinRate > 0) {
      anim.bladeSpin += dt * spinRate;
      bladeDisk.rotation.x = anim.bladeSpin;
    }
  }

  function setHighlight(
    selectedPartId: string | null,
    relatedPartIds: string[],
    hoveredPartId: string | null
  ) {
    for (const mesh of selectableMeshes) {
      const pid = mesh.userData.partId as string;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat || !('emissive' in mat)) continue;

      if (pid === selectedPartId) {
        mat.emissive.copy(AMBER_SELECT);
        mat.emissiveIntensity = 0.42;
      } else if (relatedPartIds.includes(pid)) {
        mat.emissive.copy(SAGE_RELATED);
        mat.emissiveIntensity = 0.26;
      } else if (pid === hoveredPartId) {
        mat.emissive.copy(HOVER_TINT);
        mat.emissiveIntensity = 0.22;
      } else {
        mat.emissive.copy(BLACK_COLOR);
        mat.emissiveIntensity = 0;
      }
    }
  }

  function setTechnicalWireframe(enabled: boolean) {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj !== contactPlane) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if ('wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = enabled;
          }
        });
      }
    });
  }

  // Run one initial kinematics sync so starting pose is crisp
  applyKinematics(
    {
      powerOn: false,
      bladeHeightMm: 42,
      bladeTiltDeg: 0,
      fencePositionMm: 160,
      fenceLocked: true,
      tableExtensionMm: 0,
      guardRaisedDeg: 0,
      miterAngleDeg: 0,
      miterSlideMm: 0,
      pushStickDocked: true,
      explodedFactor: 0,
      technicalWireframe: false,
    },
    0.05
  );

  return {
    root,
    interactiveRoots,
    selectableMeshes,
    applyKinematics,
    setHighlight,
    setTechnicalWireframe,
    dispose() {
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
    },
  };
}
