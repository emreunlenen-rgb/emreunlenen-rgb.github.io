import * as THREE from 'three';
import {
  loadHotspotCalibration,
  loadNormalizedGlb,
  saveHotspotCalibration,
  type GlbModelSource,
  type HotspotMap,
  type LoadedGlbRig,
} from './glbModelStore';

export interface GlbPinDescriptor {
  id: string;
  name: string;
  defaultTarget: [number, number, number];
}

export class GlbSceneOverlay {
  private scene: THREE.Scene;
  private slug: string;
  private pinsMeta: GlbPinDescriptor[];
  private isSoftwareGl: boolean;

  private glbRig: LoadedGlbRig | null = null;
  private activeSource: GlbModelSource | null = null;
  private pinGroup = new THREE.Group();
  private pinMeshes = new Map<string, THREE.Mesh>();
  private pinRingMeshes = new Map<string, THREE.Mesh>();
  private pinHitMeshes: THREE.Object3D[] = [];
  private calibrationMap: HotspotMap = {};
  private activeActions: THREE.AnimationAction[] = [];

  constructor(
    scene: THREE.Scene,
    slug: string,
    pinsMeta: GlbPinDescriptor[],
    isSoftwareGl: boolean
  ) {
    this.scene = scene;
    this.slug = slug;
    this.pinsMeta = pinsMeta;
    this.isSoftwareGl = isSoftwareGl;
    this.pinGroup.name = 'glb-hotspot-pins';
    this.calibrationMap = loadHotspotCalibration(slug);
  }

  public isActive(): boolean {
    return this.glbRig !== null;
  }

  public getHitMeshes(): THREE.Object3D[] {
    return this.pinHitMeshes;
  }

  public getCalibrationMap(): HotspotMap {
    return {...this.calibrationMap};
  }

  public async mountSource(
    source: GlbModelSource,
    targetSize = 1.48
  ): Promise<void> {
    this.unmount();
    const rig = await loadNormalizedGlb(source.url, targetSize, this.isSoftwareGl);
    this.glbRig = rig;
    this.activeSource = source;
    this.scene.add(rig.root);

    this.rebuildPins();
    this.scene.add(this.pinGroup);

    if (rig.mixer && rig.clips.length > 0) {
      this.activeActions = rig.clips.map((clip) => rig.mixer!.clipAction(clip));
    }
  }

  public unmount(): void {
    if (this.glbRig) {
      this.scene.remove(this.glbRig.root);
      this.glbRig.dispose();
      this.glbRig = null;
    }
    if (this.activeSource?.revokeOnDispose) {
      URL.revokeObjectURL(this.activeSource.url);
    }
    this.activeSource = null;
    this.activeActions = [];
    this.clearPins();
    this.scene.remove(this.pinGroup);
  }

  private clearPins(): void {
    this.pinMeshes.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.pinRingMeshes.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.pinMeshes.clear();
    this.pinRingMeshes.clear();
    this.pinHitMeshes = [];
    while (this.pinGroup.children.length > 0) {
      this.pinGroup.remove(this.pinGroup.children[0]);
    }
  }

