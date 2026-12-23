import * as THREE from 'three';
import type {ProductEntry} from '../data/catalog';
import type {UniversalMachineState} from '../data/universalCurriculum';
import type {SimulationArchetype, SimulationFrame} from '../engine/machineSimulationEngine';
import type {createBoschGts254Textures} from '../engine/proceduralTextures';
import {buildHandheldPowerTool} from './builders/handheldPowerBuilders';
import {buildStationaryMachine} from './builders/stationaryBuilders';
import {buildWorkshopAndHandTool} from './builders/workshopAndHandBuilders';
import {createDefaultUniversalAnimator} from './universalKinematics';
import type {
  BuilderContext,
  BuilderGroups,
  CustomAnimator,
  MachineMaterials,
} from './geometryHelpers';

type BoschGts254Textures = ReturnType<typeof createBoschGts254Textures>;

export interface UniversalMachineRig {
  root: THREE.Group;
  hitMeshes: THREE.Object3D[];
  applyState: (state: UniversalMachineState, delta: number, simFrame?: SimulationFrame) => void;
  setHighlight: (
    selectedPartId: string | null,
    relatedPartIds: string[],
    hoveredPartId: string | null
  ) => void;
  dispose: () => void;
}

interface ExplodableItem {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  offset: THREE.Vector3;
}

function damp(current: number, target: number, lambda: number, delta: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * delta));
}

function tagPart(
  obj: THREE.Object3D,
  partId: string,
  hitMeshes: THREE.Object3D[],
  isSoftwareGl: boolean
) {
  obj.userData.partId = partId;
  obj.traverse((child) => {
    child.userData.partId = partId;
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      hitMeshes.push(mesh);
    }
  });
}

/**
 * Procedural PBR 3D machine builder supporting all 54 workshop device types (108 catalog models)
 * with sculpted industrial geometry, authentic brand/model material finishes, isolated per-part
 * raycast highlighting, smooth kinematic controls, exploded view, and live operation simulation.
 */
