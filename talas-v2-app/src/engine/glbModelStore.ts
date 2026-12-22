import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';

const DB_NAME = 'talas_glb_studio_v1';
const STORE_NAME = 'models';
const HOTSPOTS_STORAGE_KEY = 'talas_glb_hotspots_v1';

export interface StoredGlbRecord {
  slug: string;
  fileName: string;
  sizeBytes: number;
  updatedAt: string;
  buffer: ArrayBuffer;
}

export interface GlbModelSource {
  source: 'indexeddb' | 'static';
  url: string;
  fileName: string;
  sizeBytes?: number;
  updatedAt?: string;
  revokeOnDispose: boolean;
}

export interface CalibratedPin {
  partId: string;
  position: [number, number, number];
}

export type HotspotMap = Record<string, [number, number, number]>;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {keyPath: 'slug'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveGlbForProduct(slug: string, file: File): Promise<StoredGlbRecord> {
  const buffer = await file.arrayBuffer();
  const record: StoredGlbRecord = {
    slug,
    fileName: file.name,
    sizeBytes: buffer.byteLength,
    updatedAt: new Date().toISOString(),
    buffer,
  };
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return record;
}

export async function getStoredGlbForProduct(slug: string): Promise<StoredGlbRecord | null> {
  try {
    const db = await openDb();
    const record = await new Promise<StoredGlbRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(slug);
      req.onsuccess = () => resolve((req.result as StoredGlbRecord) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function deleteStoredGlbForProduct(slug: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(slug);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore cleanup errors
  }
}

export async function listStoredGlbSlugs(): Promise<string[]> {
  try {
    const db = await openDb();
    const keys = await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => resolve((req.result as string[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return keys;
  } catch {
    return [];
  }
}

/**
 * Checks IndexedDB first (user-uploaded GLB), then checks static repo path
 * /kilavuzlar/assets/models/{slug}.glb (verifying binary GLB header/content-type
 * so Vite SPA HTML fallback never registers as a false positive).
 */
export async function resolveGlbModelSource(slug: string): Promise<GlbModelSource | null> {
  const localRecord = await getStoredGlbForProduct(slug);
  if (localRecord && localRecord.buffer.byteLength > 12) {
    const blob = new Blob([localRecord.buffer], {type: 'model/gltf-binary'});
    return {
      source: 'indexeddb',
      url: URL.createObjectURL(blob),
      fileName: localRecord.fileName,
      sizeBytes: localRecord.sizeBytes,
      updatedAt: localRecord.updatedAt,
      revokeOnDispose: true,
    };
  }

  const staticUrl = `./kilavuzlar/assets/models/${encodeURIComponent(slug)}.glb`;
  try {
    const res = await fetch(staticUrl, {method: 'HEAD'});
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    // Guard against Vite index.html SPA fallback returning text/html 200
    if (contentType.includes('text/html')) return null;
    return {
      source: 'static',
      url: staticUrl,
      fileName: `${slug}.glb`,
      revokeOnDispose: false,
    };
  } catch {
    return null;
  }
}

export function loadHotspotCalibration(slug: string): HotspotMap {
  try {
    const raw = localStorage.getItem(HOTSPOTS_STORAGE_KEY);
    if (!raw) return {};
    const all = JSON.parse(raw) as Record<string, HotspotMap>;
    return all[slug] || {};
  } catch {
    return {};
  }
}

export function saveHotspotCalibration(slug: string, map: HotspotMap): void {
  try {
    const raw = localStorage.getItem(HOTSPOTS_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, HotspotMap>) : {};
    all[slug] = map;
    localStorage.setItem(HOTSPOTS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore quota errors
  }
}

let sharedDraco: DRACOLoader | null = null;
function getDracoLoader(): DRACOLoader {
  if (!sharedDraco) {
    sharedDraco = new DRACOLoader();
    sharedDraco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
  }
  return sharedDraco;
}

export interface LoadedGlbRig {
  root: THREE.Group;
  modelMeshes: THREE.Mesh[];
  mixer: THREE.AnimationMixer | null;
  clips: THREE.AnimationClip[];
  boundsSize: THREE.Vector3;
  dispose: () => void;
}

export async function loadNormalizedGlb(
  url: string,
  targetSize = 1.48,
  isSoftwareGl = false
): Promise<LoadedGlbRig> {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getDracoLoader());

  const gltf = await new Promise<{scene: THREE.Group; animations: THREE.AnimationClip[]}>(
    (resolve, reject) => {
      loader.load(
        url,
        (result) => resolve(result),
        undefined,
        (err) => reject(err)
      );
    }
  );

  const root = new THREE.Group();
  root.name = 'glb-photoreal-root';
  const model = gltf.scene;
  const modelMeshes: THREE.Mesh[] = [];

  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      modelMeshes.push(mesh);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m && 'envMapIntensity' in m) {
          (m as THREE.MeshStandardMaterial).envMapIntensity = 1.15;
        }
      });
    }
  });

  // Normalize bounding box: centered on X/Z, grounded flush at Y=0
  model.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(model);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  const rawCenter = rawBox.getCenter(new THREE.Vector3());
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
  const scale = targetSize / maxDim;

  model.scale.setScalar(scale);
  model.position.set(
    -rawCenter.x * scale,
    -rawBox.min.y * scale,
    -rawCenter.z * scale
  );
  root.add(model);

  const normBox = new THREE.Box3().setFromObject(root);
  const boundsSize = normBox.getSize(new THREE.Vector3());

  let mixer: THREE.AnimationMixer | null = null;
  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(model);
  }

  const dispose = () => {
    if (mixer) mixer.stopAllAction();
    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (!m) return;
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.normalMap?.dispose();
          std.roughnessMap?.dispose();
          std.metalnessMap?.dispose();
          std.aoMap?.dispose();
          std.emissiveMap?.dispose();
          m.dispose();
        });
      }
    });
  };

  return {
    root,
    modelMeshes,
    mixer,
    clips: gltf.animations || [],
    boundsSize,
    dispose,
  };
}
