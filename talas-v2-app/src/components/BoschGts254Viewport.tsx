import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {BOSCH_GTS_254_CONTROL_POINTS, type Gts254MachineState} from '../data/boschGts254';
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
import {buildBoschGts254, type BoschGts254Rig} from '../models/boschGts254Builder';

export interface CameraTargetRequest {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

interface BoschGts254ViewportProps {
  machineState: Gts254MachineState;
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

const DEFAULT_CAM_POS = new THREE.Vector3(1.22, 1.24, 1.34);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0.04, 0.64, 0.0);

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

export function BoschGts254Viewport({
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
}: BoschGts254ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Store live reactive values in refs so WebGLRenderer never remounts on UI updates
  const stateRef = useRef<Gts254MachineState>(machineState);
  const selectedRef = useRef<string | null>(selectedPartId);
  const relatedRef = useRef<string[]>(relatedPartIds);
  const calibratingRef = useRef<string | null>(calibratingPartId);
  const onSelectRef = useRef(onSelectPart);
  const onHoverRef = useRef(onHoverPartChange);
  const onSimUpdateRef = useRef(onSimulationUpdate);
  const onGlbSourceChangeRef = useRef(onGlbSourceChange);
  const onPinCalibratedRef = useRef(onPinCalibrated);

  const requestRenderRef = useRef<(() => void) | null>(null);
  const rigRef = useRef<BoschGts254Rig | null>(null);
  const glbOverlayRef = useRef<GlbSceneOverlay | null>(null);
  const simEngineRef = useRef<MachineSimulationEngine>(
    new MachineSimulationEngine(resolveSimulationProfile('tezgah-testeresi'))
  );
  const cameraGoalRef = useRef<{pos: THREE.Vector3; target: THREE.Vector3} | null>(null);
  const activeFramesRef = useRef<number>(0);

  stateRef.current = machineState;
  selectedRef.current = selectedPartId;
  relatedRef.current = relatedPartIds;
  calibratingRef.current = calibratingPartId;
  onSelectRef.current = onSelectPart;
  onHoverRef.current = onHoverPartChange;
  onSimUpdateRef.current = onSimulationUpdate;
  onGlbSourceChangeRef.current = onGlbSourceChange;
  onPinCalibratedRef.current = onPinCalibrated;

  // Hot-swap photorealistic GLB model for Bosch GTS 254 when uploaded/deleted
  useEffect(() => {
    let cancelled = false;
    const syncGlb = async () => {
      const overlay = glbOverlayRef.current;
      const rig = rigRef.current;
      if (!overlay || !rig) return;
      const source = await resolveGlbModelSource('bosch-gts-254');
      if (cancelled) return;
      if (source) {
        try {
          await overlay.mountSource(source, 1.48);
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
  }, [glbReloadNonce]);

  // Trigger smooth frames whenever machine state changes
  useEffect(() => {
    if (rigRef.current) {
      rigRef.current.setTechnicalWireframe(machineState.technicalWireframe);
    }
    activeFramesRef.current = Math.max(activeFramesRef.current, 45);
    requestRenderRef.current?.();
  }, [machineState]);

  // Trigger universal machine operation animation when simulationRunNonce increments
  useEffect(() => {
    if (simulationRunNonce <= 0) {
      simEngineRef.current.stop();
      onSimUpdateRef.current?.('idle', 0);
      requestRenderRef.current?.();
      return;
    }
    simEngineRef.current.start();
    onSimUpdateRef.current?.('spinup', 0);
    // Smoothly frame the cutting table so user sees blade, guard lift, workpiece & sawdust clearly
    cameraGoalRef.current = {
      pos: new THREE.Vector3(0.92, 1.38, 0.96),
      target: new THREE.Vector3(0.06, 0.86, 0.0),
    };
    activeFramesRef.current = Math.max(activeFramesRef.current, 80);
    requestRenderRef.current?.();
  }, [simulationRunNonce]);

  // Update highlight colors without tearing down WebGL
  useEffect(() => {
    rigRef.current?.setHighlight(selectedPartId, relatedPartIds, null);
    glbOverlayRef.current?.setHighlight(selectedPartId, relatedPartIds, null);
    requestRenderRef.current?.();
  }, [selectedPartId, relatedPartIds]);

  // Smooth camera transition trigger
  useEffect(() => {
    if (!cameraRequest) return;
    cameraGoalRef.current = {
      pos: new THREE.Vector3(...cameraRequest.position),
      target: new THREE.Vector3(...cameraRequest.target),
    };
    activeFramesRef.current = Math.max(activeFramesRef.current, 60);
    requestRenderRef.current?.();
  }, [cameraRequest]);

  // Core Three.js studio setup (mounts ONCE)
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
      'Bosch GTS 254 etkileşimli üç boyutlu tezgâh testeresi modeli'
    );
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight('#DCE6F0', '#3E3831', 0.86);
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

    const ringGeo = new THREE.RingGeometry(0.68, 0.688, 64);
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
    const rig = buildBoschGts254(textures, isSoftwareGl);
    rigRef.current = rig;
    scene.add(rig.root);

    const glbOverlay = new GlbSceneOverlay(
      scene,
      'bosch-gts-254',
      BOSCH_GTS_254_CONTROL_POINTS.map((cp) => ({
        id: cp.id,
        name: cp.name,
        defaultTarget: cp.cameraFocus.target,
      })),
      isSoftwareGl
    );
    glbOverlayRef.current = glbOverlay;
    void resolveGlbModelSource('bosch-gts-254').then(async (source) => {
      if (disposed) return;
      if (source) {
        try {
          await glbOverlay.mountSource(source, 1.48);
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

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const rawDelta = Math.min((now - lastTickTime) / 1000, 0.05);
        const stepDelta = isSoftwareGl ? Math.max(rawDelta, 0.05) : rawDelta;
        lastTickTime = now;

        let keepAnimating = false;
        if (cameraGoalRef.current) {
          if (reduceMotion || isSoftwareGl) {
            camera.position.copy(cameraGoalRef.current.pos);
            controls.target.copy(cameraGoalRef.current.target);
            cameraGoalRef.current = null;
          } else {
            const k = 6.5;
            camera.position.x = THREE.MathUtils.damp(
              camera.position.x,
              cameraGoalRef.current.pos.x,
              k,
              rawDelta
            );
            camera.position.y = THREE.MathUtils.damp(
              camera.position.y,
              cameraGoalRef.current.pos.y,
              k,
              rawDelta
            );
            camera.position.z = THREE.MathUtils.damp(
              camera.position.z,
              cameraGoalRef.current.pos.z,
              k,
              rawDelta
            );
            controls.target.x = THREE.MathUtils.damp(
              controls.target.x,
              cameraGoalRef.current.target.x,
              k,
              rawDelta
            );
            controls.target.y = THREE.MathUtils.damp(
              controls.target.y,
              cameraGoalRef.current.target.y,
              k,
              rawDelta
            );
            controls.target.z = THREE.MathUtils.damp(
              controls.target.z,
              cameraGoalRef.current.target.z,
              k,
              rawDelta
            );
            if (
              camera.position.distanceToSquared(cameraGoalRef.current.pos) < 0.0004 &&
              controls.target.distanceToSquared(cameraGoalRef.current.target) < 0.0004
            ) {
              cameraGoalRef.current = null;
            } else {
              keepAnimating = true;
            }
          }
        }

        // Advance universal MachineSimulationEngine
        const simFrame: SimulationFrame = simEngineRef.current.step(stepDelta);
        if (simFrame.running) {
          keepAnimating = true;
        }
        const pct = Math.round(simFrame.normalizedProgress * 100);
        if (simFrame.phase !== lastReportedPhase || Math.abs(pct - lastReportedPct) >= 4) {
          lastReportedPhase = simFrame.phase;
          lastReportedPct = pct;
          onSimUpdateRef.current?.(simFrame.phase, simFrame.normalizedProgress);
        }

        if (glbOverlay.isActive()) {
          glbOverlay.billboardPins(camera);
          glbOverlay.stepAnimation(stepDelta, simFrame.running);
        } else {
          rig.applyKinematics(stateRef.current, stepDelta, simFrame);
        }
        if (activeFramesRef.current > 0) {
          activeFramesRef.current -= isSoftwareGl ? 6 : 1;
          if (activeFramesRef.current > 0) keepAnimating = true;
        }
        if (stateRef.current.powerOn) {
          keepAnimating = true;
        }

        const didControlMove = controls.update();
        if (didControlMove && controls.enableDamping) {
          keepAnimating = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepAnimating) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }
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
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = {x: 0, y: 0};
    let lastHoverRaycast = 0;
    let hoveredPartId: string | null = null;

    function pickPart(clientX: number, clientY: number): string | null {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const targets = glbOverlay.isActive() ? glbOverlay.getHitMeshes() : rig.selectableMeshes;
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.partId as string) || null;
      }
      return null;
    }

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = {x: e.clientX, y: e.clientY};
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return;

      if (calibratingRef.current && glbOverlay.isActive()) {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          const surfaceRay = new THREE.Raycaster();
          surfaceRay.setFromCamera(pointerNdc, camera);
          const placed = glbOverlay.calibratePartFromRay(surfaceRay, calibratingRef.current);
          if (placed) {
            onPinCalibratedRef.current?.(calibratingRef.current);
            requestRender();
            return;
          }
        }
      }

      const picked = pickPart(e.clientX, e.clientY);
      if (picked) {
        onSelectRef.current(picked);
      }
    };

    const onDoubleClick = (e: MouseEvent) => {
      const picked = pickPart(e.clientX, e.clientY);
      if (!picked) {
        cameraGoalRef.current = {
          pos: DEFAULT_CAM_POS.clone(),
          target: DEFAULT_CAM_TARGET.clone(),
        };
        requestRender();
        return;
      }
      onSelectRef.current(picked);
      const spec = BOSCH_GTS_254_CONTROL_POINTS.find((c) => c.id === picked);
      if (spec) {
        cameraGoalRef.current = {
          pos: new THREE.Vector3(...spec.cameraFocus.position),
          target: new THREE.Vector3(...spec.cameraFocus.target),
        };
        requestRender();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (calibratingRef.current && glbOverlay.isActive()) {
        renderer.domElement.style.cursor = 'crosshair';
        return;
      }
      const now = performance.now();
      if (now - lastHoverRaycast < 45) return;
      lastHoverRaycast = now;
      const picked = pickPart(e.clientX, e.clientY);
      if (picked !== hoveredPartId) {
        hoveredPartId = picked;
        renderer.domElement.style.cursor = picked ? 'pointer' : 'grab';
        rig.setHighlight(selectedRef.current, relatedRef.current, picked);
        glbOverlay.setHighlight(selectedRef.current, relatedRef.current, picked);
        onHoverRef.current?.(picked);
        requestRender();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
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
  }, [lowDetailMode]);

  if (webglUnavailable) {
    return (
      <div className="w-full h-full bg-[#181917] text-[#F4F0E8] flex flex-col items-center justify-center p-8 text-center">
        <p className="font-editorial text-2xl mb-2">WebGL Görünümü Kullanılamıyor</p>
        <p className="text-sm text-[#D8BE98] max-w-md mb-6">
          Tarayıcınız şu anda donanım hızlandırmalı 3B görünümü desteklemiyor. Aşağıdaki erişilebilir
          kontrol noktası listesinden Bosch GTS 254’ün tüm 12 parçasını ve 20 eğitim görevini eksiksiz
          tamamlayabilirsiniz.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-2xl w-full">
          {BOSCH_GTS_254_CONTROL_POINTS.map((cp) => (
            <button
              key={cp.id}
              type="button"
              onClick={() => onSelectPart(cp.id)}
              className={`text-left px-3 py-2.5 rounded border text-xs transition-colors ${
                selectedPartId === cp.id
                  ? 'bg-[#D69A4A] text-[#222321] border-[#D69A4A] font-semibold'
                  : 'bg-[#30312E] text-[#F4F0E8] border-[#F4F0E8]/15 hover:border-[#D69A4A]'
              }`}
            >
              {cp.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full select-none touch-none" />;
}
