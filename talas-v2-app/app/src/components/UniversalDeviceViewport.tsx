import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import type {ProductEntry} from '../data/catalog';
import type {
  UniversalControlPoint,
  UniversalMachineState,
} from '../data/universalCurriculum';
import {
  MachineSimulationEngine,
  resolveSimulationProfile,
  type SimulationFrame,
  type SimulationPhase,
} from '../engine/machineSimulationEngine';
import {createBoschGts254Textures} from '../engine/proceduralTextures';
import {
  resolveGlbModelSource,
  type GlbModelSource,
} from '../engine/glbModelStore';
import {GlbSceneOverlay} from '../engine/glbSceneOverlay';
import {
  buildUniversalMachine,
  type UniversalMachineRig,
} from '../models/universalMachineBuilder';
import type {CameraTargetRequest} from './BoschGts254Viewport';

interface UniversalDeviceViewportProps {
  product: ProductEntry;
  controlPoints: UniversalControlPoint[];
  machineState: UniversalMachineState;
  selectedPartId: string | null;
  relatedPartIds: string[];
  cameraRequest: CameraTargetRequest | null;
  lowDetailMode: boolean;
  simulationRunNonce: number;
  glbReloadNonce?: number;
  calibratingPartId?: string | null;
  onGlbSourceChange?: (source: GlbModelSource | null) => void;
  onPinCalibrated?: (partId: string) => void;
  onSelectPart: (partId: string | null) => void;
  onHoverPartChange?: (partId: string | null) => void;
  onSimulationUpdate?: (phase: SimulationPhase, progress: number) => void;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0.86, 0.78, 0.92);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0.02, 0.42, 0.0);

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function UniversalDeviceViewport({
  product,
  controlPoints,
  machineState,
  selectedPartId,
  relatedPartIds,
  cameraRequest,
  lowDetailMode,
  simulationRunNonce,
  glbReloadNonce = 0,
  calibratingPartId = null,
  onGlbSourceChange,
  onPinCalibrated,
  onSelectPart,
  onHoverPartChange,
  onSimulationUpdate,
}: UniversalDeviceViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const stateRef = useRef<UniversalMachineState>(machineState);
  const selectedRef = useRef<string | null>(selectedPartId);
  const relatedRef = useRef<string[]>(relatedPartIds);
  const controlPointsRef = useRef<UniversalControlPoint[]>(controlPoints);
  const calibratingRef = useRef<string | null>(calibratingPartId);
  const onSelectRef = useRef(onSelectPart);
  const onHoverRef = useRef(onHoverPartChange);
  const onSimUpdateRef = useRef(onSimulationUpdate);
  const onGlbSourceChangeRef = useRef(onGlbSourceChange);
  const onPinCalibratedRef = useRef(onPinCalibrated);

  const requestRenderRef = useRef<(() => void) | null>(null);
  const rigRef = useRef<UniversalMachineRig | null>(null);
  const glbOverlayRef = useRef<GlbSceneOverlay | null>(null);
  const simEngineRef = useRef<MachineSimulationEngine>(
    new MachineSimulationEngine(resolveSimulationProfile(product))
  );
  const cameraGoalRef = useRef<{pos: THREE.Vector3; target: THREE.Vector3} | null>(null);
  const activeFramesRef = useRef<number>(0);

  stateRef.current = machineState;
  selectedRef.current = selectedPartId;
  relatedRef.current = relatedPartIds;
  controlPointsRef.current = controlPoints;
  calibratingRef.current = calibratingPartId;
  onSelectRef.current = onSelectPart;
  onHoverRef.current = onHoverPartChange;
  onSimUpdateRef.current = onSimulationUpdate;
  onGlbSourceChangeRef.current = onGlbSourceChange;
  onPinCalibratedRef.current = onPinCalibrated;

  // Keep simulation profile synced when switching products
  useEffect(() => {
    simEngineRef.current = new MachineSimulationEngine(resolveSimulationProfile(product));
  }, [product]);

  // Hot-swap photorealistic GLB model whenever user uploads/deletes a .glb
  useEffect(() => {
    let cancelled = false;
    const syncGlb = async () => {
      const overlay = glbOverlayRef.current;
      const rig = rigRef.current;
      if (!overlay || !rig) return;
      const source = await resolveGlbModelSource(product.slug);
      if (cancelled) return;
      if (source) {
        try {
          await overlay.mountSource(source, 1.38);
          if (cancelled) {
            overlay.unmount();
            return;
          }
          rig.root.visible = false;
          overlay.setHighlight(selectedRef.current, relatedRef.current, null);
          onGlbSourceChangeRef.current?.(source);
          requestRenderRef.current?.();
          return;
        } catch {
          overlay.unmount();
        }
      } else {
        overlay.unmount();
      }
      rig.root.visible = true;
      onGlbSourceChangeRef.current?.(null);
      requestRenderRef.current?.();
    };
    void syncGlb();
    return () => {
      cancelled = true;
    };
  }, [product.slug, glbReloadNonce]);

  useEffect(() => {
    activeFramesRef.current = Math.max(activeFramesRef.current, 45);
    requestRenderRef.current?.();
  }, [machineState]);

  useEffect(() => {
    if (simulationRunNonce <= 0) {
      simEngineRef.current.stop();
      onSimUpdateRef.current?.('idle', 0);
      requestRenderRef.current?.();
      return;
    }
    simEngineRef.current.start();
    onSimUpdateRef.current?.('spinup', 0);
    cameraGoalRef.current = {
      pos: new THREE.Vector3(1.02, 1.02, 1.08),
      target: new THREE.Vector3(0.04, 0.44, 0.0),
    };
    activeFramesRef.current = Math.max(activeFramesRef.current, 80);
    requestRenderRef.current?.();
  }, [simulationRunNonce]);

  useEffect(() => {
    rigRef.current?.setHighlight(selectedPartId, relatedPartIds, null);
    glbOverlayRef.current?.setHighlight(selectedPartId, relatedPartIds, null);
    requestRenderRef.current?.();
  }, [selectedPartId, relatedPartIds]);

  useEffect(() => {
    if (!cameraRequest) return;
    cameraGoalRef.current = {
      pos: new THREE.Vector3(...cameraRequest.position),
      target: new THREE.Vector3(...cameraRequest.target),
    };
    activeFramesRef.current = Math.max(activeFramesRef.current, 60);
    requestRenderRef.current?.();
  }, [cameraRequest]);

  // Mount Three.js scene per product / detail mode
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const testCanvas = document.createElement('canvas');
    const glCheck = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!glCheck) {
      setWebglUnavailable(true);
      return;
    }
    glCheck.getExtension('WEBGL_lose_context')?.loseContext();

    const isSoftwareGl = detectSoftwareGl();
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const profile = resolveSimulationProfile(product);

    const scene = new THREE.Scene();
    const bgHex = '#181917';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.13);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 25);
    camera.position.copy(DEFAULT_CAM_POS);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !lowDetailMode,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl || lowDetailMode ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl && !lowDetailMode;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute(
      'aria-label',
      `${product.fullName} etkileşimli üç boyutlu dijital kılavuz modeli`
    );
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight('#DCE6F0', '#3E3831', 0.88);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF4E2', 1.98);
    keyLight.position.set(2.4, 3.4, 2.2);
    if (!isSoftwareGl && !lowDetailMode) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 10;
      keyLight.shadow.camera.left = -1.25;
      keyLight.shadow.camera.right = 1.25;
      keyLight.shadow.camera.top = 1.25;
      keyLight.shadow.camera.bottom = -1.25;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#CFE0F5', 1.05);
    rimLight.position.set(-2.2, 2.1, -2.4);
    scene.add(rimLight);

    const floorGeo = new THREE.CircleGeometry(6, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#20211F',
      roughness: 0.94,
      metalness: 0.02,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const ringGeo = new THREE.RingGeometry(0.62, 0.628, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#D8BE98',
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(ringGeo, ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.002;
    scene.add(floorRing);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createBoschGts254Textures(maxAniso);
    const rig = buildUniversalMachine(product, profile.archetype, textures, isSoftwareGl);
    rigRef.current = rig;
    scene.add(rig.root);

    const glbOverlay = new GlbSceneOverlay(
      scene,
      product.slug,
      controlPointsRef.current.map((cp) => ({
        id: cp.id,
        name: cp.name,
        defaultTarget: cp.cameraFocus.target,
      })),
      isSoftwareGl
    );
    glbOverlayRef.current = glbOverlay;
    void resolveGlbModelSource(product.slug).then(async (source) => {
      if (disposed) return;
      if (source) {
        try {
          await glbOverlay.mountSource(source, 1.38);
          if (disposed) {
            glbOverlay.unmount();
            return;
          }
          rig.root.visible = false;
          glbOverlay.setHighlight(selectedRef.current, relatedRef.current, null);
          onGlbSourceChangeRef.current?.(source);
          requestRenderRef.current?.();
        } catch {
          glbOverlay.unmount();
          rig.root.visible = true;
          onGlbSourceChangeRef.current?.(null);
        }
      } else {
        onGlbSourceChangeRef.current?.(null);
      }
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_CAM_TARGET);
    controls.enableDamping = !isSoftwareGl && !reduceMotion;
    controls.dampingFactor = 0.06;
    controls.minDistance = 0.45;
    controls.maxDistance = 3.6;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minPolarAngle = 0.12;
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickTime = performance.now();
    let lastReportedPhase: SimulationPhase = 'idle';
    let lastReportedPct = -1;

    const afterDraw = (callback: () => void) => {
      if (!isSoftwareGl) {
        callback();
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!sync) {
          callback();
          return;
        }
        gl.flush();
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
            gl.deleteSync(sync);
            callback();
          } else {
            frameId = window.setTimeout(poll, 16);
          }
        };
        frameId = window.setTimeout(poll, 16);
      } else {
        callback();
      }
    };

    const drawFrame = () => {
      if (disposed) return;
      renderBusy = true;
      renderDirty = false;

      const now = performance.now();
      const rawDelta = Math.min((now - lastTickTime) / 1000, 0.05);
      lastTickTime = now;

      let needsMoreFrames = false;

      const simEngine = simEngineRef.current;
      let simFrame: SimulationFrame | undefined;
      if (simEngine.isRunning()) {
        const stepDelta = isSoftwareGl ? Math.max(rawDelta, 0.05) : rawDelta;
        simFrame = simEngine.step(stepDelta);
        needsMoreFrames = simFrame.running;
        const pctInt = Math.round(simFrame.normalizedProgress * 100);
        if (simFrame.phase !== lastReportedPhase || Math.abs(pctInt - lastReportedPct) >= 2) {
          lastReportedPhase = simFrame.phase;
          lastReportedPct = pctInt;
          onSimUpdateRef.current?.(simFrame.phase, simFrame.normalizedProgress);
        }
      } else {
        simFrame = simEngine.step(0);
        if (simFrame.phase !== lastReportedPhase) {
          lastReportedPhase = simFrame.phase;
          lastReportedPct = Math.round(simFrame.normalizedProgress * 100);
          onSimUpdateRef.current?.(simFrame.phase, simFrame.normalizedProgress);
        }
      }

      if (cameraGoalRef.current) {
        if (reduceMotion || isSoftwareGl) {
          camera.position.copy(cameraGoalRef.current.pos);
          controls.target.copy(cameraGoalRef.current.target);
          cameraGoalRef.current = null;
        } else {
          const factor = 1 - Math.exp(-7 * rawDelta);
          camera.position.lerp(cameraGoalRef.current.pos, factor);
          controls.target.lerp(cameraGoalRef.current.target, factor);
          if (
            camera.position.distanceTo(cameraGoalRef.current.pos) < 0.006 &&
            controls.target.distanceTo(cameraGoalRef.current.target) < 0.006
          ) {
            camera.position.copy(cameraGoalRef.current.pos);
            controls.target.copy(cameraGoalRef.current.target);
            cameraGoalRef.current = null;
          } else {
            needsMoreFrames = true;
          }
        }
      }

      controls.update();

      if (activeFramesRef.current > 0) {
        activeFramesRef.current -= 1;
        if (activeFramesRef.current > 0) needsMoreFrames = true;
      }

      if (glbOverlay.isActive()) {
        glbOverlay.billboardPins(camera);
        glbOverlay.stepAnimation(isSoftwareGl ? 0.05 : rawDelta, simEngine.isRunning());
      } else {
        rig.applyState(stateRef.current, isSoftwareGl ? 0.05 : rawDelta, simFrame);
      }
      renderer.render(scene, camera);

      afterDraw(() => {
        if (disposed) return;
        renderBusy = false;
        if (renderDirty || needsMoreFrames) {
          frameId = requestAnimationFrame(drawFrame);
        }
      });
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(drawFrame);
    };
    requestRenderRef.current = requestRender;

    const onControlStart = () => {
      cameraGoalRef.current = null;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = {x: 0, y: 0};
    let lastHovered: string | null = null;
    let lastHoverCheck = 0;

    const hitTest = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const targets = glbOverlay.isActive() ? glbOverlay.getHitMeshes() : rig.hitMeshes;
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.partId as string) || null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = {x: e.clientX, y: e.clientY};
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;

      if (calibratingRef.current && glbOverlay.isActive()) {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, camera);
          const placed = glbOverlay.calibratePartFromRay(raycaster, calibratingRef.current);
          if (placed) {
            onPinCalibratedRef.current?.(calibratingRef.current);
            requestRender();
            return;
          }
        }
      }

      const partId = hitTest(e.clientX, e.clientY);
      if (partId) {
        onSelectRef.current(partId);
      }
    };

    const onDoubleClick = (e: MouseEvent) => {
      const partId = hitTest(e.clientX, e.clientY);
      if (!partId) return;
      const cp = controlPointsRef.current.find((c) => c.id === partId);
      if (cp) {
        onSelectRef.current(partId);
        cameraGoalRef.current = {
          pos: new THREE.Vector3(...cp.cameraFocus.position),
          target: new THREE.Vector3(...cp.cameraFocus.target),
        };
        activeFramesRef.current = Math.max(activeFramesRef.current, 60);
        requestRender();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons !== 0) return;
      if (calibratingRef.current && glbOverlay.isActive()) {
        renderer.domElement.style.cursor = 'crosshair';
        return;
      }
      const now = performance.now();
      if (now - lastHoverCheck < (isSoftwareGl ? 140 : 45)) return;
      lastHoverCheck = now;
      const partId = hitTest(e.clientX, e.clientY);
      if (partId !== lastHovered) {
        lastHovered = partId;
        renderer.domElement.style.cursor = partId ? 'pointer' : 'grab';
        onHoverRef.current?.(partId);
        rig.setHighlight(selectedRef.current, relatedRef.current, partId);
        glbOverlay.setHighlight(selectedRef.current, relatedRef.current, partId);
        requestRender();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 280);
        const h = Math.max(Math.floor(entry.contentRect.height), 280);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    rig.setHighlight(selectedRef.current, relatedRef.current, null);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      glbOverlay.unmount();
      glbOverlayRef.current = null;
      rig.dispose();
      textures.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rigRef.current = null;
      requestRenderRef.current = null;
    };
  }, [product, lowDetailMode]);

  if (webglUnavailable) {
    return (
      <div className="w-full h-full bg-[#181917] text-[#F4F0E8] flex flex-col items-center justify-center p-8 text-center">
        <p className="font-editorial text-2xl mb-2">WebGL Görünümü Kullanılamıyor</p>
        <p className="text-sm text-[#D8BE98] max-w-md mb-6">
          Tarayıcınız şu anda 3B görünümü desteklemiyor. Sol panelden {product.fullName} için tüm
          parçaları ve 20 eğitim görevini eksiksiz tamamlayabilirsiniz.
        </p>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full select-none touch-none" />;
}
