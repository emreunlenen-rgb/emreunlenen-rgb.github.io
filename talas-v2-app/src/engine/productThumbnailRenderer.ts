import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import type {ProductEntry} from '../data/catalog';
import {createBoschGts254Textures} from './proceduralTextures';
import {resolveSimulationProfile} from './machineSimulationEngine';
import {buildUniversalMachine} from '../models/universalMachineBuilder';
import {buildBoschGts254} from '../models/boschGts254Builder';

/**
 * Shared single-context offscreen Three.js studio photographer.
 * Captures crisp 4:3 PBR studio renders of each of our 54 sculpted 3D models (108 products)
 * lazily on demand using a single WebGLRenderer so card thumbnails never exhaust WebGL contexts.
 */

const thumbnailCache = new Map<string, string>();
const pendingQueue: Array<{
  product: ProductEntry;
  resolve: (url: string | null) => void;
}> = [];

let isProcessing = false;
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedEnvRT: THREE.WebGLRenderTarget | null = null;
let sharedTextures: ReturnType<typeof createBoschGts254Textures> | null = null;
let webglUnavailable = false;

function ensureRenderer(): THREE.WebGLRenderer | null {
  if (webglUnavailable) return null;
  if (sharedRenderer) return sharedRenderer;

  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
    renderer.setSize(384, 288, false);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const pmrem = new THREE.PMREMGenerator(renderer);
    sharedEnvRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();

    sharedTextures = createBoschGts254Textures(Math.min(4, renderer.capabilities.getMaxAnisotropy()));
    sharedRenderer = renderer;
    return renderer;
  } catch {
    webglUnavailable = true;
    return null;
  }
}

function renderSingleProductThumbnail(product: ProductEntry): string | null {
  const renderer = ensureRenderer();
  if (!renderer || !sharedTextures) return null;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#EAE6DC');
  if (sharedEnvRT) {
    scene.environment = sharedEnvRT.texture;
  }

  // Soft Scandinavian studio three-point lighting
  const hemi = new THREE.HemisphereLight('#FFFDF8', '#8D877B', 1.05);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#FFF7EA', 2.0);
  keyLight.position.set(2.4, 3.6, 2.8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#D9E5F2', 0.85);
  fillLight.position.set(-2.6, 1.8, -1.6);
  scene.add(fillLight);

  // Subtle matte studio pedestal disc
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#DED8CB',
    roughness: 0.92,
    metalness: 0.02,
  });
  const floorGeo = new THREE.CircleGeometry(1.4, 36);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.004;
  scene.add(floor);

  const profile = resolveSimulationProfile(product.typeSlug);
  let disposeModel: () => void;
  let modelRoot: THREE.Object3D;

  if (product.slug === 'bosch-gts-254') {
    const gts = buildBoschGts254(sharedTextures, true);
    modelRoot = gts.root;
    disposeModel = () => {
      gts.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
    };
  } else {
    const rig = buildUniversalMachine(product, profile.archetype, sharedTextures, true);
    modelRoot = rig.root;
    disposeModel = () => rig.dispose();
  }

  scene.add(modelRoot);
  modelRoot.updateMatrixWorld(true);

  // Auto-frame camera cleanly around the exact 3D bounding box of this machine
  const box = new THREE.Box3().setFromObject(modelRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Seat pedestal right under lowest point of the device
  floor.position.y = box.min.y - 0.005;

  const maxDim = Math.max(size.x, size.y, size.z, 0.35);
  const camera = new THREE.PerspectiveCamera(34, 4 / 3, 0.02, 40);
  const dist = maxDim * 1.95;
  camera.position.set(
    center.x + dist * 0.72,
    center.y + dist * 0.44,
    center.z + dist * 0.78
  );
  camera.lookAt(center.x, center.y - size.y * 0.03, center.z);

  renderer.render(scene, camera);

  let dataUrl: string | null = null;
  try {
    dataUrl = renderer.domElement.toDataURL('image/webp', 0.86);
  } catch {
    try {
      dataUrl = renderer.domElement.toDataURL('image/png');
    } catch {
      dataUrl = null;
    }
  }

  // Immediately release per-machine GPU memory
  scene.remove(modelRoot);
  disposeModel();
  floorGeo.dispose();
  floorMat.dispose();

  return dataUrl;
}

function drainQueue() {
  if (isProcessing || pendingQueue.length === 0) return;
  isProcessing = true;

  const task = pendingQueue.shift()!;
  const cached = thumbnailCache.get(task.product.slug);
  if (cached) {
    task.resolve(cached);
    isProcessing = false;
    drainQueue();
    return;
  }

  const run = () => {
    const result = renderSingleProductThumbnail(task.product);
    if (result) {
      thumbnailCache.set(task.product.slug, result);
    }
    task.resolve(result);
    isProcessing = false;
    if (pendingQueue.length > 0) {
      setTimeout(drainQueue, 8);
    }
  };

  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    (window as unknown as {requestIdleCallback: (cb: () => void, opts?: {timeout: number}) => void}).requestIdleCallback(
      run,
      {timeout: 120}
    );
  } else {
    setTimeout(run, 16);
  }
}

export function requestProduct3DThumbnail(product: ProductEntry): Promise<string | null> {
  const existing = thumbnailCache.get(product.slug);
  if (existing) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    pendingQueue.push({product, resolve});
    drainQueue();
  });
}