  private rebuildPins(): void {
    this.clearPins();
    this.calibrationMap = loadHotspotCalibration(this.slug);

    const bounds = this.glbRig?.boundsSize ?? new THREE.Vector3(1.2, 1.0, 1.2);
    const pinRadius = Math.max(0.022, Math.min(0.036, Math.max(bounds.x, bounds.y, bounds.z) * 0.024));

    this.pinsMeta.forEach((meta, idx) => {
      const saved = this.calibrationMap[meta.id];
      let pos: [number, number, number];
      if (saved) {
        pos = saved;
      } else {
        // Distribute neatly around normalized GLB silhouette if uncalibrated
        const angle = (idx / Math.max(1, this.pinsMeta.length)) * Math.PI * 2 - Math.PI * 0.35;
        const r = Math.max(bounds.x, bounds.z) * 0.42;
        const y = Math.max(0.14, Math.min(bounds.y * 0.88, bounds.y * (0.25 + ((idx % 4) * 0.19))));
        pos = [
          Number((Math.cos(angle) * r).toFixed(3)),
          Number(y.toFixed(3)),
          Number((Math.sin(angle) * r).toFixed(3)),
        ];
      }

      const sphereGeo = new THREE.SphereGeometry(pinRadius, 18, 14);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: '#F4F0E8',
        emissive: '#D69A4A',
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.2,
      });
      const pinMesh = new THREE.Mesh(sphereGeo, sphereMat);
      pinMesh.position.set(pos[0], pos[1], pos[2]);
      pinMesh.userData.partId = meta.id;
      pinMesh.layers.enable(1);

      const ringGeo = new THREE.RingGeometry(pinRadius * 1.25, pinRadius * 1.65, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#D69A4A',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(pinMesh.position);
      ringMesh.userData.partId = meta.id;

      this.pinGroup.add(pinMesh);
      this.pinGroup.add(ringMesh);
      this.pinMeshes.set(meta.id, pinMesh);
      this.pinRingMeshes.set(meta.id, ringMesh);
      this.pinHitMeshes.push(pinMesh);
    });
  }

  public billboardPins(camera: THREE.Camera): void {
    this.pinRingMeshes.forEach((ring) => {
      ring.quaternion.copy(camera.quaternion);
    });
  }

  public setHighlight(
    selectedPartId: string | null,
    relatedPartIds: string[],
    hoveredPartId: string | null
  ): void {
    this.pinMeshes.forEach((mesh, id) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const ring = this.pinRingMeshes.get(id);
      const ringMat = ring?.material as THREE.MeshBasicMaterial | undefined;

      if (id === selectedPartId) {
        mat.color.set('#FFF6E3');
        mat.emissive.set('#F5A623');
        mat.emissiveIntensity = 1.15;
        mesh.scale.setScalar(1.38);
        if (ring && ringMat) {
          ringMat.color.set('#F5A623');
          ringMat.opacity = 1;
          ring.scale.setScalar(1.42);
        }
      } else if (id === hoveredPartId) {
        mat.color.set('#FFFFFF');
        mat.emissive.set('#D8BE98');
        mat.emissiveIntensity = 0.85;
        mesh.scale.setScalar(1.22);
        if (ring && ringMat) {
          ringMat.color.set('#F4F0E8');
          ringMat.opacity = 0.92;
          ring.scale.setScalar(1.22);
        }
      } else if (relatedPartIds.includes(id)) {
        mat.color.set('#DCE6D5');
        mat.emissive.set('#87917F');
        mat.emissiveIntensity = 0.65;
        mesh.scale.setScalar(1.12);
        if (ring && ringMat) {
          ringMat.color.set('#87917F');
          ringMat.opacity = 0.85;
          ring.scale.setScalar(1.12);
        }
      } else {
        mat.color.set('#F4F0E8');
        mat.emissive.set('#D69A4A');
        mat.emissiveIntensity = 0.35;
        mesh.scale.setScalar(1);
        if (ring && ringMat) {
          ringMat.color.set('#D69A4A');
          ringMat.opacity = 0.65;
          ring.scale.setScalar(1);
        }
      }
    });
  }

  public calibratePartFromRay(
    raycaster: THREE.Raycaster,
    partId: string
  ): [number, number, number] | null {
    if (!this.glbRig) return null;
    const hits = raycaster.intersectObjects(this.glbRig.modelMeshes, false);
    if (hits.length === 0) return null;

    const hit = hits[0];
    const point = hit.point.clone();
    if (hit.face) {
      const worldNormal = hit.face.normal
        .clone()
        .transformDirection(hit.object.matrixWorld)
        .normalize();
      point.addScaledVector(worldNormal, 0.022);
    }

    const coords: [number, number, number] = [
      Number(point.x.toFixed(3)),
      Number(point.y.toFixed(3)),
      Number(point.z.toFixed(3)),
    ];

    this.calibrationMap[partId] = coords;
    saveHotspotCalibration(this.slug, this.calibrationMap);

    const mesh = this.pinMeshes.get(partId);
    const ring = this.pinRingMeshes.get(partId);
    if (mesh) mesh.position.set(coords[0], coords[1], coords[2]);
    if (ring) ring.position.set(coords[0], coords[1], coords[2]);
    return coords;
  }

  public stepAnimation(delta: number, isSimRunning: boolean): void {
    if (!this.glbRig) return;
    if (this.glbRig.mixer && this.activeActions.length > 0) {
      if (isSimRunning) {
        this.activeActions.forEach((a) => {
          if (!a.isRunning()) a.play();
        });
        this.glbRig.mixer.update(delta);
      } else {
        this.activeActions.forEach((a) => {
          if (a.isRunning()) a.paused = true;
        });
      }
    }
  }
}