export function buildUniversalMachine(
  product: ProductEntry,
  archetype: SimulationArchetype,
  textures: BoschGts254Textures,
  isSoftwareGl: boolean
): UniversalMachineRig {
  const root = new THREE.Group();
  const hitMeshes: THREE.Object3D[] = [];
  const explodables: ExplodableItem[] = [];
  const partMaterials = new Map<string, THREE.MeshStandardMaterial[]>();
  const customDisposables: Array<{dispose: () => void}> = [];

  const primaryHex = product.palette.primary;
  const secondaryHex = product.palette.secondary;
  const accentHex = product.palette.accent;

  // Full industrial PBR material library tailored to each product's real-world finishes
  const mats: MachineMaterials = {
    bodyMat: new THREE.MeshStandardMaterial({
      color: primaryHex,
      roughness: 0.38,
      metalness: 0.14,
    }),
    darkMetalMat: new THREE.MeshStandardMaterial({
      color: secondaryHex,
      roughness: 0.52,
      metalness: 0.44,
    }),
    rubberMat: new THREE.MeshStandardMaterial({
      color: '#232527',
      roughness: 0.84,
      metalness: 0.04,
    }),
    tableMat: new THREE.MeshStandardMaterial({
      color: '#C7CCD1',
      roughness: 0.32,
      metalness: 0.78,
      map: textures.brushedAluminumMap,
    }),
    chromeMat: new THREE.MeshStandardMaterial({
      color: '#E3E7EB',
      roughness: 0.16,
      metalness: 0.94,
    }),
    inoxMat: new THREE.MeshStandardMaterial({
      color: '#CFD5DA',
      roughness: 0.24,
      metalness: 0.88,
      map: textures.brushedAluminumMap,
    }),
    castIronMat: new THREE.MeshStandardMaterial({
      color: '#464A4F',
      roughness: 0.62,
      metalness: 0.68,
    }),
    brassMat: new THREE.MeshStandardMaterial({
      color: '#C89B3C',
      roughness: 0.26,
      metalness: 0.88,
    }),
    rosewoodMat: new THREE.MeshStandardMaterial({
      color: '#632B1D',
      roughness: 0.44,
      metalness: 0.06,
    }),
    woodHandleMat: new THREE.MeshStandardMaterial({
      color: '#D6B78D',
      roughness: 0.66,
      metalness: 0.03,
      map: textures.birchWoodMap,
    }),
    canvasBagMat: new THREE.MeshStandardMaterial({
      color: '#DDD5C4',
      roughness: 0.9,
      metalness: 0.02,
    }),
    bladeMat: new THREE.MeshStandardMaterial({
      color: '#DCE1E6',
      roughness: 0.22,
      metalness: 0.92,
    }),
    bladeAccentMat: new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.38,
      metalness: 0.34,
    }),
    guardMat: new THREE.MeshStandardMaterial({
      color: '#D5E5EE',
      roughness: 0.16,
      metalness: 0.08,
      transparent: true,
      opacity: 0.54,
    }),
    primaryCtrlMat: new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.38,
      metalness: 0.24,
    }),
    secondaryCtrlMat: new THREE.MeshStandardMaterial({
      color: '#34383B',
      roughness: 0.46,
      metalness: 0.36,
    }),
    guideMat: new THREE.MeshStandardMaterial({
      color: '#C7CCD1',
      roughness: 0.34,
      metalness: 0.74,
    }),
    guideLockMat: new THREE.MeshStandardMaterial({
      color: primaryHex,
      roughness: 0.4,
      metalness: 0.18,
    }),
    powerMat: new THREE.MeshStandardMaterial({
      color: '#C8232C',
      roughness: 0.36,
      metalness: 0.1,
    }),
    powerGreenMat: new THREE.MeshStandardMaterial({
      color: '#2B7A4B',
      roughness: 0.38,
      metalness: 0.1,
    }),
    dustMat: new THREE.MeshStandardMaterial({
      color: '#2B2E30',
      roughness: 0.6,
      metalness: 0.2,
    }),
    laserGreenMat: new THREE.MeshBasicMaterial({
      color: '#2BFF5C',
      transparent: true,
      opacity: 0.85,
    }),
    laserRedMat: new THREE.MeshBasicMaterial({
      color: '#FF2A2A',
      transparent: true,
      opacity: 0.88,
    }),
    heatGlowMat: new THREE.MeshStandardMaterial({
      color: '#D95A2B',
      emissive: '#FF5018',
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.2,
    }),
    abrasiveMat: new THREE.MeshStandardMaterial({
      color: '#7B3429',
      roughness: 0.92,
      metalness: 0.05,
    }),
  };

  // Standard 8-part assembly hierarchy shared by every builder
  const motorGroup = new THREE.Group();
  const tiltAssembly = new THREE.Group();
  const activeHeadPivot = new THREE.Group();
  const activeSpinner = new THREE.Group();
  const guardPivot = new THREE.Group();
  const guideGroup = new THREE.Group();
  const primaryAdjustGroup = new THREE.Group();
  const secondaryAdjustGroup = new THREE.Group();
  const powerGroup = new THREE.Group();
  const dustGroup = new THREE.Group();

  motorGroup.add(activeHeadPivot);
  activeHeadPivot.add(activeSpinner);
  motorGroup.add(tiltAssembly);

  root.add(motorGroup);
  root.add(guardPivot);
  root.add(guideGroup);
  root.add(primaryAdjustGroup);
  root.add(secondaryAdjustGroup);
  root.add(powerGroup);
  root.add(dustGroup);

  const groups: BuilderGroups = {
    root,
    motorGroup,
    tiltAssembly,
    activeHeadPivot,
    activeSpinner,
    guardPivot,
    guideGroup,
    primaryAdjustGroup,
    secondaryAdjustGroup,
    powerGroup,
    dustGroup,
  };

  const ctx: BuilderContext = {
    product,
    mats,
    groups,
    birchWoodMap: textures.birchWoodMap,
    isSoftwareGl,
    addDisposable: (res) => customDisposables.push(res),
  };

  // Dispatch to the exact dedicated 3D builder for this device type (all 54 types covered)
  const customAnimate: CustomAnimator | null =
    buildStationaryMachine(ctx) ??
    buildHandheldPowerTool(ctx) ??
    buildWorkshopAndHandTool(ctx) ??
    createDefaultUniversalAnimator(archetype, groups);

  // Tag all 8 interactive part assemblies for raycasting & shadow settings
  const partGroups: Array<[string, THREE.Group]> = [
    ['motor-body', motorGroup],
    ['active-head', activeHeadPivot],
    ['safety-guard', guardPivot],
    ['primary-adjust', primaryAdjustGroup],
    ['secondary-adjust', secondaryAdjustGroup],
    ['guide-assembly', guideGroup],
    ['power-control', powerGroup],
    ['dust-port', dustGroup],
  ];

  for (const [partId, grp] of partGroups) {
    tagPart(grp, partId, hitMeshes, isSoftwareGl);
  }

  // Isolate MeshStandardMaterials per partId so hovering or selecting one assembly
  // never bleeds emissive highlight onto another assembly that shares chrome/rubber/body material.
  const excludedHighlightMats = new Set<THREE.Material>([
    mats.heatGlowMat,
    mats.laserGreenMat,
    mats.laserRedMat,
  ]);

  for (const [partId, grp] of partGroups) {
    const clonedForPart = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();
    const registered: THREE.MeshStandardMaterial[] = [];

    grp.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      if (child.userData.partId !== partId) return;
      const mesh = child as THREE.Mesh;

      const isolateMaterial = (src: THREE.Material): THREE.Material => {
        if (excludedHighlightMats.has(src)) return src;
        if (!(src instanceof THREE.MeshStandardMaterial)) return src;
        let cloned = clonedForPart.get(src);
        if (!cloned) {
          cloned = src.clone();
          cloned.userData.baseEmissiveHex = cloned.emissive.getHex();
          cloned.userData.baseEmissiveIntensity = cloned.emissiveIntensity;
          clonedForPart.set(src, cloned);
          registered.push(cloned);
        }
        return cloned;
      };

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(isolateMaterial);
      } else if (mesh.material) {
        mesh.material = isolateMaterial(mesh.material);
      }
    });

    partMaterials.set(partId, registered);
  }

  // Capture post-build resting positions for clean additive exploded-view separation
  const registerExplode = (object: THREE.Object3D, offset: [number, number, number]) => {
    explodables.push({
      object,
      basePos: object.position.clone(),
      offset: new THREE.Vector3(...offset),
    });
  };

  registerExplode(activeHeadPivot, [0, 0.13, 0.06]);
  registerExplode(guardPivot, [0, 0.2, 0.05]);
  registerExplode(primaryAdjustGroup, [0.09, 0.04, 0.14]);
  registerExplode(secondaryAdjustGroup, [0.1, -0.04, 0.09]);
  registerExplode(guideGroup, [0.18, 0.05, 0]);
  registerExplode(powerGroup, [-0.12, 0.04, 0.14]);
  registerExplode(dustGroup, [0, 0.02, -0.18]);

  // =========================================================================
  // ANIMATED BIRCH WOOD WORKPIECE & INSTANCED SAWDUST / AIRFLOW PARTICLES
  // =========================================================================
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.birchWoodMap,
    roughness: 0.72,
    metalness: 0.02,
  });
  const workpieceGroup = new THREE.Group();
  const boardMain = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.44), woodMat);
  const boardOffcut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.44), woodMat);
  boardMain.position.set(0.115, 0, 0);
  boardOffcut.position.set(-0.05, 0, 0);
  boardMain.castShadow = !isSoftwareGl;
  boardOffcut.castShadow = !isSoftwareGl;
  workpieceGroup.add(boardMain, boardOffcut);
  workpieceGroup.visible = false;
  root.add(workpieceGroup);

  const PARTICLE_COUNT = isSoftwareGl ? 24 : 44;
  const particleGeo = new THREE.BoxGeometry(0.011, 0.011, 0.011);
  const isAirflowOrSpray =
    archetype === 'airflow_pneumatic' ||
    product.typeSlug === 'basincli-yikama-makinesi' ||
    product.typeSlug === 'boya-ve-vernik-puskurtme';
  const particleColor =
    product.typeSlug === 'sicak-hava-tabancasi'
      ? '#FFB27A'
      : isAirflowOrSpray
        ? '#C7E2F0'
        : archetype === 'orbital_surface'
          ? '#EBDAC0'
          : '#D8B37C';
  const particleMat = new THREE.MeshStandardMaterial({
    color: particleColor,
    roughness: 0.85,
    metalness: 0.04,
  });
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
  particleMesh.visible = false;
  particleMesh.frustumCulled = false;
  root.add(particleMesh);

  const pSeeds = Array.from({length: PARTICLE_COUNT}, (_, i) => ({
    phase: i / PARTICLE_COUNT,
    spreadX: ((i * 73) % 100) / 100 - 0.5,
    spreadY: ((i * 41) % 100) / 100,
    speed: 0.7 + ((i * 29) % 100) / 100,
  }));
  const dummy = new THREE.Object3D();

  // Smoothly damped parameter state
  let curPrimary = 45;
  let curSecondary = 0;
  let curGuide = 50;
  let curGuard = 0;
  let curExplode = 0;

  const applyState = (state: UniversalMachineState, delta: number, simFrame?: SimulationFrame) => {
    const dt = Math.min(Math.max(delta, 0.001), 0.05);
    const lambda = 10;

    curPrimary = damp(curPrimary, state.primaryParam, lambda, dt);
    curSecondary = damp(curSecondary, state.secondaryParam, lambda, dt);
    curGuide = damp(curGuide, state.guideParam, lambda, dt);
    curGuard = damp(curGuard, state.guardRaisedDeg, lambda, dt);
    curExplode = damp(curExplode, state.explodedFactor, 8, dt);

    // 1. Reset explodable groups to resting base positions before applying live kinematics
    for (const item of explodables) {
      item.object.position.copy(item.basePos);
    }

    // 2. Run the device's dedicated sculpted kinematics & animation loop
    const dampedState: UniversalMachineState = {
      ...state,
      primaryParam: curPrimary,
      secondaryParam: curSecondary,
      guideParam: curGuide,
      guardRaisedDeg: curGuard,
      explodedFactor: 0,
    };

    if (customAnimate) {
      customAnimate(dampedState, dt, simFrame, workpieceGroup, boardOffcut);
    }

    // 3. Apply smooth additive exploded-view separation on top of animated positions
    if (curExplode > 0.0005) {
      for (const item of explodables) {
        item.object.position.addScaledVector(item.offset, curExplode);
      }
    }

    // 4. Update instanced sawdust / chip / airflow particles (never for precision/manual non-cutters)
    const isRunning = Boolean(simFrame && simFrame.running);
    const speedFactor = simFrame ? simFrame.motorSpeedFactor : 0;
    const particleIntensity = simFrame ? simFrame.particleIntensity : 0;

    const showParticles =
      isRunning &&
      archetype !== 'precision_instrument' &&
      (particleIntensity > 0.02 || (archetype === 'airflow_pneumatic' && speedFactor > 0.15));

    particleMesh.visible = showParticles;
    if (showParticles) {
      const tNow = simFrame ? simFrame.elapsedSec : 0;
      const intensity = archetype === 'airflow_pneumatic' ? speedFactor : particleIntensity;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const seed = pSeeds[i];
        const life = (tNow * 1.45 * seed.speed + seed.phase) % 1;
        if (archetype === 'airflow_pneumatic') {
          dummy.position.set(
            0.34 + life * 0.4,
            0.36 + seed.spreadX * 0.16 * life,
            0.04 + (seed.spreadY - 0.5) * 0.16 * life
          );
        } else {
          dummy.position.set(
            seed.spreadX * 0.14,
            0.4 + Math.sin(life * Math.PI) * 0.14 * (0.5 + seed.spreadY),
            -0.02 - life * 0.34
          );
        }
        const scale = Math.max(0.01, (1 - life) * intensity * 1.1);
        dummy.scale.setScalar(scale);
        dummy.rotation.set(life * 5, life * 3, life * 4);
        dummy.updateMatrix();
        particleMesh.setMatrixAt(i, dummy.matrix);
      }
      particleMesh.instanceMatrix.needsUpdate = true;
    }
  };

  const setHighlight = (
    selectedPartId: string | null,
    relatedPartIds: string[],
    hoveredPartId: string | null
  ) => {
    partMaterials.forEach((partMats, partId) => {
      const isSelected = partId === selectedPartId;
      const isRelated = relatedPartIds.includes(partId);
      const isHovered = partId === hoveredPartId;
      for (const m of partMats) {
        if (isSelected) {
          m.emissive.set('#D69A4A');
          m.emissiveIntensity = 0.38;
        } else if (isHovered) {
          m.emissive.set('#D8BE98');
          m.emissiveIntensity = 0.22;
        } else if (isRelated) {
          m.emissive.set('#87917F');
          m.emissiveIntensity = 0.2;
        } else {
          const baseHex = typeof m.userData.baseEmissiveHex === 'number' ? m.userData.baseEmissiveHex : 0x000000;
          const baseInt =
            typeof m.userData.baseEmissiveIntensity === 'number' ? m.userData.baseEmissiveIntensity : 0;
          m.emissive.setHex(baseHex);
          m.emissiveIntensity = baseInt;
        }
      }
    });
  };

  const dispose = () => {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => materials.add(m));
        } else if (mesh.material) {
          materials.add(mesh.material);
        }
      }
    });

    Object.values(mats).forEach((m) => materials.add(m));
    materials.add(particleMat);
    materials.add(woodMat);
    geometries.add(particleGeo);

    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    customDisposables.forEach((d) => d.dispose());
  };

  return {
    root,
    hitMeshes,
    applyState,
    setHighlight,
    dispose,
  };
}
